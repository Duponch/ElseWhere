import {permanent655} from './scenario-map-state-655.ts';
import { TICKS_PER_DAY } from './types.ts';
import { VOLCANIC_WINTER_GLOW310,VOLCANIC_WINTER_SKY_LERP310,volcanicGlow310,volcanicWinterStrength310 } from './volcanic-winter-state-310.ts';
import { climateTick,siteClimateDefinition,TICKS_PER_YEAR,type ClimateWorld } from './site-climate.ts';
import { eclipseLightFactor,ECLIPSE_MAX_DURATION,type EclipseWorld } from './eclipse.ts';

/** Fixed site: 45°N at equinox. Outdoor temperature/weather are still a preset.
 * Celestial glow follows the reference's horizon correction, independently of
 * rendered pixels and the artistic ambient light used for night readability. */
export function naturalLight(tick: number): number {
  const hourAngle = (tick % TICKS_PER_DAY / TICKS_PER_DAY - .5) * 2 * Math.PI;
  const altitudeDot = Math.cos(hourAngle) * Math.SQRT1_2;
  const correctedAngle = Math.max(0, Math.acos(altitudeDot) - 23.25 * Math.PI / 180);
  return Math.max(0, Math.min(1, Math.cos(correctedAngle) / .7));
}
export const OUTDOOR_TEMPERATURE = 21;

// Inclusive integer-tick integral. CPU growth remains O(1) per query, regardless
// of elapsed days; no per-tick walk over the forest or permanent growth deltas.
const prefix = new Float64Array(TICKS_PER_DAY + 1);
for (let tick = 1; tick <= TICKS_PER_DAY; tick++) {
  const phase = tick % TICKS_PER_DAY / TICKS_PER_DAY;
  const light = Math.max(0, (naturalLight(tick) - .51) / .49);
  prefix[tick] = prefix[tick - 1]! + (phase >= .25 && phase <= .8 ? light : 0);
}
export function growingLightIntegral(tick: number): number {
  const days = Math.floor(tick / TICKS_PER_DAY), remainder = tick % TICKS_PER_DAY;
  return days * prefix[TICKS_PER_DAY]! + prefix[remainder]!;
}

/** Reference celestial geometry reduced to a scalar dot product. The game's
 * horizon corrections are retained, rather than terrestrial sunrise formulas. */
const seasonalOffset=(latitude:number)=>latitude<=70?.2:latitude>=75?1.5:.2+(latitude-70)/5*1.3;
const seasonalOrbitY=(day:number,offset:number)=>-Math.cos(day/60*2*Math.PI)*offset;
function seasonalCorrection(latitude:number):number {
  const peek=latitude<=70?1:latitude>=75?.05:1-(latitude-70)/5*.95;
  return (19*peek+17*Math.max(0,Math.min(1,(60-Math.abs(latitude))/60)))*Math.PI/180;
}
function seasonalHourLight(hourCos:number,latitudeCos:number,vertical:number,skyLength:number,correction:number):number {
  const dot=(hourCos*latitudeCos+vertical)/skyLength;
  const angle=Math.max(0,Math.acos(Math.max(-1,Math.min(1,dot)))-correction);
  return Math.max(0,Math.min(1,Math.cos(angle)/.7));
}
export function seasonalNaturalLight(latitude:number,civilTick:number):number {
  const phase=((civilTick%TICKS_PER_YEAR)+TICKS_PER_YEAR)%TICKS_PER_YEAR;
  const day=Math.floor(phase/TICKS_PER_DAY),hourAngle=(phase%TICKS_PER_DAY/TICKS_PER_DAY-.5)*2*Math.PI;
  const y=seasonalOrbitY(day,seasonalOffset(latitude)),lat=latitude*Math.PI/180;
  return seasonalHourLight(Math.cos(hourAngle),Math.cos(lat),y*Math.sin(lat),Math.sqrt(1+y*y),seasonalCorrection(latitude));
}

