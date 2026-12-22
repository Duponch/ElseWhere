import {noteAssistLoss489} from './assist-panic-489.ts';
import {assignPileOwner} from './pile-index.ts';
import {notifyKidnapLordHarm261} from './caravan-kidnap-lord-261.ts';
import {commitCapturedGuest259} from './world-affiliation-259.ts';
import { allowedAreaAllows,allowedAreaReason } from './allowed-area-state.ts';
import { factionOf,isColonist } from './affiliation.ts';
import { medicalWorkRefusal } from './health-rules.ts';
import { rescueBedPlaces,medicalBedPreference } from './medical-beds.ts';
import { carrierOf,rescueClaim } from './rescue-state.ts';
import { startRescue } from './rescue.ts';
import { blockedCells,reachableCells,routeToCell,type Reachability } from './pathfinding.ts';
import { clearQueuedOrders } from './player-orders.ts';
import { planCommandDrops,releaseWork,type DropPlan } from './work-release.ts';
import { dropRetainingIdentity } from './ground-placement.ts';
import { createPrisonerState } from './prisoner-state.ts';
import { draftedOrdersActive346,releaseDraftForOrder346 } from './drafted-orders-346.ts';
import {forgetLocalActorBed256} from './actor-bed-local-256.ts';
import {furnitureDropCell} from './furniture-transfer.ts';
import {setMaterialForbidden256} from './material-permission-256.ts';
import {detachCapturedVisitor384} from './visitors.ts';
import {notifyVisitorDetention384} from './visitor-hostility-384.ts';
import type { BedSlot,Cell,CommandResult,Pawn,World } from './types.ts';

/** Core Capture accepts a downed non-player human, including peaceful
 * visitors. The present Core visitor owner is supported from 384. */
const captureOutsider=(p:Pawn,version:number):boolean=>factionOf(p)==='outlaws'||version>=384&&factionOf(p)==='outlanders'&&!!p.visitor;
export const canCapturePatient=(p:Pawn,version:number):boolean=>captureOutsider(p,version)&&!p.prisoner&&p.state==='downed';
export function captureReason(world:World,actor:Pawn,patient:Pawn|undefined,accepted=false):string|undefined {
  const areaReason=patient&&!(accepted&&actor.rescue?.phase==='carry')?allowedAreaReason(world,actor,patient):undefined;if(areaReason)return areaReason;
  return !isColonist(actor)||actor.prisoner?'Seul un colon libre peut capturer.'
    :actor.draft&&!draftedOrdersActive346(world.schemaVersion)?'Démobilisez ce colon avant la capture.'
    :medicalWorkRefusal(actor)??(actor.mental?.crisis?'Ce colon est en crise mentale.'
    :carrierOf(world,actor.id)?'Ce colon est transporté.'
    :!accepted&&actor.interruptedCargo?'La cargaison doit être déposée avant la capture.'
    :!patient||patient===actor||!canCapturePatient(patient,world.schemaVersion)&&!(accepted&&actor.rescue?.capture&&actor.rescue.phase==='carry'&&actor.rescue.patientId===patient.id&&captureOutsider(patient,world.schemaVersion)&&!patient.prisoner&&patient.state!=='dead')?(world.schemaVersion>=384?'Choisissez une personne étrangère vivante à terre.':'Choisissez un assaillant vivant à terre.')
    :rescueClaim(world,patient.id,actor.id)?'Une autre personne a réservé ce transport.':undefined);
}
export function captureProposal(world:World,actor:Pawn,patient:Pawn,reach:Reachability):{patientId:number;bedId:number;path:Cell[];bedSlot?:BedSlot}|undefined {
  if(captureReason(world,actor,patient))return;
  const path=routeToCell(world,patient,reach);if(!path)return;
  const beds=world.structures.flatMap(b=>rescueBedPlaces(world,b,patient,actor.id,true).filter(place=>allowedAreaAllows(world,actor,place.cell)).map(place=>({bed:b,...place})))
    .sort((a,b)=>medicalBedPreference(a.bed)-medicalBedPreference(b.bed)||(a.cell.x-patient.x)**2+(a.cell.z-patient.z)**2-(b.cell.x-patient.x)**2-(b.cell.z-patient.z)**2||a.bed.id-b.bed.id||(a.bedSlot??0)-(b.bedSlot??0));
  for(const {bed,cell,bedSlot} of beds)if(routeToCell(world,cell,reach))return {patientId:patient.id,bedId:bed.id,path,...bedSlot!==undefined?{bedSlot}:{}};
}
export function applyCapture(world:World,command:{pawnId:number;patientId:number;queue:boolean}):CommandResult {
  const actor=world.pawns.find(p=>p.id===command.pawnId),patient=world.pawns.find(p=>p.id===command.patientId);
  const fail=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});
  if(!actor||!patient||typeof command.queue!=='boolean')return fail('Colon ou cible introuvable.');
  if(command.queue)return fail('La capture directe ne peut pas encore être ajoutée à une file.');
  const reason=captureReason(world,actor,patient);if(reason)return fail(reason);
  const proposal=captureProposal(world,actor,patient,reachableCells(world,actor,blockedCells(world),new Set()));
  if(!proposal)return fail('Il faut un lit de prison libre dans une pièce fermée et un trajet praticable.');
  const drops=planCommandDrops(world,{type:'order-capture',...command});
  if(!drops||!releaseWork(world,actor,drops))return fail('Pas de place pour déposer la cargaison avant la capture.');
  clearQueuedOrders(world,actor);delete actor.priorityWork;releaseDraftForOrder346(world,actor);
  startRescue(world,actor,proposal,true,true);return {ok:true};
}
/** All possessions are preflighted at the actual destination before the status
 * transition. A full floor postpones capture without changing identity or RNG. */
