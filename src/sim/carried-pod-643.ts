/** Schema 643: from the arms of a drafted colonist into a transport pod, as
 * Core 1.6 FloatMenuOptionProvider_CarryingPawn (CarryToTransporter, a
 * HaulToTransporter job of the carried pawn) does it: the carrier walks next
 * to the pod with the person, then the person is loaded as they are (a downed
 * person stays downed in the pod). The walk is the schema 633 hold with the
 * pod named (`pod643`); the load is the pod's own owner transfer. */
import {heldPatient633} from './carry-state-633.ts';
import {carryActorRefusal633,holdBroken633} from './carry-633.ts';
import {releaseDraftForOrder346} from './drafted-orders-346.ts';
import {blockedCells,reachableCells,routeToCell,type Reachability} from './pathfinding.ts';
import {markHumanCarrierCandidatesDirty,releaseRescue,syncPatient} from './rescue-state.ts';
import {boardCarriedPerson643,canFitPodPerson643,carriedPersonPodRefusal643} from './transport-pods-409.ts';
import {launcherAtPod409} from './transport-pod-content-409.ts';
import {targetBuildingPlayerUse263} from './world-target-building-263.ts';
import type {NeedContext} from './needs.ts';
import type {Cell,CommandResult,Pawn,Structure,World} from './types.ts';

export type CarriedPodCommand643={type:'order-carried-to-pod643';pawnId:number;podId:number};
const fail=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});
const touch=(a:Cell,b:Cell)=>Math.abs(a.x-b.x)<=1&&Math.abs(a.z-b.z)<=1;
function event(world:World,message:string):void {world.events.push({tick:world.tick,type:'command',message});if(world.events.length>80)world.events.shift();}

/** Pod admission for the held person: a pod linked to a launcher, room for
 * the mass (150 kg), and a cell next to the pod the carrier can reach. */
export function carriedToPodReason643(world:World,actor:Pawn,pod:Structure|undefined,reach?:Reachability):string|{path:Cell[]} {
  if(Number(world.schemaVersion)<643)return 'Charger une personne portée dans une capsule n’est pas disponible dans cette partie.';
  const patient=heldPatient633(world,actor);if(!patient)return 'Ce colon ne porte personne.';
  const refusal=carryActorRefusal633(world,actor);if(refusal)return refusal;
  if(pod?.kind!=='transport-pod'||!targetBuildingPlayerUse263(world,pod)||!launcherAtPod409(world,pod))return 'Choisissez une capsule de transport reliée à un lanceur.';
  const person=carriedPersonPodRefusal643(world,patient);if(person)return person;
  if(!canFitPodPerson643(world,pod,patient))return 'La charge de la capsule dépasserait 150 kg.';
  if(touch(actor,pod))return {path:[]};
  const map=reach??reachableCells(world,actor,blockedCells(world),new Set());
  const paths=[-1,0,1].flatMap(dx=>[-1,0,1].map(dz=>({x:pod.x+dx,z:pod.z+dz}))).filter(c=>c.x!==pod.x||c.z!==pod.z)
    .map(c=>routeToCell(world,c,map)).filter((p):p is Cell[]=>!!p).sort((a,b)=>a.length-b.length);
  return paths[0]?{path:paths[0]}:'La capsule est inaccessible.';
}

export function applyCarriedToPod643(world:World,command:CarriedPodCommand643):CommandResult {
  const actor=world.pawns.find(p=>p.id===command.pawnId);if(!actor)return fail('Colon introuvable.');
  const pod=world.structures.find(s=>s.id===command.podId);
  const plan=carriedToPodReason643(world,actor,pod);if(typeof plan==='string')return fail(plan);
  releaseDraftForOrder346(world,actor);
  actor.rescue!.pod643=pod!.id;markHumanCarrierCandidatesDirty();
  actor.orders.active='rescue';actor.path=plan.path;actor.state='moving';actor.planCooldown=0;
  syncPatient(world,actor);
  return {ok:true};
}

/** Stop the walk to the pod; the person stays in the arms. */
function stopWalk(actor:Pawn):void {
  delete actor.rescue!.pod643;actor.orders.active=null;actor.path=[];actor.state='idle';actor.planCooldown=0;
}

/** The carrier's turn: walk next to the pod, then load the person. */
export function processCarriedToPod643(world:World,actor:Pawn,context:NeedContext):void {
  const task=actor.rescue!,patient=world.pawns.find(p=>p.id===task.patientId);
  if(holdBroken633(world,actor,patient)){releaseRescue(world,actor);actor.orders.active=null;actor.path=[];actor.state='idle';actor.planCooldown=0;return;}
  const pod=world.structures.find(s=>s.id===task.pod643);
  if(pod?.kind!=='transport-pod'||!targetBuildingPlayerUse263(world,pod)||!launcherAtPod409(world,pod)||carriedPersonPodRefusal643(world,patient!)||!canFitPodPerson643(world,pod,patient!)){stopWalk(actor);syncPatient(world,actor);return;}
  if((actor.motion?.end??0)>world.tick||actor.moveCooldown>0){syncPatient(world,actor);return;}
  if(!touch(actor,pod)){actor.state='moving';context.move(pod,false);syncPatient(world,actor);return;}
  actor.path=[];syncPatient(world,actor);
  const name=patient!.name;
  if(boardCarriedPerson643(world,actor,pod,patient!).ok){markHumanCarrierCandidatesDirty();event(world,`${actor.name} charge ${name} dans la capsule de transport.`);return;}
  stopWalk(actor);
}
