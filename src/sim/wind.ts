import { resourceAt } from './farming.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {tornadoFade421} from './tornado-state-421.ts';
import {structureFamily379} from './structure-family-379.ts';
import { WindObstructionView,windClearance,windPowerOutput } from './wind-rules.ts';
import {WIND_AUTO_CUT_SCHEMA_562,validWindAllowed562,windCutsPlant562} from './wind-auto-cut-562.ts';
import type { Cell,CommandResult,World } from './types.ts';

export interface WindState {revision:1;seed:number;originTick:number}
export interface WindTurbineState {autoCut:boolean;updateCounter:number;cachedWatts:number;/** Schema 562: Core autoCutFilter when it differs from the default. */allowed562?:string[]}
export const newWindState=(seed:number,tick=0):WindState=>({revision:1,seed:seed>>>0,originTick:tick});
export const newWindTurbineState=():WindTurbineState=>({autoCut:false,updateCounter:0,cachedWatts:0});
export function adoptWind(w:World):void {if(!w.wind)w.wind=newWindState(w.seed,w.tick);}
export function setWindAutoCut(w:World,id:number,enabled:unknown):CommandResult {
  const s=w.structures.find(s=>s.id===id&&s.kind==='wind-turbine');
  if(!s?.wind||typeof enabled!=='boolean')return {ok:false,code:'invalid-command',reason:'Éolienne ou coupe automatique invalide.'};
  s.wind.autoCut=enabled;return {ok:true};
}
/** The callback makes ordinary physical plant designations. It may change
 * jobs, never trees; clearance is not improved until their real removal. */
export function advanceWind(w:World,designate:(cell:Cell,kind:'chop'|'cut')=>void):void {
  let obstacles:WindObstructionView|undefined;
  let gust:number|undefined;
  for(const s of structureFamily379(w,'wind-turbines',kind=>kind==='wind-turbine')){
    const state=s.wind;if(s.kind!=='wind-turbine'||!state)continue;
    if(!s.power?.on){state.cachedWatts=0;}
    else if(++state.updateCounter>=25){
      state.updateCounter=0;obstacles??=new WindObstructionView(w);
      gust??=w.fires?.tornadoes421?.reduce((wind,t)=>wind+5*tornadoFade421(t,effectiveCore297(w)),0)??0;
      state.cachedWatts=Math.round(windPowerOutput(w,s,obstacles,gust));
    }
    if(!state.autoCut||(w.tick+s.id)%200!==0)continue;
    const core=w.schemaVersion>=WIND_AUTO_CUT_SCHEMA_562;
    for(const cell of windClearance(s)){
      if(cell.x<0||cell.z<0||cell.x>=w.width||cell.z>=w.height)continue;
      const plant=resourceAt(w,cell.z*w.width+cell.x);
      if(core){if(plant&&windCutsPlant562(plant,state.allowed562))designate(cell,plant.kind==='tree'?'chop':'cut');continue;}
      if(plant?.kind==='tree'&&!w.jobs.some(j=>j.x===cell.x&&j.z===cell.z&&j.kind==='chop'))designate(cell,'chop');
    }
  }
}
export function validateWind(w:World,version:number):string[]{
  const errors:string[]=[],state=w.wind;
  if(state!==undefined&&(version<87||!state||typeof state!=='object'||Array.isArray(state)||Object.keys(state).some(k=>!['revision','seed','originTick'].includes(k))||state.revision!==1||!Number.isSafeInteger(state.seed)||state.seed<0||state.seed>0xffffffff||!Number.isSafeInteger(state.originTick)||state.originTick<0||state.originTick>w.tick))errors.push('Invalid shared wind state.');
  for(const s of [...w.structures,...(w.packed??[]).map(p=>p.building),...w.jobs]){
    const v='wind' in s?s.wind:undefined;
    if(s.kind!=='wind-turbine'||'status' in s){if(v!==undefined)errors.push('Unexpected turbine state.');continue;}
    if(version<87||!state||!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!['autoCut','updateCounter','cachedWatts',...version>=562?['allowed562']:[]].includes(k))||'allowed562' in v&&!validWindAllowed562((v as {allowed562?:unknown}).allowed562,version)||typeof v.autoCut!=='boolean'||!Number.isSafeInteger(v.updateCounter)||v.updateCounter<0||v.updateCounter>=25||!Number.isSafeInteger(v.cachedWatts)||v.cachedWatts<0||v.cachedWatts>3450)errors.push('Invalid wind turbine state.');
  }return errors;
}
