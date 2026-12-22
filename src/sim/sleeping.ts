import {isDoubleBedKind,isGroundSleepingSpotKind} from './bed-kinds.ts';
import {humanRestGain} from './human-need-rates.ts';
import {targetBuildingPlayerUse263} from './world-target-building-263.ts';
import {claimLocalActorBed256,captureActorBeds256,actualBedOwners256,localBedClaimAvailable256,globalCivilBedShare256} from './actor-bed-local-256.ts';
import { allowedAreaServicesAllowed } from './allowed-area-services.ts';
import { captureAllowedArea } from './allowed-area-state.ts';
import { isBedKind } from './bed-kinds.ts';
import { bedSlotCell,bedSlotClaimed,civilBedShareAllowed,doubleBedRoles660,doubleBedUseRefused660,pawnBedPlace660,pawnBedSlot,occupiedMedicalBed401,type BedSlot } from './bed-slots.ts';
import { patientWork,patientProposal,startPatientRest,processPatientRest } from './patient-rest.ts';
import { advanceRoomRest,finishRoomRest } from './room-experience.ts';
import { capturePrisonTopology,prisonBedValid,prisonerAllowedCell } from './prison-space.ts';
import { deconstructionReserved } from './deconstruction-rules.ts';
import { BUILDING_MATERIALS } from './building-materials.ts';
import { bedRestEffectiveness } from './furniture-stats.ts';
import { canStandAt } from './furniture-travel.ts';
import { routeCost, routeToCell, type Reachability } from './pathfinding.ts';
import { footprintCells } from './definitions.ts';
import { BED_REST_PER_TICK, GROUND_REST_PER_TICK,SIMPLE_BED_QUALITY_REST_SCHEMA_526 } from './rest.ts';
import { scheduleWakes, wantsSleep } from './schedule.ts';
import { reservedServiceCells } from './service-reservations.ts';
import type { NeedContext } from './needs.ts';
import type { Cell, Pawn, Structure, World } from './types.ts';
import { structureById } from './structure-navigation.ts';
import {offerBedTelevision447} from './bed-joy-447.ts';
import {mapNeedLocalTicks467} from './map-need-cadence-467.ts';
import {GROUND_REST_SCHEMA_539,chooseGroundRest539} from './ground-rest-539.ts';
import {LAY_DOWN_WAKE_SCHEMA_541,canFallAsleep541,layDownReviewDue541} from './lay-down-541.ts';

const same = (a: Cell, b: Cell): boolean => a.x === b.x && a.z === b.z;
const NEED_INTERVAL = 20;

export type SleepingOfferDecision300='admitted'|'unavailable'|'pending';
// Ephemeral historical exits; never persisted and never a grant of rest.
type SleepingOfferResult300=SleepingOfferDecision300|'admitted-medical'|'unavailable-handled'|'unavailable-unhandled';

