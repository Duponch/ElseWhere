import {BREACH_MAX_RANGE_614,type BreachLord614} from './raid-breach-614.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {mechGunBreach638} from './raid-arrival-638.ts';
import type {World} from './types.ts';

/** The longest burst of a machine's gun (the centipede gunner's minigun, 25). */
const MAX_BURST_SHOTS_638=25;

const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const integer=(v:unknown,min:number,max=Number.MAX_SAFE_INTEGER):v is number=>Number.isSafeInteger(v)&&Number(v)>=min&&Number(v)<=max;
const exactly=(v:Record<string,unknown>,required:readonly string[],optional:readonly string[]=[])=>
 required.every(k=>Object.hasOwn(v,k))&&Object.keys(v).every(k=>required.includes(k)||optional.includes(k));

/** Schema 614: a breach Lord (RaidGroup.breach614, MechanoidRaidGroup.breach614).
 * The path is the drawn PawnPath, start to destination, one step at a time;
 * its widened grids are rebuilt from it. Duties name owned members only. */
export function validBreachLord614(w:World,value:unknown,members:readonly number[]):value is BreachLord614 {
 const later=Number(w.schemaVersion)>=622,rocks=Number(w.schemaVersion)>=635,bursts=mechGunBreach638(w.schemaVersion);
 if(Number(w.schemaVersion)<614||!object(value)||!exactly(value,['smart','preferMelee','start','dest','radius','margin','path','perlinSeed','targetId','maxRange','duties'],[...later?['soloId']:[],...rocks?['harmed635']:[]]))return false;
 const size=w.width*w.height;
 // Schema 635: a breaching target may be natural rock, the id -(cell index + 1).
 const target=(v:unknown)=>integer(v,1,w.nextId-1)||rocks&&integer(v,-size,-1);
 const cell=(v:unknown):v is {x:number;z:number}=>object(v)&&Object.keys(v).length===2&&integer(v.x,0,w.width-1)&&integer(v.z,0,w.height-1);
 if(typeof value.smart!=='boolean'||typeof value.preferMelee!=='boolean'||!integer(value.radius,1,2)||!integer(value.margin,2,4)
  ||!integer(value.perlinSeed,-2147483648,2147483647)||typeof value.maxRange!=='number'||!(value.maxRange>0&&value.maxRange<=BREACH_MAX_RANGE_614)
  ||!Array.isArray(value.path)||!Array.isArray(value.duties))return false;
 const planned=value.start!==null;
 if(planned!==(value.dest!==null)||planned!==(value.path.length>0)||planned&&(!cell(value.start)||!cell(value.dest)))return false;
 if(value.targetId!==null&&(!planned||!target(value.targetId)))return false;
 const path=value.path as unknown[];
 for(let i=0;i<path.length;i++){
  const c=path[i];if(!integer(c,0,size-1))return false;
  if(i>0){const p=path[i-1] as number,dx=Math.abs(c%w.width-p%w.width),dz=Math.abs(Math.floor(c/w.width)-Math.floor(p/w.width));if(Math.max(dx,dz)!==1)return false;}
 }
 if(planned){
  const s=value.start as {x:number;z:number},d=value.dest as {x:number;z:number};
  if(path[0]!==s.z*w.width+s.x||path.length>1&&path.at(-1)!==d.z*w.width+d.x)return false;
 }
 let last=0;
 for(const duty of value.duties as unknown[]){
  if(!object(duty)||!integer(duty.id,last+1)||!members.includes(duty.id))return false;last=duty.id;
  // Schema 622: any duty keeps the breaching target of its member (Core never
  // clears Pawn_MindState.breachingTarget on a change of duty).
  if(duty.target!==undefined&&(duty.kind!=='breach'&&!later||!object(duty.target)||!exactly(duty.target,['id','post'])||!target(duty.target.id)||duty.target.post!==null&&!cell(duty.target.post)))return false;
  if(duty.kind==='breach'){
   if(!exactly(duty,['id','kind'],later?['target','shot','solo']:['target','shot'])||duty.solo!==undefined&&duty.solo!==true)return false;
   if(duty.shot!==undefined&&(!object(duty.shot)||!exactly(duty.shot,['untilCore'],bursts?['cast','shots']:['cast'])||!integer(duty.shot.untilCore,0)||duty.shot.cast!==undefined&&duty.shot.cast!==true
    ||!object(duty.target)||(duty.target as Record<string,unknown>).post===null))return false;
   // Schema 638: a machine's burst under way (BurstShotCount - 1 at most, never cast).
   if(duty.shot!==undefined&&(duty.shot as Record<string,unknown>).shots!==undefined&&(!integer((duty.shot as Record<string,unknown>).shots,1,MAX_BURST_SHOTS_638-1)||(duty.shot as Record<string,unknown>).cast!==undefined))return false;
  }else if(duty.kind==='escort'){
   if(!exactly(duty,['id','kind','escortee','radius'],later?['target']:[])||!integer(duty.escortee,1)||duty.escortee===duty.id||!members.includes(duty.escortee)
    ||typeof duty.radius!=='number'||!(duty.radius>=15&&duty.radius<=19||duty.radius>=23&&duty.radius<=26))return false;
  }else if(duty.kind==='assault'){if(!exactly(duty,['id','kind'],later?['target']:[]))return false;}
  else return false;
 }
 // Schema 622: the solo attacker is one of the solo duties and a target is being attacked.
 // Schema 635: each machine's last external harm, sorted members, never in the future.
 if(value.harmed635!==undefined){
  const now=effectiveCore297(w);if(!Array.isArray(value.harmed635)||!value.harmed635.length)return false;let id=0;
  for(const h of value.harmed635 as unknown[])if(!object(h)||!exactly(h,['id','core'])||!integer(h.id,id+1)||!members.includes(h.id)||!integer(h.core,0,now))return false;else id=h.id;
 }
 if(value.soloId!==undefined&&(!integer(value.soloId,1)||value.targetId===null||!(value.duties as BreachLord614['duties']).some(d=>d.id===value.soloId&&d.kind==='breach'&&d.solo===true)))return false;
 return true;
}
