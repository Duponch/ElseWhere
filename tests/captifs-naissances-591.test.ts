import {expect,test} from 'vitest';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {appendPileEntries} from '../src/sim/pile-identity-directory.ts';
import {captiveIgnoresForbidden591} from '../src/sim/captive-food-591.ts';
import {prepareFunctionalAncientHuman256,type FunctionalAncientContents256} from '../src/sim/functional-ancient-population-256.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {createMedicalRecord,medicalStatus} from '../src/sim/injury-state.ts';
import {installArtificialPart} from '../src/sim/artificial-parts.ts';
import {validateMedicalRecord} from '../src/sim/injury-validation.ts';
import {validatePawnHealthRecord} from '../src/sim/health-save.ts';
import {HUMAN_YEAR_TICKS} from '../src/sim/human-age.ts';
import {applyCoreKindAge591} from '../src/sim/core-kind-age-591.ts';
import {startingPawn} from '../src/sim/starting-pawns.ts';
import {refreshStock} from '../src/sim/materials.ts';
import {freshRot} from '../src/sim/food-preservation.ts';
import {recruitmentUiFixture} from './scenarios/prison-camp.ts';
import {medicalCamp} from './scenarios/health.ts';
import type {AncientCasket256} from '../src/sim/ancient-casket-state-256.ts';
import {SCHEMA_VERSION,type MaterialPile,type Pawn,type World} from '../src/sim/types.ts';

// The rules play at the current schema; OLD is the last schema before 591.
const V:number=SCHEMA_VERSION,OLD=590;
const setVersion=(w:World,v:number)=>{(w as {schemaVersion:number}).schemaVersion=v;};
const roundTrip=(w:World):World=>{const text=serializeWorld(w),copy=deserializeWorld(text);expect(serializeWorld(copy)).toBe(text);return copy;};

// --- Captives' food ----------------------------------------------------------

/** A hungry prisoner in its cell (prepared checkpoint), the warden off duty,
 * and every food Thing of the map forbidden, a simple meal in the cell. */
function hungryPrisoner(version:number):{w:World;id:number;actor:number;meal:number} {
 const {world:w,patientId,actorId}=recruitmentUiFixture();setVersion(w,version);
 const p=w.pawns.find(q=>q.id===patientId)!;
 p.hunger=8;p.rest=100;p.state='idle';
 for(const pile of w.piles)if(pile.kind==='food')pile.forbidden=true;
 const meal:MaterialPile={id:w.nextId++,item:'simple-meal',kind:'food',quantity:1,owner:{type:'ground',x:11,z:11},forbidden:true,...freshRot('simple-meal',w.tick)};
 appendPileEntries(w.piles,meal);refreshStock(w);
 return {w,id:p.id,actor:actorId,meal:meal.id};
}

test('a prisoner eats a forbidden meal in its cell, across a save (schema 591); at 590 it does not',()=>{
 let {w,id,meal}=hungryPrisoner(V);
 expect(validateWorld(w)).toEqual([]);
 let admitted=false;
 for(let i=0;i<900&&w.piles.some(p=>p.id===meal);i++){
  stepWorld(w);
  const p=w.pawns.find(q=>q.id===id)!;
  if(!admitted&&p.need?.kind==='eat'){admitted=true;expect(p.need.sourcePileId).toBe(meal);w=roundTrip(w);}
 }
 expect(admitted).toBe(true);
 expect(w.piles.some(p=>p.id===meal)).toBe(false);
 expect(w.pawns.find(q=>q.id===id)!.hunger).toBeGreaterThan(8);
 expect(validateWorld(w)).toEqual([]);
 ({w,id,meal}=hungryPrisoner(OLD));
 for(let i=0;i<300;i++)stepWorld(w);
 expect(w.pawns.find(q=>q.id===id)!.need?.kind).not.toBe('eat');
 expect(w.piles.find(p=>p.id===meal)!.quantity).toBe(1);
});

