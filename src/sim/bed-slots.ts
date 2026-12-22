import {isDoubleBedKind} from './bed-kinds.ts';
import {targetBuildingPlayerUse263} from './world-target-building-263.ts';
import type { BedSlot,Cell,Pawn,Structure,World } from './types.ts';
import {actualBedOwners256,captureActorBeds256,globalCivilBedShare256} from './actor-bed-local-256.ts';
import {registeredCampaign} from './world-map-context.ts';
export type { BedSlot } from './types.ts';

const directions:readonly Cell[]=[{x:0,z:1},{x:1,z:0},{x:0,z:-1},{x:-1,z:0}];
const bedKind=(bed:Structure)=>bed.kind==='sleeping-spot'||bed.kind==='bedroll'||bed.kind==='bed'||bed.kind==='hospital-bed'||isDoubleBedKind(bed.kind);
const civil=(pawn:Pawn)=> (pawn.faction??'colony')==='colony'&&!pawn.prisoner&&!pawn.visitor&&!pawn.raid&&!pawn.podRescue&&pawn.state!=='dead';
const same=(a:Cell,b:Cell)=>a.x===b.x&&a.z===b.z;

/** The anchor is head0. A durable slot never follows the rank of its owner. */
export const bedSlotsCount=(bed:Structure):1|2=>isDoubleBedKind(bed.kind)?2:1;
export function bedSlotCell(bed:Structure,slot:BedSlot):Cell|undefined {
  if(!bedKind(bed)||(slot!==0&&slot!==1)||slot>=bedSlotsCount(bed))return;
  const orientation=bed.orientation??0;
  if(!Number.isInteger(orientation)||orientation<0||orientation>3)return;
  const side=directions[(orientation+1)%4]!;
  return {x:bed.x+side.x*slot,z:bed.z+side.z*slot};
}
export function bedSlotBodyCenter(bed:Structure,slot:BedSlot):Cell|undefined {
  const head=bedSlotCell(bed,slot);if(!head)return;
  const direction=directions[bed.orientation??0]!;
  return {x:head.x+direction.x*.5,z:head.z+direction.z*.5};
}
export function pawnBedSlot(pawn:Pick<Pawn,'bedId'|'bedSlot'>,bed:Structure):BedSlot|undefined {
  if(pawn.bedId!==bed.id||!bedKind(bed))return;
  if(!isDoubleBedKind(bed.kind))return pawn.bedSlot===undefined?0:undefined;
  return pawn.bedSlot===0||pawn.bedSlot===1?pawn.bedSlot:undefined;
}
/** Schema 660: a double bed takes the medical and prison roles as a single one
 * does (Building_Bed has the same SleepingSlots whatever its role). */
export const doubleBedRoles660=(version:number):boolean=>Number(version)>=660;
/** The place a person uses: its own, or, in a medical double bed (which has no
 * owner), the one its rest or its television in bed is directed to. */
export function pawnBedPlace660(pawn:Pick<Pawn,'bedId'|'bedSlot'>&Partial<Pick<Pawn,'need'|'recreation'>>,bed:Structure):BedSlot|undefined {
  const own=pawnBedSlot(pawn,bed);
  if(own!==undefined||!bed.medical||!isDoubleBedKind(bed.kind))return own;
  const viewing=pawn.recreation?.task,target=pawn.need?.kind==='sleep'&&pawn.need.bedId===bed.id?pawn.need.target
    :viewing?.activity==='watch-television'&&viewing.televisionBedId446===bed.id?viewing.target:undefined;
  return target&&([0,1] as const).find(slot=>same(bedSlotCell(bed,slot)!,target));
}
/** Head of the place a person rests on in a double bed; undefined for a role
 * that did not exist before schema 660. */
export function doubleBedRestCell660(version:number,pawn:Parameters<typeof pawnBedPlace660>[0],bed:Structure):Cell|undefined {
  if((bed.medical||bed.prisoner)&&!doubleBedRoles660(version))return;
  const slot=pawnBedPlace660(pawn,bed);return slot===undefined?undefined:bedSlotCell(bed,slot);
}
/** Actual occupancy of a medical bed can survive the end of the
 * treatment intent. It grants neither a durable owner nor a travel claim. */
export function occupiedMedicalBed401(version:number,pawn:Pick<Pawn,'x'|'z'|'prisoner'>,bed:Structure):boolean {
  return version>=401&&bed.medical===true&&bedKind(bed)&&!!pawn.prisoner===!!bed.prisoner&&
    (isDoubleBedKind(bed.kind)?doubleBedRoles660(version)&&([0,1] as const).some(slot=>same(pawn,bedSlotCell(bed,slot)!)):same(pawn,bed));
}
/** The beneficiary, not the carrier, owns a rescue reservation. A person's
 * durable assignment, sleeping need and rescue are the same logical claim. */
/** `actorBeds`, when given, returns captureActorBeds256(registeredCampaign(world))
 * for this unchanged World: a reader asking about many slots of one World
 * captures the campaign's beds once instead of once per question. */
