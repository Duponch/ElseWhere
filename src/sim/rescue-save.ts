import {isDoubleBedKind} from './bed-kinds.ts';
import { escortRefusal633 } from './escort-633.ts';
import { medicalWorkRefusal } from './health-rules.ts';
import { isColonist } from './affiliation.ts';
import { captureReason } from './capture.ts';
import { arrestReason,custodyCell660 } from './arrest.ts';
import { podCarryTarget658 } from './pod-carry-658.ts';
import { rescueBedAvailable } from './medical-beds.ts';
import { wantsRescue,rescueContinuationReason,isDraftedRescue } from './rescue.ts';
import { validDraftShape,validateDrafting } from './drafting-save.ts';
import { patientClaimed } from './care-access.ts';
import { canStandAt } from './furniture-travel.ts';
import { capturePrisonTopology,prisonRoom } from './prison-space.ts';
import { carrierOf } from './rescue-state.ts';
import { visitorCarryPatient389 } from './visitor-carry-389.ts';
import { workPriority } from './work-types.ts';
import type { Cell,World } from './types.ts';
import type { TravelSegment } from './movement.ts';

export const sameRescueEdge=(a:TravelSegment|null|undefined,b:TravelSegment|null|undefined):boolean=>!a||!b?!a&&!b:
  a.start===b.start&&a.end===b.end&&a.terrainDelay===b.terrainDelay&&a.speedFactor===b.speedFactor&&a.coreMove297===b.coreMove297&&a.coreMoveWalk297===b.coreMoveWalk297&&a.from.x===b.from.x&&a.from.z===b.from.z&&a.to.x===b.to.x&&a.to.z===b.to.z
  &&(a.stagger?.length??0)===(b.stagger?.length??0)&&(!a.stagger||a.stagger.every((s,i)=>s.start===b.stagger![i].start&&s.end===b.stagger![i].end))
  &&(a.stuns?.length??0)===(b.stuns?.length??0)&&(!a.stuns||a.stuns.every((s,i)=>s.start===b.stuns![i].start&&s.end===b.stuns![i].end));
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const cell=(v:unknown):v is Cell=>object(v)&&Object.keys(v).length===2&&Number.isSafeInteger(v.x)&&Number(v.x)>=0&&Number.isSafeInteger(v.z)&&Number(v.z)>=0;
const same=(a:Cell,b:Cell)=>a.x===b.x&&a.z===b.z;

export function validRescueShape(value:unknown,version:number):boolean {
  if(version<46||!value||typeof value!=='object'||Array.isArray(value))return false;
  const t=value as Record<string,unknown>,id=(v:unknown)=>Number.isSafeInteger(v)&&Number(v)>0;
  if(Object.hasOwn(t,'visitorExit389'))return version>=389&&t.visitorExit389===true&&Object.keys(t).length===4&&id(t.patientId)&&t.bedId===0&&(t.phase==='approach'||t.phase==='carry');
  if(Object.hasOwn(t,'hold633'))return version>=633&&t.hold633===true&&id(t.patientId)&&t.bedId===0&&(t.phase==='approach'||t.phase==='carry')
    &&(Object.hasOwn(t,'pod643')?version>=643&&t.phase==='carry'&&id(t.pod643)&&Object.keys(t).length===5:Object.keys(t).length===4);
  if(Object.hasOwn(t,'load658'))return version>=658&&Object.keys(t).length===4&&id(t.patientId)&&t.bedId===0&&id(t.load658)&&(t.phase==='approach'||t.phase==='carry');
  if(Object.hasOwn(t,'escort633'))return version>=633&&t.escort633===true&&(Object.hasOwn(t,'bedSlot')?version>=660&&(t.bedSlot===0||t.bedSlot===1)&&Object.keys(t).length===5:Object.keys(t).length===4)&&id(t.patientId)&&id(t.bedId)&&(t.phase==='approach'||t.phase==='carry');
  return Object.keys(t).every(k=>['patientId','bedId','phase',...(version>=86?['capture']:[]),...(version>=202?['release']:[]),...(version>=213?['arrest']:[]),...(version>=224?['bedSlot']:[])].includes(k))&&id(t.patientId)
    &&(!Object.hasOwn(t,'bedSlot')||version>=224&&(t.bedSlot===0||t.bedSlot===1)&&(version>=660||!Object.hasOwn(t,'capture')&&!Object.hasOwn(t,'arrest'))&&!Object.hasOwn(t,'release'))
    &&(!Object.hasOwn(t,'arrest')||version>=213&&t.arrest===true&&!Object.hasOwn(t,'capture')&&!Object.hasOwn(t,'release'))
    &&(t.release===undefined?id(t.bedId):version>=202&&t.bedId===0&&!Object.hasOwn(t,'capture')&&!Object.hasOwn(t,'arrest')&&object(t.release)&&Object.keys(t.release).length===2&&cell(t.release.drop)&&cell(t.release.exit))
    &&(t.phase==='approach'||t.phase==='carry')&&(t.capture===undefined||version>=86&&t.capture===true);
}
/** Shapes have passed first. Cross-references must describe a single physical
 * person, never a second actor or a resource owned by the rescuer. */