test('colonists keep the forbidden marks; prisoners, wild people and guests ignore them from 591 only',()=>{
 const {w,id,actor}=hungryPrisoner(V);
 const prisoner=w.pawns.find(q=>q.id===id)!,colonist=w.pawns.find(q=>q.id===actor)!;
 expect(captiveIgnoresForbidden591(w,prisoner)).toBe(true);
 expect(captiveIgnoresForbidden591(w,colonist)).toBe(false);
 expect(captiveIgnoresForbidden591({schemaVersion:OLD},prisoner)).toBe(false);
 expect(captiveIgnoresForbidden591(w,{...colonist,wildMan470:{revision:1}} as unknown as Pawn)).toBe(true);
 // The hungry colonist next to the forbidden meal does not take it.
 colonist.hunger=8;colonist.x=12;colonist.z=10;
 for(let i=0;i<120;i++){stepWorld(w);const n=w.pawns.find(q=>q.id===actor)!.need;if(n?.kind==='eat')expect(w.piles.find(p=>p.id===n.sourcePileId)?.forbidden).not.toBe(true);}
});

// --- Casket occupants ---------------------------------------------------------

const born=(contents:FunctionalAncientContents256,seed:number,version=V)=>{
 const random=new WorldGenerationRandom(seed);
 const made=prepareFunctionalAncientHuman256({id:20,nextId:21,cell:{x:40,z:40},tick:3000,contents,random,version});
 return {...made,random};
};
const helmet=(item:string)=>item.endsWith('-helmet')||item.endsWith('-hat')||item.includes('helmet');

test('the map stream of a casket human is unmoved by its Core birth (591 against 590)',()=>{
 for(const contents of ['ancient-friendly','ancient-incapped','ancient-half-eaten','ancient-hostile','slave'] as const)for(let seed=1;seed<=40;seed++){
  const now=born(contents,seed*7919),old=born(contents,seed*7919,OLD);
  expect(now.random.state).toEqual(old.random.state);
  // Same loot in the pockets, same fate.
  const loot=(items:typeof now.items)=>items.filter(i=>['gold','plasteel','component','advanced-component'].includes(i.item)).map(i=>[i.item,i.quantity]);
  expect(loot(now.items)).toEqual(loot(old.items));
  expect(now.pawn.state==='dead').toBe(old.pawn.state==='dead');
 }
});

test('AncientSoldier gear, hediffs and age follow Core (schema 591)',()=>{
 let implants=0,addicted=0,combat=0,armed=0,coded=0,spacer=0,cryo=0,dosed=0;const n=400;
 for(let seed=1;seed<=n;seed++){
  const {pawn:p,items,nextId}=born(seed%2?'ancient-friendly':'ancient-hostile',seed*104729);
  expect(validatePawnHealthRecord(p,{schemaVersion:V,tick:3000,width:250,height:250})).toEqual([]);
  expect(new Set([p.id,...items.map(i=>i.id)]).size).toBe(1+items.length);
  expect(nextId).toBe(Math.max(...items.map(i=>i.id))+1);
  const worn=items.filter(i=>i.owner.type==='apparel'),weapon=items.find(i=>i.owner.type==='equipment');
  expect(worn.some(i=>helmet(i.item))).toBe(false);
  expect(worn.every(i=>i.apparel!.hitPoints>0)).toBe(true);
  if(worn.some(i=>i.item==='marine-armor'||i.item==='recon-armor'))spacer++;
  if(weapon){armed++;expect(['revolver','autopistol','machine-pistol','incendiary-launcher','emp-launcher','bolt-action-rifle','pump-shotgun','chain-shotgun','heavy-smg','lmg','assault-rifle']).toContain(weapon.item);if(weapon.weapon!.biocode495)coded++;}
  if(p.health?.artificialParts?.length)implants++;
  if(Object.keys(p.health?.drugs395?.addictions??{}).length||p.health?.alcohol?.addiction)addicted++;
  if(items.some(i=>i.owner.type==='inventory'&&(i.item==='go-juice'||i.item==='yayo')))combat++;
  if(items.some(i=>i.owner.type==='inventory'&&i.kind==='drug'&&i.item!=='go-juice'&&i.item!=='yayo'||i.owner.type==='inventory'&&i.kind==='beer'))dosed++;
  expect(p.age!.chronologicalTicks).toBeGreaterThanOrEqual(p.age!.biologicalTicks);
  if(p.age!.chronologicalTicks-p.age!.biologicalTicks>=HUMAN_YEAR_TICKS)cryo++;
 }
 expect(armed).toBeGreaterThan(n*.9);
 expect(coded/armed).toBeGreaterThan(.13);expect(coded/armed).toBeLessThan(.27);
 expect(implants/n).toBeGreaterThan(.25);expect(implants/n).toBeLessThan(.45);
 expect(addicted/n).toBeGreaterThan(.03);expect(addicted/n).toBeLessThan(.14);
 expect(dosed).toBeGreaterThan(0);
 expect(combat/n).toBeGreaterThan(.4);expect(combat/n).toBeLessThan(.6);
 expect(spacer).toBeGreaterThan(0);
 expect(cryo/n).toBeGreaterThan(.95);
});

