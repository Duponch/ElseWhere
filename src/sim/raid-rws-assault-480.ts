import {effectiveCore297} from './core-phase-297.ts';
import {VerseRand} from './verse-rand.ts';
import {isWorldFactionDef256,WORLD_FACTION_DEFINITIONS_256} from './world-faction-catalog.ts';
import {registeredCampaign} from './world-map-context.ts';
import type {World} from './types.ts';

export const RWS_ASSAULT_SCHEMA_480=480;

/** Identity and phase of a Lord already on the source map. A save never
 * implies a new storyteller ticket, a group-maker budget or an arrival. */
export interface RwsAssault480 {
  lordId:number;
  factionId:number;
  importedAtCore:number;
  sourceJob:'assault-colony'|'stage-then-attack';
  sourceToil:0|1|2;
  ticksInToil:number;
  everGained:number;
  violentLosses:number;
  smart:boolean;
  timeoutElapsed?:number;
  timeoutDueCore?:number;
  afterStageTimeoutCore?:number;
  staging?:{seed:number;min:number;max:number;elapsed:number};
}

export const rwsAssaultSourcePhase480=(a:RwsAssault480):'staging'|'assault'|'exit'=>a.sourceJob==='stage-then-attack'&&a.sourceToil===0?'staging':
  a.sourceToil===(a.sourceJob==='assault-colony'?1:2)?'exit':'assault';

export function rwsAssaultRelation480(w:World,factionId:number) {
  const factions=registeredCampaign(w).worldFactions;
  const def=factions?.factions.find(f=>f.id===factionId)?.def;
  if(!factions||!isWorldFactionDef256(def)||!WORLD_FACTION_DEFINITIONS_256[def].humanlike||factions.playerFactionId===factionId)return;
  const a=Math.min(factions.playerFactionId,factionId),b=Math.max(factions.playerFactionId,factionId);
  return factions.relations.find(r=>r.aId===a&&r.bId===b);
}

/** Lord.SetJob seeds graph creation, including the first inclusive range
 * draw for a plain AssaultColony. Trigger_TicksPassed uses a strict bound. */
export function rwsAssaultTimeout480(lordId:number,importedAtCore:number,elapsed:number):number {
  return importedAtCore+Math.max(1,rwsAssaultTimeoutDuration480(lordId)-elapsed);
}

export const rwsAssaultTimeoutDuration480=(lordId:number):number=>new VerseRand(Math.imul(lordId,193)).rangeInclusive(26000,38000)+1;

export function rwsAssaultStageEnd480(importedAtCore:number,stage:NonNullable<RwsAssault480['staging']>):number {
  const duration=new VerseRand(stage.seed).range(stage.min,stage.max);
  return importedAtCore+Math.max(1,duration-stage.elapsed+1);
}

const keys=['lordId','factionId','importedAtCore','sourceJob','sourceToil','ticksInToil','everGained','violentLosses','smart'];
const extendedKeys=[...keys,'timeoutElapsed','timeoutDueCore','afterStageTimeoutCore','staging'];
const integer=(value:unknown,min:number,max:number):value is number=>Number.isSafeInteger(value)&&Number(value)>=min&&Number(value)<=max;
export function validRwsAssaultSource480(value:unknown,w:World,version:number,atTick:number,count:number):value is RwsAssault480 {
  if(version<RWS_ASSAULT_SCHEMA_480||!value||typeof value!=='object'||Object.getPrototypeOf(value)!==Object.prototype||
     !Reflect.ownKeys(value).every(key=>typeof key==='string'&&extendedKeys.includes(key)&&Object.getOwnPropertyDescriptor(value,key)?.enumerable&&Object.hasOwn(Object.getOwnPropertyDescriptor(value,key)!,'value'))||
     !keys.every(key=>Object.hasOwn(value,key)))return false;
  const a=value as RwsAssault480;
  const job=a.sourceJob==='assault-colony'||a.sourceJob==='stage-then-attack';
  const phase=rwsAssaultSourcePhase480(a),stage=a.staging;
  return integer(a.lordId,0,2147483647)&&integer(a.factionId,1,2147483647)&&!!rwsAssaultRelation480(w,a.factionId)&&
    integer(a.importedAtCore,0,Math.min(effectiveCore297(w),atTick*10+9))&&integer(a.ticksInToil,0,a.importedAtCore)&&
    integer(a.everGained,count,2147483647)&&integer(a.violentLosses,0,a.everGained)&&
    job&&integer(a.sourceToil,0,a.sourceJob==='assault-colony'?1:2)&&typeof a.smart==='boolean'&&(a.sourceJob==='assault-colony'||!a.smart)&&
    (phase!=='staging'?!Object.hasOwn(a,'staging'):!!stage&&Object.getPrototypeOf(stage)===Object.prototype&&
      Reflect.ownKeys(stage).length===4&&['seed','min','max','elapsed'].every(key=>{const d=Object.getOwnPropertyDescriptor(stage,key);return d?.enumerable&&Object.hasOwn(d,'value');})&&
      integer(stage.seed,-2147483648,2147483647)&&integer(stage.min,0,2147483647)&&integer(stage.max,stage.min,2147483647)&&integer(stage.elapsed,0,a.ticksInToil))&&
    (!Object.hasOwn(a,'timeoutElapsed')&&!Object.hasOwn(a,'timeoutDueCore')||phase==='assault'&&integer(a.timeoutElapsed,0,a.ticksInToil)&&
      Number.isSafeInteger(a.timeoutDueCore)&&a.timeoutDueCore===rwsAssaultTimeout480(a.lordId,a.importedAtCore,a.timeoutElapsed))&&
    (!Object.hasOwn(a,'afterStageTimeoutCore')||phase==='staging'&&a.afterStageTimeoutCore===rwsAssaultTimeoutDuration480(a.lordId));
}

export function rwsAssaultDeadline480(a:RwsAssault480,stageEnd: number|undefined):number|undefined {
  return a.timeoutDueCore??(stageEnd!==undefined&&a.afterStageTimeoutCore!==undefined?stageEnd+a.afterStageTimeoutCore:undefined);
}
