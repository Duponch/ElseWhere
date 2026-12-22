import {recordIncidentTale659} from './tales-659.ts';
import {captureHerdMigration463} from './herd-migration-463.ts';
import {captureMeteorite465} from './meteorite-465.ts';
import {canOfferWandererJoin464,offerWandererJoin464} from './wanderer-join-464.ts';
import {canFireRansomDemand604,offerRansomDemand604,RANSOM_SCHEMA_604} from './ransom-demand-604.ts';
import {eligibleWildMan470,resolveWildMan470} from './wild-man-470.ts';
import {VerseRand} from './verse-rand.ts';
import {drawIntroMiscIncident329,drawMiscIncident329,type MiscRow329} from './misc-lottery-329.ts';
import {journalLetter352} from './letter-producers-352.ts';
import {rowDisabled655,scenarioDates655,scenarioFiring655,scenarioRules655} from './scenario-rules-655.ts';
import {permanent655} from './scenario-map-state-655.ts';
import {isRandy629,storytellerIncidents347} from './game-profile.ts';
import {resolveSelectedResourcePod305,advanceResourcePod305} from './resource-pods-305.ts';
import {advanceVolcanicWinter310,eligibleVolcanicWinter310,resolveSelectedVolcanicWinter310} from './volcanic-winter-310.ts';
import {isVolcanicWinter310} from './volcanic-winter-state-310.ts';
import {isMiscIncidents305,resolveSelectedSelfTame305,resolveSelectedFarmAnimals305} from './misc-incidents-305.ts';
import {homeIncidentsBlocked261} from './temp-map-incidents-261.ts';
import { climateTick,seasonTemperature,siteClimateDefinition } from './site-climate.ts';
import { eligibleFlashstorm,resolveSelectedFlashstorm } from './flashstorm.ts';
import { resolveSelectedPodRescue } from './pod-rescue.ts';
import { eligibleColdSnap } from './cold-snap.ts';
import { checkpointEclipseGrowth } from './eclipse.ts';
import { eligibleShortCircuit,resolveSelectedShortCircuit,type ShortCircuitCalendar } from './short-circuit.ts';
import { eligibleCropBlight,resolveSelectedCropBlight,type CropBlightCalendar } from './crop-blight-incident.ts';
import {eligibleToxicFallout294,resolveSelectedToxicFallout294} from './toxic-fallout-incident-294.ts';
import type {ToxicFalloutCalendar294} from './toxic-fallout-state-294.ts';
import {advancePsychic350,eligiblePsychic350,resolveSelectedPsychic350} from './psychic-emanation-350.ts';
import {isMoodPool350} from './mood-pool-memories-350.ts';
import {homeRecentFactor341,recordHomeIncident341,type HomeRecentIncident341} from './recent-incidents-341.ts';
import { TICKS_PER_DAY,type World } from './types.ts';
import {eligibleAlphabeavers423,resolveSelectedAlphabeavers423} from './alphabeaver-incident-423.ts';
import {eligibleThrumboPasses382,resolveSelectedThrumboPasses382} from './thrumbo-passes-382.ts';
import {prepareAmbrosiaSprout383,resolveSelectedAmbrosiaSprout383} from './ambrosia-sprout-383.ts';

/** A deliberately fixed local envelope for the Core Misc category. Core
 * filters and storyteller population intent change the effective weights;
 * unsupported incidents keep their tickets rather than becoming heat waves. */
export const MISC_FIRST_CHECK=5*TICKS_PER_DAY+100;
export const MISC_INTRO_TICK=Math.round(4.4*TICKS_PER_DAY);
export const MISC_CHECK_INTERVAL=100;
/** Schema 629: Randy draws his Misc incidents from the RandomMain comp, which
 * Core skips while DaysPassedSinceSettle <= 1: no check before day 1 plus an
 * interval, and no ClassicIntro incident at day 4.4. Every validator of an
 * incident fed by this calendar reads its earliest start through these. */
