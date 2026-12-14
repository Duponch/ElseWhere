import {expect,test} from 'vitest';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {appendPileEntries} from '../src/sim/pile-identity-directory.ts';
import {offeredBornBackground} from '../src/sim/background-generation.ts';
import {prepareFunctionalAncientHuman256,type FunctionalAncientContents256} from '../src/sim/functional-ancient-population-256.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {medicalStatus} from '../src/sim/injury-state.ts';
import {validatePawnHealthRecord} from '../src/sim/health-save.ts';
import {captiveIgnoresForbidden591} from '../src/sim/captive-food-591.ts';
import {enableVisitors,advanceVisitors} from '../src/sim/visitors.ts';
import {INTRO_VISITOR_TICK} from '../src/sim/visitor-state.ts';
import {refreshStock} from '../src/sim/materials.ts';
import {freshRot} from '../src/sim/food-preservation.ts';
import {startingPawn} from '../src/sim/starting-pawns.ts';
import {HUMAN_YEAR_TICKS as YEAR} from '../src/sim/human-age.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {SCHEMA_594} from '../src/sim/schema-594.ts';
import {SCHEMA_VERSION,type MaterialPile,type World} from '../src/sim/types.ts';

const V=SCHEMA_594,OLD=SCHEMA_594-1;
const setVersion=(w:World,v:number)=>{(w as {schemaVersion:number}).schemaVersion=v;};
const roundTrip=(w:World):World=>{const text=serializeWorld(w),copy=deserializeWorld(text);expect(serializeWorld(copy)).toBe(text);return copy;};

test('an offered person takes the age rules of its Core kind (schema 594); 593 keeps the generic age',()=>{
 const w=deconstructionCamp(1,32);
 let refugeesAsleep=0,villagersAsleep=0;
 for(let id=1;id<=400;id++){
  const at=(version:number,kind:string)=>offeredBornBackground({schemaVersion:version,worldFactions:w.worldFactions,tick:3000},0x210a511,id,{kind,faction:'random'});
  const refugee=at(V,'SpaceRefugee'),oldRefugee=at(OLD,'SpaceRefugee');
  // The biological age and the backstories do not move; only the
  // chronological age gains the cryptosleep years.
  expect(refugee.age.biologicalTicks).toBe(oldRefugee.age.biologicalTicks);
  expect(refugee.background).toEqual(oldRefugee.background);
  expect(oldRefugee.age.chronologicalTicks).toBe(oldRefugee.age.biologicalTicks);
  if(refugee.age.chronologicalTicks>=refugee.age.biologicalTicks+YEAR)refugeesAsleep++;
  const villager=at(V,'Villager'),oldVillager=at(OLD,'Villager');
  expect(villager.age.biologicalTicks).toBe(oldVillager.age.biologicalTicks);
  expect(villager.background).toEqual(oldVillager.background);
  if(villager.age.chronologicalTicks>villager.age.biologicalTicks)villagersAsleep++;
 }
 // SpaceRefugee: backstoryCryptosleepCommonality 1 (0 to 99 years at 70 %,
 // so about 0.7 % draw no year at all). Villager: 0.05.
 expect(refugeesAsleep).toBeGreaterThan(390);
 expect(villagersAsleep).toBeGreaterThan(5);
 expect(villagersAsleep).toBeLessThan(45);
});

const born=(contents:FunctionalAncientContents256,seed:number,version=V)=>{
 const random=new WorldGenerationRandom(seed);
 const made=prepareFunctionalAncientHuman256({id:20,nextId:21,cell:{x:40,z:40},tick:3000,contents,random,version});
 return {...made,random};
};

test('the half-eaten ancient takes Core bites and is not forced down (schema 594); the map stream does not move',()=>{
 let standing=0,downed=0,worn=0,bitten=0;
 for(let seed=1;seed<=160;seed++){
  const now=born('ancient-half-eaten',seed*15485863),old=born('ancient-half-eaten',seed*15485863,OLD);
  expect(now.random.state).toEqual(old.random.state);
  const loot=(items:typeof now.items)=>items.filter(i=>['gold','plasteel','component','advanced-component'].includes(i.item)).map(i=>[i.item,i.quantity]);
  expect(loot(now.items)).toEqual(loot(old.items));
  const p=now.pawn,h=p.health!;
  expect(validatePawnHealthRecord(p,{schemaVersion:V,tick:3000,width:250,height:250})).toEqual([]);
  // Bites (a bitten bone cracks; a bite the armor halves turns blunt, a
  // contusion), never the bruise profile of DamageUntilDowned.
  // A bite the armor stops leaves nothing.
  if(h.injuries.some(i=>i.kind==='bite'))bitten++;
  expect(h.injuries.every(i=>i.kind==='bite'||i.kind==='crack'||i.kind==='bruise')).toBe(true);
  const status=medicalStatus(h);
  if(status==='mobile')expect(['dead','downed']).not.toContain(p.state);else expect(p.state).toBe(status);
  if(status==='mobile')standing++;else if(status==='downed')downed++;
  if(now.items.some(i=>i.owner.type==='apparel'&&i.apparel&&i.apparel.hitPoints<(old.items.find(o=>o.id===i.id)?.apparel?.hitPoints??0)))worn++;
  // Below 594: the contusions that always downed.
  expect(medicalStatus(old.pawn.health!)).toBe('downed');
  expect(old.pawn.health!.injuries.every(i=>i.kind==='bruise')).toBe(true);
 }
 expect(bitten).toBeGreaterThan(140);
 expect(standing).toBeGreaterThan(20);
 expect(downed).toBeGreaterThan(0);
 expect(worn).toBeGreaterThan(10);
});

