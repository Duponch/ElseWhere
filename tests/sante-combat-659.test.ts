import {describe,expect,test} from 'vitest';
import {createWorld,stepWorld} from '../src/sim/engine.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {heartAttackMtbDays659} from '../src/sim/age-heart-attack-659.ts';
import {bondGrief659} from '../src/sim/bonded-grief-659.ts';
import {GRIEF_CORE_659,advanceAnimalConfusionState256} from '../src/sim/animal-condition-mental-runtime-256.ts';
import {SHRAPNEL_COUNTS_659,shrapnelCell659,throwShrapnel659} from '../src/sim/skyfaller-shrapnel-659.ts';
import {airBurnDamage659} from '../src/sim/air-burn-659.ts';
import {animalsFleeFire659} from '../src/sim/animal-flee-659.ts';
import {inWater659,waterGoal659} from '../src/sim/jump-in-water-659.ts';
import {weaponScore659} from '../src/sim/pick-weapon-659.ts';
import {validSelfTend659} from '../src/sim/self-tend-659.ts';
import {HUMAN_LIFE_EXPECTANCY,HUMAN_YEAR_TICKS} from '../src/sim/human-age.ts';
import {createMedicalRecord} from '../src/sim/injury-state.ts';
import {HP_UNIT} from '../src/sim/injury-rules.ts';
import {injurePawn} from '../src/sim/health.ts';
import {adoptAsColonyAnimal} from '../src/sim/animal-handling.ts';
import {enableWildlife} from '../src/sim/wildlife.ts';
import {enableRaids} from '../src/sim/raids.ts';
import {createRaidGroup} from '../src/sim/raid-spawn.ts';
import {raidEntries} from '../src/sim/raid-space.ts';
import {adoptPrisonBreaks,startPrisonBreak} from '../src/sim/prison-break.ts';
import {attachPawnFire,startFire} from '../src/sim/fire.ts';
import {ensureFireState} from '../src/sim/fire-rules.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {fireCamp} from './scenarios/fire.ts';
import {controlledInjury} from './scenarios/health.ts';
import {recruitmentUiFixture} from './scenarios/prison-camp.ts';
import {visitorTradeFixture} from './scenarios/visitors.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {animalConditionMtbEvent256} from '../src/sim/animal-age-condition-runtime-256.ts';
import {animalClinicalRandom256} from '../src/sim/animal-condition-medical-frontier-256.ts';
import {VerseRand,hashCombineInt,stableStringHash} from '../src/sim/verse-rand.ts';
import type {Pawn,World} from '../src/sim/types.ts';

const valid=(w:World)=>{const errors=validateWorld(w);if(errors.length)throw Error(`tick ${w.tick}: ${errors.slice(0,5).join('; ')}`);};
const reload=(w:World)=>deserializeWorld(serializeWorld(w));
const letters=(w:World)=>(w.letters352?.archive??[]) as {title:string;cls:string;text:string}[];
/** Plays on, then the same number of steps from the save: the same world. */
const replays=(w:World,ticks:number)=>{const copy=reload(w);for(let i=0;i<ticks;i++){stepWorld(w);stepWorld(copy);}expect(serializeWorld(copy)).toBe(serializeWorld(w));valid(w);};
const until=(w:World,done:()=>boolean,max:number)=>{for(let i=0;i<max&&!done();i++)stepWorld(w);if(!done())throw Error(`not reached at ${w.tick}: ${JSON.stringify(w.events.slice(-3))}`);};