export const RANDY_MISC_FIRST_CHECK=TICKS_PER_DAY+MISC_CHECK_INTERVAL;
export const miscFirstCheck629=(world:Pick<World,'gameProfile'>):number=>isRandy629(world)?RANDY_MISC_FIRST_CHECK:MISC_FIRST_CHECK;
/** The introductory opportunity tick; -1 (never) for Randy, who has no ClassicIntro. */
export const miscIntroTick629=(world:Pick<World,'gameProfile'>):number=>isRandy629(world)?-1:MISC_INTRO_TICK;
/** Schema 646: the storyteller can change in play, so what a save says of the
 * past only has to fit the most permissive one, Randy: any interval after day
 * 1. The introduction (tick 26,400) falls on that same grid. */
export const miscEarliestCheck646=(world:Pick<World,'gameProfile'>,version:number):number=>scenarioDates655(world)?MISC_CHECK_INTERVAL:version>=646?RANDY_MISC_FIRST_CHECK:miscFirstCheck629(world);
export const miscEarliestIntro646=(world:Pick<World,'gameProfile'>,version:number):number=>version>=646?-1:miscIntroTick629(world);
export const MISC_CATEGORY_CHANCE=MISC_CHECK_INTERVAL/(4.8*TICKS_PER_DAY);
export const MISC_RAW_WEIGHT=16.9;
export const MISC_HEAT_WEIGHT=1;
export const MISC_FLASHSTORM_WEIGHT=.4;
export const MISC_POD_WEIGHT=1.5;
export const MISC_COLD_WEIGHT=1;
export const MISC_ECLIPSE_WEIGHT=1.5;
export const MISC_SHORT_CIRCUIT_WEIGHT=1;
export const MISC_CROP_BLIGHT_WEIGHT=.3;
export const MISC_TOXIC_FALLOUT_WEIGHT=.12;
export const MISC_SELF_TAME_WEIGHT305=1;
export const MISC_FARM_ANIMALS_WEIGHT305=.4;
export const MISC_RESOURCE_POD_WEIGHT305=1;
export const MISC_VOLCANIC_WINTER_WEIGHT310=.08;
export const MISC_HEAT_COOLDOWN=30*TICKS_PER_DAY;
export const MISC_COLD_COOLDOWN=30*TICKS_PER_DAY;
export const MISC_ECLIPSE_COOLDOWN=15*TICKS_PER_DAY;

export interface WeatherIncidentState {
  adoptedAt:number;coldSnaps:number;eclipses:number;
  /** Eclipses whose successful ticket was charged to the World calendar. */
  worldEclipses451?:number;
  lastColdSnapStart?:number;lastEclipseStart?:number;
  coldSnap?:{start:number;end:number};eclipse?:{start:number;end:number};
}

export interface CassandraMiscCalendar {
  profile:'cassandra-misc-v1';
  adoptedAt:number;
  rng:number;
  nextCheck:number;
  introDone:boolean;
  checks:number;
  opportunities:number;
  heatwaves:number;
  lastHeatwaveStart?:number;
  active?:{start:number;end:number};
  weather?:WeatherIncidentState;
  shortCircuits?:ShortCircuitCalendar;
  cropBlights?:CropBlightCalendar;
  toxicFallout?:ToxicFalloutCalendar294;
  /** Schema 305: resource pods dropped so far, and the pod not yet opened. */
  resourcePods305?:number;resourcePod305?:import('./resource-pods-305.ts').ResourcePodPending305;
  /** Schema 310 volcanic winter: count, last start (local tick) and the active interval. */
  volcanicWinters310?:number;lastVolcanicWinterStart310?:number;volcanicWinter310?:import('./volcanic-winter-state-310.ts').VolcanicWinter310;
  /** Schema 341: the home map's last incidents, newest first (recent-incidents-341). */
  recent341?:string[];
  lastThrumboPassAt382?:number;
  lastAlphabeaversAt423?:number;
  lastMassAnimalInsanityCore452?:number;
  /** Schema 350: psychic drone and soothe counts, last starts (local ticks) and the active condition. */
  psychicDrones350?:number;psychicSoothes350?:number;lastPsychicDrone350?:number;lastPsychicSoothe350?:number;
  psychic350?:import('./psychic-state-350.ts').PsychicEmanation350;
  /** Schema 655: permanent conditions and created incidents of the player's own scenario. */
  scenario655?:import('./scenario-map-state-655.ts').ScenarioMapState655;
}

