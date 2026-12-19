/** Schema 643: from the arms of a drafted colonist into a cryptosleep casket,
 * as Core 1.6 FloatMenuOptionProvider_CarryingPawn (CarryToCryptosleepCasket)
 * and JobDriver_CarryToCryptosleepCasket do it: the carrier, still drafted,
 * walks to the casket's interaction cell with the person, works 500 ticks,
 * then the person is inside. The walk and the work are the schema 271 casket
 * carry (`cryptosleepTask`), marked `drafted643`, started in the carry phase. */
import {heldPatient633} from './carry-state-633.ts';
import {carryActorRefusal633} from './carry-633.ts';
import {cryptosleepClaim271,cryptosleepHuman271,cryptosleepTravelRefusal271} from './cryptosleep-intent-271.ts';
import {cryptosleepInteraction271,isPlayerCasket271,type PlayerCasket271} from './cryptosleep-state-271.ts';
import {deconstructionReserved} from './deconstruction-rules.ts';
import {releaseDraftForOrder346} from './drafted-orders-346.ts';
import {orderedTargetClaimed378} from './order-types.ts';
import {blockedCells,canStopAt,reachableCells,routeToCell,type Reachability} from './pathfinding.ts';
import {markHumanCarrierCandidatesDirty,syncPatient} from './rescue-state.ts';
import {reservedServiceCells} from './service-reservations.ts';
import {allowedAreaReason} from './allowed-area-state.ts';
import type {Cell,CommandResult,World,Pawn} from './types.ts';

export const CARRIED_CASKET_SCHEMA_643=643;
export type CarriedCasketCommand643={type:'order-carried-to-casket643';pawnId:number;casketId:number};

const fail=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});

/** The admission of CarryToCasket: a held person, an empty casket nobody
 * else uses, and a reachable interaction cell. Elsewhere's casket accepts a
 * free adult colonist only (schema 271), not the prisoners and animals Core
 * also accepts. */
export function carriedToCasketReason643(world:World,actor:Pawn,casketId:number,reach?:Reachability):string|{path:Cell[]} {
  if(Number(world.schemaVersion)<CARRIED_CASKET_SCHEMA_643)return 'Placer une personne portée dans un caisson n’est pas disponible dans cette partie.';
  const patient=heldPatient633(world,actor);if(!patient)return 'Ce colon ne porte personne.';
  const refusal=carryActorRefusal633(world,actor);if(refusal)return refusal;
  const casket=world.structures.find((s):s is PlayerCasket271=>s.id===casketId&&isPlayerCasket271(s));
  if(!casket?.cryptosleep)return 'Caisson de cryptosommeil de colonie introuvable.';
  if(casket.cryptosleep.human)return 'Ce caisson est occupé.';
  if(cryptosleepClaim271(world,casket.id,actor.id)||deconstructionReserved(world,casket.id,actor.id)||orderedTargetClaimed378(world,'structure',casket.id,actor.id))return 'Ce caisson est déjà réservé.';
  if(!cryptosleepHuman271(patient))return 'Ce caisson n’accepte qu’un colon adulte libre.';
  const travel=cryptosleepTravelRefusal271(world,patient);if(travel)return travel;
  const cell=cryptosleepInteraction271(casket),area=allowedAreaReason(world,actor,cell);if(area)return area;
  const reserved=reservedServiceCells(world,actor.id);if(reserved.has(cell.z*world.width+cell.x))return 'La case d’interaction est déjà réservée.';
  const map=reach??reachableCells(world,actor,blockedCells(world),reserved);
  const path=canStopAt(world,cell,map)?routeToCell(world,cell,map):null;
  return path?{path}:'La vraie case d’interaction est inaccessible.';
}

export function applyCarriedToCasket643(world:World,command:CarriedCasketCommand643):CommandResult {
  const actor=world.pawns.find(p=>p.id===command.pawnId);if(!actor)return fail('Colon introuvable.');
  const plan=carriedToCasketReason643(world,actor,command.casketId);if(typeof plan==='string')return fail(plan);
  const patient=heldPatient633(world,actor)!;
  releaseDraftForOrder346(world,actor);
  // The person stays in the arms: the hold becomes the casket carry.
  delete actor.rescue;
  actor.cryptosleepTask={casketId:command.casketId,action:'carry',phase:'carry',patientId:patient.id,progressCore:0,lastWorkedAt:world.tick,drafted643:true};
  markHumanCarrierCandidatesDirty();
  actor.orders.active=null;actor.path=plan.path;actor.state=plan.path.length?'moving':'working';actor.planCooldown=0;
  syncPatient(world,actor);
  return {ok:true};
}