export function bedSlotClaimed(world:World,bed:Structure,slot:BedSlot,exceptPawnId?:number,actorBeds?:()=>ReturnType<typeof captureActorBeds256>):boolean {
  return firstBedSlotClaimant(world,bed,slot,exceptPawnId,actorBeds)!==undefined;
}
function firstBedSlotClaimant(world:World,bed:Structure,slot:BedSlot,exceptPawnId?:number,actorBeds?:()=>ReturnType<typeof captureActorBeds256>):number|null|undefined {
  const head=bedSlotCell(bed,slot);if(!head)return null;
  for(const pawn of world.pawns){
    if(pawn.id!==exceptPawnId&&pawn.state!=='dead'){
      if(!bed.medical&&pawnBedSlot(pawn,bed)===slot)return pawn.id;
      if(pawn.need?.kind==='sleep'&&pawn.need.bedId===bed.id&&same(pawn.need.target,head))return pawn.id;
      if(world.schemaVersion>=446&&(pawn.state==='recreating'||pawn.state==='moving')){
        const viewing=pawn.recreation?.task;
        if(viewing?.activity==='watch-television'&&viewing.televisionBedId446===bed.id&&same(viewing.target,head))return pawn.id;
      }
    }
    const rescue=pawn.rescue;
    if(rescue&&rescue.patientId!==exceptPawnId&&rescue.bedId===bed.id&&(isDoubleBedKind(bed.kind)?rescue.bedSlot===slot:slot===0))return rescue.patientId;
  }
  if(world.schemaVersion>=256&&!bed.medical)return actualBedOwners256(actorBeds?actorBeds():captureActorBeds256(registeredCampaign(world)),bed.id,isDoubleBedKind(bed.kind)?slot:undefined).find(p=>p.id!==exceptPawnId&&p.state!=='dead'&&!p.health?.death)?.id;
}
/** A synchronous read of one unchanged World (e.g. the guide's matching).
 * With no claimant every exception is free; otherwise only the first
 * claimant's own exception can possibly be free. Recheck that exception once
 * using exactly the ordinary provider, including all campaign owners. */
export function captureBedSlotClaimReader(world:World,bed:Structure,slot:BedSlot,actorBeds?:()=>ReturnType<typeof captureActorBeds256>):(exceptPawnId?:number)=>boolean {
  const claimant=firstBedSlotClaimant(world,bed,slot,undefined,actorBeds);
  if(claimant===null||claimant===undefined)return ()=>claimant===null;
  let another:boolean|undefined;
  return exceptPawnId=>exceptPawnId!==claimant||(another??=bedSlotClaimed(world,bed,slot,claimant,actorBeds));
}
/** Manual assignments do not require a relationship. This rule is only the
 * admission of a new owner by a sleep/patient provider into a shared bed. */
export function civilBedShareAllowed(world:World,bed:Structure,pawn:Pawn,actorBeds?:()=>ReturnType<typeof captureActorBeds256>):boolean {
  if(!isDoubleBedKind(bed.kind)||bed.medical||bed.prisoner||!civil(pawn)||!world.pawns.some(p=>p.id===pawn.id))return false;
  if(pawnBedSlot(pawn,bed)!==undefined)return true;
  if(world.schemaVersion>=256)return globalCivilBedShare256(world,bed,pawn,actorBeds?.());
  const owners=world.pawns.filter(p=>p.bedId===bed.id&&p.state!=='dead');
  if(!owners.length)return true;
  return owners.every(owner=>civil(owner)&&world.relationships?.links.some(link=>
    (link.kind==='lover'||link.kind==='spouse')&&(link.aId===pawn.id&&link.bId===owner.id||link.bId===pawn.id&&link.aId===owner.id)));
}
/** A place proposal, not a navigation/role verdict. Callers retain their
 * historical simple-bed availability/deconstruction/prison guards. */
export function bedSlotForPatient(world:World,bed:Structure,patient:Pawn,carrierId:number):BedSlot|undefined {
  if(!bedKind(bed))return;
  if(world.jobs.some(job=>(job.deconstruction?.structureId??job.furniture?.structureId)===bed.id&&job.reservedBy!==null&&job.reservedBy!==carrierId))return;
  if(isDoubleBedKind(bed.kind)){
    // Schema 660: RestUtility.CanUseBedNow reads the role of the bed, then its
    // free places; an operation is possible in any of them.
    const roles=doubleBedRoles660(world.schemaVersion);
    if(bed.medical||bed.prisoner?!roles||!!bed.prisoner!==!!patient.prisoner:!civilBedShareAllowed(world,bed,patient)||!roles&&!!patient.surgeryRequest)return;
    const owned=pawnBedPlace660(patient,bed);
    if(owned!==undefined)return bedSlotClaimed(world,bed,owned,patient.id)?undefined:owned;
    for(const slot of [0,1] as const)if(!bedSlotClaimed(world,bed,slot,patient.id))return slot;
    return;
  }
  if(!!bed.prisoner!==!!patient.prisoner)return;
  return bedSlotClaimed(world,bed,0,patient.id)?undefined:0;
}
/** Whether the person may go on using this place of a double bed. */
export function doubleBedUseRefused660(world:World,bed:Structure,pawn:Pawn,slot:BedSlot):boolean {
  return (bed.medical||bed.prisoner?!doubleBedRoles660(world.schemaVersion)||!!bed.prisoner!==!!pawn.prisoner:bedAssignmentReason(world,bed,pawn,slot)!==undefined)
    ||bedSlotClaimed(world,bed,slot,pawn.id);
}
export function bedAssignmentReason(world:World,bed:Structure,pawn:Pawn|null,slot:BedSlot):string|undefined {
  if(!targetBuildingPlayerUse263(world,bed))return 'Ce lit appartient à une autre faction.';
  if(!bedKind(bed)||!bedSlotCell(bed,slot))return 'Place de lit invalide.';
  if(bed.medical||bed.prisoner)return 'Ce lit ne permet pas une affectation civile.';
  if(isDoubleBedKind(bed.kind)&&pawn&&(!civil(pawn)||!world.pawns.some(p=>p.id===pawn.id)))return 'Cette place nécessite un colon libre présent.';
  if(pawn?.state==='dead')return 'Ce colon est décédé.';
}
