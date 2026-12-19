/**
 * Schema 649: a downed but conscious person crawls, as in Core 1.6.
 *
 * Core: Pawn_HealthTracker.CanCrawl (humanlike, awake, Manipulation at least
 * 0.15, 8 years or more, no hediff preventing it), the Downed think tree
 * (ThinkNode_ConditionalCanCrawl > ThinkNode_CrawlInterrupt > JobGiver_FleeDanger,
 * then JobGiver_PatientGoToBed for a player colonist, else JobGiver_IdleForever),
 * StatDef CrawlSpeed (0.6 cells a second times Manipulation) in Pawn.TicksPerMove.
 *
 * The crawler stays `downed`: the renderer keeps the lying pose and only the
 * position travels along the edge (no animation per person per frame).
 */
import {isColonist} from './affiliation.ts';
import {shiftActorPath297} from './actor-path-source-297.ts';
import {claimLocalActorBed256,captureActorBeds256,localBedClaimAvailable256} from './actor-bed-local-256.ts';
import {isDoubleBedKind} from './bed-kinds.ts';
import {bedSlotCell} from './bed-slots.ts';
import {candidateAccess} from './candidate-access.ts';
import {actorStepAllowed} from './combat-navigation.ts';
import {activeCombatThreat,hostileTarget} from './combat-target.ts';
import {clearShotSegment} from './combat-space.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {firePosition} from './fire-rules.ts';
import {captureStandability} from './furniture-travel.ts';
import {pawnBody} from './health-rules.ts';
import {biologicalYears} from './human-age.ts';
import {medicalBedPreference,rescueBedAvailable,rescueBedPlaces} from './medical-beds.ts';
import {startTravel} from './movement.ts';
import {canStep,routeToCell} from './pathfinding.ts';
import {carrierOf,rescueClaim} from './rescue-state.ts';
import {RoomTopologyCache} from './room-topology.ts';
import {assignmentAt} from './schedule.ts';
import {shootingQueries} from './shooting.ts';
import {structureById} from './structure-navigation.ts';
import {isStunned} from './stun.ts';
import {treatmentTarget} from './care-rules.ts';
import type {LightReader} from './light-environment.ts';
import type {NavigationGrid} from './work-planner.ts';
import type {BedSlot,Cell,Pawn,Structure,World} from './types.ts';

export {crawlSpeedFactor649} from './crawl-speed-649.ts';
export const CRAWL_SCHEMA_649=649;
/** Core constants (Pawn_HealthTracker, ThinkNode_CrawlInterrupt,
 * JobGiver_FleeDanger, JobGiver_IdleForever, StatDef CrawlSpeed). */
export const CRAWL_CORE_649=Object.freeze({
  manipulation:.15,age:8,
  crawlTicks:[720,1440] as const,breakTicks:[240,480] as const,idleTicks:2500,
  fleeDistance:10,dangerDistance:4,fireDistance:4,
});
export type CrawlJob649='wait'|'flee'|'bed';
export interface Crawl649 {
  /** Pawn_MindState.nextMoveOrderIsCrawlBreak (absent record: true, set by MakeDowned). */
  breakNext:boolean;
  /** Wait_Downed (a crawl break or IdleForever), Flee or LayDown. */
  job:CrawlJob649;
  /** The job's expiry, in Core ticks. */
  untilCore:number;
  target?:Cell;
  bedId?:number;
  bedSlot?:BedSlot;
}

const EMPTY:ReadonlySet<number>=new Set();
const roomCaches=new WeakMap<World,RoomTopologyCache>();

/** Pawn_HealthTracker.CanCrawl. Every person of `pawns` is humanlike; Core 1.6
 * has no hediff with preventsCrawling outside the expansions. */
export function canCrawl649(p:Pawn):boolean {
  if(p.state==='dead'||p.health?.death||p.medicalSleep)return false;
  const body=pawnBody(p);
  if(!body.canBeAwake||body.capacities.manipulation<CRAWL_CORE_649.manipulation)return false;
  return !p.age||biologicalYears(p.age)>=CRAWL_CORE_649.age;
}
export const isCrawling649=(p:Pawn):boolean=>p.state==='downed'&&!!p.crawl649&&p.crawl649.job!=='wait';

