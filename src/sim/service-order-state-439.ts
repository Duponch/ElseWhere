import type {World,Pawn,Cell} from './types.ts';

export type ServiceKind439='open'|'eject-fuel'|'fill-in';
export interface ServiceDesignation439 {kind:ServiceKind439;targetId:number}
export interface ServiceTask439 extends ServiceDesignation439 {spot:Cell;phase:'approach'|'work'|'delegated';progressCore:number;lastWorkedAt:number}
export type ServiceCommand439={type:'service-order';kind:ServiceKind439;targetId:number;enabled:boolean};
export type ServiceWorld439=World&{service439?:ServiceDesignation439[]};
export type ServicePawn439=Pawn&{serviceTask439?:ServiceTask439};
export const isServiceKind439=(v:unknown):v is ServiceKind439=>v==='open'||v==='eject-fuel'||v==='fill-in';
export const sameService439=(a:ServiceDesignation439,b:ServiceDesignation439)=>a.kind===b.kind&&a.targetId===b.targetId;
export function serviceRecord439(v:unknown,keys:readonly string[]):v is Record<string,unknown>{
 if(!v||typeof v!=='object'||Array.isArray(v)||Object.getPrototypeOf(v)!==Object.prototype||Reflect.ownKeys(v).length!==keys.length)return false;
 return keys.every(k=>{const d=Object.getOwnPropertyDescriptor(v,k);return !!d&&d.enumerable&&Object.hasOwn(d,'value');});
}
const id=(v:unknown,max:number):v is number=>Number.isSafeInteger(v)&&Number(v)>0&&Number(v)<max;
export function validServiceDesignation439(v:unknown,nextId:number):v is ServiceDesignation439{return serviceRecord439(v,['kind','targetId'])&&isServiceKind439(v.kind)&&id(v.targetId,nextId);}
export function validServiceCommand439(v:unknown,nextId:number):v is ServiceCommand439{return serviceRecord439(v,['type','kind','targetId','enabled'])&&v.type==='service-order'&&isServiceKind439(v.kind)&&id(v.targetId,nextId)&&typeof v.enabled==='boolean';}
export function validServiceDesignationsField439(w:ServiceWorld439,version:number):boolean{
 const d=Object.getOwnPropertyDescriptor(w,'service439');if(!d)return !('service439'in w);
 if(version<439||!d.enumerable||!Object.hasOwn(d,'value')||!Array.isArray(d.value)||!d.value.length||d.value.length>w.structures.length*2||Reflect.ownKeys(d.value).length!==d.value.length+1)return false;
 const seen=new Set<string>();return d.value.every((v:unknown)=>{if(!validServiceDesignation439(v,w.nextId))return false;const key=v.kind+v.targetId;if(seen.has(key))return false;seen.add(key);return true;});
}
export function validServiceTaskField439(p:ServicePawn439,version:number,tick:number,nextId:number,width:number,height:number):boolean{
 const d=Object.getOwnPropertyDescriptor(p,'serviceTask439');if(!d)return !('serviceTask439'in p);
 if(version<439||!d.enumerable||!Object.hasOwn(d,'value')||!serviceRecord439(d.value,['kind','targetId','spot','phase','progressCore','lastWorkedAt']))return false;
 const t=d.value;if(!isServiceKind439(t.kind)||!id(t.targetId,nextId)||!serviceRecord439(t.spot,['x','z'])||!Number.isSafeInteger(t.spot.x)||!Number.isSafeInteger(t.spot.z)||Number(t.spot.x)<0||Number(t.spot.x)>=width||Number(t.spot.z)<0||Number(t.spot.z)>=height)return false;
 return ['approach','work','delegated'].includes(String(t.phase))&&typeof t.progressCore==='number'&&Number.isFinite(t.progressCore)&&(t.kind==='fill-in'||Number.isSafeInteger(t.progressCore))&&Number(t.progressCore)>=0&&Number(t.progressCore)<(t.kind==='fill-in'?6250:t.kind==='open'?300:120)
  &&(t.phase==='work'||t.progressCore===0)&&Number.isSafeInteger(t.lastWorkedAt)&&Number(t.lastWorkedAt)>=0&&Number(t.lastWorkedAt)<=tick&&(t.phase!=='delegated'||t.kind==='open');
}
/** Original raw boundaries, including registered/secondary map owners. */
export function validServiceTransport439(value:unknown,version:number):boolean{
 const active=new Set<object>();
 const walk=(v:unknown):boolean=>{
  if(!v||typeof v!=='object')return true;if(active.has(v))return false;active.add(v);
  if(!Array.isArray(v)&&Object.getPrototypeOf(v)!==Object.prototype)return false;
  for(const key of ['service439','serviceTask439'])if(key in v){const d=Object.getOwnPropertyDescriptor(v,key);if(version<439||!d?.enumerable||!Object.hasOwn(d,'value')||d.value===undefined)return false;}
  for(const key of Array.isArray(v)?Object.keys(v):['world','pawns','jobs','worldMaps','sites','map','secondarySite','campaignMap','campaign','worldGroups','groups','group','state','context','upserted']){
   const d=Object.getOwnPropertyDescriptor(v,key);if(!d){if(key in v)return false;continue;}if(!Object.hasOwn(d,'value')||!walk(d.value))return false;
  }
  active.delete(v);return true;
 };
 try{return walk(value);}catch{return false;}
}