const visitorDetention=(world:World,patient:Pawn)=>world.schemaVersion>=384&&!!patient.visitor;
const capturePiles=(world:World,patient:Pawn)=>{const visitor=visitorDetention(world,patient);return world.piles.filter(p=>(p.owner.type==='pawn'||p.owner.type==='equipment'||visitor&&p.owner.type==='inventory')&&p.owner.pawnId===patient.id);};
const capturePacks=(world:World,patient:Pawn)=>visitorDetention(world,patient)?world.packed.filter(p=>p.owner.type==='inventory'&&p.owner.pawnId===patient.id):[];
export function planCaptureDrops(world:World,patient:Pawn):DropPlan|null {
  const held=capturePiles(world,patient),packs=capturePacks(world,patient);
  const shadow={...world,piles:world.piles.map(p=>({...p,owner:{...p.owner}})),packed:world.packed.map(p=>({...p,owner:{...p.owner}}))};
  const placements=new Map<number,Cell>();
  for(const item of held){const copy=shadow.piles.find(p=>p.id===item.id)!;if(!dropRetainingIdentity(shadow,copy,patient)||copy.owner.type!=='ground')return null;placements.set(item.id,{x:copy.owner.x,z:copy.owner.z});}
  for(const item of packs){const copy=shadow.packed.find(p=>p.building.id===item.building.id)!,cell=furnitureDropCell(shadow,patient,patient.id);if(!cell)return null;assignPileOwner(copy,{type:'ground',...cell});placements.set(item.building.id,cell);}
  const drops=planCommandDrops(shadow,{type:'clear-orders',pawnId:patient.id});if(!drops)return null;
  // Use the same preflighted cells for every temporary/equipment owner.
  for(const [id,cell] of placements)drops.set(id,cell);
  return drops;
}
export function completeCapture(world:World,patient:Pawn,planned?:DropPlan,recapture259=false):boolean {
  if(patient.prisoner&&!recapture259)return true;
  const drops=planned??planCaptureDrops(world,patient);if(!drops)return false;
  const visitor=visitorDetention(world,patient),held=capturePiles(world,patient),packs=capturePacks(world,patient);
  if(held.some(item=>!drops.has(item.id))||packs.some(item=>!drops.has(item.building.id)))return false;
  if(!releaseWork(world,patient,drops,true))return false;
  for(const item of held){assignPileOwner(item,{type:'ground',...drops.get(item.id)!});if(visitor)setMaterialForbidden256(item,true);}
  for(const item of packs)assignPileOwner(item,{type:'ground',...drops.get(item.building.id)!});
  clearQueuedOrders(world,patient);delete patient.priorityWork;delete patient.draft;delete patient.flee;delete patient.equipmentDropPending;
  notifyKidnapLordHarm261(world,patient);
  if(visitor){notifyVisitorDetention384(world,patient);detachCapturedVisitor384(world,patient);}
  if(patient.assist482!==undefined)noteAssistLoss489(world,patient,'prisoner');
  patient.prisoner=createPrisonerState(world,patient);commitCapturedGuest259(world,patient);patient.bedId=null;delete patient.bedSlot;
  if(world.schemaVersion>=384)forgetLocalActorBed256(world,patient);
  if(patient.raid){patient.raid.goal=null;patient.raid.exiting=true;}
  return true;
}