test('the incapped, the half-eaten and the slaves are downed or dead on the real body; a 590 birth is unchanged',()=>{
 let dead=0;
 for(let seed=1;seed<=120;seed++){
  for(const contents of ['ancient-incapped','ancient-half-eaten','slave'] as const){
   // From 594 the half-eaten takes Core's bites instead (naissances-passages-594).
   const version=contents==='ancient-half-eaten'?Math.min(V,593):V;
   const {pawn:p,items}=born(contents,seed*15485863,version);
   expect(validatePawnHealthRecord(p,{schemaVersion:V,tick:3000,width:250,height:250})).toEqual([]);
   const status=medicalStatus(p.health!);
   expect(p.state).toBe(status==='dead'?'dead':'downed');
   if(contents==='slave'){
    expect(items.some(i=>i.owner.type==='equipment')).toBe(false);
    expect(items.filter(i=>i.owner.type==='apparel').every(i=>!helmet(i.item))).toBe(true);
    if(status==='dead')dead++;
   }else expect(status).toBe('downed');
  }
 }
 expect(dead).toBeGreaterThan(40);expect(dead).toBeLessThan(80);
 // Below 591: the historical cloth shirt and profile weapon.
 const old=born('ancient-friendly',99,OLD);
 expect(old.items.filter(i=>i.owner.type==='apparel').map(i=>i.item)).toEqual(['cloth-shirt']);
 expect(['plasteel-knife','revolver','bolt-action-rifle']).toContain(old.items.find(i=>i.owner.type==='equipment')!.item);
});

test('Core kind ages: bounds drawn again, cryptosleep years by commonality, a 590 birth unchanged',()=>{
 const old=(age:number)=>{const p=startingPawn(5,'Ancien',1,1,0,55,1234,0,256);p.age={biologicalTicks:age*HUMAN_YEAR_TICKS,chronologicalTicks:age*HUMAN_YEAR_TICKS};return p;};
 // Mercenary_Elite: at most 45 years; Town_Councilman: at least 30.
 for(let seed=1;seed<=60;seed++){
  const elite=old(70);applyCoreKindAge591({schemaVersion:V,tick:0},elite,seed,'Mercenary_Elite');
  expect(elite.age!.biologicalTicks/HUMAN_YEAR_TICKS).toBeLessThanOrEqual(45);
  const councilman=old(20);applyCoreKindAge591({schemaVersion:V,tick:0},councilman,seed,'Town_Councilman');
  expect(councilman.age!.biologicalTicks/HUMAN_YEAR_TICKS).toBeGreaterThanOrEqual(30);
  const unchanged=old(40);applyCoreKindAge591({schemaVersion:OLD,tick:0},unchanged,seed,'Mercenary_Elite');
  expect(unchanged.age).toEqual({biologicalTicks:40*HUMAN_YEAR_TICKS,chronologicalTicks:40*HUMAN_YEAR_TICKS});
  const tribal=old(40);applyCoreKindAge591({schemaVersion:V,tick:0},tribal,seed,'Tribal_Warrior');
  expect(tribal.age).toEqual({biologicalTicks:40*HUMAN_YEAR_TICKS,chronologicalTicks:40*HUMAN_YEAR_TICKS});
 }
 // SpaceRefugee always slept; Pirate in 5 % of births.
 let slept=0;
 for(let seed=1;seed<=2000;seed++){const p=old(30);applyCoreKindAge591({schemaVersion:V,tick:0},p,seed,'Pirate');if(p.age!.chronologicalTicks>p.age!.biologicalTicks)slept++;}
 expect(slept/2000).toBeGreaterThan(.03);expect(slept/2000).toBeLessThan(.065);
});