function random(state:CassandraMiscCalendar):number {
  let value=state.rng;
  value^=value<<13;value^=value>>>17;value^=value<<5;
  state.rng=value>>>0;
  return state.rng/0x100000000;
}
function emit(world:World,message:string):void {
  world.events.push({tick:world.tick,type:'need',message});
  if(world.events.length>80)world.events.splice(0,world.events.length-80);
}

/** A continuation starts from the next check, with no retrospective draws. */
export function adoptMiscIncidents(world:World):void {
  // Schema 347: the Tutor has no storyteller comps; adopted at its handover.
  if(homeIncidentsBlocked261(world)||!storytellerIncidents347(world)||world.miscIncidents)return;
  world.miscIncidents={profile:'cassandra-misc-v1',adoptedAt:world.tick,
    rng:((world.seed^0x4c5ca180)>>>0)||1,
    nextCheck:Math.max(MISC_FIRST_CHECK,(Math.floor(world.tick/MISC_CHECK_INTERVAL)+1)*MISC_CHECK_INTERVAL),
    introDone:world.tick>=MISC_INTRO_TICK,checks:0,opportunities:0,heatwaves:0};
}

/** New rules begin on the first played step, never during save migration. */
export function adoptWeatherIncidents(world:World):void {
  if(world.schemaVersion<200||!world.gameProfile||!world.miscIncidents||world.miscIncidents.weather)return;
  world.miscIncidents.weather={adoptedAt:world.tick,coldSnaps:0,eclipses:0};
}

/** The daily temperature swing is not a seasonal eligibility signal. */
export function eligibleMiscHeatwave(world:World,state:CassandraMiscCalendar=world.miscIncidents!):boolean {
  if(!world.gameProfile||!world.climate||!state||state.active||state.weather?.coldSnap||world.heatwaves?.active||world.schemaVersion>=328&&!!state.volcanicWinter310||permanent655(world,'VolcanicWinter')||
    !scenarioFiring655()&&state.lastHeatwaveStart!==undefined&&world.tick-state.lastHeatwaveStart<MISC_HEAT_COOLDOWN)return false;
  if(scenarioFiring655())return true;
  const site=siteClimateDefinition(world);
  return seasonTemperature(site.latitude,site.meanTemperature,climateTick(world))>=20;
}

/** Only a selected heat ticket reaches this point. An ineligible ticket is
 * consumed; it cannot create a later guaranteed heat wave. */
export function resolveSelectedHeatwave(world:World,state:CassandraMiscCalendar=world.miscIncidents!):boolean {
  if(!eligibleMiscHeatwave(world,state))return false;
  const start=world.tick;
  const end=start+Math.floor((1.5+2*random(state))*TICKS_PER_DAY);
  state.active={start,end};state.lastHeatwaveStart=start;state.heatwaves++;
  emit(world,'Canicule : préparez une pièce fermée et refroidie, du bois et des vêtements adaptés. Surveillez les coups de chaleur.');
  journalLetter352(world,'threat-small','Canicule');
  return true;
}

export function resolveSelectedColdSnap(world:World,state:CassandraMiscCalendar=world.miscIncidents!):boolean {
  const weather=state?.weather;if(!weather||!eligibleColdSnap(world)||!Number.isSafeInteger(world.tick+3.5*TICKS_PER_DAY))return false;
  const start=world.tick,end=start+Math.floor((1.5+2*random(state))*TICKS_PER_DAY);
  if(!Number.isSafeInteger(end))return false;
  weather.coldSnap={start,end};weather.lastColdSnapStart=start;weather.coldSnaps++;
  emit(world,'Vague de froid : protégez les cultures, chauffez les pièces et équipez les habitants de vêtements isolants.');journalLetter352(world,'threat-small','Vague de froid');return true;
}

export function eligibleEclipse(world:World,state:CassandraMiscCalendar=world.miscIncidents!):boolean {
  const weather=state?.weather;
  return world.schemaVersion>=200&&!!world.gameProfile&&!!weather&&!weather.eclipse&&
    (scenarioFiring655()||weather.lastEclipseStart===undefined||world.tick-weather.lastEclipseStart>=MISC_ECLIPSE_COOLDOWN);
}

