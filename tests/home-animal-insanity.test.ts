import {expect,test} from 'vitest';
import {createWorld,stepWorld} from '../src/sim/engine.ts';
import {enableWildlife} from '../src/sim/wildlife.ts';
import {constructFreshInitialWildAnimal256} from '../src/sim/initial-animal-constructor-256.ts';
import {adoptMiscIncidents} from '../src/sim/cassandra-misc.ts';
import {validMiscIncidents} from '../src/sim/cassandra-misc-save.ts';
import {enableCassandraRaids} from '../src/sim/cassandra-raids.ts';
import {adoptColonyEconomy} from '../src/sim/colony-economy.ts';
import {crashlandedProfile} from '../src/sim/game-profile.ts';
import {INITIAL_ANIMAL_FACTS_256} from '../src/sim/initial-animal-data-256.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {startAnimalManhunter} from '../src/sim/animal-manhunter.ts';
import {isLetter352} from '../src/sim/letters-352.ts';
import {advanceRaids} from '../src/sim/raids.ts';
import {eligibleHomeAnimalInsanityMass,homeAnimalInsanityMassPoints,prepareHomeAnimalInsanityMass,resolveHomeAnimalInsanityMass} from '../src/sim/home-animal-insanity.ts';
import {TICKS_PER_DAY,type World} from '../src/sim/types.ts';
import {setDeclaredSubsystemTick297} from './scenarios/initial-core-clock-v492.ts';

/** Small authored arena; each animal is born through the native constructor.
 * No user save or imported incident/mental-state fixture is involved. */
function arena(){const w=createWorld(82391,32,32);enableWildlife(w,0);return w;}
function spawn(w:World,def:'Hare'|'Muffalo'='Hare'){
 const index=w.wildlife!.animals.length,x=3+index%20,z=3+Math.floor(index/20);
 const made=constructFreshInitialWildAnimal256({fact:INITIAL_ANIMAL_FACTS_256[def],id:w.nextId,cell:{x,z},tick:w.tick,random:new WorldGenerationRandom(w.nextId+81733)});
 if(made.status!=='ready')throw Error('Authored animal birth refused: '+made.reason);
 w.nextId++;w.wildlife!.animals.push(made.animal);w.tiles[z*w.width+x]={terrain:'grass'};return made.animal;
}
const herd=(w:World,n=3,def:'Hare'|'Muffalo'='Hare')=>Array.from({length:n},()=>spawn(w,def));
const lastLetter=(w:World)=>w.letters352?.archive.filter(isLetter352).at(-1);

test('requires three same-kind physical visible unfactioned animals, without spending a draw or mutating the world',()=>{
 const w=arena(),animals=herd(w,2);herd(w,2,'Muffalo');
 const before=serializeWorld(w);let draws=0;
 expect(eligibleHomeAnimalInsanityMass(w,500)).toBe(false);
 expect(prepareHomeAnimalInsanityMass(w,500,()=>{draws++;return .5;})).toBeNull();
 expect(draws).toBe(0);expect(serializeWorld(w)).toBe(before);
 const third=spawn(w);expect(eligibleHomeAnimalInsanityMass(w,33)).toBe(true);
 expect(eligibleHomeAnimalInsanityMass(w,32.99)).toBe(false);
 w.tiles[Math.round(third.z)*w.width+Math.round(third.x)]!.fogged=true;
 expect(eligibleHomeAnimalInsanityMass(w,500)).toBe(false);
 delete w.tiles[Math.round(third.z)*w.width+Math.round(third.x)]!.fogged;
 third.state='downed';expect(eligibleHomeAnimalInsanityMass(w,500)).toBe(false);
 third.state='idle';third.shipCryptosleepHeldAt277=w.tick;
 expect(eligibleHomeAnimalInsanityMass(w,500)).toBe(false);
 delete third.shipCryptosleepHeldAt277;
 third.traderCarrier390={group:1,parking:{x:third.x,z:third.z}};
 expect(eligibleHomeAnimalInsanityMass(w,500)).toBe(false);
 delete third.traderCarrier390;
 expect(startAnimalManhunter(w,animals[0]!)).toBe(true);
 expect(eligibleHomeAnimalInsanityMass(w,500)).toBe(false);
});

test('uses one uniform kind choice in Core definition order and the full descending shuffle before the point budget',()=>{
 const w=arena(),hares=herd(w,4),muffalos=herd(w,3,'Muffalo'),before=serializeWorld(w);let draws=0;
 // Muffalo precedes Hare in the observed Core PawnKindDef database. Zero
 // shuffle draws rotate the first original to the end of the shuffled list.
 const plan=prepareHomeAnimalInsanityMass(w,250,()=>{draws++;return 0;});
 expect(plan?.species).toBe('muffalo');expect(plan?.animals.map(a=>a.id)).toEqual([muffalos[1]!.id,muffalos[2]!.id]);
 expect(draws).toBe(3);expect(serializeWorld(w)).toBe(before);
 const second=prepareHomeAnimalInsanityMass(w,100,()=>.999999);
 expect(second?.species).toBe('hare');expect(second?.animals).toEqual(hares.slice(0,3));
 expect(homeAnimalInsanityMassPoints(250)).toBe(250);
 expect(homeAnimalInsanityMassPoints(251)).toBe(250.5);
 expect(homeAnimalInsanityMassPoints(750)).toBe(500);
 expect(prepareHomeAnimalInsanityMass(w,Number.NaN,()=>{throw Error('must not draw');})).toBeNull();
});