/** A private stateless draw (Rand of Core): the global stream is untouched. */
function crawlRandom(w:World,p:Pawn,core:number,salt:number):number {
  let h=(w.seed^Math.imul(p.id+1,0x9e3779b1)^Math.imul(core+1,0x85ebca6b)^Math.imul(salt,0xc2b2ae35))>>>0;
  h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);h^=h>>>16;
  return (h>>>0)/0x100000000;
}
const inRange=(r:number,[min,max]:readonly [number,number])=>min+Math.floor(r*(max-min+1));
const inBed=(p:Pawn)=>p.need?.kind==='sleep'&&p.need.phase==='sleep'&&p.need.bedId!==null;

/** JobGiver_FleeDanger: a large fire within 4 cells, else a hostile able to
 * attack within 4 cells and in sight (wild animals and wild men excepted). */
function dangers(w:World,p:Pawn):Cell[] {
  const near=(c:Cell)=>(c.x-p.x)**2+(c.z-p.z)**2<=CRAWL_CORE_649.dangerDistance**2;
  let fire:Cell|undefined,best=Infinity;
  for(const f of w.fires?.items??[]){
    const c=firePosition(w,f);if(!c)continue;
    const d=(c.x-p.x)**2+(c.z-p.z)**2;
    if(d<=CRAWL_CORE_649.fireDistance**2&&d<best){best=d;fire=c;}
  }
  if(fire)return [{x:fire.x,z:fire.z}];
  let grid:ReturnType<ReturnType<typeof shootingQueries>['grid']>|undefined;
  const seen=(t:Cell)=>clearShotSegment(grid??=shootingQueries(w).grid(),p,t);
  for(const t of w.pawns)if(t!==p&&near(t)&&hostileTarget(p,t,w)&&activeCombatThreat(t)&&seen(t))return [{x:t.x,z:t.z}];
  for(const t of w.mechanoids??[])if(near(t)&&hostileTarget(p,t,w)&&activeCombatThreat(t)&&seen(t))return [{x:t.x,z:t.z}];
  return [];
}
/** CellFinderLoose.GetFleeDestToolUser with distance 10: score
 * min(separation, 10)^1.2 x InverseLerp(50, 0, travel), x 4.2 in another room,
 * x 0.05 closer than 8 in the same room. The 20 regions of Core are read as
 * the reachable cells within 24 cells. */
function fleePath(w:World,p:Pawn,from:readonly Cell[],blocked:Uint8Array):Cell[]|undefined {
  const reach=candidateAccess(w,p,blocked,EMPTY),stands=captureStandability(w);
  let rooms=roomCaches.get(w);if(!rooms){rooms=new RoomTopologyCache();roomCaches.set(w,rooms);}
  const topology=rooms.read(w),r=24,found:{cell:Cell;score:number;d:number}[]=[];
  for(let z=Math.max(0,p.z-r);z<=Math.min(w.height-1,p.z+r);z++)for(let x=Math.max(0,p.x-r);x<=Math.min(w.width-1,p.x+r);x++){
    const cell={x,z},d=Math.sqrt((x-p.x)**2+(z-p.z)**2);
    if(d>=50||!stands(cell)||topology.at(x,z)?.kind==='doorway'||!reach.has(z*w.width+x))continue;
    let nearest=from[0]!;for(const t of from)if((t.x-x)**2+(t.z-z)**2<(nearest.x-x)**2+(nearest.z-z)**2)nearest=t;
    const separation=Math.sqrt((nearest.x-x)**2+(nearest.z-z)**2);
    let score=Math.min(separation,CRAWL_CORE_649.fleeDistance)**1.2*(1-d/50);
    if(topology.at(x,z)!==topology.at(nearest.x,nearest.z))score*=4.2;else if(separation<8)score*=.05;
    found.push({cell,score,d});
  }
  found.sort((a,b)=>b.score-a.score||a.d-b.d||a.cell.z-b.cell.z||a.cell.x-b.cell.x);
  for(const {cell} of found){if(cell.x===p.x&&cell.z===p.z)return;const path=routeToCell(w,cell,reach);if(path?.length)return path;}
}
/** JobGiver_PatientGoToBed (urgent or not) for a player colonist: a downed
 * person seeks medical rest; the timetable stops it outside rest hours unless
 * it needs tending. RestUtility.FindBedFor as the rescue's bed choice. */