export function resolveSelectedEclipse(world:World,state:CassandraMiscCalendar=world.miscIncidents!,draw:()=>number=()=>random(state)):boolean {
  if(!eligibleEclipse(world,state)||!Number.isSafeInteger(world.tick+1.25*TICKS_PER_DAY))return false;
  const weather=state.weather!,start=world.tick,end=start+Math.floor((.75+.5*draw())*TICKS_PER_DAY);
  if(!Number.isSafeInteger(end))return false;
  checkpointEclipseGrowth(world);
  weather.eclipse={start,end};weather.lastEclipseStart=start;weather.eclipses++;
  emit(world,'Éclipse : la lumière naturelle et la production solaire diminuent. Préservez vos réserves et l’éclairage des cultures.');journalLetter352(world,'negative','Éclipse');recordIncidentTale659(world,'Eclipse');return true;
}

/** Schema 329: the Core Misc lottery, see misc-lottery-329.ts. The eclipse
 * belongs to the World component (cassandra-world.ts). Each `resolve` says
 * whether its incident really fired. */
export function miscLotteryRows329(world:World,state:CassandraMiscCalendar):MiscRow329[] {
  const draw=()=>random(state),seed=()=>Math.floor(random(state)*0x100000000)||1;
  // Schema 350: the psychic drone and soothe have their Core rules and effect.
  const psychic=isMoodPool350(world.schemaVersion);
  return [
    {id:'heat-wave',weight:MISC_HEAT_WEIGHT,population:null,eligible:()=>eligibleMiscHeatwave(world,state),resolve:()=>resolveSelectedHeatwave(world,state)},
    {id:'flashstorm',weight:MISC_FLASHSTORM_WEIGHT,population:null,eligible:()=>eligibleFlashstorm(world),resolve:()=>resolveSelectedFlashstorm(world,seed())},
    {id:'refugee-pod',weight:1.5,population:0,resolve:()=>resolveSelectedPodRescue(world,seed())},
    {id:'cold-snap',weight:MISC_COLD_WEIGHT,population:null,eligible:()=>!!state.weather&&eligibleColdSnap(world),resolve:()=>resolveSelectedColdSnap(world,state)},
    {id:'resource-pod',weight:1,population:null,resolve:()=>resolveSelectedResourcePod305(world,seed())},
    psychic?{id:'psychic-soothe',weight:1,population:null,eligible:()=>eligiblePsychic350(world,'soothe',state),resolve:()=>resolveSelectedPsychic350(world,'soothe',draw,state)}:{id:'psychic-soothe',weight:1,population:null},
    {id:'self-tame',weight:1,population:null,resolve:()=>resolveSelectedSelfTame305(world,draw)},
    world.schemaVersion>=383?{id:'ambrosia-sprout',weight:1,population:null,eligible:()=>!!prepareAmbrosiaSprout383(world),resolve:()=>resolveSelectedAmbrosiaSprout383(world,seed())}:{id:'ambrosia-sprout',weight:1,population:null},
    {id:'farm-animals',weight:.4,population:null,resolve:()=>resolveSelectedFarmAnimals305(world,seed())},
    world.schemaVersion>=464?{id:'wanderer-join',weight:.4,population:-.4,eligible:()=>canOfferWandererJoin464(world),resolve:()=>offerWandererJoin464(world,new VerseRand(seed()))}:{id:'wanderer-join',weight:.4,population:-.4},
    world.schemaVersion>=382?{id:'thrumbo-passes',weight:.7,population:null,eligible:()=>eligibleThrumboPasses382(world),resolve:()=>resolveSelectedThrumboPasses382(world,seed())}:{id:'thrumbo-passes',weight:.7,population:null},
    // Schema 604: Core's RansomDemand (ransom-demand-604.ts).
    world.schemaVersion>=RANSOM_SCHEMA_604?{id:'ransom-demand',weight:2,population:.4,eligible:()=>canFireRansomDemand604(world),resolve:()=>offerRansomDemand604(world,draw)}:{id:'ransom-demand',weight:2,population:.4,eligible:()=>false},
    world.schemaVersion>=465?{id:'meteorite',weight:.5,population:null,resolve:()=>captureMeteorite465(world,draw)?.fire()??false}:{id:'meteorite',weight:.5,population:null},
    world.schemaVersion>=463?{id:'herd-migration',weight:1,population:null,resolve:()=>captureHerdMigration463(world,draw)?.fire()??false}:{id:'herd-migration',weight:1,population:null},
    world.schemaVersion>=470?{id:'wild-man',weight:1,population:0,eligible:()=>eligibleWildMan470(world),resolve:()=>resolveWildMan470(world,seed())}:{id:'wild-man',weight:1,population:0},
    psychic?{id:'psychic-drone',weight:1,population:null,eligible:()=>eligiblePsychic350(world,'drone',state),resolve:()=>resolveSelectedPsychic350(world,'drone',draw,state)}:{id:'psychic-drone',weight:1,population:null},
    {id:'toxic-fallout',weight:MISC_TOXIC_FALLOUT_WEIGHT,population:null,eligible:()=>eligibleToxicFallout294(world),resolve:()=>resolveSelectedToxicFallout294(world,seed())},
    {id:'volcanic-winter',weight:.08,population:null,eligible:()=>eligibleVolcanicWinter310(world),resolve:()=>resolveSelectedVolcanicWinter310(world,draw)},
    {id:'short-circuit',weight:MISC_SHORT_CIRCUIT_WEIGHT,population:null,eligible:()=>eligibleShortCircuit(world),resolve:()=>resolveSelectedShortCircuit(world,seed())},
    {id:'crop-blight',weight:MISC_CROP_BLIGHT_WEIGHT,population:null,eligible:()=>eligibleCropBlight(world),resolve:()=>resolveSelectedCropBlight(world,seed())},
    world.schemaVersion>=423?{id:'alphabeavers',weight:.5,population:null,eligible:()=>eligibleAlphabeavers423(world),resolve:()=>resolveSelectedAlphabeavers423(world,seed())}:{id:'alphabeavers',weight:.5,population:null},
  ];
}
/** One Misc opportunity from schema 329. From schema 341 the draw carries the
 * recent-incident weights and a fired incident joins the home record; an
 * absent ticket counts as fired when it could fire (recent-incidents-341.ts). */
