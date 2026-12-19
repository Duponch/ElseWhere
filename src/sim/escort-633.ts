/** Schema 633: WorkGiver_Warden_TakeToBed, escort branch (EscortPrisonerToBed,
 * JobDriver_TakeToBed with a standing prisoner). A secure prisoner that has no
 * usable bed where it stands, while a free prison bed exists in another room,
 * is taken there by a warden, who carries it as Core does. The task is a
 * rescue relationship marked `escort633`. */
import {prisonerSecure351} from './strip-351.ts';
import {isBedKind} from './bed-kinds.ts';
import {capturePrisonTopology,prisonRoom} from './prison-space.ts';
import {rescueBedAvailable,medicalBedPreference} from './medical-beds.ts';
import {carrierOf,rescueClaim,syncPatient,markHumanCarrierCandidatesDirty} from './rescue-state.ts';
import {patientClaimed} from './care-access.ts';
import {allowedAreaAllows} from './allowed-area-state.ts';
import {backgroundWorkRefusal} from './colonist-backgrounds.ts';
import {medicalWorkRefusal} from './health-rules.ts';
import {isColonist} from './affiliation.ts';
import {workPriority} from './work-types.ts';
import {preparePartyRelease292} from './party-release-292.ts';
import {cancelToxicVomit256} from './toxic-buildup-256.ts';
import {claimLocalActorBed256} from './actor-bed-local-256.ts';
import {updatePawnHealth} from './health.ts';
import {planCommandDrops,releaseWork} from './work-release.ts';
import {routeToCell,type Reachability} from './pathfinding.ts';
import type {NeedContext} from './needs.ts';
import type {Cell,Pawn,Structure,World} from './types.ts';

export const ESCORT_SCHEMA_633=633;
export interface EscortProposal633 {patientId:number;bedId:number;path:Cell[];escort633:true}

/** Secure, on its feet and not already the object of a release. */
export const escortable633=(p:Pawn):boolean=>prisonerSecure351(p)&&p.prisoner!.mode!=='release'&&p.state!=='dead'&&p.state!=='downed'&&!p.health?.death&&!p.mental?.crisis&&!p.burning;

const usable=(world:World,bed:Structure,prisoner:Pawn,wardenId:number):boolean=>
  isBedKind(bed.kind)&&!!bed.prisoner&&!bed.medical&&rescueBedAvailable(world,bed,prisoner,wardenId);

/** The free prison beds of other rooms, only when none is usable in this one. */
export function escortBeds633(world:World,warden:Pawn,prisoner:Pawn):Structure[] {
  if(Number(world.schemaVersion)<ESCORT_SCHEMA_633||!escortable633(prisoner))return [];
  const candidates=world.structures.filter(b=>usable(world,b,prisoner,warden.id));
  if(!candidates.length)return [];
  const map=capturePrisonTopology(world),room=prisonRoom(world,prisoner,map);
  if(room&&candidates.some(b=>prisonRoom(world,b,map)===room))return [];
  return candidates.filter(b=>allowedAreaAllows(world,warden,b));
}
export const escortWanted633=(world:World,warden:Pawn,prisoner:Pawn):boolean=>prisoner!==warden&&!carrierOf(world,prisoner.id)&&escortBeds633(world,warden,prisoner).length>0;

export function escortProposal633(world:World,warden:Pawn,prisoner:Pawn,reach:Reachability):EscortProposal633|undefined {
  if(!escortWanted633(world,warden,prisoner)||rescueClaim(world,prisoner.id,warden.id)||patientClaimed(world,prisoner.id,warden)||!allowedAreaAllows(world,warden,prisoner))return;
  const path=routeToCell(world,prisoner,reach);if(!path)return;
  const beds=escortBeds633(world,warden,prisoner).sort((a,b)=>Number(b.id===prisoner.bedId)-Number(a.id===prisoner.bedId)||medicalBedPreference(a)-medicalBedPreference(b)
    ||(a.x-prisoner.x)**2+(a.z-prisoner.z)**2-(b.x-prisoner.x)**2-(b.z-prisoner.z)**2||a.id-b.id);
  for(const bed of beds)if(routeToCell(world,bed,reach))return {patientId:prisoner.id,bedId:bed.id,path,escort633:true};
}

