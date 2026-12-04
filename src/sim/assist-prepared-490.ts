import {effectiveCore297} from './core-phase-297.ts';
import {prepareCryptosleepPossessionsResume271} from './cryptosleep-transfer-271.ts';
import {prepareSuspendedHumanResume271} from './suspended-human-clock-271.ts';
import type {AssistColonyGroup482,AssistPrepared490} from './assist-colony-state-482.ts';
import type {RaidArrival333,RaidPod333} from './raid-arrival-333.ts';
import type {Cell,World} from './types.ts';

/** Actual owner proof, also used to distinguish reserved transfers from births
 * at opening. No caller-supplied negative capacity additions are necessary. */
export function preparedAssistPod490(w:World,arrival:RaidArrival333,pod:RaidPod333):AssistPrepared490|undefined {
 const state=w.assistColony482;
 if(!state||w.schemaVersion<490||pod.openedAtCore!==undefined||!arrival.pods?.includes(pod))return;
 const g=state.groups.find(owner=>owner.arrival===arrival&&owner.members.includes(pod.pawnId));
 return g?.prepared490?.find(row=>row.pawn.id===pod.pawnId);
}
/** ActiveTransporter never ticks its contained Things. Resume the existing
 * held-clock machinery and publish the SAME original and possession objects.
 * Old pods without this prospective owner keep their old opening constructor. */
export function openPreparedAssist490(w:World,g:AssistColonyGroup482,pod:RaidPod333,cell:Cell):{pawn:AssistPrepared490['pawn'];piles:AssistPrepared490['items'];nextId:number;commit():boolean}|null {
 const a=g.arrival,row=a&&preparedAssistPod490(w,a,pod);if(!row||!g.prepared490||!w.assistColony482?.groups.includes(g))return null;
 const now=effectiveCore297(w),heldTick=Math.floor(row.heldAtCore/10),proof={version:297 as const,heldAtCore297:row.heldAtCore,targetCore297:now};
 if(!pod.roofHit||now<pod.openAtCore||cell.x<0||cell.z<0||cell.x>=w.width||cell.z>=w.height)return null;
 const human=prepareSuspendedHumanResume271(row.pawn,heldTick,w.tick,proof);
 const items=prepareCryptosleepPossessionsResume271(row.items,[],w.tick-heldTick,proof);
 if(!human.current()||!items.current())return null;
 const nextId=w.nextId,held=g.prepared490,stamp=JSON.stringify(row),tick=w.tick;let used=false;
 return {pawn:row.pawn,piles:row.items,nextId,commit(){
  if(used||w.tick!==tick||w.nextId!==nextId||effectiveCore297(w)!==now||g.prepared490!==held||!held.includes(row)||
     preparedAssistPod490(w,a!,pod)!==row||JSON.stringify(row)!==stamp||!human.current()||!items.current())return false;
  used=true;if(!human.commit()||!items.commit())throw Error('Prepared aid originals changed within synchronous opening');
  row.pawn.assist482=g.id;row.pawn.x=cell.x;row.pawn.z=cell.z;
  g.prepared490=held.filter(entry=>entry!==row);if(!g.prepared490.length)delete g.prepared490;
  return true;
 }};
}
