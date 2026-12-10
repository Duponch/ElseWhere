import {expect,test} from 'vitest';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {adultAgeTicks} from '../src/sim/animal-life.ts';
import {cookingSpot} from '../src/sim/cooking-bills.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {coreStagingOrder573,inCoreStagingReach573} from '../src/sim/ingredient-staging-573.ts';
import {BLOOD_UNIT} from '../src/sim/injury-rules.ts';
import {createMedicalRecord} from '../src/sim/injury-state.ts';
import {appendPileEntries} from '../src/sim/pile-identity-directory.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import type {Cell,World} from '../src/sim/types.ts';

/** A butcher spot whose own cell and four neighbours hold leather from
 * earlier carcasses, as on Yes's ship map; one muffalo waits to be cut. */
function blockedButcher(schema?:number){
  const w=deconstructionCamp(),p=w.pawns[0]!;
  if(schema!==undefined)(w as {schemaVersion:number}).schemaVersion=schema;
  Object.assign(p,{x:3,z:4});
  for(const work of Object.keys(p.priorities) as (keyof typeof p.priorities)[])p.priorities[work]=0;
  p.priorities.cook=1;
  const id=w.nextId++,health={...createMedicalRecord(w.tick),body:'muffalo' as const,bloodLoss:BLOOD_UNIT,death:{tick:w.tick,cause:'blood-loss' as const}};
  appendPileEntries(w.piles,{id,item:'muffalo-corpse',kind:'corpse',quantity:1,owner:{type:'ground',x:5,z:4},
    corpse:{animalId:id,species:'muffalo',sex:'female',ageTicks:adultAgeTicks('muffalo'),health},rot:{progress:0,atTick:w.tick}});
  expect(applyCommand(w,{type:'designate',kind:'butcher-spot',x:8,z:8}).ok).toBe(true);
  const station=w.structures.find(s=>s.kind==='butcher-spot')!,spot=cookingSpot(station);
  expect(applyCommand(w,{type:'bill-add',structureId:station.id}).ok).toBe(true);
  const bill=station.bills![0]!;
  expect(applyCommand(w,{type:'bill-update',structureId:station.id,billId:bill.id,settings:{...bill,filters:{...bill.filters,'muffalo-corpse':true},destination:'drop'}}).ok).toBe(true);
  const blocked:Cell[]=[{x:station.x,z:station.z},{x:spot.x-1,z:spot.z},{x:spot.x+1,z:spot.z},{x:spot.x,z:spot.z-1},{x:spot.x,z:spot.z+1}];
  for(const [i,c] of blocked.entries())if(blocked.findIndex(t=>t.x===c.x&&t.z===c.z)===i)w.piles.push({id:w.nextId++,item:'plainleather',kind:'textile',quantity:75,owner:{type:'ground',...c}} as World['piles'][number]);
  return {w,p,station,spot,blocked,corpseId:id};
}

test('Core drop order: the bill giver cells, then GenRadial around the work spot',()=>{
  const w=deconstructionCamp();
  expect(applyCommand(w,{type:'designate',kind:'butcher-spot',x:8,z:8}).ok).toBe(true);
  const station=w.structures.find(s=>s.kind==='butcher-spot')!,spot=cookingSpot(station);
  const order=coreStagingOrder573(station,spot,w.width,w.height);
  expect(order[0]).toEqual({x:station.x,z:station.z});
  expect(order[1]).toEqual(spot);
  // The four orthogonal neighbours come before any diagonal, as in RadialPattern.
  expect(order.slice(2,5).every(c=>Math.abs(c.x-spot.x)+Math.abs(c.z-spot.z)===1)).toBe(true);
  expect(order.slice(5,9).every(c=>Math.abs(c.x-spot.x)===1&&Math.abs(c.z-spot.z)===1)).toBe(true);
  // Cells off the map edge are dropped, as CanSpawnAt refuses them.
  expect(order.length).toBeLessThanOrEqual(200);
  expect(order.every(c=>c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height)).toBe(true);
  expect(new Set(order.map(c=>`${c.x}:${c.z}`)).size).toBe(order.length);
  expect(inCoreStagingReach573({x:spot.x+7,z:spot.z},spot)).toBe(true);
  expect(inCoreStagingReach573({x:spot.x+9,z:spot.z},spot)).toBe(false);
});

test('a butcher whose near staging cells hold leather drops the carcass farther out and finishes, as in Core',()=>{
  const {w,p,spot,blocked,corpseId}=blockedButcher();
  expect(validateWorld(w)).toEqual([]);
  for(let i=0;i<600&&!p.cooking?.ingredients.some(i=>i.stage==='placed');i++){stepWorld(w);expect(validateWorld(w),`tick ${w.tick}`).toEqual([]);}
  const placed=p.cooking!.ingredients.find(i=>i.stage==='placed')!;
  expect(blocked.some(c=>c.x===placed.cell.x&&c.z===placed.cell.z)).toBe(false);
  expect(inCoreStagingReach573(placed.cell,spot)).toBe(true);
  // The farther staging cell survives a save and reload unchanged.
  const json=serializeWorld(w);expect(serializeWorld(deserializeWorld(json))).toBe(json);
  for(let i=0;i<2000&&w.piles.some(q=>q.id===corpseId);i++)stepWorld(w);
  expect(w.piles.some(q=>q.id===corpseId)).toBe(false);
  expect(w.piles.some(q=>q.item==='muffalo-meat')).toBe(true);
});

test('before schema 573 the same butcher keeps waiting for a free neighbouring cell',()=>{
  const {w,p}=blockedButcher(572);
  for(let i=0;i<400;i++)stepWorld(w);
  expect(p.cooking??null).toBeNull();
});