export function startEscort633(world:World,warden:Pawn,proposal:EscortProposal633):void {
  warden.rescue={patientId:proposal.patientId,bedId:proposal.bedId,phase:'approach',escort633:true};
  markHumanCarrierCandidatesDirty();
  warden.path=proposal.path;warden.state='moving';warden.planCooldown=0;
}

/** The warden's own authority over an accepted escort, shared with the save check. */
export function escortRefusal633(world:World,warden:Pawn,prisoner:Pawn|undefined,bed:Structure|undefined):string|undefined {
  if(!isColonist(warden)||warden.prisoner||warden.draft||medicalWorkRefusal(warden)||warden.mental?.crisis||warden.burning||warden.collapsePending
    ||!workPriority(warden,'warden')||backgroundWorkRefusal(warden,'warden'))return 'Geôlier indisponible.';
  if(!prisoner||prisoner===warden||!escortable633(prisoner)&&!(warden.rescue?.phase==='carry'&&prisonerSecure351(prisoner)&&prisoner.state==='downed'))return 'Prisonnier indisponible.';
  if(!bed||!usable(world,bed,prisoner,warden.id))return 'Lit de prison indisponible.';
}

/** Returns false when the relationship must be released. */
export function escortValid633(world:World,warden:Pawn):boolean {
  const task=warden.rescue!;
  return !escortRefusal633(world,warden,world.pawns.find(p=>p.id===task.patientId),world.structures.find(b=>b.id===task.bedId));
}

export function processEscort633(world:World,warden:Pawn,context:NeedContext):void {
  const task=warden.rescue!,prisoner=world.pawns.find(p=>p.id===task.patientId),bed=world.structures.find(b=>b.id===task.bedId);
  if(prisoner?.health&&!prisoner.health.death&&prisoner.health.tick<world.tick)updatePawnHealth(world,prisoner);
  if(!prisoner||!bed||escortRefusal633(world,warden,prisoner,bed)){releaseWork(world,warden);return;}
  warden.state='moving';
  if(task.phase==='approach'){
    if(warden.x!==prisoner.x||warden.z!==prisoner.z){context.move(prisoner,true);return;}
    if(prisoner.moveCooldown>0)return;
    // What the prisoner was doing ends at the pickup, its load stays on the floor.
    const drops=planCommandDrops(world,{type:'clear-orders',pawnId:prisoner.id});
    if(!drops||!releaseWork(world,prisoner,drops)){releaseWork(world,warden);return;}
    preparePartyRelease292(world,new Set([prisoner.id]),{finish:world.party292?.active?.organizerId===prisoner.id}).commit();
    prisoner.need=null;delete prisoner.medicalSleep;prisoner.path=[];
    if(prisoner.health)cancelToxicVomit256(prisoner.health);
    task.phase='carry';warden.path=[];warden.planCooldown=0;syncPatient(world,warden);
    context.event(`${warden.name} emmène ${prisoner.name} vers son lit de prison.`);
  }
  if(warden.x!==bed.x||warden.z!==bed.z){context.move(bed,true);syncPatient(world,warden);return;}
  delete warden.rescue;warden.path=[];warden.state='idle';warden.planCooldown=0;
  prisoner.motion=null;prisoner.moveCooldown=0;
  claimLocalActorBed256(world,prisoner,bed);
  if(prisoner.state==='downed')prisoner.need={kind:'sleep',phase:'sleep',bedId:bed.id,target:{x:bed.x,z:bed.z}};
  else {prisoner.need=null;prisoner.state='idle';prisoner.planCooldown=0;prisoner.needCooldown=0;}
  context.event(`${warden.name} a installé ${prisoner.name} dans un lit de prison.`);
}