interface SkySample {civil:number;latitude:number|undefined;seasonal:boolean;light:number}
const skySamples=new WeakMap<ClimateWorld,SkySample>();
export function annualNaturalLight(world:ClimateWorld,tick=world.tick):number {
  const civil=climateTick(world,tick);
  const seasonal=!!world.climate,latitude=seasonal?siteClimateDefinition(world).latitude:undefined;
  // The celestial geometry is evaluated many times per physical boundary
  // (animals, actors, crops, solar generation, room reads). Retain only
  // this fully described scalar. Eclipse and volcanic effects stay live at
  // the original elapsed tick; no persisted event interval is memoized.
  const previous=skySamples.get(world);
  let base:number;
  if(previous&&previous.seasonal===seasonal&&Object.is(previous.latitude,latitude)&&Object.is(previous.civil,civil))base=previous.light;
  else{base=seasonal?seasonalNaturalLight(latitude!,civil):naturalLight(civil);skySamples.set(world,{civil,seasonal,latitude,light:base});}
  return volcanicGlow310(base*eclipseLightFactor(world,tick),volcanicWinterStrength310(world,tick));
}

// Shared immutable annual table: one profile, ~2.9MB, O(1) interval queries.
// No plant/map scan on lookup and no accumulated authoritative growth cache.
const yearlyPrefixes=new Map<number,Float64Array>();
const tinctoriaYearlyPrefixes=new Map<number,Float64Array>();
const darkYearlyPrefixes655=new Map<number,Map<number,Float64Array>>();
let annualHourCosines:Float64Array|undefined;
function annualPrefix(latitude:number,minGlow=.51):Float64Array {
  let prefixes=minGlow===.51?yearlyPrefixes:minGlow===.3?tinctoriaYearlyPrefixes:darkYearlyPrefixes655.get(minGlow);
  if(!prefixes)darkYearlyPrefixes655.set(minGlow,prefixes=new Map());
  const cached=prefixes.get(latitude);if(cached)return cached;
  const values=new Float64Array(TICKS_PER_YEAR+1);
  if(!annualHourCosines){
    annualHourCosines=new Float64Array(TICKS_PER_DAY);
    for(let hour=0;hour<TICKS_PER_DAY;hour++)annualHourCosines[hour]=Math.cos((hour/TICKS_PER_DAY-.5)*2*Math.PI);
  }
  const lat=latitude*Math.PI/180,latitudeCos=Math.cos(lat),latitudeSin=Math.sin(lat);
  const correction=seasonalCorrection(latitude),offset=seasonalOffset(latitude),glowRange=1-minGlow;
  // Reuse the same hour angles and day-specific geometry. Accumulate in the
  // original tick order, including the zero at each next day's midnight.
  for(let day=0,start=0;start<TICKS_PER_YEAR;day++,start+=TICKS_PER_DAY){
    const y=seasonalOrbitY(day,offset),vertical=y*latitudeSin,skyLength=Math.sqrt(1+y*y);
    for(let hour=1;hour<TICKS_PER_DAY;hour++){
      const phase=hour/TICKS_PER_DAY,tick=start+hour;
      const light=phase>=.25&&phase<=.8?Math.max(0,(seasonalHourLight(annualHourCosines[hour]!,latitudeCos,vertical,skyLength,correction)-minGlow)/glowRange):0;
      values[tick]=values[tick-1]!+light;
    }
    values[start+TICKS_PER_DAY]=values[start+TICKS_PER_DAY-1]!+0;
  }
  // New geographical starts add real latitudes. Keep the derived annual
  // tables bounded across repeated new games; eviction never alters values.
  if(prefixes.size>=8)prefixes.delete(prefixes.keys().next().value!);
  prefixes.set(latitude,values);return values;
}

/** The integral under a permanent sky condition of the scenario (schema 655).
 * An eclipse leaves no natural growth. A volcanic winter at full strength
 * turns a glow g into .7g + .165, so the growth above a minimum m is the
 * plain integral above (m - .165)/.7, scaled by (.865 - m)/(1 - m). */
