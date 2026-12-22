/** Schema 648: predators hunt humans, tame roamers wander off (Core 1.6.4871
 * FoodUtility.BestPawnToHuntForPredator, JobDriver_PredatorHunt,
 * MentalStateWorker_Roaming, MentalState_Roaming, WorkGiver_TakeToPen).
 * Prepared yards, then the real game transitions. */
import {expect,test} from 'vitest';
import {createWorld,stepWorld} from '../src/sim/engine.ts';
import {attachGeneratedAnimalGrowth256} from '../src/sim/animal-growth-runtime-256.ts';
import {adultAgeTicks,animalNutritionMax} from '../src/sim/animal-life.ts';
import {TAMENESS_DECAY} from '../src/sim/animal-handling.ts';
import {invalidateAnimalPens} from '../src/sim/animal-pens.ts';
import {newDoorState} from '../src/sim/door-rules.ts';
import {refreshStock} from '../src/sim/materials.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {acceptableHumanPrey648,animalPreyCandidates,humanPreyScore648} from '../src/sim/wildlife-predation.ts';
import {ROAM_COOLDOWN_CORE_648,ROAM_GRACE_CORE_648,roamHourChance648} from '../src/sim/roaming-648.ts';
import {roamMtbDays304} from '../src/sim/animal-idle-wander-304.ts';
import {animalPenStatus} from '../src/ui/pen-status.ts';
import {readAnimalPenAlerts} from '../src/ui/core-animal-alerts.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import type {Pawn,Structure,World} from '../src/sim/types.ts';
import type {WildAnimal} from '../src/sim/wildlife-state.ts';

function field(size=40):{world:World;colonist:Pawn} {
  const world=createWorld(648,size,size),colonist=world.pawns[0]!;
  world.pawns=[colonist];
  world.tiles=world.tiles.map(()=>({terrain:'grass'}));world.resources=[];world.jobs=[];world.structures=[];world.piles=[];world.stockpiles=[];world.growingZones=[];
  refreshStock(world);Object.assign(colonist,{x:3,z:3,path:[],hunger:100,rest:100});
  for(const work of Object.keys(colonist.priorities) as (keyof typeof colonist.priorities)[])colonist.priorities[work]=0;
  world.wildlife={profile:'temperate-hares-v1',rng:648,animals:[],eatenPlants:0,eatenItems:0,eatenNutrition:0};
  return {world,colonist};
}
function beast(world:World,species:WildAnimal['species'],x:number,z:number,food=.8,domestic=false):WildAnimal {
  const a:WildAnimal={id:world.nextId++,species,sex:'female',x,z,ageTicks:adultAgeTicks(species)+6000,food:0,rest:1,state:'idle',path:[],nextDecision:world.tick+1};
  attachGeneratedAnimalGrowth256(a,world.tick*10,world.schemaVersion);a.food=Math.fround(animalNutritionMax(a)*food);
  if(domestic)a.domestic={since:0,care:'herbal',tameness:5,nextDecay:world.tick+TAMENESS_DECAY,productFullness:0};
  world.wildlife!.animals.push(a);return a;
}
/** A prepared yard moved to a later hour, as the handling tests do. */
function jumpTo(w:World,tick:number){
  w.tick=tick;delete w.corePathBudget297;
  if(w.deterioration)w.deterioration.lastTick=tick;if(w.fires)w.fires.clockCore=tick*10;
}
const valid=(w:World)=>expect(validateWorld(w),`tick ${w.tick}`).toEqual([]);
function until(world:World,done:()=>boolean,limit:number,what:()=>unknown=()=>({})){
  for(let i=0;i<limit&&!done();i++)stepWorld(world);
  if(!done())throw Error(`not reached at tick ${world.tick}: ${JSON.stringify(what())}`);
}
function replay(w:World,ticks:number){
  valid(w);const resumed=deserializeWorld(serializeWorld(w));
  for(let i=0;i<ticks;i++){stepWorld(w);stepWorld(resumed);}
  expect(JSON.parse(serializeWorld(resumed))).toEqual(JSON.parse(serializeWorld(w)));valid(w);
}

