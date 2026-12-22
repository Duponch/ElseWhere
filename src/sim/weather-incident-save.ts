import {opportunityLimit655,refireFloor655} from './scenario-rules-655.ts';
import {MISC_CHECK_INTERVAL,miscEarliestCheck646,miscEarliestIntro646,MISC_COLD_COOLDOWN,MISC_ECLIPSE_COOLDOWN,type CassandraMiscCalendar,type WeatherIncidentState} from './cassandra-misc.ts';
import {WORLD_CHECK_INTERVAL,worldEarliestCheck646} from './cassandra-world.ts';
import {TICKS_PER_DAY,type World} from './types.ts';

const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const int=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
const keys=(v:Record<string,unknown>,required:readonly string[],optional:readonly string[]=[])=>required.every(k=>Object.hasOwn(v,k))&&Object.keys(v).every(k=>required.includes(k)||optional.includes(k));
const weatherFields=['adoptedAt','coldSnaps','eclipses'];
const legacyWeatherFields=['lastColdSnapStart','lastEclipseStart','coldSnap','eclipse'];
const worldEclipseWeatherFields=[...legacyWeatherFields,'worldEclipses451'];

/** Old undifferentiated eclipses keep their original Misc budget. */
export function miscEclipseCount(weather:WeatherIncidentState|undefined):number {
  return weather?weather.eclipses-(weather.worldEclipses451??0):0;
}

export function validWeatherIncidents(value:unknown,version:number,w:Pick<World,'tick'|'worldIncidents'|'gameProfile'>,calendar:Pick<CassandraMiscCalendar,'adoptedAt'|'heatwaves'|'opportunities'|'active'>):boolean {
  if(value===undefined)return true;
  if(version<200||!object(value)||!keys(value,weatherFields,version>=451?worldEclipseWeatherFields:legacyWeatherFields)
    ||!int(value.adoptedAt,calendar.adoptedAt,w.tick)||!int(value.coldSnaps)||!int(value.eclipses))return false;
  let worldEclipses=0;
  if('worldEclipses451' in value){
    const provenance=Object.getOwnPropertyDescriptor(value,'worldEclipses451');
    const agenda=w.worldIncidents;
    if(version<451||!provenance?.enumerable||!Object.hasOwn(provenance,'value')||!int(provenance.value,1,value.eclipses)
      ||!agenda||!int(agenda.adoptedAt)||!int(agenda.opportunities)||!int(agenda.flares)||!int(agenda.auroras??0))return false;
    worldEclipses=provenance.value;
    const firstWorldCheck=Math.max(worldEarliestCheck646(w,version),(Math.floor(agenda.adoptedAt/WORLD_CHECK_INTERVAL)+1)*WORLD_CHECK_INTERVAL);
    if(worldEclipses>opportunityLimit655(w,agenda.opportunities)-agenda.flares-(agenda.auroras??0)
      ||!int(value.lastEclipseStart,firstWorldCheck+(worldEclipses-1)*refireFloor655(w,MISC_ECLIPSE_COOLDOWN),w.tick)
      ||value.lastEclipseStart%WORLD_CHECK_INTERVAL!==0)return false;
  }
  if(value.coldSnaps+value.eclipses-worldEclipses+calendar.heatwaves>calendar.opportunities)return false;
  const first=miscEarliestCheck646(w,version),intro=miscEarliestIntro646(w,version);
  const checks:[string,string,string,number,number,number][]=[
    ['coldSnaps','lastColdSnapStart','coldSnap',MISC_COLD_COOLDOWN,1.5*TICKS_PER_DAY,3.5*TICKS_PER_DAY],
    ['eclipses','lastEclipseStart','eclipse',MISC_ECLIPSE_COOLDOWN,.75*TICKS_PER_DAY,1.25*TICKS_PER_DAY],
  ];
  for(const [countKey,lastKey,activeKey,cooldown,minDuration,maxDuration] of checks){
    const count=Number(value[countKey]),last=value[lastKey],active=value[activeKey];
    if(count===0){if(last!==undefined||active!==undefined)return false;continue;}
    if(!int(last,value.adoptedAt,w.tick)
      ||!(last===intro&&calendar.adoptedAt<intro||last>=first&&last%MISC_CHECK_INTERVAL===0)
      ||last-value.adoptedAt<(count-1)*refireFloor655(w,cooldown))return false;
    if(active!==undefined){
      if(!object(active)||!keys(active,['start','end'])||active.start!==last||!int(active.end,w.tick+1)
        ||active.end-last<minDuration||active.end-last>=maxDuration)return false;
    }else if(w.tick-last<minDuration)return false;
  }
  return !(value.coldSnap!==undefined&&calendar.active!==undefined);
}