export function consumeMiscOpportunity329(world:World,state:CassandraMiscCalendar,intro:boolean,minFactor?:number):boolean {
  const draw=()=>random(state),disabled=scenarioRules655(world)?.incidents.size,recent=homeRecentFactor341(world);
  // Schema 655: IncidentWorker.CanFireNow refuses the incidents the scenario removed.
  const all=miscLotteryRows329(world,state),rows=disabled?all.map(row=>rowDisabled655(world,row.id)?{id:row.id,weight:row.weight,population:row.population,eligible:()=>false,resolve:()=>false}:row):all;
  // Core ClassicIntro (day 4.4): one weighted draw over every home Misc
  // incident, without the CanFireNow filter or the population group draw.
  const row=intro?drawIntroMiscIncident329(world,rows,draw,recent):drawMiscIncident329(world,rows,draw,recent,minFactor);
  if(!row)return false;
  if(!recent){row.resolve?.();return true;}
  if(row.resolve?row.resolve():!row.eligible||row.eligible())recordHomeIncident341(world,row.id as HomeRecentIncident341);
  return true;
}
/** Schema 629: the Misc category of Randy's RandomMain (randy-main-629.ts),
 * whose minIncChancePopulationIntentFactor is .2. The draw counts as one
 * check and one opportunity of the calendar, whose validators bound every
 * Misc incident count by them. False when no Misc incident could be drawn,
 * which makes the RandomMain try another category. */