test('Core prey rules: a colonist is acceptable prey of a cougar, scored with the humanlike malus, and the difficulty can forbid it',()=>{
  const {world,colonist}=field();
  const cougar=beast(world,'cougar',10,3,.1),lynx=beast(world,'lynx',20,3,.1);
  Object.assign(colonist,{x:20,z:3});
  expect(acceptableHumanPrey648(world,cougar,colonist)).toBe(true);
  // 30 x 1 x 1 < 80 x 1 x 0.6: the lynx takes a healthy colonist too.
  expect(acceptableHumanPrey648(world,lynx,colonist)).toBe(true);
  // -distance - 56 x 1^2 x (30 / 120) - 35.
  expect(humanPreyScore648(cougar,colonist)).toBeCloseTo(-10-14-35,6);
  // A downed person's health counts at most 0.2.
  colonist.state='downed';
  expect(humanPreyScore648(cougar,colonist)).toBeCloseTo(-10-56*.04*.25-35,6);
  colonist.state='idle';
  expect(animalPreyCandidates(world,cougar).map(t=>t.id)).toContain(colonist.id);
  // A predator below 25 % health takes downed prey only (not modelled here:
  // a lone muffalo beyond the size ratio is refused while standing).
  const bear=beast(world,'grizzly-bear',12,3,.1);
  expect(acceptableHumanPrey648(world,bear,colonist)).toBe(true);
  // Peaceful difficulty: predatorsHuntHumanlikes is off.
  world.gameProfile={revision:1,storyteller:'cassandra-partial',difficulty:'peaceful',saveMode:'reloadable'};
  expect(acceptableHumanPrey648(world,cougar,colonist)).toBe(false);
  expect(animalPreyCandidates(world,cougar).map(t=>t.id)).not.toContain(colonist.id);
  // Before schema 648 a predator never hunted a human.
  delete world.gameProfile;Object.assign(world,{schemaVersion:647});
  expect(acceptableHumanPrey648(world,cougar,colonist)).toBe(false);
});

test('a hungry cougar hunts a colonist: letter on the hunt, message on the first blow, saved and replayed exactly',()=>{
  const {world,colonist}=field(30);
  Object.assign(colonist,{x:22,z:15});
  const cougar=beast(world,'cougar',6,15,.05);
  valid(world);
  until(world,()=>cougar.predation?.targetId===colonist.id,400,()=>({c:cougar,p:{x:colonist.x,z:colonist.z}}));
  // CheckWarnPlayerInterval: within 60 cells, a ThreatBig letter, once per hunt.
  until(world,()=>!!cougar.predation?.warned648,5);
  const letters=world.letters352!.archive.filter(l=>'cls' in l&&l.cls==='threat-big'&&l.title.includes(colonist.name));
  expect(letters).toHaveLength(1);
  expect(cougar.predatorNotice648).toBe(world.tick*10);
  replay(world,40);
  // Strict refusal of the new fields below their schema; the old-schema
  // projection removes them and the hunt of a human.
  const json=serializeWorld(world),raw=JSON.parse(json) as Record<string,unknown>;raw.schemaVersion=647;
  expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
  const old=deserializeWorld(asOldSchema(json,647));
  expect(old.wildlife!.animals.find(a=>a.id===cougar.id)!.predation).toBeUndefined();
  until(world,()=>world.events.some(e=>e.message.includes('est attaqué par un couguar')),2000,()=>({c:world.wildlife!.animals.find(a=>a.id===cougar.id),p:{x:colonist.x,z:colonist.z,s:colonist.state}}));
  // The first blow of a hunt on a colonist is not a surprise attack.
  expect(world.letters352!.archive.filter(l=>'cls' in l&&l.cls==='threat-big'&&l.title.includes(colonist.name))).toHaveLength(1);
  valid(world);
});