test('starts ordinary rage on the same living originals, wakes sleep and interrupts retaliation with truthful major targets',()=>{
 const w=arena(),animals=herd(w),ids=animals.map(a=>a.id),nextId=w.nextId,rng=w.rng,wildlifeRng=w.wildlife!.rng;
 animals[0]!.state='sleeping';animals[0]!.sleepUntilCore=w.tick*10+1000;
 animals[1]!.retaliation={targetId:w.pawns[0]!.id,untilCore:w.tick*10+1000};
 expect(resolveHomeAnimalInsanityMass(w,100,()=>.999999)).toBe(true);
 expect(w.nextId).toBe(nextId);expect(w.rng).toBe(rng);expect(w.wildlife!.rng).toBe(wildlifeRng);
 expect(w.wildlife!.animals).toEqual(animals);
 for(const a of animals){
  expect(w.wildlife!.animals.find(original=>original.id===a.id)).toBe(a);
  expect(a.manhunter).toMatchObject({startedAtCore:w.tick*10,zeroRestTicks:0});
  expect(a.manhunter!.permanent261).toBeUndefined();expect(a.health?.scaria261).toBeUndefined();
  expect(a.sleepUntilCore).toBeUndefined();expect(a.retaliation).toBeUndefined();expect(a.state).not.toBe('sleeping');
 }
 expect(lastLetter(w)).toMatchObject({cls:'threat-big',targets:ids.map(id=>({kind:'actor',id}))});
 expect(w.events.at(-1)?.message).toContain('3 animaux sauvages');
 expect(resolveHomeAnimalInsanityMass(w,100,()=>{throw Error('already enraged: no new draw');})).toBe(false);
 expect(validateWorld(w)).toEqual([]);
 const raw=serializeWorld(w),resumed=deserializeWorld(raw);
 expect(serializeWorld(resumed)).toBe(raw);
 for(let i=0;i<8;i++){stepWorld(w);stepWorld(resumed);}
 expect(resumed).toEqual(w);expect(validateWorld(resumed)).toEqual([]);
});

test('three eligible originals may produce one actual enraged animal and a minor letter when the budget is one kind cost',()=>{
 const w=arena(),animals=herd(w),ids=animals.map(a=>a.id);
 expect(resolveHomeAnimalInsanityMass(w,33,()=>.999999)).toBe(true);
 expect(animals.filter(a=>a.manhunter).map(a=>a.id)).toEqual([ids[0]]);
 expect(lastLetter(w)).toMatchObject({cls:'threat-small',targets:[{kind:'actor',id:ids[0]}]});
 expect(w.events.at(-1)?.message).toContain('Un lièvre sauvage');
 expect(validateWorld(w)).toEqual([]);
});

test('the real storyteller slot can fire both animal threats and enforces the mass incident refire delay',()=>{
 function opportunity(seed:number,last?:'just-fired'|'one-day-ago'){
  const w=arena();w.gameProfile=crashlandedProfile();
  setDeclaredSubsystemTick297(w,20*TICKS_PER_DAY);
  enableCassandraRaids(w,true);
  setDeclaredSubsystemTick297(w,w.raids!.nextCheck!);
  adoptMiscIncidents(w);adoptColonyEconomy(w);herd(w);
  w.raids!.rng=seed;
  if(last)w.miscIncidents!.lastMassAnimalInsanityCore452=w.tick*10-(last==='one-day-ago'?60000:0);
  advanceRaids(w);
  return w;
 }
 const seedStream=new WorldGenerationRandom(9332);
 let pack=false,massSeed:number|undefined;
 for(let i=0;i<80&&(!pack||massSeed===undefined);i++){
  const seed=(seedStream.integerValue()>>>0)||1,w=opportunity(seed),recent=w.miscIncidents!.recent341?.[0];
  if(recent==='manhunter-pack')pack=w.wildlife!.animals.some(a=>a.manhunter?.permanent261&&a.health?.scaria261);
  if(recent==='mass-animal-insanity'){
   expect(w.miscIncidents!.lastMassAnimalInsanityCore452).toBe(w.tick*10);
   expect(w.wildlife!.animals.some(a=>a.manhunter&&!a.manhunter.permanent261&&!a.health?.scaria261)).toBe(true);
   expect(validMiscIncidents(w.miscIncidents,w.schemaVersion,w)).toBe(true);
   expect(validMiscIncidents(w.miscIncidents,451,w)).toBe(false);
   massSeed=seed;
  }
 }
 expect(pack).toBe(true);expect(massSeed).toBeDefined();
 const early=opportunity(massSeed!,'just-fired'),due=opportunity(massSeed!,'one-day-ago');
 expect(early.miscIncidents!.recent341?.[0]).not.toBe('mass-animal-insanity');
 expect(due.miscIncidents!.recent341?.[0]).toBe('mass-animal-insanity');
});

test('a species with fewer than three usable originals never replaces its missing members with newborns',()=>{
 const w=arena(),animals=herd(w),nextId=w.nextId;
 animals[1]!.state='dead';animals[2]!.state='downed';
 const before=structuredClone(w);
 expect(resolveHomeAnimalInsanityMass(w,2000,()=>{throw Error('no selectable kind');})).toBe(false);
 expect(w).toEqual(before);expect(w.nextId).toBe(nextId);expect(w.letters352).toBeUndefined();
});