function permanentGrowingLight655(world:ClimateWorld,tick:number,minGlow:number):number|undefined {
  if(permanent655(world,'Eclipse'))return 0;
  if(!world.climate||!permanent655(world,'VolcanicWinter'))return undefined;
  const civil=climateTick(world,tick),level=(minGlow-VOLCANIC_WINTER_GLOW310*VOLCANIC_WINTER_SKY_LERP310)/(1-VOLCANIC_WINTER_SKY_LERP310);
  const values=annualPrefix(siteClimateDefinition(world).latitude,level),years=Math.floor(civil/TICKS_PER_YEAR);
  return (years*values[TICKS_PER_YEAR]!+values[civil-years*TICKS_PER_YEAR]!)*(1-VOLCANIC_WINTER_SKY_LERP310)*(1-level)/(1-minGlow)
    -eclipseGrowingLightLoss(world,tick,minGlow);
}
export function annualGrowingLightIntegral(world:ClimateWorld,tick=world.tick):number {
  const held=permanentGrowingLight655(world,tick,.51);if(held!==undefined)return held;
  const civil=climateTick(world,tick);
  let base:number;
  if(!world.climate)base=growingLightIntegral(civil);
  else {
    const values=annualPrefix(siteClimateDefinition(world).latitude),years=Math.floor(civil/TICKS_PER_YEAR),remainder=civil-years*TICKS_PER_YEAR;
    base=years*values[TICKS_PER_YEAR]!+values[remainder]!;
  }
  return base-eclipseGrowingLightLoss(world,tick)-volcanicGrowingLightLoss310(world,tick);
}

let tinctoriaDayPrefix:Float64Array|undefined;
/** Core Tinctoria's 30% minimum glow. Only its growth reads create the
 * derived prefixes; ordinary crops retain the original fixed profile. */
export function tinctoriaGrowingLightIntegral382(world:ClimateWorld,tick=world.tick):number {
  const held=permanentGrowingLight655(world,tick,.3);if(held!==undefined)return held;
  const civil=climateTick(world,tick);let base:number;
  if(world.climate){
    const values=annualPrefix(siteClimateDefinition(world).latitude,.3),years=Math.floor(civil/TICKS_PER_YEAR),remainder=civil-years*TICKS_PER_YEAR;
    base=years*values[TICKS_PER_YEAR]!+values[remainder]!;
  }else{
    if(!tinctoriaDayPrefix){const values=new Float64Array(TICKS_PER_DAY+1);for(let t=1;t<=TICKS_PER_DAY;t++){
      const phase=t%TICKS_PER_DAY/TICKS_PER_DAY;
      values[t]=values[t-1]!+(phase>=.25&&phase<=.8?Math.max(0,(naturalLight(t)-.3)/.7):0);
    }tinctoriaDayPrefix=values;}
    const days=Math.floor(civil/TICKS_PER_DAY),remainder=civil-days*TICKS_PER_DAY;
    base=days*tinctoriaDayPrefix[TICKS_PER_DAY]!+tinctoriaDayPrefix[remainder]!;
  }
  return base-eclipseGrowingLightLoss(world,tick,.3)-volcanicGrowingLightLoss310(world,tick,.3);
}

/** Schema 310 volcanic winter: the growth lost to the darker sky, as a prefix
 * table over the condition's own ticks (at most 240,001 doubles, ~1.9 MB per
 * live World, built once). Plants are checkpointed at its start and end. */
