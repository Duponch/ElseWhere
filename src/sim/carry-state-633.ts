/** Schema 633: read-only helpers of the drafted carry, without dependencies. */
import type {Pawn,World} from './types.ts';

/** The person is in the arms (the approach is not yet a carry). */
export const isHolding633=(actor:Pawn):boolean=>!!actor.rescue?.hold633&&actor.rescue.phase==='carry';
export const heldPatient633=(world:World,actor:Pawn):Pawn|undefined=>isHolding633(actor)?world.pawns.find(p=>p.id===actor.rescue!.patientId):undefined;

/** A tactical move or stop keeps the person in the arms (Core Goto and Wait
 * carry the thing after the job); everything else drops it. */
export function keepingHeld633(actor:Pawn,run:()=>void):void {
  const held=isHolding633(actor)?actor.rescue:undefined;
  // Schema 643: a new tactical order ends the walk to a pod, not the hold.
  if(held){delete actor.rescue;delete held.pod643;}
  try{run();}finally{if(held&&!actor.rescue)actor.rescue=held;}
}
