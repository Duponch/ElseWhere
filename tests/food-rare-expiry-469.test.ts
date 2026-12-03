import {expect,test} from 'vitest';
import {advanceWorldCore297,createWorld} from '../src/sim/engine';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization';
import {addGroundMaterial,transferPile} from '../src/sim/materials';
import {advanceRareFood469,expireFood} from '../src/sim/food-expiration';
import {ROT_DAYS,rotAge,ticksUntilRot,spoiledUnits} from '../src/sim/food-preservation';
import {validatePreservation} from '../src/sim/food-preservation-save';
import {lastRareFoodCore469,pendingRareFoodExpiry469,rareFoodDue469} from '../src/sim/food-rare-cadence-469';
import {updateFoodTemperatures} from '../src/sim/thermal-food';
import {withJournalTerrainReadScope} from '../src/sim/terrain-read-scope';
import {appendPileEntries,splicePileEntries} from '../src/sim/pile-identity-directory';
import {rareFoodPileOwners469} from '../src/sim/perishable-pile-owners-379';
import {advanceLocalEggs256} from '../src/sim/animal-egg-local-v256';
import {prepareFalloutExposureScenario481} from './scenarios/toxic-fallout-v481';
import {advanceToxicFalloutEnvironment294,toxicFalloutCellOrder294} from '../src/sim/toxic-fallout-environment-294';
import type {MaterialPile,World} from '../src/sim/types';
import {SnapshotEncoder,SnapshotDecoder} from '../src/bridge/snapshots';

import {environmentCadenceRoom468 as room,environmentCadenceClock468 as clock} from './scenarios/environment-cadence';

function nearRot(w:World,id:number,remaining=1):MaterialPile {
  addGroundMaterial(w,'food',3,{x:4,z:4},'simple-meal');
  const pile=w.piles.at(-1)!;pile.id=id+250*Math.max(0,Math.ceil((w.nextId-id)/250));w.nextId=Math.max(w.nextId,pile.id+1);
  pile.rot={progress:ROT_DAYS['simple-meal']*6000-remaining,atTick:w.tick};return pile;
}

test('469 retirement uses native ID buckets, preserves pending analytical anchors through freeze/move/reload, and rejects overdue state',()=>{
  const w=room();clock(w,10);const pile=nearRot(w,23);
  clock(w,20);expect(ticksUntilRot(pile,w.tick)).toBe(0);
  const anchor=structuredClone(pile.rot);
  w.thermal!.regions[0]!.temperature=-20;updateFoodTemperatures(w);expect(pile.rot).toEqual(anchor);
  expect(pendingRareFoodExpiry469(pile,w.tick,20)).toBe(true);
  expect(validatePreservation(w,468)).toContain('Invalid or expired food age.');
  expect(validateWorld(w)).toEqual([]);
  // An owner transfer preserves the same component deadline and original age.
  expect(transferPile(w,pile,{type:'ground',x:5,z:4})).toBe(true);updateFoodTemperatures(w);expect(pile.rot).toEqual(anchor);
  const saved=serializeWorld(w),copy=deserializeWorld(saved);expireFood(w);expect(w.piles).toContain(pile);
  advanceWorldCore297(w);advanceWorldCore297(copy);expect(w.piles).toContain(pile);
  advanceWorldCore297(w);advanceWorldCore297(copy);expect(w.piles).toContain(pile);
  const due=advanceWorldCore297(w);advanceWorldCore297(copy);
  expect(due.core).toBe(23);
  expect(due.maps[0]).toMatchObject({requiresFull:true,requiresHardFull297:false,deferredFull297:true});
  expect(w.piles).toEqual([]);expect(w.spoiled['simple-meal']).toBe(3);expect(copy).toEqual(w);
  const overdue=JSON.parse(saved);overdue.phaseCore297=3;
  expect(()=>deserializeWorld(JSON.stringify(overdue))).toThrow(/food age/);
  const corrupt=JSON.parse(saved);corrupt.piles[0].rot.progress=24000;
  expect(()=>deserializeWorld(JSON.stringify(corrupt))).toThrow(/food age/);
  expect(lastRareFoodCore469(23,22)).toBeUndefined();expect(lastRareFoodCore469(23,272)).toBe(23);
  expect(lastRareFoodCore469(23,273)).toBe(273);expect(rareFoodDue469(23,273)).toBe(true);
});

test('469 reserved food expiry removes the last personal order and retains the hard publication barrier',()=>{
  const w=room(),pawn=createWorld(81,32,32).pawns[0]!;
  w.pawns.push(pawn);clock(w,10);
  const pile=nearRot(w,23);
  pawn.orderedQueue378=[{type:'order-consume',pawnId:pawn.id,pileId:pile.id,queue:false}];
  clock(w,22);
  const due=advanceWorldCore297(w);
  expect(due.core).toBe(23);expect(due.maps[0]!.requiresHardFull297).toBe(true);
  expect(w.piles).not.toContain(pile);expect(pawn.orderedQueue378).toBeUndefined();
  expect(validateWorld(w)).toEqual([]);expect(deserializeWorld(serializeWorld(w))).toEqual(w);
});