describe('hearts',()=>{
 test('HediffGiver_RandomAgeCurved: the mean time falls from six tenths of a life',()=>{
  expect(heartAttackMtbDays659(.3)).toBe(9999999);expect(heartAttackMtbDays659(.8)).toBe(2500);
  expect(heartAttackMtbDays659(.9)).toBeCloseTo(1400,6);expect(heartAttackMtbDays659(1)).toBe(300);expect(heartAttackMtbDays659(1.4)).toBe(300);
 });
 test('an old person is struck during ordinary play, with one letter, and a colony of one is spared',()=>{
  const played=(count:number)=>{
   const w=deconstructionCamp(count);w.seed=11;const old=Math.floor(1.6*HUMAN_LIFE_EXPECTANCY*HUMAN_YEAR_TICKS);for(const p of w.pawns){
    p.age={biologicalTicks:old,chronologicalTicks:old};p.health=createMedicalRecord(w.tick);p.health.humanHealthScale=1;
    p.nativeHuman={revision:1,gender:'Male',biologicalCoreRemainder:0,startingName496:true,name:{first:p.name,nick:p.name,last:'',nickSet:true}};
   }
   return w;
  };
  // Mean 300 days: the seed whose private draw strikes at the next interval of
  // the person is looked for, the step itself is an ordinary one.
  const seedOf=(w:World,p:Pawn)=>{
   const key=stableStringHash(`HeartAttack${p.id}`),core=(w.tick+1)*10;
   for(let seed=1;seed<4000000;seed++){
    const stream=new VerseRand(hashCombineInt(hashCombineInt(seed,core),key));
    if(animalConditionMtbEvent256(300,60,animalClinicalRandom256(()=>Math.min(stream.value,1-2**-24))))return seed;
   }
   throw Error('no seed');
  };
  const strike=(w:World)=>{const p=w.pawns[0]!;while((w.tick+1+p.id)%6!==0)stepWorld(w);w.seed=seedOf(w,p);stepWorld(w);return w;};
  const alone=strike(played(1)),struck=strike(played(2));
  expect(struck.pawns[0]!.health!.animalAgeConditions!.cases.map(c=>c.kind)).toEqual(['HeartAttack']);
  expect(letters(struck).some(l=>l.title.includes('crise cardiaque')&&l.cls==='negative')).toBe(true);valid(struck);replays(struck,12);
  expect(alone.pawns[0]!.health?.animalAgeConditions).toBeUndefined();
 });
});

describe('bonded animals',()=>{
 const scene=()=>{
  const w=createWorld(42,32,32);delete w.wildlife;enableWildlife(w,1);const a=w.wildlife!.animals[0]!,p=w.pawns[0]!;
  adoptAsColonyAnimal(w,a);a.startingPet={...a.startingPet!,bondedPawnId:p.id,name:'Biscotte'};return {w,a,p};
 };
 const die=(w:World,p:Pawn)=>{injurePawn(w,p,'brain','crush',99000);};
 test('four griefs, each a quarter, with the times of the sad and the dazed wandering',()=>{
  expect([0,.25,.5,.75].map(bondGrief659)).toEqual(['sad','psychotic','berserk','manhunter']);
  expect(GRIEF_CORE_659).toEqual({sad:[40000,60000],psychotic:[70000,90000]});
  // One interval of thirty ticks, from an age that it completes.
  const ends=(grief659:'sad'|'psychotic',ageCore:number,value:number)=>{
   const c={revision:1 as const,ageCore:ageCore-30,grief659};let out=false;
   for(let at=1;at<=31&&c.ageCore<ageCore;at++)out=advanceAnimalConfusionState256(c,1,at,1,{value:()=>value} as never);
   if(c.ageCore!==ageCore)throw Error(`age ${c.ageCore}`);return out;
  };
  expect(ends('sad',39990,0)).toBe(false);expect(ends('sad',40020,0)).toBe(true);expect(ends('sad',59970,.999999)).toBe(false);expect(ends('sad',60000,.999999)).toBe(true);
  expect(ends('psychotic',69990,0)).toBe(false);expect(ends('psychotic',89970,.999999)).toBe(false);expect(ends('psychotic',90000,.999999)).toBe(true);
 });
 test('the animal loses its head at the death of its person, is saved with it, and loses it below 659',()=>{
  const seen=new Set<string>();let kept:World|undefined;
  for(let seed=1;seed<40&&seen.size<3;seed++){
   const {w,a,p}=scene();w.seed=seed;die(w,p);
   const grief=a.manhunter?'mad':a.confusion?.grief659;if(!grief)throw Error('no grief');
   seen.add(grief);valid(w);if(a.confusion)kept=w;
   expect(w.events.some(e=>e.core659?.def==='ThreatSmall'&&e.message.includes('Biscotte'))).toBe(true);
  }
  expect([...seen].sort()).toEqual(['mad','psychotic','sad']);
  replays(kept!,20);
  const raw=JSON.parse(serializeWorld(kept!));raw.schemaVersion=658;expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
  const old=deserializeWorld(asOldSchema(serializeWorld(kept!),658));
  expect(old.wildlife!.animals[0]!.confusion).toEqual({revision:1,ageCore:kept!.wildlife!.animals[0]!.confusion!.ageCore});
 });
});