function bedJob(w:World,p:Pawn,blocked:Uint8Array):{path:Cell[];bed:Structure;cell:Cell;slot?:BedSlot}|undefined {
  if(!isColonist(p)||p.prisoner||p.visitor||p.raid||inBed(p))return;
  const hour=assignmentAt(w,p);
  if((hour==='work'||hour==='recreation')&&p.rest>=20&&!treatmentTarget(p))return;
  const owners=w.schemaVersion>=256?captureActorBeds256(w):undefined;
  const rank=(b:Structure)=>b.medical?medicalBedPreference(b):p.bedId===b.id?2:3;
  const places=w.structures.flatMap(b=>rescueBedPlaces(w,b,p,p.id).filter(place=>localBedClaimAvailable256(w,b,p,place.bedSlot,owners)).map(place=>({bed:b,cell:place.cell,slot:place.bedSlot})))
    .sort((a,b)=>rank(a.bed)-rank(b.bed)||(a.cell.x-p.x)**2+(a.cell.z-p.z)**2-(b.cell.x-p.x)**2-(b.cell.z-p.z)**2||a.bed.id-b.bed.id||(a.slot??0)-(b.slot??0));
  if(!places.length)return;
  const reach=candidateAccess(w,p,blocked,EMPTY);
  for(const place of places){
    if(place.cell.x===p.x&&place.cell.z===p.z)return {path:[],...place};
    const path=routeToCell(w,place.cell,reach);if(path?.length)return {path,...place};
  }
}
/** ThinkNode_CrawlInterrupt over the Downed think tree: the first job found
 * after downing, then every other one, is a 240-480 tick break; a crawl job
 * expires after 720-1440 ticks; without any job, IdleForever waits 2500. */
function think(w:World,p:Pawn,core:number,blocked:Uint8Array):void {
  const breakNext=p.crawl649?.breakNext??true;
  const idle=()=>{p.crawl649={breakNext,job:'wait',untilCore:core+CRAWL_CORE_649.idleTicks};p.path=[];};
  if(!canCrawl649(p)){idle();return;}
  // Reserved by a carrier (IsReservedAndRespected): any crawl job would end at
  // once, so the person waits a break before looking again.
  if(rescueClaim(w,p.id)){p.crawl649={breakNext,job:'wait',untilCore:core+inRange(crawlRandom(w,p,core,3),CRAWL_CORE_649.breakTicks)};p.path=[];return;}
  const from=dangers(w,p);
  let job:{kind:'flee';path:Cell[]}|{kind:'bed';path:Cell[];bed:Structure;cell:Cell;slot?:BedSlot}|undefined;
  if(from.length){const path=fleePath(w,p,from,blocked);if(path)job={kind:'flee',path};}
  if(!job){const bed=bedJob(w,p,blocked);if(bed)job={kind:'bed',...bed};}
  if(!job){idle();return;}
  if(breakNext){p.crawl649={breakNext:false,job:'wait',untilCore:core+inRange(crawlRandom(w,p,core,1),CRAWL_CORE_649.breakTicks)};p.path=[];return;}
  const untilCore=core+inRange(crawlRandom(w,p,core,2),CRAWL_CORE_649.crawlTicks);
  if(job.kind==='flee')p.crawl649={breakNext:true,job:'flee',untilCore,target:{...job.path.at(-1)!}};
  else{
    if(!job.path.length){layDown(w,p,job.bed,job.cell,job.slot);return;}
    p.crawl649={breakNext:true,job:'bed',untilCore,target:{...job.cell},bedId:job.bed.id,...job.slot!==undefined?{bedSlot:job.slot}:{}};
  }
  p.path=job.path;
}
/** Toils_LayDown in the bed reached: the downed person lies in it. */
function layDown(w:World,p:Pawn,bed:Structure,cell:Cell,slot?:BedSlot):void {
  delete p.crawl649;p.path=[];
  if(!bed.medical)claimLocalActorBed256(w,p,bed,isDoubleBedKind(bed.kind)?slot:undefined);
  p.need={kind:'sleep',phase:'sleep',bedId:bed.id,target:{x:cell.x,z:cell.z}};
}
/** Stop the current crawl job (Core EndCurrentJob); the edge under way ends normally. */
export function endCrawl649(p:Pawn):void {
  if(!p.crawl649)return;
  if(p.crawl649.job!=='wait')p.path=[];
  delete p.crawl649;
}