test('469 journal buckets follow append, native splice, owner transfer and literal public ID edits without querying every rot component',()=>{
  const w=room(),owner={};clock(w,20);const first=nearRot(w,23),other={...first,id:first.id+1,owner:{type:'ground' as const,x:5,z:4},rot:{progress:23999,atTick:1}};
  first.rot!.atTick=1;
  appendPileEntries(w.piles,other);w.nextId=25+w.nextId;
  withJournalTerrainReadScope(owner,()=>{
    expect([...rareFoodPileOwners469(w,23)]).toEqual([first]);
    Object.defineProperty(other,'rot',{get:()=>{throw Error('Unscheduled component read');},configurable:true});
    clock(w,23);expect(advanceRareFood469(w)).toEqual({requiresHardProjection:false});expect(w.piles).toEqual([other]);
    Object.defineProperty(other,'rot',{value:{progress:0,atTick:2},writable:true,configurable:true});
    const added={...other,id:first.id+250};appendPileEntries(w.piles,added);
    expect([...rareFoodPileOwners469(w,273)]).toEqual([added]);
    splicePileEntries(w.piles,w.piles.indexOf(added),1);expect([...rareFoodPileOwners469(w,273)]).toEqual([]);
  });
  other.id=23;expect([...rareFoodPileOwners469(w,23)]).toEqual([other]);
  // Both analytical age and temperature readers remain pure between deadlines.
  const before=JSON.stringify(w);rotAge(other,w.tick);ticksUntilRot(other,w.tick);expect(JSON.stringify(w)).toBe(before);
});

test('469 fertilized eggs retain Normal hatcher progression and ruin switches the actual pile to Rare food',()=>{
  const w=room();w.thermal!.regions[0]!.temperature=21;
  addGroundMaterial(w,'food',1,{x:4,z:4},'turkey-egg-fertilized',{egg:{progress:0,temperatureDamage:0,faction:'wild',atTick:0}});
  const pile=w.piles[0]!,id=pile.id;expect(pile.rot).toBeUndefined();
  for(let tick=1;tick<=3;tick++){
    clock(w,tick*10);advanceLocalEggs256(w);expect(pile.egg!.atTick).toBe(tick);expect(pile.egg!.progress).toBeGreaterThan(0);
    expect(advanceRareFood469(w)).toBeUndefined();expect(w.piles).toContain(pile);
  }
  const growing=pile.egg!.progress;clock(w,40);advanceLocalEggs256(w);expect(pile.egg!.progress).toBeGreaterThan(growing);
  pile.egg!.temperatureDamage=1;advanceLocalEggs256(w);
  expect(pile.id).toBe(id);expect(pile.item).toBe('turkey-egg-unfertilized');expect(pile.egg).toBeUndefined();
  expect(pile.rot).toEqual({progress:0,atTick:4});
  pile.rot!.progress=ROT_DAYS['turkey-egg-unfertilized']*6000-1;
  clock(w,50);const before=spoiledUnits(w);advanceRareFood469(w);
  for(let n=0;n<250&&w.piles.includes(pile);n++)advanceWorldCore297(w);
  expect(w.piles).not.toContain(pile);expect(w.spoiled['turkey-egg-unfertilized']).toBe(1);
  expect(spoiledUnits(w)).toBe(before+1);expect(validateWorld(w)).toEqual([]);
});

test('469 loss accounting covers an actual formerly omitted perishable and strictly rejects non-rot counters',()=>{
  const w=room();addGroundMaterial(w,'food',4,{x:4,z:4},'smokeleaf-leaves');const pile=w.piles[0]!;
  pile.rot={progress:ROT_DAYS['smokeleaf-leaves']*6000-1,atTick:0};
  const old=JSON.parse(serializeWorld(w));old.spoiled['smokeleaf-leaves']=1;
  expect(validatePreservation(old,468)).toContain('Invalid cumulative food spoilage.');
  for(let n=0;n<260&&w.piles.includes(pile);n++)advanceWorldCore297(w);
  expect(w.piles).not.toContain(pile);expect(w.spoiled['smokeleaf-leaves']).toBe(4);expect(spoiledUnits(w)).toBe(4);
  expect(validateWorld(w)).toEqual([]);const saved=serializeWorld(w);expect(deserializeWorld(saved)).toEqual(w);
  const encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder(),adopted=decoder.adopt(structuredClone(encoder.encode(w,0,1,true)));
  expect(adopted.status).toBe('applied');if(adopted.status==='applied')expect(adopted.world.spoiled).toEqual(w.spoiled);
  for(const item of ['wood','steel','turkey-egg-fertilized','hare-corpse']){
    const invalid=JSON.parse(saved);invalid.spoiled[item]=1;
    expect(()=>deserializeWorld(JSON.stringify(invalid))).toThrow(/spoilage/);
  }
});

test('469 explicit fallout age destruction commits immediately without awaiting or scanning Rare buckets',()=>{
  const f=prepareFalloutExposureScenario481(32),w=f.world,pile=w.piles.find(p=>p.id===f.ids.exposedFood)!;
  if(pile.owner.type!=='ground')throw Error('Prepared fallout food must be exposed ground food');
  const active=w.miscIncidents!.toxicFallout!.active!,area=w.width*w.height,order=toxicFalloutCellOrder294(w.seed,area),cell=pile.owner.z*w.width+pile.owner.x;
  // Place the existing environmental cell cursor at this real exposed food.
  active.cursor=Array.from({length:area},(_,i)=>i).find(i=>(order.offset+i*order.stride)%area===cell)!;
  if(pile.item!=='rice')throw Error('Prepared fallout fixture changed its food');
  pile.rot={progress:ROT_DAYS.rice*6000-100,atTick:w.tick};
  clock(w,(w.tick+1)*10);const before=w.spoiled.rice;
  const work=advanceToxicFalloutEnvironment294(w);expect(work!.itemsAged).toBeGreaterThan(0);
  expect(w.piles.some(p=>p.id===pile.id)).toBe(false);expect(w.spoiled.rice).toBe(before+pile.quantity);
  expect(validateWorld(w)).toEqual([]);
});
