import {rowDisabled655,scenarioDates655,scenarioFiring655} from './scenario-rules-655.ts';
import {permanent655} from './scenario-map-state-655.ts';
import {resolveSelectedEclipse} from './cassandra-misc.ts';
import {journalLetter352} from './letter-producers-352.ts';
import {isRandy629,storytellerIncidents347} from './game-profile.ts';
import {isMiscIncidents305,resolveSelectedAurora305,advanceAurora305} from './misc-incidents-305.ts';
import {recordWorldIncident341,worldRecentFactor341,type WorldRecentIncident341} from './recent-incidents-341.ts';
import { TICKS_PER_DAY,type World } from './types.ts';

export const WORLD_CHECK_INTERVAL=100;
export const WORLD_FIRST_CHECK=15*TICKS_PER_DAY+WORLD_CHECK_INTERVAL;
/** Schema 629: Randy's World Misc comp waits one day (minDaysPassed 1), Cassandra and Phoebe fifteen. */
export const worldFirstCheck629=(world:Pick<World,'gameProfile'>):number=>isRandy629(world)?TICKS_PER_DAY+WORLD_CHECK_INTERVAL:WORLD_FIRST_CHECK;
/** Schema 646: the storyteller can change in play; the past only has to fit Randy's day 1. */
export const worldEarliestCheck646=(world:Pick<World,'gameProfile'>,version:number):number=>scenarioDates655(world)?WORLD_CHECK_INTERVAL:version>=646?TICKS_PER_DAY+WORLD_CHECK_INTERVAL:worldFirstCheck629(world);
export const WORLD_CATEGORY_CHANCE=1/900;
export const SOLAR_FLARE_COOLDOWN=15*TICKS_PER_DAY;
export interface CassandraWorldCalendar {
  profile:'cassandra-world-v1';adoptedAt:number;rng:number;nextCheck:number;
  checks:number;opportunities:number;flares:number;
  lastStart?:number;lastEndCore?:number;
  active?:{start:number;endCore:number};
  /** Schema 305: Aurora, the other World ticket (misc-incidents-305). */
  auroras?:number;lastAuroraStart?:number;aurora?:import('./misc-incidents-305.ts').AuroraState305;
  /** Schema 341: the planet's last incidents, newest first (recent-incidents-341). */
  recent341?:string[];
}
function random(state:CassandraWorldCalendar):number {
  let n=state.rng;n^=n<<13;n^=n>>>17;n^=n<<5;state.rng=n>>>0;
  return state.rng/0x100000000;
}
function emit(world:World,message:string):void {
  world.events.push({tick:world.tick,type:'need',message});
  if(world.events.length>80)world.events.splice(0,world.events.length-80);
}
export function adoptWorldIncidents(world:World):void {
  if(!storytellerIncidents347(world)||world.worldIncidents)return;
  const nextCheck=Math.max(worldFirstCheck629(world),(Math.floor(world.tick/WORLD_CHECK_INTERVAL)+1)*WORLD_CHECK_INTERVAL);
  if(!Number.isSafeInteger(nextCheck))return;
  world.worldIncidents={profile:'cassandra-world-v1',adoptedAt:world.tick,
    rng:((world.seed^0x5c202a13)>>>0)||1,nextCheck,checks:0,opportunities:0,flares:0};
}
export function eligibleSolarFlare(world:World):boolean {
  const state=world.worldIncidents;
  return !!world.gameProfile&&!!state&&!state.active&&
    (scenarioFiring655()||state.lastStart===undefined||world.tick-state.lastStart>=SOLAR_FLARE_COOLDOWN)&&
    Number.isSafeInteger(world.tick*10+30000)&&state.flares<Number.MAX_SAFE_INTEGER;
}
/** Only an already selected World ticket reaches this function. */
export function resolveSelectedSolarFlare(world:World):boolean {
  if(!eligibleSolarFlare(world))return false;
  const state=world.worldIncidents!,start=world.tick,value=9000+21000*random(state);
  const floor=Math.floor(value),duration=value-floor===.5?floor+floor%2:Math.round(value);
  const endCore=start*10+duration;
  state.flares++;state.lastStart=start;state.lastEndCore=endCore;state.active={start,endCore};
  emit(world,'Éruption solaire : les appareils électriques s’arrêtent progressivement. Les batteries ne peuvent pas les alimenter.');
  journalLetter352(world,'negative','Éruption solaire');
  return true;
}
/** PowerNet reads each exact reference boundary, including the expiration tick. */
export function electricityDisabledAtCore(world:World,coreTick:number):boolean {
  if(permanent655(world,'SolarFlare'))return true;
  const active=world.worldIncidents?.active;
  return !!active&&coreTick>active.start*10&&coreTick<=active.endCore;
}
export function resolveWorldEclipse(world:World,state:CassandraWorldCalendar):boolean {
  const misc=world.miscIncidents;
  if(!misc||!resolveSelectedEclipse(world,misc,()=>random(state)))return false;
  if(world.schemaVersion>=451&&misc.weather)misc.weather.worldEclipses451=(misc.weather.worldEclipses451??0)+1;
  return true;
}
/** Called AFTER advancePower: its ten boundaries still see the ending condition. */
export function advanceWorldIncidents(world:World):void {
  const state=world.worldIncidents;if(!state||!world.gameProfile)return;
  advanceAurora305(world);
  if(state.active&&world.tick*10>state.active.endCore){
    delete state.active;emit(world,'L’éruption solaire se termine. Les appareils redémarrent selon leur alimentation et leurs interrupteurs réels.');
  }
  if(world.tick<state.nextCheck)return;
  state.nextCheck=Math.max(worldFirstCheck629(world),(Math.floor(world.tick/WORLD_CHECK_INTERVAL)+1)*WORLD_CHECK_INTERVAL);
  if(world.tick%WORLD_CHECK_INTERVAL!==0)return;
  state.checks++;
  if(random(state)>=WORLD_CATEGORY_CHANCE)return;
  state.opportunities++;
  const recent=worldRecentFactor341(world);
  if(recent){drawWorldIncident341(world,state,recent);return;}
  const ticket=random(state)*4;
  // Eclipse and Aurora keep their absent tickets; no retries or renormalization.
  // Schema 329: the eclipse is this World component's Core incident.
  if(ticket<1.5&&world.schemaVersion>=329)resolveWorldEclipse(world,state);
  else if(ticket>=1.5&&ticket<2.8)resolveSelectedSolarFlare(world);
  else if(ticket>=2.8&&isMiscIncidents305(Number(world.schemaVersion)))resolveSelectedAurora305(world,()=>random(state));
}
/** Schema 341: the same three World tickets (Core Eclipse 1.5, SolarFlare
 * 1.3, Aurora 1.2), each weighed by its recent-incident factor; a ticket that
 * fires joins the planet's record. As before, an ineligible ticket is
 * consumed without a retry. */
function drawWorldIncident341(world:World,state:CassandraWorldCalendar,recent:(id:string)=>number):void {
  const rows:{id:WorldRecentIncident341;weight:number;resolve:()=>boolean}[]=[
    {id:'eclipse',weight:1.5,resolve:()=>resolveWorldEclipse(world,state)},
    {id:'solar-flare',weight:1.3,resolve:()=>resolveSelectedSolarFlare(world)},
    {id:'aurora',weight:1.2,resolve:()=>resolveSelectedAurora305(world,()=>random(state))},
  ].filter(row=>!rowDisabled655(world,row.id)) as {id:WorldRecentIncident341;weight:number;resolve:()=>boolean}[];
  if(!rows.length)return;
  const weight=(row:typeof rows[number])=>row.weight*recent(row.id);
  let roll=random(state)*rows.reduce((sum,row)=>sum+weight(row),0),pick=rows.at(-1)!;
  for(const row of rows){roll-=weight(row);if(roll<0){pick=row;break;}}
  if(pick.resolve())recordWorldIncident341(world,pick.id);
}