test('visitors and people in a mental state ignore forbidden marks from 594 only',()=>{
 const visitor=startingPawn(5,'Visiteur',0,0,0,55,1,0,V);visitor.visitor={} as never;
 const upset=startingPawn(6,'Colon',0,0,0,55,1,0,V);upset.mental={crisis:{kind:'sad-wander'}} as never;
 const colonist=startingPawn(7,'Colon',0,0,0,55,1,0,V);
 expect(captiveIgnoresForbidden591({schemaVersion:V},visitor)).toBe(true);
 expect(captiveIgnoresForbidden591({schemaVersion:V},upset)).toBe(true);
 expect(captiveIgnoresForbidden591({schemaVersion:V},colonist)).toBe(false);
 expect(captiveIgnoresForbidden591({schemaVersion:OLD},visitor)).toBe(false);
 expect(captiveIgnoresForbidden591({schemaVersion:OLD},upset)).toBe(false);
});

/** An intro visit with one hungry visitor whose own food is gone (declared
 * preparation), and a forbidden meal of the colony near it. */
function hungryVisit(version:number):{w:World;visitorId:number;meal:number} {
 const w=deconstructionCamp(2,32);
 setVersion(w,version);
 enableVisitors(w,true);w.tick=INTRO_VISITOR_TICK;
 if(w.corePathBudget297)w.corePathBudget297.tick=w.tick;
 if(w.deterioration)w.deterioration.lastTick=w.tick;
 advanceVisitors(w);
 // Walk the visit in until it stays.
 for(let i=0;i<3000&&!w.pawns.some(p=>p.visitor&&w.visitors?.groups.some(g=>g.phase==='staying'));i++)stepWorld(w);
 const v=w.pawns.find(p=>p.visitor&&p.state!=='dead'&&p.state!=='downed');
 if(!v?.visitor)throw Error('No staying visitor in the fixture');
 const own=new Set(v.visitor.personalFoodIds);
 w.piles=w.piles.filter(i=>!own.has(i.id));v.visitor.personalFoodIds=[];
 v.hunger=10;v.needCooldown=0;v.need=null;
 for(const pile of w.piles)if(pile.kind==='food')pile.forbidden=true;
 const cell={x:v.x+1<w.width-1?v.x+1:v.x-1,z:v.z};
 const meal:MaterialPile={id:w.nextId++,item:'simple-meal',kind:'food',quantity:1,owner:{type:'ground',...cell},forbidden:true,...freshRot('simple-meal',w.tick)};
 appendPileEntries(w.piles,meal);refreshStock(w);
 return {w,visitorId:v.id,meal:meal.id};
}

test('a hungry visitor without food of its own eats a forbidden colony meal, across a save (594); at 593 it does not',()=>{
 // The 594 rule holds from 594 on: played at the current schema, which validateWorld accepts.
 let {w,visitorId,meal}=hungryVisit(SCHEMA_VERSION);
 expect(validateWorld(w)).toEqual([]);
 let saved=false,eaten=false;
 for(let i=0;i<1500&&!eaten;i++){
  stepWorld(w);
  const v=w.pawns.find(p=>p.id===visitorId)!;
  if(!saved&&v.need?.kind==='eat'){w=roundTrip(w);saved=true;}
  // Carried, then consumed: the meal is gone from the world.
  eaten=!w.piles.some(p=>p.id===meal);
 }
 expect(saved).toBe(true);
 expect(eaten).toBe(true);
 expect(w.pawns.find(p=>p.id===visitorId)!.hunger).toBeGreaterThan(10);
 expect(validateWorld(w)).toEqual([]);
 roundTrip(w);

 const before=hungryVisit(OLD);
 for(let i=0;i<600;i++)stepWorld(before.w);
 expect(before.w.piles.some(p=>p.id===before.meal&&p.owner.type==='ground')).toBe(true);
},600_000);