test('a hungry grizzly kills a lone colonist, then eats the human corpse; a colony animal hunted gets its message',()=>{
  const {world,colonist}=field(30);
  Object.assign(colonist,{x:22,z:15});
  const bear=beast(world,'grizzly-bear',6,15,.05);
  until(world,()=>colonist.state==='dead',1500,()=>({b:bear,p:colonist.state}));
  valid(world);
  const corpse=world.piles.find(p=>p.item==='human-corpse'&&p.humanCorpse?.pawnId===colonist.id);
  expect(corpse).toBeDefined();
  until(world,()=>bear.meal?.id===corpse!.id,300,()=>bear);
  expect(bear.predation).toBeUndefined();
  valid(world);
  replay(world,30);
  // MessagePredatorHuntingPlayerAnimal: a colony animal as prey.
  const {world:w2}=field(30);
  const cow=beast(w2,'chicken',12,15,.8,true),cougar=beast(w2,'cougar',6,15,.05);
  w2.pawns[0]!.x=2;w2.pawns[0]!.z=28;
  until(w2,()=>cougar.predation?.targetId===cow.id&&!!cougar.predation.warned648,400,()=>cougar);
  expect(w2.events.some(e=>e.message.includes('un animal de la colonie'))).toBe(true);
});

/** A muffalo of the colony on day 5, at the first hour its roam chance hits. */
function roamYard(options:{pen?:boolean;handler?:boolean;inside?:boolean}={}){
  const {world,colonist}=field(40);
  const add=(kind:Structure['kind'],x:number,z:number):Structure=>{
    const s:Structure={id:world.nextId++,kind,x,z,orientation:0,footprint:'standard',material:'wood'};
    if(kind==='door')s.door=newDoorState(world.tick);
    if(kind==='pen-marker')s.pen={accepted:['muffalo']};
    world.structures.push(s);return s;
  };
  let marker:Structure|undefined;
  if(options.pen){
    for(let z=8;z<=16;z++)for(let x=14;x<=20;x++)if(x===14||x===20||z===8||z===16)add(x===14&&z===12?'door':'wall',x,z);
    marker=add('pen-marker',17,12);
  }
  if(options.handler){colonist.priorities.handle=1;colonist.skills.animals={level:10,xp:0,dailyXp:0,passion:0};}
  const muffalo=beast(world,'muffalo',options.inside?16:8,options.inside?10:22,.8,true);
  const mtb=roamMtbDays304('muffalo')!*24;
  let hour=ROAM_GRACE_CORE_648/2500;
  while(!roamHourChance648(world.seed,muffalo.id,hour*2500,mtb))hour++;
  jumpTo(world,hour*250);muffalo.nextDecision=world.tick+1;
  for(const a of world.wildlife!.animals){a.domestic&&(a.domestic.nextDecay=world.tick+TAMENESS_DECAY);if(a.wander)delete a.wander.job;}
  invalidateAnimalPens(world);
  return {world,colonist,muffalo,marker,hour};
}

test('a pen animal outside a closed pen starts roaming after day 5: message, alert, status, saved strictly',()=>{
  const {world,muffalo}=roamYard();
  valid(world);
  until(world,()=>muffalo.domestic?.roam648?.startCore!==undefined,30,()=>muffalo);
  const roam=muffalo.domestic!.roam648!;
  expect(roam.startCore).toBe(world.tick*10);
  // TryFindRandomExitSpot: a reachable cell on the map edge.
  expect(roam.exit!.x===0||roam.exit!.z===0||roam.exit!.x===39||roam.exit!.z===39).toBe(true);
  expect(world.events.some(e=>e.message.includes('part en errance'))).toBe(true);
  expect(animalPenStatus(world,muffalo)).toBe('En errance · quittera la carte sans dresseur');
  expect(readAnimalPenAlerts(world,world.pawns).find(r=>r.key==='animal-roaming')?.targets).toHaveLength(1);
  replay(world,60);
  const json=serializeWorld(world),raw=JSON.parse(json) as Record<string,unknown>;raw.schemaVersion=647;
  expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
  const old=deserializeWorld(asOldSchema(json,647));
  expect(old.wildlife!.animals[0]!.domestic!.roam648).toBeUndefined();
});

