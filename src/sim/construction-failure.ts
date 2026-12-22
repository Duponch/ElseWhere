import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {markFrameGeometryChanged379} from './frame-geometry-379.ts';
import {constructionSuccessChance301} from './construction-success-301.ts';
import {isWoodWallFrame301} from './wall-frame-kind-301.ts';
import {isConstruction} from './construction-rules.ts';
import {isColonist} from './affiliation.ts';
import {tutorialMode347} from './game-profile.ts';
import {devGodMode} from './dev-session.ts';
import {pawnBody} from './health-rules.ts';
import {jobDuration} from './farming.ts';
import {refreshStock} from './materials.ts';
import {commitDrop,planJobDrops,releaseWork} from './work-release.ts';
import type {BodyAssessment} from './body-capacities.ts';
import type {Job,Pawn,World} from './types.ts';

/* JobDriver_ConstructFinishFrame and Frame.FailConstruction for every frame
 * the ordinary work step builds. The wood wall frame keeps its own driver
 * (schema 301), which draws from the world stream at Core's cadence. */

/** Private stream: the seed, the frame, the tick and the rank of the draw.
 * The world stream does not move, so a colony whose frames all succeed plays
 * exactly as before. */
function draw(world:Pick<World,'seed'|'tick'>,jobId:number,rank:number):number {
 let h=(world.seed^0x0c0f7a11)|0;
 for(const value of [jobId,world.tick,rank]){h=Math.imul(h^value,0x9e3779b1);h^=h>>>15;h=Math.imul(h,0x85ebca6b);h^=h>>>13;}
 return (h>>>0)/0x100000000;
}
/** Placing an existing piece of furniture is not a frame in Core. */
export const constructionCanFail=(job:Job):boolean=>isConstruction(job)&&job.kind!=='install'&&!job.furniture&&!job.clearance&&!isWoodWallFrame301(job);

/** The roll that precedes one step of work of `rate` units: Core's
 * `1 - ConstructSuccessChance ^ (work of the step / WorkToBuild)`. */
export function constructionStepFails(world:World,pawn:Pawn,job:Job,rate:number,body?:BodyAssessment):boolean {
 if(!constructionCanFail(job)||!isColonist(pawn)||tutorialMode347(world)||devGodMode())return false;
 const success=constructionSuccessChance301(pawn,body??pawnBody(pawn));
 if(success>=1||!(rate>0))return false;
 return draw(world,job.id,0)<1-Math.pow(success,rate/jobDuration(world,job));
}

/** The frame disappears: each delivered stack leaves max(half, 1), the rest is
 * lost, and a new blueprint takes its place with the same settings. False
 * when nothing can be put down nearby; the frame then stays as it is. */
export function failConstructionFrame(world:World,pawn:Pawn,job:Job):boolean {
 const delivered=world.piles.filter(p=>p.owner.type==='job'&&p.owner.jobId===job.id);
 if(!Number.isSafeInteger(world.nextId+1))return false;
 const drops=planJobDrops(world,job.id);if(!drops)return false;
 if(!releaseWork(world,pawn,drops))return false;
 for(const other of world.pawns)if(other.haul?.destination.type==='job'&&other.haul.destination.jobId===job.id&&!releaseWork(world,other,drops))throw Error('Planned frame cargo has no drop cell');
 delivered.forEach((pile,i)=>{
  const half=pile.quantity*.5,whole=Math.floor(half),left=Math.max(1,whole+(draw(world,job.id,i+1)<half-whole?1:0));
  if(left<pile.quantity)markPileContentWrite379(pile).quantity=left;
  if(!commitDrop(world,pile,job,drops))throw Error('Planned frame material has no drop cell');
 });
 const blueprint:Job={id:world.nextId++,kind:job.kind,x:job.x,z:job.z,orientation:job.orientation,footprint:job.footprint,
  ...(job.material!==undefined?{material:job.material}:{}),...(job.floor!==undefined?{floor:job.floor}:{}),
  ...(job.tailorSteel379?{tailorSteel379:true as const}:{}),...(job.storage380?{storage380:job.storage380}:{}),
  ...(job.construction!==undefined?{construction:'blueprint' as const}:{}),status:'pending',reservedBy:null,progress:0,escrow:{wood:0,food:0}};
 world.jobs=[...world.jobs.filter(j=>j!==job),blueprint];markFrameGeometryChanged379(world);
 for(const p of world.pawns)p.orders.queue=p.orders.queue.filter(order=>order!==job.id);
 pawn.planCooldown=0;refreshStock(world);
 return true;
}
