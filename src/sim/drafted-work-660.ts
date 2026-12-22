/* Schema 660: the work a drafted colonist may be ordered to do. Facts read
 * from RimWorld 1.6 Core:
 *  - FloatMenuOptionProvider_DraftedRepair: drafted only, one pawn, needs
 *    manipulation and a Construction skill that is not disabled; neither the
 *    Work tab nor the home area counts (RepairUtility.PawnCanRepairNow: a
 *    damaged, repairable building of the pawn's own faction);
 *  - WorkGiverDef Flick has canBeDoneWhileDrafted, with the ordinary checks of
 *    a work giver;
 *  - the pawn stays drafted, and waits once the job has ended.
 * The gestures are those of the ordinary jobs (JobDriver_Repair, JobDriver_Flick). */
import {targetBuildingPlayerUse263} from './world-target-building-263.ts';
import {backgroundSkillRefusal} from './colonist-backgrounds.ts';
import {footprintCells} from './definitions.ts';
import {roadPropCanRepair256} from './local-road-prop-ownership-256.ts';
import type {BodyAssessment} from './body-capacities.ts';
import {incrementRecord652} from './pawn-records-652.ts';
import {adjacent} from './pathfinding.ts';
import {advancePowerFlick} from './power-flick.ts';
import {advanceRepair} from './repairs.ts';
import {structureById} from './structure-navigation.ts';
import {isRepairableStructure} from './thing-damage-rules.ts';
import {releaseWork} from './work-release.ts';
import type {NeedContext} from './needs.ts';
import type {Cell,Job,Pawn,Structure,World} from './types.ts';

/** `repair` and the progress have the shape of the ordinary job, whose
 * functions are applied to this task as it is. */
export interface DraftedWork660 {progress:number;workRemainder?:number;repair?:{structureId:number;warmed?:true};flickJobId?:number}

export const draftedRepairable660=(w:World,p:Pawn,s:Structure):boolean=>!!s.damage&&isRepairableStructure(s)&&targetBuildingPlayerUse263(w,s)&&roadPropCanRepair256(w,s)&&!backgroundSkillRefusal(p,'construction');
export const draftedFlickJob660=(w:World,s:Structure):Job|undefined=>w.jobs.find(j=>j.kind==='flick'&&j.flick?.structureId===s.id);
/** The structure this drafted work holds. */
export const draftedWorkStructure660=(w:World,p:Pawn):number|undefined=>p.draftedWork660?.repair?.structureId??(p.draftedWork660?.flickJobId===undefined?undefined:w.jobs.find(j=>j.id===p.draftedWork660!.flickJobId)?.flick?.structureId);
const touches=(p:Pawn,s:Structure):boolean=>{const cells=footprintCells(s);return !cells.some(c=>c.x===p.x&&c.z===p.z)&&cells.some(c=>adjacent(p,c));};
export function startDraftedWork660(p:Pawn,task:DraftedWork660,path:Cell[]):void {p.draftedWork660=task;p.path=path;p.state=path.length?'moving':'working';p.planCooldown=0;}

/** One turn of the drafted work; false once it has ended. */
export function processDraftedWork660(w:World,p:Pawn,context:NeedContext,light:number,body:BodyAssessment|undefined):boolean {
 const task=p.draftedWork660;if(!task)return false;
 const end=():false=>{delete p.draftedWork660;p.path=[];p.state='idle';return false;};
 const flick=task.flickJobId===undefined?undefined:w.jobs.find(j=>j.id===task.flickJobId),s=structureById(w,task.repair?.structureId??flick?.flick?.structureId);
 if(!p.draft||!s||task.repair&&!draftedRepairable660(w,p,s))return end();
 if(p.moveCooldown>0)return true;
 if(!touches(p,s)){context.move(s,false);return true;}
 p.path=[];p.state='working';
 if(!flick){
  if(advanceRepair(w,p,task as unknown as Job,light,body)){end();context.event(`${p.name} a réparé l’ouvrage.`);}
  return true;
 }
 // An order takes the switch from whoever went there on its own.
 for(const other of w.pawns)if(other.jobId===flick.id)releaseWork(w,other);
 if(advancePowerFlick(w,flick)){incrementRecord652(w,p,'SwitchesFlicked');w.jobs=w.jobs.filter(j=>j!==flick);end();context.event(`${p.name} a actionné l’interrupteur.`);}
 return true;
}
/** Save check: absent below 660, one kind of work, on a drafted colonist. */
export function validDraftedWork660(raw:Record<string,unknown>,version:number,nextId:number):boolean {
 if(!Object.hasOwn(raw,'draftedWork660'))return true;
 const v=raw.draftedWork660 as Record<string,unknown>|null,id=(n:unknown)=>Number.isSafeInteger(n)&&Number(n)>0&&Number(n)<nextId;
 if(version<660||!raw.draft||!v||typeof v!=='object'||Array.isArray(v)||Object.getPrototypeOf(v)!==Object.prototype
  ||Reflect.ownKeys(v).some(k=>typeof k!=='string'||!['progress','workRemainder','repair','flickJobId'].includes(k)))return false;
 if(!Number.isSafeInteger(v.progress)||Number(v.progress)<0||Number(v.progress)>80||Object.hasOwn(v,'workRemainder')&&(!Number.isSafeInteger(v.workRemainder)||Number(v.workRemainder)<=0))return false;
 if(Object.hasOwn(v,'flickJobId'))return !Object.hasOwn(v,'repair')&&id(v.flickJobId);
 const r=v.repair as Record<string,unknown>|null;
 return !!r&&typeof r==='object'&&!Array.isArray(r)&&Reflect.ownKeys(r).every(k=>k==='structureId'||k==='warmed')&&id(r.structureId)&&(!Object.hasOwn(r,'warmed')||r.warmed===true);
}