export function validateRescues(world:World,onlyArrestDomain=false,onlyBedIds?:ReadonlySet<number>,onlyPatientIds?:ReadonlySet<number>):string[] {
  const errors:string[]=[],patients=new Set<number>(),beds=new Set<string>();
  for(const actor of world.pawns)if(actor.rescue){
    const t=actor.rescue,patient=world.pawns.find(p=>p.id===t.patientId),bed=world.structures.find(b=>b.id===t.bedId);
    if(onlyPatientIds&&!onlyPatientIds.has(t.patientId))continue;
    if(onlyBedIds&&!onlyBedIds.has(t.bedId))continue;
    const bedKey=isDoubleBedKind(bed?.kind)?`${t.bedId}:${t.bedSlot}`:String(t.bedId);
    const prospective=Object.hasOwn(t,'arrest')||Object.hasOwn(t,'visitorExit389')||!!(t.release&&patient&&isColonist(patient));
    if(onlyArrestDomain&&!prospective)continue;
    if((prospective||t.hold633!==undefined||t.escort633!==undefined||t.load658!==undefined)&&!validRescueShape(t,world.schemaVersion)){errors.push('Invalid rescue shape.');continue;}
    if(t.hold633){
      // Schema 633: a drafted colonist holds (or reaches) a downed person; no bed.
      if(!patient||patient===actor||patient.state==='dead'||patient.health?.death||patient.rescue||patients.has(t.patientId)||patientClaimed(world,t.patientId,actor)
        ||t.phase==='approach'&&patient.state!=='downed')errors.push('Invalid or duplicate held person.');
      if(!isColonist(actor)||actor.prisoner||!actor.draft||medicalWorkRefusal(actor)||actor.mental?.crisis||actor.burning||carrierOf(world,actor.id)
        ||actor.orders.active!==(t.phase==='approach'||t.pod643!==undefined?'rescue':null))errors.push('Invalid carry authority.');
      if(t.pod643!==undefined&&world.structures.find(s=>s.id===t.pod643)?.kind!=='transport-pod')errors.push('Invalid carry pod.');
    }else if(t.load658!==undefined){
      // Schema 658: a hauler takes a downed person or a prisoner to a pod; no bed.
      if(!patient||patient.rescue||patients.has(t.patientId)||patientClaimed(world,t.patientId,actor)||!podCarryTarget658(world,actor)||actor.orders.active!==null)errors.push('Invalid transport passenger carry.');
    }else if(t.escort633){
      if(!patient||patient.rescue||patients.has(t.patientId)||patientClaimed(world,t.patientId,actor)||escortRefusal633(world,actor,patient,bed))errors.push('Invalid prisoner escort.');
      if(beds.has(bedKey))errors.push('Invalid or duplicate escort bed.');
      beds.add(bedKey);
      if(actor.orders.active!==null)errors.push('Invalid escort authority.');
    }else if(t.visitorExit389){
      const group=world.visitors?.groups.find(g=>g.id===actor.visitor?.group);
      if(group?.lord389?.duty!=='take-wounded'||!patient||visitorCarryPatient389(world,actor)!==patient
        ||patients.has(t.patientId)||patient.rescue||patientClaimed(world,t.patientId,actor)||actor.orders.active!==null)
        errors.push('Invalid visitor evacuation task.');
    }else if(t.release){
      const carrier=patient&&carrierOf(world,patient.id);
      if(world.schemaVersion<202||t.bedId!==0||t.capture!==undefined||!patient||patient===actor||!patient.prisoner||patient.prisoner.mode!=='release'||patient.prisoner.releasedAt!==undefined
        ||patient.prisoner.escape||patient.state==='dead'||patient.state==='downed'||patient.health?.death||patient.mental?.crisis||patient.rescue||patients.has(t.patientId)||patientClaimed(world,t.patientId,actor)
        ||carrier&&(t.phase!=='carry'||carrier!==actor))errors.push('Invalid or duplicate prisoner release patient.');
      const {drop,exit}=t.release,inside=(c:Cell)=>cell(c)&&c.x<world.width&&c.z<world.height;
      const map=capturePrisonTopology(world),room=inside(drop)?map.at(drop.x,drop.z):undefined;
      const colony=!!patient&&isColonist(patient);
      if(!inside(drop)||!inside(exit)||!canStandAt(world,drop)||!canStandAt(world,exit)||room?.kind!=='space'
        ||(colony?world.schemaVersion<213||!same(drop,exit)||!!prisonRoom(world,drop,map):!room.touchesMapEdge||map.at(exit.x,exit.z)!==room
          ||!(exit.x===0||exit.z===0||exit.x===world.width-1||exit.z===world.height-1)))errors.push('Invalid prisoner release destination.');
      // A mobile patient may move after the guard in this tick. Approach
      // retains the last followed cell until travel replans on the next turn.
      if(t.phase==='carry'&&actor.path.length&&!same(actor.path.at(-1)!,drop))errors.push('Invalid prisoner release route.');
      if(!isColonist(actor)||actor.prisoner||medicalWorkRefusal(actor)||actor.draft||actor.mental?.crisis||actor.burning||actor.flee||actor.collapsePending||world.restRules==='legacy'&&actor.rest===0||carrierOf(world,actor.id)
        ||!workPriority(actor,'basic')&&!workPriority(actor,'warden')||actor.orders.active!==null)errors.push('Invalid prisoner release authority.');
    }else if(t.arrest){
      if(world.schemaVersion<213||!patient||patient===actor||arrestReason(world,actor,patient,true)||patient.rescue||patients.has(t.patientId)||patientClaimed(world,t.patientId,actor))errors.push('Invalid or duplicate arrest patient.');
      if(!bed||!patient||!rescueBedAvailable(world,bed,patient,actor.id,true,t.bedSlot)||beds.has(bedKey))errors.push('Invalid or duplicate arrest bed.');
      beds.add(bedKey);
      if(actor.orders.active!=='rescue'||actor.orders.queue.length||actor.priorityWork||actor.surgery||actor.animalCare||actor.animalHandling||actor.hunting||actor.research||actor.equipmentTask||actor.burial||actor.cleaning||actor.firefighting||actor.trade||actor.melee?.order||actor.shooting?.order||actor.tactics)errors.push('Invalid arrest authority.');
      if(t.phase==='carry'&&bed&&actor.path.length&&!same(actor.path.at(-1)!,custodyCell660(bed,t.bedSlot)))errors.push('Invalid arrest carry route.');
    }else{
      if(patient?.visitor&&!(world.schemaVersion>=384&&t.capture)&&(world.schemaVersion<237||t.capture||actor.orders.active!=='rescue'
        ||rescueContinuationReason(world,actor,patient)||t.phase==='carry'&&patient.visitor.medicalGuestAt===undefined))errors.push('Invalid visitor rescue admission or explicit authority.');
      if(!patient||patient===actor||(t.capture?!!captureReason(world,actor,patient,true):!wantsRescue(patient,actor.orders.active==='rescue'))||patient.rescue||patients.has(t.patientId)||world.schemaVersion>=233&&patientClaimed(world,t.patientId,actor))errors.push('Invalid or duplicate rescue patient.');
      if(!bed||!patient||!rescueBedAvailable(world,bed,patient,actor.id,!!t.capture,t.bedSlot)||beds.has(bedKey))errors.push('Invalid or duplicate rescue bed.');
      beds.add(bedKey);
      if(!isColonist(actor)||actor.prisoner||medicalWorkRefusal(actor)||(t.capture?actor.orders.active!=='rescue':(patient?.prisoner?actor.priorities.warden:actor.priorities.doctor)===0&&actor.orders.active!=='rescue'))errors.push('Invalid rescue or capture authority.');
    }
    patients.add(t.patientId);
    const idle633=!!t.hold633&&t.phase==='carry'&&actor.state==='idle';
    if(actor.jobId!==null||actor.cryptosleepTask||actor.need||actor.tend||actor.ward||actor.feed||actor.haul||actor.cooking||actor.recreation.task||actor.interruptedCargo||actor.state!=='moving'&&!idle633)errors.push('Rescue conflicts with actor activity.');
    if(patient&&t.phase==='carry'){
      if(patient.x!==actor.x||patient.z!==actor.z||patient.moveCooldown!==actor.moveCooldown||!sameRescueEdge(patient.motion,actor.motion))errors.push('Carried patient does not share carrier edge.');
      if(patient.need||patient.path.length||patient.medicalSleep)errors.push('Carried patient still uses a service.');
    }
  }
  return errors;
}

/** The Decoder checks only the prospective arrest/local-release owner. Older
 * rescue services keep their existing transport path and validation cost. */
export function validArrestRescueTransport(world:World):boolean {
  try{return validateRescues(world,true).length===0;}catch{return false;}
}

/** Only the new explicit mobilized Rescue authority acquires this transport
 * guard. No passive rescue provider or historical drafted activity is relaxed. */
export function validDraftedRescueTransport(world:World):boolean {
  try {
    const actors=world.pawns.filter(p=>p.draft&&p.rescue);
    if(!actors.length)return true;
    const actorIds=new Set<number>(),patientIds=new Set<number>();
    for(const actor of actors){
      if(!isDraftedRescue(world,actor)&&!actor.rescue?.hold633||!validDraftShape(actor.draft,world.schemaVersion,world)
        ||!validRescueShape(actor.rescue,world.schemaVersion)||actorIds.has(actor.id))return false;
      actorIds.add(actor.id);patientIds.add(actor.rescue!.patientId);
    }
    return !validateDrafting(world,actorIds).length&&!validateRescues(world,false,undefined,patientIds).length;
  }catch{return false;}
}
