import {roperSpeedFactor377} from './animal-leading-377.ts';
import {crawlSpeedFactor649} from './crawl-speed-649.ts';
import {markActorMotionSource297} from './actor-motion-source-297.ts';
import {crisisWalks350} from './mood-pool-memories-350.ts';
import {remainingBreakWalks608} from './remaining-breaks-state.ts';
import {movementClamor350} from './sleep-disturbed-350.ts';
import {SLEEP_CLAMOR_SCHEMA_545} from './sleep-clamor-state-545.ts';
import {doorToDoorSurcharge303,isDoorToDoorSchema303,withDoorToDoorDelay303} from './door-to-door-303.ts';
import {isSchema300OrLater} from './schema-compatibility-257.ts';
import {idleWanderTask300} from './idle-wander-300.ts';
import {isCorePhysicalSchema297} from './physical-schema-297.ts';
import {humanMoveSpeedFactor297} from './human-move-speed-297.ts';
import {effectiveCore297,effectiveLocal297} from './core-phase-297.ts';
import {coreMoveDuration297} from './human-move-core-297.ts';
import {shipCasketCarrying277} from './ship-casket-carry-277.ts';
import {kidnapCarrying261} from './caravan-kidnap-261.ts';
import {syncGroupHumanPassenger257,groupHumanCarrying257} from './group-human-admission-257.ts';
import {finishSnowStep} from './snow-surface.ts';
import { apparelMoveFactor } from './apparel-rules.ts';
import { weatherMoveFactor } from './weather-exposure.ts';
import { isStunned } from './stun.ts';
import { actorStepAllowed } from './combat-navigation.ts';
import { syncPatient,carrierOf,cryptosleepCarrying271 } from './rescue-state.ts';
import { syncCarriedAnimalsOnEdge } from './animal-rest-state.ts';
import { approachAutodoor, readyDoorEntry } from './doors.ts';
import { medicallyStopped,pawnBody } from './health-rules.ts';
import { doorAt, doorMotionTicks as importDoorDuration } from './door-rules.ts';
import type { Cell, Pawn, World } from './types.ts';
import { furnitureDelay } from './furniture-travel.ts';
import type { StructureNavigationGeometry } from './structure-navigation.ts';
import { LightEnvironmentCache, type LightReader } from './light-environment.ts';
import { edgeLength,TRAVEL_TICKS,mergeSlowIntervals,travelEnd,type TravelSegment } from './travel-timing.ts';
export { edgeLength,TRAVEL_TICKS,type TravelSegment } from './travel-timing.ts';
/** Integer search costs approximate distance; physical travel uses the exact edge length. */
export const CARDINAL_COST = 1000;
export const DIAGONAL_COST = 1414;
export const edgeCost = (a:Cell,b:Cell):number => a.x!==b.x && a.z!==b.z ? DIAGONAL_COST : CARDINAL_COST;
/** `admitted`: the caller has just found, with no world change since, that
 * the pawn is not stunned (at the current Core), not medically stopped, not
 * carried, and that actorStepAllowed(world, pawn, next) holds: the same tests
 * are not repeated (their answers are the same). */
