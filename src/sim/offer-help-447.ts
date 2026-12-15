import type {World,Pawn,CommandResult} from './types.ts';
import type {ItemStash263} from './world-sites-state-263.ts';
import type {NeedContext} from './needs.ts';
import {isColonist} from './affiliation.ts';
import {registeredCampaign} from './world-map-context.ts';
import {medicalWorkRefusal} from './health-rules.ts';
import {orderRecoveryReason} from './order-types.ts';
import {blockedCells,reachableCells,routeToJob,adjacent} from './pathfinding.ts';
import {planCommandDrops,releaseWork} from './work-release.ts';
import {clearQueuedOrders} from './player-orders.ts';
import {commitJoinedPlayer259} from './world-affiliation-259.ts';
import {enableAndInitializeWork} from './work-initialization.ts';
import {notePopulationGain320} from './population-intent-320.ts';
import {carrierOf} from './rescue-state.ts';
import {notifyRescuedByOfferingHelp610} from './prison-thoughts-610.ts';
import {rescuedRelative625} from './rescue-relatives-625.ts';

export interface OfferHelpTask447 {siteId:number;patientId:number}
/** A retired Site keeps this scalar promise; the person can since belong to
 * any real map or caravan. Only the current map can execute the contact. */
export function rescuePromise447(w:World,id:number){
 if(w.schemaVersion<447)return;
 return registeredCampaign(w).worldSites263?.entries.find((s):s is ItemStash263=>s.kind==='item-stash'&&s.rescue447?.pawnId===id&&!s.rescue447.held&&s.rescue447.spawnedAtCore!==undefined&&s.rescue447.helpedAtCore===undefined);
}
export function offerHelpReason447(w:World,actor:Pawn|undefined,patient:Pawn|undefined):string|undefined {
 if(!actor||!isColonist(actor)||actor.prisoner)return 'Sélectionnez un colon libre.';
 if(!patient||patient===actor||patient.state==='dead'||patient.health?.death||isColonist(patient)||!rescuePromise447(w,patient.id))return 'Cette personne ne propose plus de rejoindre la colonie.';
 return medicalWorkRefusal(actor)??orderRecoveryReason(actor)??(actor.mental?.crisis||actor.burning||actor.flee||actor.bombRefuge||actor.heatRefuge||actor.tactics||carrierOf(w,actor.id)||carrierOf(w,patient.id)?'Le contact est momentanément impossible.':undefined);
}
export function applyOfferHelp447(w:World,c:{pawnId:number;patientId:number}):CommandResult {
 const actor=w.pawns.find(p=>p.id===c.pawnId),patient=w.pawns.find(p=>p.id===c.patientId),reason=offerHelpReason447(w,actor,patient);
 if(reason)return {ok:false,code:'invalid-command',reason};
 const path=routeToJob(w,patient!,reachableCells(w,actor!,blockedCells(w),new Set()),true);
 if(!path)return {ok:false,code:'invalid-command',reason:'Aucun accès au contact de cette personne.'};
 const drops=planCommandDrops(w,{type:'clear-orders',pawnId:actor!.id});
 if(!drops||!releaseWork(w,actor!,drops))return {ok:false,code:'occupied',reason:'La cargaison doit pouvoir être déposée avant ce contact.'};
 clearQueuedOrders(w,actor!);actor!.offerHelp447={siteId:rescuePromise447(w,patient!.id)!.id,patientId:patient!.id};actor!.path=path;actor!.planCooldown=0;actor!.state=path.length?'moving':'working';return {ok:true};
}
/** JobDriver_OfferHelp: Touch, then one atomic Join. No health recovery,
 * teleportation, new human, resistance reduction or possession grant occurs. */
