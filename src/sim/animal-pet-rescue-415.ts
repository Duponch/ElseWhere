import {animalBeds440,animalBedFits440,isAnimalFurnitureKind440} from './animal-beds-440.ts';
import {isAnimalBedKind440} from './animal-bed-kinds-440.ts';
import {activeThreat,hostileTo,isColonist} from './affiliation.ts';
import {animalById379} from './animal-identity-directory-379.ts';
import {animalClaimed} from './animal-rest-state.ts';
import {animalRestingSpot,animalSpotAvailable} from './animal-rest.ts';
import {animalBody} from './wildlife-health.ts';
import {readAnimalTraining282} from './animal-training-282.ts';
import {animalBodySize} from './animal-life.ts';
import {cancelToxicVomit256} from './toxic-buildup-256.ts';
import {claimLocalActorBed256} from './actor-bed-local-256.ts';
import {bedSlotCell} from './bed-slots.ts';
import {isBedKind,isDoubleBedKind} from './bed-kinds.ts';
import {footprintCells} from './definitions.ts';
import {medicalBedPreference,rescueBedAvailable,rescueBedPlaces} from './medical-beds.ts';
import {preparePartyRelease292} from './party-release-292.ts';
import {rescueClaim} from './rescue-state.ts';
import {wantsRescue} from './rescue.ts';
import {structureById,structuresOfKind} from './structure-navigation.ts';
import {endPetRescue415,mirrorPetRescue415,petRescues415,type PetRescue415} from './animal-rescue-ledger-415.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {thingHashOffset301} from './thing-interval-301.ts';
import type {BedSlot,Cell,Pawn,Structure,World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';

type Patient=Pawn|WildAnimal;
interface Destination {bed:Structure;cell:Cell;slot?:BedSlot}
interface RescueMovement {
  takeSearch():boolean;
  route(from:WildAnimal,cells:Cell[],rank?:(c:Cell)=>number):Cell[]|null|undefined;
  move():void;
}
const same=(a:Cell,b:Cell)=>a.x===b.x&&a.z===b.z;
const distance=(a:Cell,b:Cell)=>(a.x-b.x)**2+(a.z-b.z)**2;
const touch=(target:Cell,c:Cell)=>Math.abs(target.x-c.x)+Math.abs(target.z-c.z)<=1;
const touchCells=(c:Cell)=>[c,{x:c.x-1,z:c.z},{x:c.x+1,z:c.z},{x:c.x,z:c.z-1},{x:c.x,z:c.z+1}];
const human=(p:Patient):p is Pawn=>'name'in p;
const willing=(a:WildAnimal)=>!!a.domestic&&readAnimalTraining282(a,'rescue').learned
  &&animalBodySize(a)>=.65&&a.state!=='downed'&&a.state!=='dead'&&!a.burning&&!a.confusion&&!a.stun&&!a.flee
  &&a.shipCryptosleepHeldAt277===undefined;

function wantsAid(w:World,p:Patient):boolean {
  if(human(p))return isColonist(p)&&!p.prisoner&&wantsRescue(p);
  return !!p.domestic&&p.state==='downed'&&!p.health?.death&&!p.domestic.slaughter&&!animalRestingSpot(w,p);
}

function safePickup(w:World,p:Patient):boolean {
  const close=(c:Cell)=>distance(c,p)<=25**2;
  return !w.pawns.some(q=>activeThreat(q)&&hostileTo({faction:'colony'},q,w)&&close(q))
    &&!w.wildlife?.animals.some(q=>!!q.manhunter&&q.state!=='dead'&&q.state!=='downed'&&close(q))
    &&!w.mechanoids?.some(q=>q.state!=='dead'&&q.state!=='downed'&&close(q));
}

function destinations(w:World,a:WildAnimal,p:Patient):Destination[] {
  const candidates:Destination[]=human(p)?w.structures.flatMap(b=>rescueBedPlaces(w,b,p,a.id).map(place=>({bed:b,cell:place.cell,slot:place.bedSlot})))
    :animalBeds440(w).flatMap(b=>animalSpotAvailable(w,b,p,a.id)?[{bed:b,cell:{x:b.x,z:b.z}}]:[]);
  return candidates.sort((u,v)=>medicalBedPreference(u.bed)-medicalBedPreference(v.bed)
    ||distance(p,u.cell)-distance(p,v.cell)||u.bed.id-v.bed.id||(u.slot??0)-(v.slot??0));
}

function installPatient(w:World,p:Patient,task:PetRescue415,bed:Structure):void {
  const target=task.slot===undefined?bed:bedSlotCell(bed,task.slot)!;
  p.x=target.x;p.z=target.z;p.path=[];
  if(!bed.medical)claimLocalActorBed256(w,p,bed,task.slot);
  if(human(p)){
    p.motion=null;p.moveCooldown=0;
    p.need={kind:'sleep',phase:'sleep',bedId:bed.id,target:{x:target.x,z:target.z}};
  }else{
    delete p.motion;p.animalRest={spotId:bed.id,phase:'sleep'};p.nextDecision=w.tick;
  }
}

function pickup(w:World,p:Patient):void {
  p.path=[];
  if(p.health)cancelToxicVomit256(p.health);
  if(human(p)){
    preparePartyRelease292(w,new Set([p.id]),{finish:w.party292?.active?.organizerId===p.id}).commit();
    p.need=null;delete p.medicalSleep;
  }else{
    delete p.animalThermalRefuge288;delete p.animalRest;delete p.meal;delete p.mating;delete p.exiting;delete p.strike;
  }
}

function tryStart(w:World,a:WildAnimal,ctx:RescueMovement):PetRescue415|undefined {
  const candidates:Patient[]=[...w.pawns,...(w.wildlife?.animals??[])].filter(p=>p.id!==a.id&&p.state==='downed'&&distance(a,p)<=75**2
    &&wantsAid(w,p)&&!(human(p)?rescueClaim(w,p.id):animalClaimed(w,p.id))&&safePickup(w,p));
  candidates.sort((p,q)=>distance(a,p)-distance(a,q)||p.id-q.id);
  if(!candidates.length||!ctx.takeSearch())return;
  for(const p of candidates){
    const path=ctx.route(a,touchCells(p));if(!path)continue;
    const places=destinations(w,a,p);if(!places.length)continue;
    const contacts=new Map<number,{cell:Cell;place:Destination;rank:number}>();
    for(const [rank,place] of places.entries())for(const cell of footprintCells(place.bed).flatMap(touchCells)){
      if(cell.x<0||cell.z<0||cell.x>=w.width||cell.z>=w.height)continue;
      const key=cell.z*w.width+cell.x;if(!contacts.has(key))contacts.set(key,{cell,place,rank});
    }
    const origin=path.at(-1)??a;
    const onward=ctx.route({...a,x:origin.x,z:origin.z},[...contacts.values()].map(row=>row.cell),c=>contacts.get(c.z*w.width+c.x)?.rank??Infinity);
    if(!onward)continue;
    const end=onward.at(-1)??origin,dest=contacts.get(end.z*w.width+end.x)?.place;if(!dest)continue;
    const task:PetRescue415={animalId:a.id,patientId:p.id,kind:human(p)?'human':'animal',bedId:dest.bed.id,phase:'approach',
      ...dest.slot!==undefined?{slot:dest.slot}:{}};
    (w.wildlife!.petRescues415??=[]).push(task);
    // Core StartJob ends the LayDown job: the rescuer keeps no rest of its own.
    delete a.animalRest;if(a.state==='sleeping')a.state='idle';
    a.path=path;delete a.wander?.job;a.nextDecision=w.tick;
    return task;
  }
}

/** Schema 563, Core JobDriver_LayDown: the walk to the bed (Toils_Bed.GotoBed)
 * reviews no other job, and a lying animal reviews them only when its
 * 211-tick hash interval (Toils_LayDown) falls in this tick. JobGiver_RescueNearby
 * stands above the basic needs in the Animal think tree, so that review does
 * start a rescue. */
export const PET_RESCUE_REST_SCHEMA_563=563;
function restAllowsRescue563(w:World,a:WildAnimal):boolean {
  if(w.schemaVersion<PET_RESCUE_REST_SCHEMA_563)return true;
  if(a.animalRest?.phase==='travel')return false;
  if(!a.animalRest&&a.state!=='sleeping')return true;
  const offset=((effectiveCore297(w)|0)+thingHashOffset301(a.id))|0;
  return (offset%211+211)%211<10;
}

function holdsWanderDriver467(w:World,a:WildAnimal):boolean {
  const wander=a.wander?.job;
  if(wander?.kind==='wait')return wander.untilCore>w.tick*10;
  return wander?.kind==='goto'&&(a.path.length>0||(a.motion?.end??0)>w.tick);
}

export function processPetRescue415(w:World,a:WildAnimal,ctx:RescueMovement,mayStart:boolean):boolean {
  let task=petRescues415(w)?.find(r=>r.animalId===a.id);
  if(!willing(a)){
    if(task)endPetRescue415(w,task);
    return false;
  }
  if(!task&&mayStart&&a.nextDecision<=w.tick&&(w.schemaVersion<467||!holdsWanderDriver467(w,a))&&!a.haul&&!a.meal&&!a.defendMaster415&&animalBody(a).movingCapable&&restAllowsRescue563(w,a))
    task=tryStart(w,a,ctx);
  if(!task)return false;
  const p=task.kind==='human'?w.pawns.find(q=>q.id===task!.patientId):animalById379(w,task.patientId);
  const bed=structureById(w,task.bedId);
  if(!p||!bed||!wantsAid(w,p)||human(p)&&!!rescueClaim(w,p.id,a.id)||!human(p)&&animalClaimed(w,p.id,a.id)
    ||!(human(p)?rescueBedAvailable(w,bed,p,a.id,false,task.slot):animalSpotAvailable(w,bed,p,a.id))){
    endPetRescue415(w,task);return false;
  }
  if(a.motion&&(a.motion.end>w.tick))return true;
  if(task.phase==='approach'&&touch(p,a)&&(!p.motion||p.motion.end<=w.tick)){
    pickup(w,p);task.phase='carry';a.path=[];
    mirrorPetRescue415(w,task);
  }
  const targets=task.phase==='approach'?[p]:footprintCells(bed);
  const atContact=(cell:Cell)=>targets.some(target=>touch(target,cell));
  if(atContact(a)){
    if(task.phase==='carry'){
      endPetRescue415(w,task);installPatient(w,p,task,bed);
    }
    return true;
  }
  if(!a.path.length||!atContact(a.path.at(-1)!)){
    if(!ctx.takeSearch())return true;
    const path=ctx.route(a,targets.flatMap(touchCells));
    if(!path){endPetRescue415(w,task);return false;}
    a.path=path;
  }
  a.state='moving';ctx.move();
  mirrorPetRescue415(w,task);
  return true;
}

export function reconcilePetRescues415(w:World):void {
  for(const task of [...(petRescues415(w)??[])]){
    const a=animalById379(w,task.animalId),p=task.kind==='human'?w.pawns.find(q=>q.id===task.patientId):animalById379(w,task.patientId);
    if(!a||!willing(a)||!p||!wantsAid(w,p)||!structureById(w,task.bedId))endPetRescue415(w,task);
  }
}

export function validPetRescues415(w:World,version:number):boolean {
  const list=w.wildlife?.petRescues415;
  if(list===undefined)return !w.wildlife||!Object.hasOwn(w.wildlife,'petRescues415');
  if(version<415||!Array.isArray(list)||!list.length||list.length>w.wildlife!.animals.length)return false;
  const carriers=new Set<number>(),patients=new Set<number>(),beds=new Set<string>();
  for(const task of list){
    if(!task||typeof task!=='object'||Array.isArray(task)||Object.keys(task).some(k=>!['animalId','patientId','kind','bedId','slot','phase'].includes(k))
      ||!Number.isSafeInteger(task.animalId)||!Number.isSafeInteger(task.patientId)||!Number.isSafeInteger(task.bedId)
      ||task.animalId===task.patientId||!['human','animal'].includes(task.kind)||!['approach','carry'].includes(task.phase)
      ||carriers.has(task.animalId)||patients.has(task.patientId))return false;
    const a=animalById379(w,task.animalId),p=task.kind==='human'?w.pawns.find(q=>q.id===task.patientId):animalById379(w,task.patientId);
    const bed=structureById(w,task.bedId),slot=task.slot;
    if(!a||!p||!bed||!a.domestic||!readAnimalTraining282(a,'rescue').learned
      ||(human(p)?!isBedKind(bed.kind):!isAnimalBedKind440(bed.kind))||(slot!==undefined&&slot!==0&&slot!==1)
      ||isDoubleBedKind(bed.kind)!==(slot===0||slot===1)
      ||slot===undefined&&Object.hasOwn(task,'slot')||task.phase==='carry'&&!same(a,p))return false;
    const key=bed.id+':'+(slot??0);if(beds.has(key))return false;
    carriers.add(a.id);patients.add(p.id);beds.add(key);
  }
  return ![...carriers].some(id=>patients.has(id));
}
