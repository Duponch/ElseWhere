import {effectiveCore297} from './core-phase-297.ts';
import {mechanoidsAndCasketIds481} from './raid-water-spawn-481.ts';
import {mechRaidGroup261} from './mechanical-raid-groups-261.ts';
import {validMechanoidShape} from './mechanoid-save.ts';
import {validMechanicalWorldFaction259} from './mechanoid-world-faction-259.ts';
import {mechanoidDefinition} from './mechanoid-definition.ts';
import {nextMapHashTick481,waterSpawnIntervals481,waterStunCore481,WATER_SPAWN_DELAY_CORE_481} from './raid-water-plan-481.ts';
import {registeredCampaign} from './world-map-context.ts';
import {nextWaterPresentationFrontier511,WATER_ARRIVAL_PRESENTATION_SCHEMA_511} from './water-arrival-presentation-511.ts';
import type {World} from './types.ts';
import type {WaterRaidArrival481,WaterSpawnRequest481} from './raid-water-spawn-481.ts';

const plain=(o:unknown):o is Record<string,unknown>=>!!o&&typeof o==='object'&&Object.getPrototypeOf(o)===Object.prototype;
const fields=(o:Record<string,unknown>,expected:readonly string[])=>Reflect.ownKeys(o).length===expected.length&&expected.every(key=>{
  const d=Object.getOwnPropertyDescriptor(o,key);return d?.enumerable&&Object.hasOwn(d,'value');
});
const int=(n:unknown,min:number,max:number):n is number=>Number.isSafeInteger(n)&&Number(n)>=min&&Number(n)<=max;
const dense=(v:unknown,max:number):v is unknown[]=>Array.isArray(v)&&v.length>0&&v.length<=max&&Object.keys(v).length===v.length&&v.every((_,i)=>Object.hasOwn(v,i));

export function validWaterRaidArrival481(value:unknown,version:number,w:World,startedAt:number):value is WaterRaidArrival481 {
  return version>=481&&plain(value)&&fields(value,['mapUniqueId','startedAtCore'])&&int(value.mapUniqueId,0,2147483647)&&
    int(value.startedAtCore,startedAt*10,Math.min(startedAt*10+9,effectiveCore297(w)));
}

/** Local actors and queued actors have disjoint identity and custody. The
 * ordinary mechanical raid validator still checks the roster proof. */
export function validateWaterSpawns481(w:World,version:number,registered?:Iterable<number>):string[] {
  const s=w.raids;if(!s||!Object.hasOwn(s,'deferredWater481'))return [];
  const value:unknown=s.deferredWater481,core=effectiveCore297(w),root=registeredCampaign(w);
  if(version<481||!root.worldFactions||!plain(value)||
    !fields(value,version>=WATER_ARRIVAL_PRESENTATION_SCHEMA_511&&value.presentation511===true?['nextCore','requests','presentation511']:['nextCore','requests'])||
    !dense(value.requests,w.width*w.height))return ['Invalid deferred water owner.'];
  const occupied=mechanoidsAndCasketIds481(w,registered),lanes=new Set<string>();
  const nextLord=root.worldMaps?.nextLordId??(w.campaignMap?.revision===2?w.campaignMap.nextLordId:undefined)??0;
  let next=Infinity;
  for(const entry of value.requests){
    if(!plain(entry)||!fields(entry,['owner','large','mapUniqueId','startedAtCore','intervalCore','nextCore','pending'])||!plain(entry.owner)||
      !int(entry.startedAtCore,0,core)||!int(entry.mapUniqueId,0,2147483647)||typeof entry.large!=='boolean'||!int(entry.intervalCore,1,1296)||
      !int(entry.nextCore,core+1,Math.max(core+entry.intervalCore,entry.startedAtCore+WATER_SPAWN_DELAY_CORE_481+entry.intervalCore-1))||
      entry.nextCore!==nextMapHashTick481(Math.max(core+1,entry.startedAtCore+WATER_SPAWN_DELAY_CORE_481),entry.mapUniqueId,entry.intervalCore)||!dense(entry.pending,w.width*w.height))return ['Invalid deferred water request.'];
    const owner=entry.owner;
    const native=fields(owner,['raidId']),group=native&&int(owner.raidId,1,s.serial)?mechRaidGroup261(w,owner.raidId):undefined;
    const lane=`${native?'raid':'lord'}:${String(native?owner.raidId:owner.lordId)}:${entry.large}`;
    if(lanes.has(lane))return ['Repeated deferred water lane.'];
    lanes.add(lane);
    if(native){
      if(!group?.water481||entry.mapUniqueId!==group.water481.mapUniqueId||entry.startedAtCore!==group.water481.startedAtCore)return ['Deferred water request lacks its raid.'];
      const {smallIntervalCore,largeIntervalCore}=waterSpawnIntervals481(group.members.length);
      if(entry.intervalCore!==(entry.large?largeIntervalCore:smallIntervalCore))return ['Deferred water cadence differs from its cohort.'];
    }else if(!fields(owner,['lordId','madeAtCore','awakeAtCore'])||!int(owner.lordId,1,nextLord-1)||!int(owner.madeAtCore,0,core)||!int(owner.awakeAtCore,owner.madeAtCore,core)||
       w.mechanoids?.some(m=>m.temple&&m.temple.group===owner.lordId&&(m.temple.madeAtCore!==owner.madeAtCore||m.temple.awakeAtCore!==owner.awakeAtCore||m.temple.sleepThenAssault446)))return ['Deferred water request lacks its RWS Lord.'];
    for(const row of entry.pending){
      if(!plain(row)||!fields(row,['actor','stunCore','thingId'])||typeof row.thingId!=='string'||!/^Mech_[A-Za-z]+\d+$/.test(row.thingId)||
        !int(row.stunCore,120,240)||native&&row.stunCore!==waterStunCore481(row.thingId)||!validMechanoidShape(row.actor,version,w.tick,undefined,core))return ['Invalid held water original.'];
      const a=row.actor;
      if(occupied.has(a.id)||a.id>=w.nextId||a.x>=w.width||a.z>=w.height||a.state==='dead'||a.raid||a.temple||a.site263||a.crashedShip462||a.motion||a.path.length||a.moveCooldown||a.planCooldown||a.stun||
         !a.worldFaction259||!validMechanicalWorldFaction259(a,version,root.worldFactions)||(mechanoidDefinition(a.mechKind).bodySize>1.5)!==entry.large||
         group&&(!group.members.includes(a.id)||group.lost.includes(a.id)))return ['Invalid water original ownership.'];
      occupied.add(a.id);
    }
    next=Math.min(next,entry.nextCore);
  }
  if(value.presentation511)next=nextWaterPresentationFrontier511(value.requests as unknown as WaterSpawnRequest481[],core+1);
  return value.nextCore===next?[]:['Invalid deferred water frontier.'];
}
