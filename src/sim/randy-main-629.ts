import {bigThreatsAllowed646} from './game-profile.ts';
import {fireRandyMisc629} from './cassandra-misc.ts';
import {isRandy629} from './game-profile.ts';
import {threatsBlocked627} from './game-ender-state-627.ts';
import {mtbEventOccurs360} from './inspirations-360.ts';
import {fireRandyOrbital629} from './orbital.ts';
import {fireRandyThreatBig629,homeThreatPoints629} from './raids.ts';
import {startSmallAnimal629} from './cassandra-small.ts';
import {fireShipChunkDrop} from './ship-chunk-drop.ts';
import {homeIncidentsBlocked261,tempMapModern261} from './temp-map-incidents-261.ts';
import {fireRandyArrival629} from './visitors.ts';
import {RANDY_CATEGORIES,RANDY_CHECK_INTERVAL,RANDY_FIRST_CHECK,isRandyMain629,type RandyMain629} from './randy-main-state-629.ts';
import {TICKS_PER_DAY,type World} from './types.ts';

export {RANDY_CATEGORIES,RANDY_CHECK_INTERVAL,RANDY_FIRST_CHECK,RANDY_SCHEMA_629,isRandyMain629,validRandyMain629} from './randy-main-state-629.ts';
export type {RandyMain629,RandyCategory629} from './randy-main-state-629.ts';

/** Core StorytellerComp_RandomMain of Randy Random (Storytellers.xml, 1.6.4871).
 *
 * Every storyteller interval (1000 Core ticks, 100 here) after day 1
 * (minDaysPassed, skipped while DaysPassedSinceSettleFloat <= 1) one
 * Rand.MTBEventOccurs on a mean time of 1.35 days decides whether an incident
 * comes. If so, a category is drawn by weight (Misc 3.5, ThreatBig 1.4,
 * OrbitalVisitor 1.1, FactionArrival 2.4, ThreatSmall .6, ShipChunkDrop .22),
 * except that a ThreatBig is forced when more than 13 days passed since the
 * last one (maxThreatBigIntervalDays: a longest interval, not a shortest).
 * The category's points are the default threat points times a uniform factor
 * of .5 to 1.5; the incident is drawn among those that can fire (by Core
 * weight, the population intent and the five recent incidents). A category
 * with no usable incident is skipped and the draw starts again among the
 * others, until one fires or every category has been tried. */
export const RANDY_MTB_DAYS=1.35;
export const RANDY_MAX_THREAT_BIG_TICKS=13*TICKS_PER_DAY;
export const RANDY_POINTS_FACTOR_MIN=.5;
export const RANDY_POINTS_FACTOR_MAX=1.5;
/** StorytellerCompProperties_RandomMain.minIncChancePopulationIntentFactor. */
export const RANDY_MIN_POPULATION_FACTOR=.2;
/** IncidentDef AnimalInsanitySingle.minRefireDays. */
export const RANDY_SMALL_REFIRE_TICKS=2*TICKS_PER_DAY;

const MISC=0,THREAT_BIG=1,ORBITAL=2,ARRIVAL=3,THREAT_SMALL=4,CHUNK=5;

function random(state:RandyMain629):number {
  let n=state.rng;n^=n<<13;n^=n>>>17;n^=n<<5;state.rng=n>>>0;
  return state.rng/0x100000000;
}
export const randyNextCheck629=(tick:number):number=>Math.max(RANDY_FIRST_CHECK,(Math.floor(tick/RANDY_CHECK_INTERVAL)+1)*RANDY_CHECK_INTERVAL);

/** Begins on the first played step of a Randy game, never during a load: no
 * past interval is replayed and no draw is taken for it. */
export function adoptRandyMain629(world:World):RandyMain629|undefined {
  if(world.randyMain629)return world.randyMain629;
  if(!isRandyMain629(world.schemaVersion)||!isRandy629(world)||tempMapModern261(world)||homeIncidentsBlocked261(world))return undefined;
  return world.randyMain629={revision:1,adoptedAt:world.tick,rng:((world.seed^0x52414e44)>>>0)||1,nextCheck:randyNextCheck629(world.tick),
    checks:0,rolls:0,fired:RANDY_CATEGORIES.map(()=>0),lastThreatBigTick:-1,lastSmallTick:-1};
}

/** ChooseRandomCategory: a ThreatBig is forced after 13 days without one,
 * else one draw by weight among the categories not skipped. */
export function chooseRandyCategory629(world:Pick<World,'tick'>,state:Pick<RandyMain629,'lastThreatBigTick'>,skipped:ReadonlySet<number>,draw:()=>number):number {
  if(!skipped.has(THREAT_BIG)&&world.tick-state.lastThreatBigTick>RANDY_MAX_THREAT_BIG_TICKS)return THREAT_BIG;
  const pool=RANDY_CATEGORIES.map((category,index)=>({weight:category.weight,index})).filter(entry=>!skipped.has(entry.index));
  let roll=draw()*pool.reduce((sum,entry)=>sum+entry.weight,0);
  for(const entry of pool){roll-=entry.weight;if(roll<0)return entry.index;}
  return pool.at(-1)!.index;
}
/** GenerateParms: the default threat points times randomPointsFactorRange. */
function scaledPoints(world:World,draw:()=>number):number|undefined {
  const base=homeThreatPoints629(world);
  return base===undefined?undefined:Math.fround(base*(RANDY_POINTS_FACTOR_MIN+draw()*(RANDY_POINTS_FACTOR_MAX-RANDY_POINTS_FACTOR_MIN)));
}
function fireCategory(world:World,state:RandyMain629,category:number,draw:()=>number):boolean {
  switch(category){
    case MISC:return fireRandyMisc629(world,RANDY_MIN_POPULATION_FACTOR);
    case THREAT_BIG:{
      // Schema 646: IncidentWorker.CanFireNow refuses every ThreatBig without allowBigThreats; the category is skipped.
      if(!bigThreatsAllowed646(world))return false;
      if(!fireRandyThreatBig629(world,scaledPoints(world,draw),draw))return false;
      state.lastThreatBigTick=world.tick;return true;
    }
    case ORBITAL:return fireRandyOrbital629(world);
    case ARRIVAL:return fireRandyArrival629(world,draw);
    case THREAT_SMALL:{
      if(threatsBlocked627(world,false)||state.lastSmallTick>=0&&world.tick-state.lastSmallTick<RANDY_SMALL_REFIRE_TICKS)return false;
      if(!startSmallAnimal629(world,draw))return false;
      state.lastSmallTick=world.tick;return true;
    }
    case CHUNK:return !!world.shipChunkDrop&&fireShipChunkDrop(world,world.shipChunkDrop,draw);
    default:return false;
  }
}

/** One tick of the comp: a comparison until the next interval, then one MTB
 * draw; an interval skipped by a long pause is never replayed. */
export function advanceRandyMain629(world:World):void {
  const state=world.randyMain629;
  if(!state||world.tick<state.nextCheck||!isRandy629(world)||homeIncidentsBlocked261(world))return;
  state.nextCheck=randyNextCheck629(world.tick);
  if(world.tick%RANDY_CHECK_INTERVAL!==0)return;
  state.checks++;
  const draw=()=>random(state);
  if(!mtbEventOccurs360(RANDY_MTB_DAYS,60000,1000,draw))return;
  state.rolls++;
  const skipped=new Set<number>();
  do{
    const category=chooseRandyCategory629(world,state,skipped,draw);
    if(fireCategory(world,state,category,draw)){state.fired[category]!++;return;}
    skipped.add(category);
  }while(skipped.size<RANDY_CATEGORIES.length);
}
