import {animalById379} from './animal-identity-directory-379.ts';
import {effectiveCore297} from './core-phase-297.ts';
import type {BedSlot,World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';

export interface PetRescue415 {
  animalId:number;
  patientId:number;
  kind:'human'|'animal';
  bedId:number;
  slot?:BedSlot;
  phase:'approach'|'carry';
}
export const petRescues415=(w:World)=>Array.isArray(w.wildlife?.petRescues415)?w.wildlife!.petRescues415:undefined;
export function petRescuerOf415(w:World,id:number,kind:PetRescue415['kind'],carryOnly=false,except?:number):WildAnimal|undefined {
  const task=petRescues415(w)?.find(r=>r?.kind===kind&&r.patientId===id&&r.animalId!==except&&(!carryOnly||r.phase==='carry'));
  return task?animalById379(w,task.animalId):undefined;
}
export function petRescueBedClaimed415(w:World,bedId:number,except:number|undefined,slot?:BedSlot):boolean {
  return petRescues415(w)?.some(r=>r.bedId===bedId&&r.animalId!==except&&(r.slot===undefined||slot===undefined||r.slot===slot))??false;
}

function human(w:World,id:number){return w.pawns.find(p=>p.id===id);}
function sameSegment(expected:unknown,actual:unknown,depth=0):boolean {
  if(expected===actual)return true;
  if(depth===4||!expected||!actual||typeof expected!=='object'||typeof actual!=='object'||Array.isArray(expected)!==Array.isArray(actual))return false;
  const keys=Object.keys(expected);
  return keys.length===Object.keys(actual).length&&keys.every(key=>Object.hasOwn(actual,key)
    &&sameSegment((expected as Record<string,unknown>)[key],(actual as Record<string,unknown>)[key],depth+1));
}
export function mirroredHumanPetMotion415(w:World,id:unknown,motion:unknown):boolean {
  if(w.schemaVersion<415||typeof id!=='number'||!Array.isArray(w.wildlife?.animals))return false;
  const task=petRescues415(w)?.find(r=>r?.kind==='human'&&r.patientId===id&&r.phase==='carry');
  if(!task)return false;
  const carrier=w.wildlife!.animals.find(a=>a?.id===task.animalId);
  return !!carrier?.motion&&sameSegment(carrier.motion,motion);
}
/** The animal patient of a pet rescue shares its carrier's edge: the segment
 * is the carrier's own (its speed, its timing), not one the patient walked. */
export function mirroredAnimalPetMotion415(w:World,id:unknown,motion:unknown):boolean {
  if(w.schemaVersion<415||typeof id!=='number'||!Array.isArray(w.wildlife?.animals))return false;
  const task=petRescues415(w)?.find(r=>r?.kind==='animal'&&r.patientId===id&&r.phase==='carry');
  if(!task)return false;
  const carrier=w.wildlife!.animals.find(a=>a?.id===task.animalId);
  return !!carrier?.motion&&sameSegment(carrier.motion,motion);
}
export function mirrorPetRescue415(w:World,task:PetRescue415,local=effectiveCore297(w)/10):number|undefined {
  if(task.phase!=='carry')return;
  const carrier=animalById379(w,task.animalId),patient=task.kind==='human'?human(w,task.patientId):animalById379(w,task.patientId);
  if(!carrier||!patient)return;
  const motion=carrier.motion??null,changed=patient.x!==carrier.x||patient.z!==carrier.z||!sameSegment(motion,patient.motion??null);
  if(changed){
    patient.x=carrier.x;patient.z=carrier.z;
    if('name'in patient){
      patient.motion=motion?{...motion,from:{...motion.from},to:{...motion.to}}:null;
    }else if(motion)patient.motion={...motion,from:{...motion.from},to:{...motion.to}};
    else delete patient.motion;
  }
  if('name'in patient)patient.moveCooldown=Math.max(0,(motion?.end??local)-local);
  return changed?patient.id:undefined;
}
export function retirePetRescueBed415(w:World,bedId:number):void {
  const tasks=petRescues415(w);
  if(tasks)for(const task of tasks.filter(r=>r.bedId===bedId))endPetRescue415(w,task);
}

export function endPetRescue415(w:World,task:PetRescue415):void {
  const state=w.wildlife,index=state?.petRescues415?.indexOf(task)??-1;if(!state||index<0)return;
  const a=animalById379(w,task.animalId);
  if(task.phase==='carry'){
    const patient=task.kind==='human'?human(w,task.patientId):animalById379(w,task.patientId);
    if(patient){
      const location=a?.motion&&a.motion.end>effectiveCore297(w)/10?a.motion.from:a;
      if(location){patient.x=location.x;patient.z=location.z;}
      if('name'in patient){patient.motion=null;patient.moveCooldown=0;}else delete patient.motion;
      patient.path=[];
    }
  }
  state.petRescues415!.splice(index,1);
  if(!state.petRescues415!.length)delete state.petRescues415;
  if(a){
    a.path=[];
    if(a.state==='moving'&&(!a.motion||a.motion.end<=effectiveCore297(w)/10))a.state='idle';
    a.nextDecision=w.tick+20;
  }
}
