import {nextMapHashTick481} from './raid-water-plan-481.ts';
import type {World} from './types.ts';

export const WATER_ARRIVAL_PRESENTATION_SCHEMA_511=511;
/** A confirmed DeferredSpawner effect at an original's physical destination. */
export interface WaterArrivalEvent511 {pawnId:number;core:number;x:number;z:number;kind:'mist'|'emerge';large:boolean}

export function validWaterArrivalEvent511(value:unknown,version:number,tick:number,width:number,height:number,nextId:number):value is WaterArrivalEvent511 {
 if(version<WATER_ARRIVAL_PRESENTATION_SCHEMA_511||!value||typeof value!=='object'||Object.getPrototypeOf(value)!==Object.prototype)return false;
 const row=value as Record<string,unknown>,keys=['pawnId','core','x','z','kind','large'];
 if(Reflect.ownKeys(row).length!==keys.length||keys.some(key=>{
  const field=Object.getOwnPropertyDescriptor(row,key);return !field?.enumerable||!Object.hasOwn(field,'value');
 }))return false;
 return Number.isSafeInteger(row.pawnId)&&Number(row.pawnId)>0&&Number(row.pawnId)<nextId
  &&Number.isSafeInteger(row.core)&&Number(row.core)>=0&&Math.floor(Number(row.core)/10)===tick
  &&Number.isSafeInteger(row.x)&&Number(row.x)>=0&&Number(row.x)<width
  &&Number.isSafeInteger(row.z)&&Number(row.z)>=0&&Number(row.z)<height
  &&(row.kind==='mist'||row.kind==='emerge')&&typeof row.large==='boolean';
}

export function validWaterArrivalField511(row:Record<string,unknown>,version:number,tick:number,width:number,height:number,nextId:number):boolean {
 const field=Object.getOwnPropertyDescriptor(row,'waterArrival511');
 return !!field&&field.enumerable===true&&Object.hasOwn(field,'value')&&validWaterArrivalEvent511(field.value,version,tick,width,height,nextId);
}

export function emitWaterArrival511(w:World,event:WaterArrivalEvent511):void {
 if(w.schemaVersion<WATER_ARRIVAL_PRESENTATION_SCHEMA_511)return;
 w.events.push({tick:w.tick,type:'command',message:event.kind==='mist'?'L’eau se trouble avant une arrivée.':'Un mécanoïde émerge de l’eau.',waterArrival511:event});
 if(w.events.length>80)w.events.shift();
}

interface PendingWaterRequest511 {startedAtCore:number;nextCore:number;mapUniqueId:number;intervalCore:number}
/** Core checks the pre-effect with its -40 hash offset independently of
 * the ordinary spawning congruence. Do not subtract 40 from a spawn date. */
export function nextWaterPresentationFrontier511(requests:readonly PendingWaterRequest511[],fromCore:number):number {
 let next=Infinity;
 for(const request of requests)next=Math.min(next,request.nextCore,
  nextMapHashTick481(Math.max(fromCore,request.startedAtCore),request.mapUniqueId,request.intervalCore,-40));
 return next;
}