export function startTravel(world:World,pawn:Pawn,next:Cell,getLight?:LightReader,geometry?:StructureNavigationGeometry,freshStart297=false,admitted=false):boolean {
  const now=isCorePhysicalSchema297(Number(world.schemaVersion))?effectiveLocal297(world):world.tick;
  if(isCorePhysicalSchema297(Number(world.schemaVersion))&&(pawn.motion?.end??0)>now)return false;
  if(!admitted&&(isStunned(pawn,isCorePhysicalSchema297(Number(world.schemaVersion))?effectiveCore297(world):world.tick*10)||medicallyStopped(pawn)||carrierOf(world,pawn.id)||!actorStepAllowed(world,pawn,next)))return false;
  if(!readyDoorEntry(world,pawn,next))return false;
  // Carry fractional tick overshoot to the next edge; never round each diagonal up.
  let start = !freshStart297&&pawn.motion && pawn.motion.end >= now-(isCorePhysicalSchema297(Number(world.schemaVersion))?.1:1) ? pawn.motion.end : now;
  const door=doorAt(world,next);if(door)start=Math.max(start,door.door!.changedAt+(1-door.door!.from)*importDoorDuration(door));
  let terrainDelay=furnitureDelay(world,pawn,next,undefined,geometry);
  // RimWorld's door-to-door surcharge (schema 303): a Core step only, see door-to-door-303.ts.
  if(door&&isCorePhysicalSchema297(Number(world.schemaVersion))&&isDoorToDoorSchema303(Number(world.schemaVersion))&&doorToDoorSurcharge303(doorAt(world,pawn),door))terrainDelay=withDoorToDoorDelay303(terrainDelay);
  let speedFactor=isCorePhysicalSchema297(Number(world.schemaVersion))?humanMoveSpeedFactor297(world,pawn,getLight):(getLight?.()??new LightEnvironmentCache().read(world)).speedAt(pawn)*pawnBody(pawn).capacities.moving*apparelMoveFactor(world,pawn)*weatherMoveFactor(world,pawn);
  if(world.schemaVersion>=86&&!isCorePhysicalSchema297(Number(world.schemaVersion))){if(pawn.prisoner)speedFactor*=.35;if(pawn.rescue?.phase==='carry'||cryptosleepCarrying271(pawn)||shipCasketCarrying277(pawn)||groupHumanCarrying257(world,pawn.id)||kidnapCarrying261(pawn))speedFactor*=.6;}
  // Schema 649: a downed person crawls at CrawlSpeed (crawl-649.ts).
  if(pawn.state==='downed'&&pawn.crawl649)speedFactor=crawlSpeedFactor649(world,pawn);
  const coreMove297=isCorePhysicalSchema297(Number(world.schemaVersion)),walk297=((pawn.mental?.crisis?.kind==='sad-wander'||pawn.mental?.crisis?.kind==='food-binge')&&!pawn.need)||crisisWalks350(pawn)||remainingBreakWalks608(pawn)||(isSchema300OrLater(Number(world.schemaVersion))&&idleWanderTask300(pawn)?.kind==='move');
  if(!coreMove297&&walk297)speedFactor=Math.min(speedFactor/2,TRAVEL_TICKS/5);
  // Schema 377: a handler leading animals keeps its trail and their pace.
  if(pawn.animalHandling?.kind==='lead'&&coreMove297)speedFactor=roperSpeedFactor377(world,pawn,next,speedFactor,terrainDelay,walk297);
  const duration = coreMove297?coreMoveDuration297(pawn,next,speedFactor,terrainDelay,walk297):TRAVEL_TICKS * edgeLength(pawn,next)/speedFactor+terrainDelay;
  const motion:TravelSegment={from:{x:pawn.x,z:pawn.z},to:{x:next.x,z:next.z},start,end:start+duration,...terrainDelay?{terrainDelay}:{},...speedFactor!==1?{speedFactor}:{}};
  if(coreMove297){motion.coreMove297=true;if(walk297)motion.coreMoveWalk297=true;}
  if(pawn.motion?.stagger||pawn.stagger) {
    const intervals=(pawn.motion?.stagger??[]).filter(s=>s.end>start).map(s=>({start:Math.max(start,s.start),end:s.end}));
    if(pawn.stagger&&pawn.stagger.untilCore/10>start)intervals.push({start:Math.max(start,pawn.stagger.sinceCore/10),end:pawn.stagger.untilCore/10});
    if(intervals.length){motion.stagger=mergeSlowIntervals(intervals);motion.end=travelEnd(motion);}
  }
  if(world.snow)motion.snowEntryPending=true;
  // Schema 350: a humanlike entering a cell may disturb nearby sleepers (SleepDisturbed).
  if(world.schemaVersion<SLEEP_CLAMOR_SCHEMA_545&&(next.x!==pawn.x||next.z!==pawn.z))movementClamor350(world,pawn,Math.round(start*10));
  if(next.x!==pawn.x||next.z!==pawn.z)delete pawn.arrivalRotation;
  pawn.motion=motion;
  pawn.x=next.x; pawn.z=next.z; pawn.moveCooldown=Math.max(0,pawn.motion.end-now);
  approachAutodoor(world,pawn,next);
  finishSnowStep(world,pawn);markActorMotionSource297(pawn.motion);syncPatient(world,pawn);syncGroupHumanPassenger257(world,pawn);syncCarriedAnimalsOnEdge(world,pawn);return true;
}

/** A real pather interruption returns to the still committed source cell.
 * Ordinary retargets retain a progressed captured edge and its remaining cost. */
export function stopCapturedTravel297(world:World,pawn:Pawn):void {
  if(!isCorePhysicalSchema297(Number(world.schemaVersion)))throw Error('Physical stop requires297');
  if(carrierOf(world,pawn.id))return; // a carried mirror owns no autonomous pather
  const now=effectiveLocal297(world),m=pawn.motion;
  if(m&&m.end>now){pawn.x=m.from.x;pawn.z=m.from.z;}
  delete pawn.motion;pawn.moveCooldown=0;pawn.path=[];
  syncPatient(world,pawn);syncGroupHumanPassenger257(world,pawn);
}
