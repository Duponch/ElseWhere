import {expect} from 'vitest';
import {applyCommand} from '../../src/sim/index.ts';
import {addGroundMaterial} from '../../src/sim/materials.ts';
import {planCookingOrder} from '../../src/sim/player-cooking.ts';
import type {CookingOrder} from '../../src/sim/order-types.ts';
import {biofuelCamp} from './biofuel-v283.ts';

/** Prepare repeated staging portions from a single actual source reservation. */
export function preparedStagingTask(){
  const {world:w,refineryId}=biofuelCamp(),p=w.pawns[0]!;
  for(const pawn of w.pawns)pawn.priorities.haul=0;
  p.priorities.craft=1;addGroundMaterial(w,'wood',70,{x:8,z:11},'wood');
  expect(applyCommand(w,{type:'bill-add',structureId:refineryId,recipe:'chemfuel-from-wood'}).ok).toBe(true);
  const station=w.structures.find(s=>s.id===refineryId)!;station.bills![0]!.destination='drop';
  const proposal=planCookingOrder(w,p,refineryId),order=proposal.order as CookingOrder;
  expect(order?.cooking.ingredients).toHaveLength(1);
  const [reservation]=order.cooking.ingredients;
  expect(reservation).toMatchObject({item:'wood',quantity:70,stage:'source'});
  p.cooking=structuredClone(order.cooking);p.orders.active='cook';
  // The former ten-unit portions were all reserved from the same pile.
  // Rebuild that validator input from a real reservation of the same quantity.
  p.cooking.ingredients=Array.from({length:7},()=>({...structuredClone(reservation!),quantity:10}));
  return {w,p,c:p.cooking,station};
}