/** New proposal only: no existing sleep progress, no rest grant. */
function offerSleepingAfterServices300(world:World,pawn:Pawn,context:NeedContext,canPlan:boolean):SleepingOfferResult300 {
  let reach: Reachability | null;
  if (!pawn.need && wantsSleep(world, pawn) && canPlan && (world.restRules === 'legacy' || (pawn.jobId === null && !pawn.haul && !pawn.cooking&&!pawn.ward&&!pawn.feed&&!pawn.tend&&!pawn.rescue))) {
    const bedOwners=world.schemaVersion>=256?captureActorBeds256(world):undefined;
    const policy=captureAllowedArea(world,pawn);
    const allows=(cell:Cell)=>!policy||policy.has(cell.z*world.width+cell.x);
    const services = reservedServiceCells(world,pawn.id);
    const doublePlaces:{id:number;slot:BedSlot;target:Cell;rank:number}[]=[];
    // Schema 660: a prisoner takes any free place of a double prison bed.
    const cellMap=pawn.prisoner?capturePrisonTopology(world):undefined;
    const custody=(bed:Structure)=>!!cellMap&&!!bed.prisoner&&!bed.medical&&doubleBedRoles660(world.schemaVersion)&&prisonBedValid(world,bed,cellMap);
    for(const bed of world.structures)if(isDoubleBedKind(bed.kind)&&(civilBedShareAllowed(world,bed,pawn)||custody(bed))&&globalCivilBedShare256(world,bed,pawn,bedOwners)&&!deconstructionReserved(world,bed.id,pawn.id)){
      const owned=pawnBedSlot(pawn,bed);
      for(const slot of [0,1] as const){
        if(owned!==undefined&&owned!==slot)continue;
        const target=bedSlotCell(bed,slot);
        if(!target||!allows(target)||cellMap&&!prisonerAllowedCell(world,pawn,target,cellMap)||services.has(target.z*world.width+target.x)||bedSlotClaimed(world,bed,slot,pawn.id)||!localBedClaimAvailable256(world,bed,pawn,slot,bedOwners))continue;
        doublePlaces.push({id:bed.id,slot,target,rank:owned===slot?0:bed.prisoner?2:(bedOwners?actualBedOwners256(bedOwners,bed.id).some(p=>p.state!=='dead'):world.pawns.some(p=>p.bedId===bed.id&&p.state!=='dead'))?1:2});
      }
    }
    // Transit does not claim bed ownership; only a sleep reservation excludes another sleeper.
    const ownedBed = world.structures.find(item => item.id === pawn.bedId && isBedKind(item.kind)&&!isDoubleBedKind(item.kind)&&allows(item));
    const ownedTarget=doublePlaces.find(place=>place.rank===0)?.target??ownedBed;
    const medical=patientWork(pawn,world.schemaVersion);
    reach = context.search( !medical&&ownedTarget ? new Set([ownedTarget.z * world.width + ownedTarget.x]) : undefined);
    if (!reach) return 'pending';
    // A wounded sleeper may use a medical bed. Do not fall back to the floor
    // merely because the sleep provider runs before the ordinary work planner.
    const patient=medical?patientProposal(world,pawn,reach):undefined;
    if(patient){if(!context.release())return 'pending';startPatientRest(world,pawn,patient);return 'admitted-medical';}
    const owners = new Map(world.pawns.filter(other => other.bedId !== null).map(other => [other.bedId, other.id]));
    const reserved = new Set(world.pawns.filter(other => other.id !== pawn.id && other.need?.kind === 'sleep').map(other => other.need?.kind === 'sleep' ? other.need.bedId : null));
    let best: { id: number; slot?:BedSlot; path: Cell[]; target: Cell; rank: number; cost:number } | undefined;
    for(const place of doublePlaces){
      const path=routeToCell(world,place.target,reach);if(!path)continue;
      const cost=routeCost(world,path,reach);
      if(!best||place.rank<best.rank||place.rank===best.rank&&(cost<best.cost||cost===best.cost&&(place.id<best.id||place.id===best.id&&place.slot<(best.slot??0))))best={...place,path,cost};
    }
    const topology=pawn.prisoner?capturePrisonTopology(world):undefined;
    for (const bed of world.structures) {
      if(isDoubleBedKind(bed.kind)||!allows(bed)||!localBedClaimAvailable256(world,bed,pawn,undefined,bedOwners))continue;
      if (!isBedKind(bed.kind) || bed.medical || !!bed.prisoner!==!!pawn.prisoner || pawn.prisoner&&(!prisonBedValid(world,bed,topology)||!prisonerAllowedCell(world,pawn,bed,topology)) || world.pawns.some(p=>p.rescue?.bedId===bed.id) || deconstructionReserved(world,bed.id,pawn.id) || reserved.has(bed.id) || services.has(bed.z*world.width+bed.x) || (owners.has(bed.id) && owners.get(bed.id) !== pawn.id)) continue;
      const path = routeToCell(world, bed, reach);
      const rank = pawn.bedId === bed.id?0:2;
      if(path){const cost=routeCost(world,path,reach);if(!best||rank<best.rank||rank===best.rank&&(cost<best.cost||cost===best.cost&&bed.id<best.id))best={id:bed.id,path,target:{x:bed.x,z:bed.z},rank,cost};}
    }
    if (!context.release()) return 'pending';
    if (best) {
      claimLocalActorBed256(world,pawn,structureById(world,best!.id)!,best.slot);
      pawn.need = { kind: 'sleep', phase: 'travel', bedId: best.id, target: best.target };
      pawn.path = best.path; pawn.state = 'moving'; pawn.planCooldown = 0;
    } else {
      let target: Cell = { x: pawn.x, z: pawn.z }, path: Cell[] = [];
      const reservedGround=world.schemaVersion>=GROUND_REST_SCHEMA_539;
      if(reservedGround){
        const spot=chooseGroundRest539(world,pawn,reach,services,allows,topology);
        if(!spot){pawn.needCooldown=NEED_INTERVAL;return allows(pawn)?'unavailable-handled':'unavailable-unhandled';}
        ({target,path}=spot);
      }else{
        const bedCells = new Set(world.structures.filter(item => isBedKind(item.kind)).flatMap(item => footprintCells(item).map(cell => cell.z * world.width + cell.x)));
        if (!allows(pawn)||bedCells.has(pawn.z * world.width + pawn.x)||world.schemaVersion>=22&&!canStandAt(world,pawn)) {
          const candidates = [ { x: pawn.x, z: pawn.z - 1 }, { x: pawn.x + 1, z: pawn.z }, { x: pawn.x, z: pawn.z + 1 }, { x: pawn.x - 1, z: pawn.z } ];
          const groundTopology=pawn.prisoner?capturePrisonTopology(world):undefined;
          const free = candidates.find(cell => allows(cell)&&prisonerAllowedCell(world,pawn,cell,groundTopology) && !bedCells.has(cell.z * world.width + cell.x) && canStandAt(world,cell) && !world.pawns.some(other => same(other, cell)) && routeToCell(world, cell, reach!) !== null);
          if (!free) { pawn.needCooldown = NEED_INTERVAL; return allows(pawn)?'unavailable-handled':'unavailable-unhandled'; }
          target = free; path = routeToCell(world, target, reach)!;
        }
      }
      pawn.need = { kind: 'sleep', phase: path.length ? 'travel' : 'sleep', bedId: null, target,...reservedGround?{groundReserved539:true as const}:{} };
      pawn.path = path; pawn.planCooldown = 0; pawn.state = path.length ? 'moving' : 'sleeping';
      context.event(`${pawn.name} dort au sol : aucun lit disponible et accessible.`);
    }
    return 'admitted';
  }
  return 'unavailable';
}