test('no roaming before day 5, in a closed pen, nor during the cooldown',()=>{
  // Day 5 grace: the same chance an hour earlier starts nothing.
  {
    const {world,muffalo}=roamYard(),mtb=roamMtbDays304('muffalo')!*24;
    let hour=ROAM_GRACE_CORE_648/2500-1;
    while(hour>0&&!roamHourChance648(world.seed,muffalo.id,hour*2500,mtb))hour--;
    expect(hour).toBeGreaterThan(0);
    jumpTo(world,hour*250);muffalo.nextDecision=world.tick+1;muffalo.domestic!.nextDecay=world.tick+TAMENESS_DECAY;
    for(let i=0;i<40;i++)stepWorld(world);
    expect(muffalo.domestic?.roam648?.startCore).toBeUndefined();
  }
  // A closed pen keeps the roamer: it cannot reach the map edge.
  {
    const {world,muffalo}=roamYard({pen:true,inside:true});
    valid(world);
    for(let i=0;i<40;i++)stepWorld(world);
    expect(muffalo.domestic?.roam648?.tryCore).toBeDefined();
    expect(muffalo.domestic?.roam648?.startCore).toBeUndefined();
  }
  // Pawn_MindState.InRoamingCooldown: 30 000 ticks after the last roam.
  {
    const {world,muffalo}=roamYard();
    muffalo.domestic!.roam648={cooldownCore:world.tick*10-ROAM_COOLDOWN_CORE_648+1000};
    for(let i=0;i<40;i++)stepWorld(world);
    expect(muffalo.domestic?.roam648?.startCore).toBeUndefined();
  }
});

test('after 60 000 ticks of roaming the animal walks off the map and is lost to the colony',()=>{
  const {world,muffalo}=roamYard();
  until(world,()=>muffalo.domestic?.roam648?.startCore!==undefined,30);
  // MentalState.Age above 60 000: ShouldExitMapNow.
  muffalo.domestic!.roam648!.startCore=world.tick*10-60001;
  valid(world);
  until(world,()=>!world.wildlife!.animals.some(a=>a.id===muffalo.id),1500,()=>({a:muffalo,tick:world.tick}));
  expect(world.events.some(e=>e.message.includes('a quitté la carte au cours de son errance'))).toBe(true);
  valid(world);
});

test('a handler takes the roaming animal back to the closed pen first; roping ends the roaming',()=>{
  const {world,colonist,muffalo,marker}=roamYard({pen:true,handler:true});
  // A second muffalo, closer to the handler, does not roam.
  const calm=beast(world,'muffalo',5,5,.8,true);calm.domestic!.nextDecay=world.tick+TAMENESS_DECAY;
  colonist.priorities.handle=0;
  until(world,()=>muffalo.domestic?.roam648?.startCore!==undefined,30);
  colonist.priorities.handle=1;
  // WorkGiver_TakeRoamingAnimalsToPen (160) before WorkGiver_TakeToPen (130).
  until(world,()=>colonist.animalHandling?.kind==='lead',300,()=>colonist.animalHandling);
  expect(colonist.animalHandling!.animalId).toBe(muffalo.id);
  until(world,()=>colonist.animalHandling?.kind==='lead'&&colonist.animalHandling.phase!=='approach',1200,()=>({h:colonist.animalHandling,p:[colonist.x,colonist.z],a:[muffalo.x,muffalo.z]}));
  stepWorld(world);
  // Pawn_RopeTracker: roped, the state ends and its cooldown starts.
  expect(muffalo.domestic!.roam648!.startCore).toBeUndefined();
  expect(muffalo.domestic!.roam648!.cooldownCore).toBeDefined();
  until(world,()=>muffalo.domestic!.penMarkerId===marker!.id&&!colonist.animalHandling,2500,()=>({h:colonist.animalHandling,a:[muffalo.x,muffalo.z]}));
  valid(world);
});