describe('falls and fire',()=>{
 test('shrapnel: most of it straight behind and far, six to ten slag chunks at most',()=>{
  const random=new VerseRand(5),far=(cells:{x:number;z:number}[])=>Math.max(...cells.map(c=>Math.hypot(c.x,c.z)));
  const part=Array.from({length:2000},()=>shrapnelCell659({x:0,z:0},0,1,random)),rock=Array.from({length:2000},()=>shrapnelCell659({x:0,z:0},0,.2,random));
  expect(far(part)).toBeGreaterThan(20);expect(far(part)).toBeLessThanOrEqual(30);expect(far(rock)).toBeLessThanOrEqual(6);
  const w=deconstructionCamp(1,64),before=w.piles.length;throwShrapnel659(w,{x:32,z:32},'ship-part',77);
  const slag=w.piles.slice(before).filter(p=>p.item==='slag-steel-chunk');
  expect(slag.length).toBeGreaterThan(0);expect(slag.length).toBeLessThanOrEqual(SHRAPNEL_COUNTS_659.metal[1]);
  expect(w.filth?.items.filter(f=>f.kind==='building-rubble').length??0).toBeGreaterThan(50);valid(w);
 });
 test('wild animals run from sixty fires, not from fifty-nine',()=>{
  const scene=(count:number)=>{
   const w=createWorld(42,32,32);delete w.wildlife;enableWildlife(w,1);const a=w.wildlife!.animals[0]!;a.x=16;a.z=16;a.path=[];a.state='idle';delete a.motion;
   for(let i=0;i<w.tiles.length;i++)w.tiles[i]={terrain:'grass'};
   ensureFireState(w);let lit=0;
   for(let z=18;z<28&&lit<count;z++)for(let x=8;x<24&&lit<count;x++)if(startFire(w,{x,z},.6))lit++;
   for(let i=lit;i<count;i++)w.fires!.items.push({...structuredClone(w.fires!.items[0]!),id:w.nextId++,x:8+i%16,z:18+Math.floor(i/16)} as never);
   w.tick+=(3-(w.tick+a.id)%3)%3;animalsFleeFire659(w);return !!a.flee;
  };
  expect(scene(59)).toBe(false);expect(scene(60)).toBe(true);
 });
 test('a burning person makes for the water close by',()=>{
  const w=fireCamp(1),p=w.pawns[0]!;p.x=10;p.z=10;
  expect(waterGoal659(w,p)).toBeUndefined();
  for(let z=0;z<w.height;z++)for(let x=14;x<w.width;x++)w.tiles[z*w.width+x]={terrain:'water-shallow'};
  const goal=waterGoal659(w,p);expect(goal!.x).toBeGreaterThanOrEqual(14);expect(inWater659(w,p)).toBe(false);
  expect(attachPawnFire(w,p.id,.5)).toBe(true);
  until(w,()=>p.x>=14||!p.burning,200);expect(p.x).toBeGreaterThanOrEqual(13);valid(w);
  until(w,()=>!p.burning,200);valid(w);
 });
 test('burning air: at least three points, one check in seven',()=>{
  expect(airBurnDamage659(0,()=>.999)).toBe(3);expect(airBurnDamage659(1000,()=>0)).toBeGreaterThanOrEqual(3);
 });
});