export function fireRandyMisc629(world:World,minFactor:number):boolean {
  const state=world.miscIncidents;
  if(!state||homeIncidentsBlocked261(world)||!isRandy629(world))return false;
  if(!consumeMiscOpportunity329(world,state,false,minFactor))return false;
  state.checks++;state.opportunities++;
  return true;
}
function consumeOpportunity(world:World,state:CassandraMiscCalendar,intro=false):void {
  state.opportunities++;
  if(world.schemaVersion>=329){consumeMiscOpportunity329(world,state,intro);return;}
  const ticket=random(state)*MISC_RAW_WEIGHT;
  if(ticket<MISC_HEAT_WEIGHT)resolveSelectedHeatwave(world,state);
  else if(ticket<MISC_HEAT_WEIGHT+MISC_FLASHSTORM_WEIGHT&&eligibleFlashstorm(world)){
    resolveSelectedFlashstorm(world,Math.floor(random(state)*0x100000000)||1);
  }
  else if(ticket>=MISC_HEAT_WEIGHT+MISC_FLASHSTORM_WEIGHT&&ticket<MISC_HEAT_WEIGHT+MISC_FLASHSTORM_WEIGHT+MISC_POD_WEIGHT){
    resolveSelectedPodRescue(world,Math.floor(random(state)*0x100000000)||1);
  }
  else if(state.weather&&ticket>=MISC_HEAT_WEIGHT+MISC_FLASHSTORM_WEIGHT+MISC_POD_WEIGHT&&ticket<MISC_HEAT_WEIGHT+MISC_FLASHSTORM_WEIGHT+MISC_POD_WEIGHT+MISC_COLD_WEIGHT){
    resolveSelectedColdSnap(world,state);
  }
  else if(state.weather&&ticket>=MISC_HEAT_WEIGHT+MISC_FLASHSTORM_WEIGHT+MISC_POD_WEIGHT+MISC_COLD_WEIGHT&&ticket<MISC_HEAT_WEIGHT+MISC_FLASHSTORM_WEIGHT+MISC_POD_WEIGHT+MISC_COLD_WEIGHT+MISC_ECLIPSE_WEIGHT){
    resolveSelectedEclipse(world,state);
  }
  else if(ticket>=MISC_HEAT_WEIGHT+MISC_FLASHSTORM_WEIGHT+MISC_POD_WEIGHT+MISC_COLD_WEIGHT+MISC_ECLIPSE_WEIGHT&&ticket<MISC_HEAT_WEIGHT+MISC_FLASHSTORM_WEIGHT+MISC_POD_WEIGHT+MISC_COLD_WEIGHT+MISC_ECLIPSE_WEIGHT+MISC_SHORT_CIRCUIT_WEIGHT&&eligibleShortCircuit(world)){
    resolveSelectedShortCircuit(world,Math.floor(random(state)*0x100000000)||1);
  }
  else if(ticket>=MISC_HEAT_WEIGHT+MISC_FLASHSTORM_WEIGHT+MISC_POD_WEIGHT+MISC_COLD_WEIGHT+MISC_ECLIPSE_WEIGHT+MISC_SHORT_CIRCUIT_WEIGHT&&ticket<MISC_HEAT_WEIGHT+MISC_FLASHSTORM_WEIGHT+MISC_POD_WEIGHT+MISC_COLD_WEIGHT+MISC_ECLIPSE_WEIGHT+MISC_SHORT_CIRCUIT_WEIGHT+MISC_CROP_BLIGHT_WEIGHT&&eligibleCropBlight(world)){
    resolveSelectedCropBlight(world,Math.floor(random(state)*0x100000000)||1);
  }
  else if(ticket>=MISC_HEAT_WEIGHT+MISC_FLASHSTORM_WEIGHT+MISC_POD_WEIGHT+MISC_COLD_WEIGHT+MISC_ECLIPSE_WEIGHT+MISC_SHORT_CIRCUIT_WEIGHT+MISC_CROP_BLIGHT_WEIGHT&&ticket<MISC_HEAT_WEIGHT+MISC_FLASHSTORM_WEIGHT+MISC_POD_WEIGHT+MISC_COLD_WEIGHT+MISC_ECLIPSE_WEIGHT+MISC_SHORT_CIRCUIT_WEIGHT+MISC_CROP_BLIGHT_WEIGHT+MISC_TOXIC_FALLOUT_WEIGHT&&eligibleToxicFallout294(world)){
    resolveSelectedToxicFallout294(world,Math.floor(random(state)*0x100000000)||1);
  }
  // Schema 305: the Self-tame then Farm animals tickets follow, in the space
  // that drew nothing before (misc-incidents-305).
  else if(isMiscIncidents305(Number(world.schemaVersion))){
    const supported=MISC_HEAT_WEIGHT+MISC_FLASHSTORM_WEIGHT+MISC_POD_WEIGHT+MISC_COLD_WEIGHT+MISC_ECLIPSE_WEIGHT+MISC_SHORT_CIRCUIT_WEIGHT+MISC_CROP_BLIGHT_WEIGHT+MISC_TOXIC_FALLOUT_WEIGHT;
    if(ticket>=supported&&ticket<supported+MISC_SELF_TAME_WEIGHT305)resolveSelectedSelfTame305(world,()=>random(state));
    else if(ticket>=supported+MISC_SELF_TAME_WEIGHT305&&ticket<supported+MISC_SELF_TAME_WEIGHT305+MISC_FARM_ANIMALS_WEIGHT305)resolveSelectedFarmAnimals305(world,Math.floor(random(state)*0x100000000)||1);
    else if(ticket>=supported+MISC_SELF_TAME_WEIGHT305+MISC_FARM_ANIMALS_WEIGHT305&&ticket<supported+MISC_SELF_TAME_WEIGHT305+MISC_FARM_ANIMALS_WEIGHT305+MISC_RESOURCE_POD_WEIGHT305)resolveSelectedResourcePod305(world,Math.floor(random(state)*0x100000000)||1);
    else if(isVolcanicWinter310(Number(world.schemaVersion))&&ticket>=supported+MISC_SELF_TAME_WEIGHT305+MISC_FARM_ANIMALS_WEIGHT305+MISC_RESOURCE_POD_WEIGHT305&&ticket<supported+MISC_SELF_TAME_WEIGHT305+MISC_FARM_ANIMALS_WEIGHT305+MISC_RESOURCE_POD_WEIGHT305+MISC_VOLCANIC_WINTER_WEIGHT310)resolveSelectedVolcanicWinter310(world,()=>random(state));
  }
}