/** One decision of a downed person (called while it is downed). */
export function processCrawl649(w:World,p:Pawn,getBlocked:NavigationGrid,getLight?:LightReader):void {
  if(Number(w.schemaVersion)<CRAWL_SCHEMA_649||p.state!=='downed')return;
  // Carried or lying in a bed: no crawl (Core: Toils of the carrier, LayDown).
  if(carrierOf(w,p.id)||inBed(p)){endCrawl649(p);return;}
  const core=effectiveCore297(w),c=p.crawl649;
  if((p.motion?.end??0)>w.tick)return;
  if(!c){think(w,p,core,getBlocked());return;}
  if(c.job==='wait'){if(core>=c.untilCore)think(w,p,core,getBlocked());return;}
  // The person can no longer crawl (CheckForStateChange: StopDead, StopAll),
  // or someone reserved it to carry it (IsReservedAndRespected): the job ends.
  if(!canCrawl649(p)||rescueClaim(w,p.id)){p.path=[];think(w,p,core,getBlocked());return;}
  if(core>=c.untilCore){p.path=[];think(w,p,core,getBlocked());return;}
  const target=c.target!;
  if(c.job==='bed'){
    const bed=c.bedId!==undefined?structureById(w,c.bedId):undefined;
    const cell=bed&&(isDoubleBedKind(bed.kind)&&c.bedSlot!==undefined?bedSlotCell(bed,c.bedSlot):{x:bed.x,z:bed.z});
    if(!bed||!cell||!rescueBedAvailable(w,bed,p,p.id,false,c.bedSlot)){p.path=[];think(w,p,core,getBlocked());return;}
    if(p.x===cell.x&&p.z===cell.z){layDown(w,p,bed,cell,c.bedSlot);return;}
  }else if(p.x===target.x&&p.z===target.z){p.path=[];think(w,p,core,getBlocked());return;}
  let next=p.path[0];
  const blocked=getBlocked();
  if(!next||!canStep(w,p,next,blocked,EMPTY)){
    const path=routeToCell(w,target,candidateAccess(w,p,blocked,EMPTY));
    if(!path?.length){p.path=[];think(w,p,core,blocked);return;}
    p.path=path;next=path[0]!;
  }
  if(isStunned(p,core)||!actorStepAllowed(w,p,next))return;
  if(startTravel(w,p,next,getLight,undefined,false,true))shiftActorPath297(p.path);
}

/** The inspector's report (ReportStringCrawlingToSafety / ToBed, WaitDowned). */
export function crawlLabel649(p:Pawn):string {
  const job=p.state==='downed'?p.crawl649?.job:undefined;
  return job==='flee'?'À terre · rampe pour se mettre à l’abri':job==='bed'?'À terre · rampe vers un lit':job&&!canCrawl649(p)?'À terre · ne peut pas ramper':'À terre';
}

/** Save shape (schema 649 and later only). */
export function validCrawl649(w:World,p:Pawn,version:number):boolean {
  if(!Object.hasOwn(p,'crawl649'))return true;
  const c=p.crawl649 as unknown as Record<string,unknown>|undefined;
  if(version<CRAWL_SCHEMA_649||!c||typeof c!=='object'||Array.isArray(c))return false;
  const keys=Object.keys(c);
  if(keys.some(k=>!['breakNext','job','untilCore','target','bedId','bedSlot'].includes(k)))return false;
  if(typeof c.breakNext!=='boolean'||!['wait','flee','bed'].includes(c.job as string)||!Number.isSafeInteger(c.untilCore)||(c.untilCore as number)<0)return false;
  if(p.state!=='downed')return false;
  const cell=(v:unknown)=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===2&&Number.isInteger((v as Cell).x)&&Number.isInteger((v as Cell).z)
    &&(v as Cell).x>=0&&(v as Cell).z>=0&&(v as Cell).x<w.width&&(v as Cell).z<w.height;
  if(c.job==='wait')return !keys.some(k=>k==='target'||k==='bedId'||k==='bedSlot');
  if(!cell(c.target))return false;
  if(c.job==='flee')return !keys.some(k=>k==='bedId'||k==='bedSlot');
  if(!Number.isSafeInteger(c.bedId)||!w.structures.some(s=>s.id===c.bedId))return false;
  return c.bedSlot===undefined?!keys.includes('bedSlot'):c.bedSlot===0||c.bedSlot===1;
}