/** Existing tasks are unavailable to the NEW-task API without cancellation.
 * Same new-admission predicates/claims; no continuation or rest gain. */
export function offerSleeping300(world:World,pawn:Pawn,context:NeedContext,canPlan:boolean):SleepingOfferDecision300 {
  if(pawn.need)return 'unavailable';
  if(!allowedAreaServicesAllowed(world,pawn)){context.release();return 'unavailable';}
  const result=offerSleepingAfterServices300(world,pawn,context,canPlan);
  return result==='admitted-medical'?'admitted':result==='unavailable-handled'||result==='unavailable-unhandled'?'unavailable':result;
}

function continueSleepingAfterServices300(world:World,pawn:Pawn,context:NeedContext):boolean {
  if (pawn.need?.kind === 'sleep') {
    const task = pawn.need;
    const bed = task.bedId === null ? null : world.structures.find(item => item.id === task.bedId && isBedKind(item.kind));
    const nativeLayDown=world.schemaVersion>=LAY_DOWN_WAKE_SCHEMA_541&&!task.medical&&!bed?.medical;
    const review=nativeLayDown&&task.phase==='sleep'&&layDownReviewDue541(world,pawn);
    if ((!nativeLayDown||review)&&scheduleWakes(world, pawn) || !nativeLayDown&&world.restRules === 'adult' && task.phase === 'travel' && pawn.hunger <= 0) {
      // Passive emergency cargo is independent of sleep. A full floor must not
      // prevent waking or reset the bounded drop retry on every awake tick.
      if(pawn.interruptedCargo){finishRoomRest(world,pawn);pawn.need=null;pawn.state='idle';pawn.needCooldown=0;}
      else {if(!context.release())return true;pawn.needCooldown=0;pawn.planCooldown=0;}
      return false;
    }
    const retained=bed&&pawn.bedId!==bed.id&&pawn.state==='sleeping'&&task.phase==='sleep'&&occupiedMedicalBed401(world.schemaVersion,pawn,bed);
    const slot=bed?pawnBedPlace660(pawn,bed):undefined;
    const head=bed&&(retained||slot!==undefined)?bedSlotCell(bed,slot??0):undefined;
    if (task.bedId !== null && (!bed || !targetBuildingPlayerUse263(world,bed)|| pawn.bedId !== bed.id&&!retained || !head || !same(head, task.target)||isDoubleBedKind(bed.kind)&&doubleBedUseRefused660(world,bed,pawn,slot!))) { if (!context.release()) return true; return true; }
    if (!same(pawn, task.target)) {
      if(task.groundReserved539&&!canStandAt(world,task.target)){context.release();return true;}
      context.move(task.target, true); return true;
    }
    if((nativeLayDown||task.groundReserved539||bed?.kind==='bedroll'||isDoubleBedKind(bed?.kind)||bed?.kind==='sleeping-spot')&&(pawn.moveCooldown>0||pawn.motion&&pawn.motion.end>world.tick))return true;
    if (task.phase === 'travel') context.event(`${pawn.name} s’allonge ${bed ? 'dans son lit' : 'au sol'}.`);
    const awake=nativeLayDown&&(pawn.state==='sleeping'?pawn.rest>=100:!canFallAsleep541(world,pawn));
    task.phase = 'sleep'; pawn.path = []; pawn.state = awake?'resting':'sleeping'; pawn.collapsePending = false; pawn.restZeroTicks = 0;
    advanceRoomRest(world,pawn);
    if(awake){
      if(!review)return true;
      if(bed&&offerBedTelevision447(world,pawn,bed,context))return true;
      if(!context.release())return true;
      pawn.needCooldown=0;pawn.planCooldown=0;
      return false;
    }
    const elapsed=mapNeedLocalTicks467(world.schemaVersion,pawn.id,world.tick);
    if(elapsed)pawn.rest=Math.min(100,pawn.rest+(bed&&!isGroundSleepingSpotKind(bed.kind)?BED_REST_PER_TICK*(world.schemaVersion>=SIMPLE_BED_QUALITY_REST_SCHEMA_526||bed.ancientBed409||bed.kind==='bedroll'||bed.kind==='hospital-bed'||isDoubleBedKind(bed.kind)?bedRestEffectiveness(bed):BUILDING_MATERIALS[bed.material??'wood'].restFactor):GROUND_REST_PER_TICK)*humanRestGain(pawn,world.schemaVersion)*elapsed);
    if (pawn.rest >= 100) {
      if(nativeLayDown){pawn.state='resting';return true;}
      if(bed&&world.schemaVersion>=447){
        pawn.state='resting';
        if(offerBedTelevision447(world,pawn,bed,context))return true;
      }
      finishRoomRest(world,pawn);pawn.need = null; pawn.state = 'idle'; pawn.planCooldown = 0; pawn.needCooldown = 0;
    }
    return true;
  }
  return false;
}

/** Existing task only. Collapse physiology remains in Needs before admission. */
export function continueSleeping300(world:World,pawn:Pawn,context:NeedContext):boolean {
  if(!allowedAreaServicesAllowed(world,pawn)){context.release();return false;}
  if(pawn.need?.kind==='sleep'&&pawn.need.medical)return processPatientRest(world,pawn,context);
  return continueSleepingAfterServices300(world,pawn,context);
}

/** Original macro order: includes immediate medical/ordinary progress after
 * admission and the no-floor handled return without an admitted task. */
export function processSleeping(world:World,pawn:Pawn,context:NeedContext,canPlan:boolean):boolean {
  if(!allowedAreaServicesAllowed(world,pawn)){context.release();return false;}
  if(pawn.need?.kind==='sleep'&&pawn.need.medical)return processPatientRest(world,pawn,context);
  const result=offerSleepingAfterServices300(world,pawn,context,canPlan);
  if(result==='pending'||result==='unavailable-handled')return true;
  if(result==='unavailable-unhandled')return false;
  if(result==='admitted-medical')return processPatientRest(world,pawn,context);
  return continueSleepingAfterServices300(world,pawn,context);
}
