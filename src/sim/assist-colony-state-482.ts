import type {RaidArrival333} from './raid-arrival-333.ts';
import type {RaidComposition} from './raid-state.ts';
import type {Cell,MaterialPile,Pawn,World} from './types.ts';
import type {VisitorDig390} from './visitor-digging-390.ts';

export const ASSIST_COLONY_SCHEMA_482=482;
export type AssistColonyPhase482='hunt'|'travel'|'defend'|'exit'|'dig'|'panic';
export interface AssistColonyGroup482 {
  id:number;
  factionId:number;
  members:number[];
  origin:'natural'|'radio'|'rws';
  lordId?:number;
  /** RWS saves beyond the first toil do not store the Lord’s birth tick. */
  startedAtCore?:number;
  phaseAtCore:number;
  phase:AssistColonyPhase482;
  fallback:Cell;
  exit?:Cell;
  defense?:Cell;
  lastHarmAtCore?:number;
  breaches?:{pawnId:number;plan:VisitorDig390}[];
  arrival?:RaidArrival333;
  roster?:RaidComposition;
  /** Prospective or authoritative RWS receipt. Historical saves omit it. */
  panic489?:AssistPanic489;
  /** Actual unpublished originals made before this prospective pod departure. */
  prepared490?:AssistPrepared490[];
}
export interface AssistPrepared490 {heldAtCore:number;pawn:Pawn;items:MaterialPile[]}
export interface AssistPanicMental489 {
  pawnId:number;
  /** MentalState.age in Core ticks, independent of ticksInToil. */
  age:number;
  forceRecoverAfterTicks:number;
}
export interface AssistPanic489 {
  /** Real RWS loadID, or the native local owner's ID in its own namespace. */
  lordId:number;
  everGained:number;
  violentLosses:number;
  enabled:boolean;
  mental:AssistPanicMental489[];
}
export interface AssistColony482 {groups:AssistColonyGroup482[]}

export function assistGroupOf482(w:World,p:Pawn):AssistColonyGroup482|undefined {
  const id=p.assist482;
  if(id===undefined)return;
  const group=w.assistColony482?.groups.find(g=>g.id===id);
  if(group?.members.includes(p.id)&&p.worldAffiliation259?.factionId===group.factionId)return group;
}

export function assistMayFight482(w:World,p:Pawn):boolean {
  if(p.assist482===undefined||p.prisoner||p.mental?.crisis)return false;
  const phase=assistGroupOf482(w,p)?.phase;
  return phase==='hunt'||phase==='defend';
}