/** End is processed before any draw at the same tick. The introductory
 * opportunity exists only for calendars adopted strictly before its tick. */
export function advanceMiscIncidents(world:World):void {
  const state=world.miscIncidents;
  if(!state||!world.gameProfile)return;
  if(state.active&&world.tick>=state.active.end){
    delete state.active;
    emit(world,'La canicule se termine. Les pièces retrouvent progressivement leur température habituelle.');
  }
  const weather=state.weather;
  if(weather?.coldSnap&&world.tick>=weather.coldSnap.end){
    delete weather.coldSnap;emit(world,'La vague de froid se termine. Les pièces retrouvent progressivement leur température habituelle.');
  }
  if(weather?.eclipse&&world.tick>=weather.eclipse.end){
    checkpointEclipseGrowth(world);delete weather.eclipse;
    emit(world,'L’éclipse se termine. La lumière naturelle et les générateurs solaires retrouvent leur fonctionnement habituel.');
  }
  advanceResourcePod305(world);
  advanceVolcanicWinter310(world);
  advancePsychic350(world);
  if(homeIncidentsBlocked261(world))return;
  // Schema 629: Randy's calendar keeps running (the conditions it holds still
  // end on their own) but rolls nothing: his RandomMain draws the Misc category.
  const randy=isRandy629(world);
  if(!state.introDone&&world.tick>=MISC_INTRO_TICK){
    state.introDone=true;
    if(world.tick===MISC_INTRO_TICK&&!randy)consumeOpportunity(world,state,true);
  }
  if(world.tick<state.nextCheck)return;
  // A skipped time span never replays old rolls at the current tick.
  state.nextCheck=Math.max(MISC_FIRST_CHECK,(Math.floor(world.tick/MISC_CHECK_INTERVAL)+1)*MISC_CHECK_INTERVAL);
  if(world.tick%MISC_CHECK_INTERVAL!==0||randy)return;
  state.checks++;
  if(random(state)<MISC_CATEGORY_CHANCE)consumeOpportunity(world,state);
}
