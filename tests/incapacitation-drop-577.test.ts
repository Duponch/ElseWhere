import { expect,test } from 'vitest';
import { injurePawn } from '../src/sim/health.ts';
import { advanceHumanCorpses } from '../src/sim/human-corpses.ts';
import { addMaterial } from '../src/sim/materials.ts';
import { materialAllowedForPlayer256 } from '../src/sim/material-permission-256.ts';
import { deserializeWorld,serializeWorld,validateWorld } from '../src/sim/serialization.ts';
import type { MaterialPile,Pawn,World } from '../src/sim/types.ts';
import { deconstructionCamp,fixtureBuilding } from './scenarios/deconstruction.ts';
import { advanceVisitors,enableVisitors } from '../src/sim/visitors.ts';
import { noteHarm574 } from '../src/sim/raider-gear-574.ts';
import { stepWorld } from '../src/sim/engine.ts';
import { INTRO_VISITOR_TICK } from '../src/sim/visitor-state.ts';
import { medicalCamp } from './scenarios/health.ts';

/** Core Pawn.DropAndForbidEverything: at MakeDowned outside a bed and at Kill,
 * the inventory is dropped near the person, forbidden outside the home area. */
function carrying(world:World,pawn:Pawn):MaterialPile[] {
  const first=world.nextId;
  addMaterial(world,'food',3,{type:'inventory',pawnId:pawn.id},'simple-meal');
  addMaterial(world,'medicine',2,{type:'inventory',pawnId:pawn.id},'herbal-medicine');
  return world.piles.filter(p=>p.id>=first&&p.owner.type==='inventory'&&p.owner.pawnId===pawn.id);
}
const down=(world:World,pawn:Pawn,severity=30000)=>{injurePawn(world,pawn,'left-leg','bruise',severity);injurePawn(world,pawn,'right-leg','bruise',severity);expect(pawn.state).toBe('downed');};
const near=(pile:MaterialPile,pawn:Pawn)=>pile.owner.type==='ground'&&Math.max(Math.abs(pile.owner.x-pawn.x),Math.abs(pile.owner.z-pawn.z))<=2;

test('a person downed outside a bed drops its inventory near it, forbidden outside the home area',()=>{
  const world=medicalCamp(2),pawn=world.pawns[0]!,items=carrying(world,pawn);
  expect(items).toHaveLength(2);
  // The home area holds the person's own cell only.
  world.home=[pawn.z*world.width+pawn.x];
  down(world,pawn);
  for(const pile of items){
    expect(near(pile,pawn)).toBe(true);
    const home=pile.owner.type==='ground'&&pile.owner.x===pawn.x&&pile.owner.z===pawn.z;
    expect(materialAllowedForPlayer256(pile)).toBe(home);
  }
  expect(world.piles.some(p=>p.owner.type==='inventory'&&p.owner.pawnId===pawn.id)).toBe(false);
  expect(validateWorld(world).join(' | ')).toBe('');
  const text=serializeWorld(world);expect(serializeWorld(deserializeWorld(text))).toBe(text);
});

test('a person downed in a bed keeps its inventory, as MakeDowned keepInventoryAndEquipmentIfInBed',()=>{
  const world=medicalCamp(2),pawn=world.pawns[0]!,bed=fixtureBuilding(world,'bed',pawn.x,pawn.z);
  Object.assign(bed,{footprint:'legacy-single'});
  Object.assign(pawn,{x:bed!.x,z:bed!.z,state:'sleeping',need:{kind:'sleep',phase:'sleep',bedId:bed!.id,target:{x:bed!.x,z:bed!.z}}});
  const items=carrying(world,pawn);
  down(world,pawn);
  for(const pile of items)expect(pile.owner).toEqual({type:'inventory',pawnId:pawn.id});
});

test('a death leaves the body on the death cell and the inventory near it, all forbidden without a home area',()=>{
  const world=medicalCamp(2),pawn=world.pawns[0]!,items=carrying(world,pawn),cell={x:pawn.x,z:pawn.z};
  delete world.home;
  injurePawn(world,pawn,'heart','bruise',15000);expect(pawn.state).toBe('dead');
  for(const pile of items){
    expect(near(pile,pawn)).toBe(true);
    expect(pile.owner.type==='ground'&&(pile.owner.x!==cell.x||pile.owner.z!==cell.z)).toBe(true);
    expect(materialAllowedForPlayer256(pile)).toBe(false);
  }
  advanceHumanCorpses(world);
  const body=world.piles.find(p=>p.id===pawn.body?.pileId);
  expect(body?.owner).toMatchObject({type:'ground',...cell});
  expect(validateWorld(world).join(' | ')).toBe('');
});

test('a downed visitor no longer counts the food it dropped as its own, and the save stays valid',()=>{
  const world=deconstructionCamp(2,32);
  enableVisitors(world,true);world.visitors!.rng=104729;world.tick=INTRO_VISITOR_TICK;
  if(world.corePathBudget297)world.corePathBudget297.tick=world.tick;
  if(world.deterioration)world.deterioration.lastTick=world.tick;
  advanceVisitors(world);
  const visitor=world.pawns.find(p=>p.visitor&&p.visitor.personalFoodIds.length)!;expect(visitor).toBeDefined();
  const food=visitor.visitor!.personalFoodIds[0]!;
  // Core DeathOnDownedChance may kill a downed non-colonist at once: the
  // inventory drops either way.
  injurePawn(world,visitor,'left-leg','bruise',30000);injurePawn(world,visitor,'right-leg','bruise',30000);
  expect(['downed','dead']).toContain(visitor.state);
  expect(visitor.visitor!.personalFoodIds).toEqual([]);
  expect(world.piles.find(p=>p.id===food)?.owner.type).toBe('ground');
  expect(validateWorld(world).join(' | ')).toBe('');
});

test('before schema 577 a downed person keeps its inventory',()=>{
  const world=medicalCamp(2),pawn=world.pawns[0]!;(world as {schemaVersion:number}).schemaVersion=576;
  const items=carrying(world,pawn);
  down(world,pawn);
  for(const pile of items)expect(pile.owner).toEqual({type:'inventory',pawnId:pawn.id});
});

test('a visitor hurt during its stay still leaves a valid save when it departs (harm date kept as in Core)',()=>{
  const world=deconstructionCamp(2,32);
  enableVisitors(world,true);world.visitors!.rng=104729;world.tick=INTRO_VISITOR_TICK;
  if(world.corePathBudget297)world.corePathBudget297.tick=world.tick;
  if(world.deterioration)world.deterioration.lastTick=world.tick;
  advanceVisitors(world);
  const visitor=world.pawns.find(p=>p.visitor)!;expect(visitor).toBeDefined();
  noteHarm574(world,visitor);expect(visitor.harmAt574).toBeDefined();
  // The declared fixture shortens the stay; the departure itself is played.
  const group=world.visitors!.groups.find(g=>g.id===visitor.visitor!.group)!;group.durationCore=0;
  for(let i=0;i<3000&&!world.visitors!.departed.some(d=>d.pawn.id===visitor.id);i++)stepWorld(world);
  const record=world.visitors!.departed.find(d=>d.pawn.id===visitor.id);
  expect(record?.pawn.harmAt574).toBe(visitor.harmAt574);
  expect(validateWorld(world).join(' | ')).toBe('');
  expect(validateWorld(deserializeWorld(serializeWorld(world))).join(' | ')).toBe('');
});
