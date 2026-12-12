import {effectiveCore297} from './core-phase-297.ts';
import type {World,Cell} from './types.ts';

/** Core GroundSpawner keeps its real secondary-spawn deadline. The tunnel
 * owns no hidden hive or Pawn until that deadline actually completes. */
export interface InfestationTunnel461 extends Cell {
 id:number;madeAtCore:number;spawnAtCore:number;lastCore:number;
 spawnHive:boolean;insectsPoints:number;spawnedByInfestationThingComp:boolean;
 filthSpawnMtb:number;filthSpawnRadius:number;
}
export interface InfestationState461 {revision:1;tunnels:InfestationTunnel461[];lastIncidentCore?:number}
export type InfestationWorld461=World&{infestation461?:InfestationState461};
export const INFESTATION_SCHEMA_461=461;
export const INFESTATION_DELAY_461=Object.freeze({minimum:1560,maximum:1800});
export const infestationTunnelAt461=(w:InfestationWorld461,cell:Cell):InfestationTunnel461|undefined=>
 w.infestation461?.tunnels.find(t=>t.x===cell.x&&t.z===cell.z);

/** Lightweight projection for the existing resident event/inspection owner. */
export function infestationTunnelPresentation461(w:InfestationWorld461):readonly {id:number;kind:'infestation-tunnel';x:number;z:number;remainingCore:number;label:string}[] {
 return (w.infestation461?.tunnels??[]).map(t=>({id:t.id,kind:'infestation-tunnel',x:t.x,z:t.z,remainingCore:Math.max(0,t.spawnAtCore-effectiveCore297(w)),label:'Tunnel d’insectes'}));
}

const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype;
const integer=(v:unknown,min:number,max=Number.MAX_SAFE_INTEGER):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
function closed(v:unknown,keys:readonly string[],optional:readonly string[]=[]):v is Record<string,unknown>{
 return plain(v)&&Reflect.ownKeys(v).every(k=>typeof k==='string'&&(keys.includes(k)||optional.includes(k))&&Object.getOwnPropertyDescriptor(v,k)?.enumerable===true&&Object.hasOwn(Object.getOwnPropertyDescriptor(v,k)!,'value'))&&keys.every(k=>Object.hasOwn(v,k));
}
function dense(v:unknown):v is unknown[] {
 if(!Array.isArray(v)||Object.getPrototypeOf(v)!==Array.prototype||Reflect.ownKeys(v).length!==v.length+1)return false;
 for(let i=0;i<v.length;i++){const field=Object.getOwnPropertyDescriptor(v,String(i));if(!field||field.enumerable!==true||!Object.hasOwn(field,'value'))return false;}
 return true;
}
export function validInfestation461(value:unknown,version:number,w:Pick<World,'tick'|'nextId'|'width'|'height'|'schemaVersion'|'phaseCore297'>):boolean {
 if(!plain(value))return false;
 if(!Object.hasOwn(value,'infestation461'))return !('infestation461' in (value as object));
 const field=Object.getOwnPropertyDescriptor(value,'infestation461');
 if(version<INFESTATION_SCHEMA_461||!field?.enumerable||!Object.hasOwn(field,'value')||!closed(field.value,['revision','tunnels'],['lastIncidentCore']))return false;
 const state=field.value,now=effectiveCore297(w);
 if(state.revision!==1||!dense(state.tunnels)||state.tunnels.length>30||Object.hasOwn(state,'lastIncidentCore')&&!integer(state.lastIncidentCore,0,now))return false;
 const ids=new Set<number>(),cells=new Set<number>();
 for(const t of state.tunnels){
  if(!closed(t,['id','x','z','madeAtCore','spawnAtCore','lastCore','spawnHive','insectsPoints','spawnedByInfestationThingComp','filthSpawnMtb','filthSpawnRadius'])
   ||!integer(t.id,1,w.nextId-1)||ids.has(t.id)||!integer(t.x,0,w.width-1)||!integer(t.z,0,w.height-1)
   ||!integer(t.madeAtCore,0,now)||!integer(t.spawnAtCore,t.madeAtCore+1)||t.spawnAtCore<=now||t.lastCore!==now
   ||typeof t.spawnHive!=='boolean'||typeof t.spawnedByInfestationThingComp!=='boolean'||t.spawnedByInfestationThingComp&&Number(version)<580
   ||typeof t.insectsPoints!=='number'||!Number.isFinite(t.insectsPoints)||t.insectsPoints<0||Math.fround(t.insectsPoints)!==t.insectsPoints
   ||typeof t.filthSpawnMtb!=='number'||!Number.isFinite(t.filthSpawnMtb)||t.filthSpawnMtb<=0||Math.fround(t.filthSpawnMtb)!==t.filthSpawnMtb
   ||typeof t.filthSpawnRadius!=='number'||!Number.isFinite(t.filthSpawnRadius)||t.filthSpawnRadius<=0||t.filthSpawnRadius>80||Math.fround(t.filthSpawnRadius)!==t.filthSpawnRadius)return false;
  const cell=t.z*w.width+t.x;if(cells.has(cell))return false;ids.add(t.id);cells.add(cell);
 }
 return true;
}