interface VolcanicLoss {startCore:number;endCore:number;civilStart:number;latitude:number|undefined;values:Float64Array}
const volcanicLosses=new WeakMap<object,VolcanicLoss>();
const tinctoriaVolcanicLosses=new WeakMap<object,VolcanicLoss>();
function volcanicGrowingLightLoss310(world:ClimateWorld,tick:number,minGlow=.51):number {
  const v=world.miscIncidents?.volcanicWinter310;
  if(!v)return 0;
  const start=v.startCore/10,duration=Math.ceil((v.endCore-v.startCore)/10);
  if(tick<=start)return 0;
  const civilStart=climateTick(world,start),latitude=world.climate?siteClimateDefinition(world).latitude:undefined;
  const losses=minGlow===.51?volcanicLosses:tinctoriaVolcanicLosses;
  let cached=losses.get(world);
  if(!cached||cached.startCore!==v.startCore||cached.endCore!==v.endCore||cached.civilStart!==civilStart||cached.latitude!==latitude){
    const values=new Float64Array(duration+1);
    for(let offset=1;offset<=duration;offset++){
      const civil=civilStart+offset,phase=((civil%TICKS_PER_DAY)+TICKS_PER_DAY)%TICKS_PER_DAY/TICKS_PER_DAY;
      let loss=0;
      if(phase>=.25&&phase<=.8){
        const base=latitude===undefined?naturalLight(civil):seasonalNaturalLight(latitude,civil);
        loss=Math.max(0,(base-minGlow)/(1-minGlow))-Math.max(0,(volcanicGlow310(base,volcanicWinterStrength310(world,start+offset))-minGlow)/(1-minGlow));
      }
      values[offset]=values[offset-1]!+loss;
    }
    cached={startCore:v.startCore,endCore:v.endCore,civilStart,latitude,values};losses.set(world,cached);
  }
  return cached.values[Math.min(duration,tick-start)]!;
}

interface EclipseLoss {start:number;end:number;civilStart:number;latitude:number|undefined;values:Float64Array}
// One derived table per live World, at most 7501 doubles (~60KB). Building it
// visits ticks of this single bounded event, never plants or elapsed history.
// All subsequent growth queries and interval clips are O(1); JSON saves omit it.
const eclipseLosses=new WeakMap<object,EclipseLoss>();
const tinctoriaEclipseLosses=new WeakMap<object,EclipseLoss>();
function eclipseGrowingLightLoss(world:ClimateWorld&EclipseWorld,tick:number,minGlow=.51):number {
  const interval=world.miscIncidents?.weather?.eclipse;
  if(!interval)return 0;
  if(tick<=interval.start)return 0;
  const {start,end}=interval,duration=end-start;
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||duration<=0||duration>ECLIPSE_MAX_DURATION)
    throw new Error('Invalid bounded eclipse interval');
  const civilStart=climateTick(world,start),latitude=world.climate?siteClimateDefinition(world).latitude:undefined;
  const losses=minGlow===.51?eclipseLosses:tinctoriaEclipseLosses;
  let cached=losses.get(world);
  if(!cached||cached.start!==start||cached.end!==end||cached.civilStart!==civilStart||cached.latitude!==latitude) {
    const values=new Float64Array(duration+1);
    for(let offset=1;offset<=duration;offset++) {
      const civil=civilStart+offset,phase=((civil%TICKS_PER_DAY)+TICKS_PER_DAY)%TICKS_PER_DAY/TICKS_PER_DAY;
      let loss=0;
      if(phase>=.25&&phase<=.8) {
        const sky=latitude===undefined?naturalLight(civil):seasonalNaturalLight(latitude,civil);
        // Under a permanent volcanic winter the eclipse darkens an already duller sky.
        const winter=permanent655(world,'VolcanicWinter')?1:0,base=volcanicGlow310(sky,winter);
        loss=Math.max(0,(base-minGlow)/(1-minGlow))-Math.max(0,(volcanicGlow310(sky*eclipseLightFactor(world,start+offset),winter)-minGlow)/(1-minGlow));
      }
      values[offset]=values[offset-1]!+loss;
    }
    cached={start,end,civilStart,latitude,values};losses.set(world,cached);
  }
  return cached.values[Math.min(duration,tick-start)]!;
}
