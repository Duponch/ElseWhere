import {expect,test} from 'vitest';
import {applyCommand,deserializeWorld,serializeWorld,stepWorld,validateWorld} from '../src/sim/index.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {chemicalDesireLevel392,notifyDrugDesire392} from '../src/sim/chemical-desire-392.ts';
import {DEFAULT_PENOXYCYLINE_POLICY_337} from '../src/sim/penoxycyline-337.ts';
import type {Pawn,World} from '../src/sim/types.ts';
import {medicalCamp} from './scenarios/health.ts';

const doses=[
  ['go-juice',.3],['yayo',.3],['flake',.3],['wake-up',.3],
  ['smokeleaf-joint',.2],['psychite-tea',.2],['luciferium',0],
] as const;
type Dose=typeof doses[number][0]|'penoxycyline';
const consumed=(p:Pawn,item:Dose):boolean=>item==='penoxycyline'?!!p.health?.penoxycyline337:!!p.health?.drugs395?.taken?.[item];

/** Observe the physical completion, including an ordinary needs interval if
 * one falls on that same macro-tick. No selection/pickup awards the gain. */
function finish(w:World,item:Dose,gain:number):void {
  const p=w.pawns[0]!;
  let before=chemicalDesireLevel392(p),ticks=0;
  while(!consumed(p,item)&&ticks++<240){
    before=chemicalDesireLevel392(p);
    stepWorld(w);
    if(!consumed(p,item))expect(chemicalDesireLevel392(p)).toBeLessThanOrEqual(before);
  }
  expect(consumed(p,item),`physical ${item} at tick ${w.tick}`).toBe(true);
  expect(chemicalDesireLevel392(p)).toBeCloseTo(Math.min(1,Math.fround(before+Math.fround(gain))),3);
  expect(validateWorld(w)).toEqual([]);
  const saved=serializeWorld(w);
  expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
}

test.each(doses)('ordered %s satisfies the existing desire only at ingestion, by its actual Core category', (item,gain)=>{
  let w=medicalCamp();
  const p=w.pawns[0]!;
  p.traits=['chemical-fascination'];p.chemicalDesire392=.25;
  addMaterial(w,'drug',1,{type:'ground',x:p.x,z:p.z},item);
  const pile=w.piles[0]!;
  expect(applyCommand(w,{type:'order-consume',pawnId:p.id,pileId:pile.id,queue:false}).ok).toBe(true);
  expect(chemicalDesireLevel392(p)).toBe(.25);
  // The actual issued task and the meter survive a save before completion.
  w=deserializeWorld(serializeWorld(w));
  finish(w,item,gain);
  expect(w.piles.some(q=>q.id===pile.id)).toBe(false);
});

test.each([['yayo',.3],['psychite-tea',.2]] as const)('a scheduled inventory dose of %s satisfies desire through the normal intake', (item,gain)=>{
  const w=medicalCamp(),p=w.pawns[0]!,policy=w.drugPolicies![0]!;
  p.traits=['chemical-interest'];p.chemicalDesire392=.25;
  const settings={allowedForAddiction:true,allowedForJoy:false,allowScheduled:true,daysFrequency:1,onlyIfMoodBelow:1,onlyIfJoyBelow:1,takeToInventory:0};
  expect(applyCommand(w,{type:'drug-policy-update',policyId:policy.id,coreDrugs395:{[item]:settings}}).ok).toBe(true);
  const pile={id:w.nextId++,item,kind:'drug' as const,quantity:2,owner:{type:'inventory' as const,pawnId:p.id}};
  w.piles.push(pile);
  let ticks=0;
  while(!(p.need?.kind==='eat'&&p.need.coreDrug395?.reason==='scheduled')&&ticks++<180)stepWorld(w);
  expect(p.need?.kind==='eat'?p.need.coreDrug395:undefined).toEqual({item,reason:'scheduled'});
  expect(chemicalDesireLevel392(p)).toBeLessThanOrEqual(.25);
  finish(w,item,gain);
  expect(pile.quantity).toBe(1);
  expect(p.health?.drugs395?.taken?.[item]?.timesTaken).toBe(1);
});

test('scheduled penoxycyline has no effect on chemical desire',()=>{
  const w=medicalCamp(),p=w.pawns[0]!,policy=w.drugPolicies![0]!;
  p.traits=['chemical-interest'];p.chemicalDesire392=.25;
  expect(applyCommand(w,{type:'drug-policy-update',policyId:policy.id,penoxycyline337:{...DEFAULT_PENOXYCYLINE_POLICY_337,allowScheduled:true}}).ok).toBe(true);
  const pile={id:w.nextId++,item:'penoxycyline' as const,kind:'drug' as const,quantity:1,owner:{type:'inventory' as const,pawnId:p.id}};
  w.piles.push(pile);
  finish(w,'penoxycyline',0);
  expect(w.piles.some(q=>q.id===pile.id)).toBe(false);
});

test('a real hard dose does not create a chemical desire meter without the trait',()=>{
  const w=medicalCamp(),p=w.pawns[0]!;
  delete p.traits;delete p.chemicalDesire392;
  addMaterial(w,'drug',1,{type:'ground',x:p.x,z:p.z},'yayo');
  expect(applyCommand(w,{type:'order-consume',pawnId:p.id,pileId:w.piles[0]!.id,queue:false}).ok).toBe(true);
  let ticks=0;
  while(!consumed(p,'yayo')&&ticks++<240)stepWorld(w);
  expect(consumed(p,'yayo')).toBe(true);
  expect(p.chemicalDesire392).toBeUndefined();
  expect(validateWorld(w)).toEqual([]);
});

test('drug desire gains clamp at one and keep the historical and affiliation guards',()=>{
  const p=medicalCamp().pawns[0]!;
  p.traits=['chemical-interest'];p.chemicalDesire392=.875;
  notifyDrugDesire392(p,391,'hard');expect(p.chemicalDesire392).toBe(.875);
  p.faction='outlanders';
  notifyDrugDesire392(p,392,'hard');expect(p.chemicalDesire392).toBe(.875);
  p.faction='colony';
  notifyDrugDesire392(p,392,'medical');expect(p.chemicalDesire392).toBe(.875);
  notifyDrugDesire392(p,392,'hard');expect(p.chemicalDesire392).toBe(1);
});