describe('weapons and clothes',()=>{
 test('GetWeaponScore: a gun, then a fair blade; a raider with bare hands goes for the gun',()=>{
  const w=deconstructionCamp(2,32);enableRaids(w);const s=w.raids!;
  const group=createRaidGroup(w,{count:1,sites:raidEntries(w,s.rng,1)!,random:{rng:s.rng}})!,raider=w.pawns.find(p=>p.id===group.members[0])!;
  raider.x=16;raider.z=16;raider.path=[];
  for(const p of w.pawns)if(p!==raider){p.x=1;p.z=1+w.pawns.indexOf(p);}
  addMaterial(w,'weapon',1,{type:'ground',x:20,z:16},'revolver');const pile=w.piles.at(-1)!;
  expect(weaponScore659(w,undefined)).toBe(0);expect(weaponScore659(w,pile)).toBe(2);valid(w);
  until(w,()=>pile.owner.type==='equipment',400);
  expect(pile.owner).toEqual({type:'equipment',pawnId:raider.id});valid(w);replays(w,20);
 });
 test('an escaping prisoner takes a blade on the way, and may be saved with it',()=>{
  const {world:w,patientId}=recruitmentUiFixture(),p=w.pawns.find(p=>p.id===patientId)!;p.prisoner!.mode='maintain';adoptPrisonBreaks(w);
  addMaterial(w,'weapon',1,{type:'ground',x:11,z:11},'steel-knife');const pile=w.piles.at(-1)!;
  if(weaponScore659(w,pile)<1)throw Error(`score ${weaponScore659(w,pile)} for ${pile.item}`);
  expect(startPrisonBreak(w,p)).toBe(true);
  until(w,()=>pile.owner.type==='equipment',300);valid(w);
  const raw=JSON.parse(serializeWorld(w));raw.schemaVersion=658;expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
 });
 test('a secure prisoner with bare legs puts on the trousers of the cell, even forbidden',()=>{
  const {world:w,patientId}=recruitmentUiFixture(),p=w.pawns.find(p=>p.id===patientId)!;p.prisoner!.mode='maintain';
  addMaterial(w,'apparel',1,{type:'ground',x:11,z:11},'cloth-pants');const pile=w.piles.at(-1)!;pile.apparel!.forbidden=true;valid(w);
  until(w,()=>!!p.equipmentTask,60);expect(pile.apparel!.forbidden).toBeUndefined();valid(w);
  const raw=JSON.parse(serializeWorld(w));raw.schemaVersion=658;expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
  const old=deserializeWorld(asOldSchema(serializeWorld(w),658));expect(old.pawns.find(q=>q.id===p.id)!.equipmentTask).toBeUndefined();
  replays(w,5);until(w,()=>pile.owner.type==='apparel',400);valid(w);
 });
});

describe('ThinkNode_ConditionalNPCCanSelfTendNow',()=>{
 test('a wounded trader tends a wound after five seconds of peace; the task is refused below 659',()=>{
  const {world:w,traderId}=visitorTradeFixture(),p=w.pawns.find(q=>q.id===traderId)!;
  controlledInjury(w,p,'left-arm',4*HP_UNIT,'cut');
  stepWorld(w);expect(p.selfTend659,'too soon after the wound').toBeUndefined();
  until(w,()=>!!p.selfTend659,200);valid(w);
  const raw=JSON.parse(serializeWorld(w));raw.schemaVersion=658;expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
  expect(deserializeWorld(asOldSchema(serializeWorld(w),658)).pawns.find(q=>q.id===p.id)!.selfTend659).toBeUndefined();
  replays(w,10);until(w,()=>!!p.health!.injuries.find(i=>i.part==='left-arm')?.tended,400);valid(w);
 });
 test('strict shape',()=>{
  expect(validSelfTend659({progress:0,duration:5},659,0)).toBe(true);expect(validSelfTend659({progress:0,duration:5},658,0)).toBe(false);
  expect(validSelfTend659({progress:6,duration:5},659,0)).toBe(false);expect(validSelfTend659({progress:0,duration:0,restUntil:31},659,0)).toBe(false);
  expect(validSelfTend659({progress:0,duration:0,restUntil:30},659,0)).toBe(true);expect(validSelfTend659({progress:0,duration:5,extra:1},659,0)).toBe(false);
 });
});
