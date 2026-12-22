/** Schema 654: the walk of a packed building to a transport pod, on the whole
 * furniture haul that already carries packages to a storage (`HaulTask.whole`).
 * The order lives in the pod's loading list until the package is inside. */
import {assignPileOwner} from './pile-index.ts';
import {groupPackedMassGrams258} from './group-freight-mass-258.ts';
import {podMass409} from './transport-pods-409.ts';
import {usablePod410} from './transport-freight-410.ts';
import {emptyPodContents409} from './transport-flight-409.ts';
import {POD_MASS_GRAMS_409} from './transport-pod-content-409.ts';
import {removePodLoadOrder410,type PodLoadOrder410} from './transport-load-state-410.ts';
import {allowedAreaAllows} from './allowed-area-state.ts';
import {reservedSource} from './materials.ts';
import type {PackedFurniture} from './furniture-rules.ts';
import type {Cell,HaulDestination,HaulTask,Pawn,Structure,World} from './types.ts';

type PodDestination=Extract<HaulDestination,{type:'transport-pod410'}>;
const order=(w:World,d:PodDestination)=>w.podLoadOrders410?.find(o=>o.kind==='packed654'&&o.podId===d.structureId&&o.id===d.loadSourceId);
function fits(w:World,pod:Structure,pack:PackedFurniture):boolean {
  const grams=podMass409(pod.podContents409??emptyPodContents409(),w.schemaVersion),added=groupPackedMassGrams258(pack,Number(w.schemaVersion));
  return grams!==undefined&&added!==undefined&&grams+added<=POD_MASS_GRAMS_409;
}
export function podPackCell654(w:World,d:PodDestination):Cell|undefined {
  const pod=usablePod410(w,d.structureId);return pod&&{x:pod.x,z:pod.z};
}
/** The order still stands, one hauler at a time serves the pod and the mass fits. */
export function podPackRoom654(w:World,d:PodDestination,pack:PackedFurniture,pawnId?:number):boolean {
  const pod=usablePod410(w,d.structureId);
  return !!pod&&d.loadSourceId===pack.building.id&&!!order(w,d)&&fits(w,pod,pack)
    &&!w.pawns.some(p=>p.id!==pawnId&&p.haul?.destination.type==='transport-pod410'&&p.haul.destination.structureId===pod.id);
}
export function podPackOrderRefusal654(w:World,pod:Structure,id:number):string|undefined {
  const pack=w.packed.find(p=>p.building.id===id);
  if(!pack||pack.owner.type!=='ground'||pack.forbidden514)return 'Un meuble emballé libre au sol est nécessaire.';
  if(w.jobs.some(j=>j.furniture?.structureId===id))return 'Ce meuble emballé attend déjà une installation.';
  if(!fits(w,pod,pack))return 'Le meuble emballé dépasse la place disponible.';
}
export function planPodPack654(w:World,p:Pawn,line:PodLoadOrder410,reachable:(c:Cell)=>boolean):HaulTask|undefined {
  const pack=w.packed.find(x=>x.building.id===line.id),d:PodDestination={type:'transport-pod410',structureId:line.podId,loadSourceId:line.id};
  if(!pack||pack.owner.type!=='ground'||pack.forbidden514||reservedSource(w,line.id)>0||w.jobs.some(j=>j.furniture?.structureId===line.id)
    ||!podPackRoom654(w,d,pack,p.id)||!allowedAreaAllows(w,p,pack.owner)||!reachable(pack.owner))return;
  return {whole:true,sourcePileId:line.id,quantity:1,phase:'pickup',carryPileId:null,destination:d};
}
/** Core deposits the carried package directly into the transporter. */
export function commitPodPack654(w:World,p:Pawn,d:PodDestination,pack:PackedFurniture):boolean {
  const pod=usablePod410(w,d.structureId),line=order(w,d);
  if(!pod||!line||pack.owner.type!=='pawn'||pack.owner.pawnId!==p.id||!podPackRoom654(w,d,pack,p.id))return false;
  w.packed=w.packed.filter(x=>x!==pack);assignPileOwner(pack,{type:'ground',x:pod.x,z:pod.z});
  const contents=pod.podContents409??=emptyPodContents409();(contents.packed654??=[]).push(pack);
  removePodLoadOrder410(w,line);return true;
}