test('a casket soldier born at 591 is saved, opened and released with its gear and doses',()=>{
 let w=medicalCamp(1);
 if(w.schemaVersion!==V)setVersion(w,V);
 const opener=w.pawns[0]!;w.structures=[];w.jobs=[];w.piles=[];w.packed=[];delete w.fires;
 Object.assign(opener,{x:11,z:10,state:'idle',path:[],moveCooldown:0,planCooldown:0});delete opener.motion;
 const casketId=w.nextId++;
 // A seed whose soldier wears Core apparel, holds a gun and has doses.
 let made:ReturnType<typeof prepareFunctionalAncientHuman256>|undefined;
 for(let seed=1;seed<4000&&!made;seed++){
  const m=prepareFunctionalAncientHuman256({id:w.nextId,nextId:w.nextId+1,cell:{x:10,z:10},tick:w.tick,contents:'ancient-friendly',random:new WorldGenerationRandom(seed*31337),version:V});
  if(m.items.some(i=>i.owner.type==='equipment')&&m.items.some(i=>i.owner.type==='inventory'&&(i.item==='go-juice'||i.item==='yayo')))made=m;
 }
 if(!made)throw Error('No prepared soldier with gun and combat drugs');
 const p=made.pawn;p.path=[];p.moveCooldown=0;delete p.motion;
 const c:AncientCasket256={id:casketId,kind:'ancient-cryptosleep-casket',x:10,z:10,orientation:0,footprint:'standard',factionId:null,casket:{revision:1,heldAt:w.tick,groupId:-1,contentsKnown:true,humans:[p],animals:[],items:made.items}};
 w.nextId=made.nextId;w.structures.push(c);refreshStock(w);
 expect(validateWorld(w)).toEqual([]);
 w=roundTrip(w);
 const result=applyCommand(w,{type:'order-open-casket',pawnId:opener.id,casketId});
 expect(result.ok).toBe(true);
 for(let i=0;i<900&&!w.pawns.some(q=>q.id===p.id);i++){stepWorld(w);if(i===200)w=roundTrip(w);}
 const released=w.pawns.find(q=>q.id===p.id)!;
 expect(released).toBeDefined();
 const ids=new Set(made.items.map(i=>i.id));
 expect(w.piles.filter(i=>ids.has(i.id)&&'pawnId'in i.owner&&i.owner.pawnId===p.id).length).toBe(made.items.length);
 expect(validateWorld(w)).toEqual([]);
 roundTrip(w);
});

test('a bionic arm on a shoulder is a valid record from 591 (it made the save refused before)',()=>{
 const r=createMedicalRecord(100);
 expect(installArtificialPart(r,'left-shoulder','bionic-arm',V)).toBe(true);
 expect(r.missing.map(m=>m.part)).toEqual(['left-clavicle','left-arm']);
 expect(validateMedicalRecord(r,true,true,true,true,false,false,true,true,true,true,true,V,true)).toBeNull();
 expect(validateMedicalRecord(r,true,true,true,true,false,false,true,true,true,true,true,OLD,true)).not.toBeNull();
 // A colonist fitted with it is saved and loaded.
 let w=medicalCamp(1);if(w.schemaVersion!==V)setVersion(w,V);
 const p=w.pawns[0]!;p.health=createMedicalRecord(w.tick);installArtificialPart(p.health,'right-shoulder','bionic-arm',V);
 expect(validateWorld(w)).toEqual([]);
 w=roundTrip(w);
 expect(w.pawns[0]!.health!.artificialParts).toEqual([{part:'right-shoulder',kind:'bionic-arm',installedAt:w.pawns[0]!.health!.tick}]);
});