export function processOfferHelp447(w:World,actor:Pawn,context:NeedContext):boolean {
 const task=actor.offerHelp447;if(!task)return false;
 const patient=w.pawns.find(p=>p.id===task.patientId),site=patient&&rescuePromise447(w,patient.id);
 if(!patient||!site||site.id!==task.siteId||offerHelpReason447(w,actor,patient)){releaseWork(w,actor);return false;}
 if(actor.draft)actor.draft.lastActiveTick=w.tick;
 if(actor.moveCooldown>0||(actor.motion?.end??0)>w.tick)return true;
 if(!adjacent(actor,patient)&&!(actor.x===patient.x&&actor.z===patient.z)){context.move(patient,false);return true;}
 if(patient.moveCooldown>0||(patient.motion?.end??0)>w.tick)return true;
 const food=w.foodPolicies[0],apparel=w.apparelPolicies?.[0];if(!food||!apparel)return true;
 // Preserve a paid edge and all personal belongings. The existing patient
 // work is released only after the join can commit on the actual original.
 const drops=planCommandDrops(w,{type:'clear-orders',pawnId:patient.id});if(!drops||!releaseWork(w,patient,drops))return true;
 commitJoinedPlayer259(w,patient);patient.faction='colony';patient.foodPolicyId=food.id;patient.apparelPolicyId=apparel.id;patient.apparelAutomation=true;patient.nextApparelCheckAt=w.tick;enableAndInitializeWork(patient);patient.planCooldown=0;patient.needCooldown=0;
 site.rescue447!.helpedAtCore=w.tick*10;site.rescue447!.helperId=actor.id;notePopulationGain320(w);notifyRescuedByOfferingHelp610(w,patient,actor);rescuedRelative625(w,site,patient);
 delete actor.offerHelp447;actor.path=[];actor.planCooldown=0;if(actor.state==='working'||actor.state==='moving')actor.state='idle';context.event(`${patient.name} accepte l'aide de ${actor.name} et rejoint la colonie.`);return true;
}
export function validOfferHelpPawn447(raw:Record<string,unknown>,version:number,nextId:number,detached:boolean):boolean {
 if(!Object.hasOwn(raw,'offerHelp447'))return !('offerHelp447'in raw);
 const t=raw.offerHelp447;if(version<447||detached||!t||typeof t!=='object'||Array.isArray(t))return false;
 const data=t as Record<string,unknown>;
 return Object.keys(data).length===2&&Object.hasOwn(data,'siteId')&&Object.hasOwn(data,'patientId')&&[data.siteId,data.patientId].every(n=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=1)&&(data.patientId as number)<nextId;
}
export function validOfferHelpBinding447(w:World,pawn:Pawn):boolean {
 const task=pawn.offerHelp447;if(!task)return true;
 const patient=w.pawns.find(p=>p.id===task.patientId),site=patient&&rescuePromise447(w,patient.id);
 return w.schemaVersion>=447&&!!site&&site.id===task.siteId&&!!patient&&patient!==pawn&&patient.state!=='dead'&&!patient.health?.death&&isColonist(pawn)&&!pawn.prisoner&&pawn.jobId===null&&!pawn.haul&&!pawn.cooking&&!pawn.need&&!pawn.rescue&&!pawn.ward&&!pawn.feed&&!pawn.tend&&!pawn.surgery&&!pawn.research&&!pawn.equipmentTask;
}

export function offerHelpOption447(w:World,actorId:number,patientId:number):{label:string;enabled:boolean;reason?:string}|undefined {
 const actor=w.pawns.find(p=>p.id===actorId),patient=w.pawns.find(p=>p.id===patientId);
 if(!patient||!rescuePromise447(w,patientId))return;
 const reason=offerHelpReason447(w,actor,patient)??(actor&&!routeToJob(w,patient,reachableCells(w,actor,blockedCells(w),new Set()),true)?'Aucun accès au contact.':undefined);
 return {label:patient.prisoner?`Libérer ${patient.name}`:`Proposer de l'aide à ${patient.name}`,enabled:!reason,...reason?{reason}:{}};
}
