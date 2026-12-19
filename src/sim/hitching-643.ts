/** Schema 643: caravan hitching spot, as Core 1.6.4871 does it.
 *
 * - WorkGiver_TakeToPen.JobOnThing: a roamer outside any pen, for which no
 *   pen can be found, is led to the closest hitching spot
 *   (AnimalPenUtility.GetHitchingPostAnimalShouldBeTakenTo), then
 *   JobDriver_RopeRoamerToHitchingPost ropes it there (Pawn_RopeTracker.RopeToSpot).
 * - A roamer roped to a spot that is not a hitching spot, with neither pen nor
 *   hitching spot for it, is unroped (IsUnnecessarilyRoped, JobDriver_Unrope).
 * - Pawn_RopeTracker.RopingTick breaks the rope of a dead, downed, burning or
 *   enraged animal, and unropes it when its hitching spot is gone.
 * - A caravan formation that is cancelled leaves the animals already waiting
 *   at the meeting point roped there (JobDriver_PrepareCaravan_GatherAnimals
 *   ropes them on arrival; the lord's end does not unrope them).
 *
 * The rope job reuses the schema 377 lead (animal-leading-377.ts): the same
 * approach, 30-tick roping, gathering of nearby animals, followers and pace. */
import {allowedAreaServicesAllowed} from './allowed-area-services.ts';
import {allowedAreaAllows} from './allowed-area-state.ts';
import {penRegion} from './animal-pens.ts';
import {assignRopePath377,attachmentCells,goodAttachment,ropeArrival377,ropeSearch377,roperGrid,ropeToSpot643,ROPE_WORK_TICKS377,type LeadContext377,type LeadTask377} from './animal-leading-377.ts';
import {effectiveCore297,effectiveLocal297} from './core-phase-297.ts';
import {groupAnimalPreparation} from './group-animal-formation-256.ts';
import {hitchingSpot643,isHitchSchema643,spotOn643} from './hitching-state-643.ts';
import {interruptWork} from './interrupted-cargo.ts';
import {canStep,routeToCell,routeToJob,type Reachability} from './pathfinding.ts';
import {structuresOfKind} from './structure-navigation.ts';
import {CIVIL_TRANSIT_BLOCKERS} from './travel.ts';
import {animalNavigation} from './wildlife-navigation.ts';
import {releaseWork} from './work-release.ts';
import type {AnimalHandlingTask} from './domestic-state.ts';
import type {PreparingGroup} from './group-capture.ts';
import type {Cell,Pawn,World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';

const key=(world:World,c:Cell)=>c.z*world.width+c.x;
const same=(a:Cell,b:Cell)=>a.x===b.x&&a.z===b.z;
const animalById=(world:World,id:number|undefined)=>id===undefined?undefined:world.wildlife?.animals.find(a=>a.id===id);

/** Services of the pen lead (animal-leading.ts), passed in to avoid a cycle. */
export interface Hitch643Services {
  ropeable(a:WildAnimal):boolean;
  handler(p:Pawn):boolean;
  claimedIds(world:World):Set<number>;
  /** GetPenAnimalShouldBeTakenTo: the pen marker the animal goes to, if any. */
  pen(world:World,a:WildAnimal,pawn:Pawn):number|undefined;
}
export type UnropeTask643=AnimalHandlingTask&{kind:'unrope643';phase:'approach'|'interact'};

/** GetCurrentPenOf(animal, allowUnenclosedPens: false): inside a closed pen. */
function inClosedPen(world:World,a:Cell):boolean {
  return structuresOfKind(world,'pen-marker').some(m=>{const r=penRegion(world,m.id);return !!r?.closed&&r.cells.has(key(world,a));});
}

/** AnimalPenUtility.GetHitchingPostAnimalShouldBeTakenTo: an animal not yet
 * hitched and outside every closed pen goes to the hitching spot closest to
 * it (Manhattan distance, the first one on a tie), among the spots the
 * handler may use and reach and the animal can reach without crossing a fence. */
export function hitchingPostFor643(world:World,pawn:Pawn,a:WildAnimal,reach:Reachability):number|undefined {
  if(!isHitchSchema643(world.schemaVersion)||a.domestic?.rope643?.spotId!==undefined)return;
  const spots=structuresOfKind(world,'caravan-packing-spot');if(!spots.length||inClosedPen(world,a))return;
  const ranked=spots.map((s,i)=>({s,i,d:Math.abs(a.x-s.x)+Math.abs(a.z-s.z)})).sort((x,y)=>x.d-y.d||x.i-y.i);
  let nav:ReturnType<typeof animalNavigation>|undefined;
  for(const {s} of ranked){
    if(!allowedAreaAllows(world,pawn,s)||!routeToJob(world,s,reach,true))continue;
    const goals=[s,{x:s.x+1,z:s.z},{x:s.x-1,z:s.z},{x:s.x,z:s.z+1},{x:s.x,z:s.z-1}];
    if(same(a,s)||(nav??=animalNavigation(world,true)).route(a,goals)?.length)return s.id;
  }
  return;
}

/** The hitching spot closest to the animal among those the handler may
 * use; the gathering's own spot is already reached by the handler. */
function closestSpot643(world:World,pawn:Pawn,a:WildAnimal):number|undefined {
  if(inClosedPen(world,a))return;
  let best:number|undefined,bestD=Infinity;
  for(const s of structuresOfKind(world,'caravan-packing-spot')){const d=Math.abs(a.x-s.x)+Math.abs(a.z-s.z);if(d<bestD&&allowedAreaAllows(world,pawn,s)){best=s.id;bestD=d;}}
  return best;
}
/** IsUnnecessarilyRoped: roped to a spot that is not a hitching spot. */
export const unnecessarilyRoped643=(world:World,a:WildAnimal):boolean=>isHitchSchema643(world.schemaVersion)&&!!a.domestic?.rope643&&a.domestic.rope643.spotId===undefined;

export type HitchProposal643={task:AnimalHandlingTask;path:Cell[];target:WildAnimal};
/** The rest of WorkGiver_TakeToPen.JobOnThing once no pen is found: the
 * hitching spot (RopeRoamerToHitchingPost), else the unroping (MakeUnropeJob). */
export function hitchProposal643(world:World,pawn:Pawn,a:WildAnimal,reach:Reachability):HitchProposal643|undefined {
  if(!isHitchSchema643(world.schemaVersion))return;
  const base={animalId:a.id,sourcePileId:0,carryPileId:null,quantity:0,step:0,progress:0};
  const spot=hitchingPostFor643(world,pawn,a,reach);
  if(spot!==undefined){
    const path=routeToJob(world,a,reach,false);if(!path)return;
    return {task:{...base,kind:'lead',markerId:spot,hitch643:true,phase:'approach'},path,target:a};
  }
  if(!unnecessarilyRoped643(world,a))return;
  const path=routeToJob(world,a,reach,false);if(!path)return;
  return {task:{...base,kind:'unrope643',phase:'approach'},path,target:a};
}
/** Whether a roamer outside its pen may still need a hitching spot or an
 * unroping: the cheap gate of the work planner, before any search. */
export function hitchWorkPossible643(world:World):boolean {
  if(!isHitchSchema643(world.schemaVersion))return false;
  return structuresOfKind(world,'caravan-packing-spot').length>0||!!world.wildlife?.animals.some(a=>a.domestic?.rope643&&a.domestic.rope643.spotId===undefined);
}

/** Pawn_RopeTracker.CreateRope by the handler (Toils_Rope.RopePawn): the
 * animal's own activity ends, it is attached, both wait the 30-tick work. */
function ropeForHitch(world:World,pawn:Pawn,task:LeadTask377,target:WildAnimal):void {
  delete target.animalThermalRefuge288;target.path=[];delete target.meal;target.nextDecision=world.tick;
  if(!target.motion||target.motion.end<=effectiveLocal297(world))target.state='idle';
  delete target.domestic!.rope643;
  task.ropees=[...task.ropees??[],target.id];delete task.gatherId;
  task.phase='lead';task.ropeUntil377=effectiveCore297(world)+ROPE_WORK_TICKS377;
  pawn.path=[];pawn.state='working';task.trail377=[];
}

/** ShouldOpportunisticallyRopeAnimal of the hitching job: another animal
 * within 10 cells, reachable by touch, whose hitching spot is this one and
 * for which no pen exists (FindAnotherAnimalToRope, at most 10 animals). */
function nextHitchGather(world:World,pawn:Pawn,task:LeadTask377,ctx:LeadContext377,s:Hitch643Services,free:(c:Cell)=>boolean):number|undefined {
  const ropees=task.ropees??[];if(ropees.length>=10)return;
  const claimed=s.claimedIds(world);
  const candidates=(world.wildlife?.animals??[]).filter(a=>!ropees.includes(a.id)&&!claimed.has(a.id)&&allowedAreaAllows(world,pawn,a)&&s.ropeable(a)
    &&(a.x-pawn.x)**2+(a.z-pawn.z)**2<=100&&a.domestic?.rope643?.spotId===undefined)
    .sort((a,b)=>(a.x-pawn.x)**2+(a.z-pawn.z)**2-((b.x-pawn.x)**2+(b.z-pawn.z)**2)||a.id-b.id);
  if(!candidates.length)return;
  const grid=roperGrid(world,ctx.blocked(),true),cells=new Set<number>();
  for(const a of candidates)for(const c of attachmentCells(world,grid,free,a))cells.add(key(world,c));
  if(!cells.size)return;
  const reach=ropeSearch377(world,pawn,ctx,grid,cells);if(!reach)return;
  return candidates.find(a=>attachmentCells(world,grid,free,a).some(c=>same(c,pawn)||!!routeToCell(world,c,reach))
    &&s.pen(world,a,pawn)===undefined&&closestSpot643(world,pawn,a)===task.markerId)?.id;
}

/** JobDriver_RopeRoamerToHitchingPost, the handler's own turn. */
export function processHitching643(world:World,pawn:Pawn,task:LeadTask377,ctx:LeadContext377,s:Hitch643Services):void {
  if(!allowedAreaServicesAllowed(world,pawn)||!s.handler(pawn)){interruptWork(world,pawn);return;}
  const spot=hitchingSpot643(world,task.markerId);
  const first=animalById(world,task.animalId),members=(task.ropees??[]).map(id=>animalById(world,id));
  if(!spot||!first||!s.ropeable(first)||members.some(a=>!a||!s.ropeable(a))){interruptWork(world,pawn);return;}
  const ropees=members as WildAnimal[],arrival=ropeArrival377(world,pawn,task)!;
  if(ropees.length&&ropees.every(a=>arrival.arrived(a))){
    for(const a of ropees)ropeToSpot643(world,a,spot.id);
    if(!releaseWork(world,pawn))interruptWork(world,pawn);return;
  }
  const nav=animalNavigation(world,true),free=(c:Cell)=>nav.free(c);
  if(task.phase==='approach'||task.phase==='gather'){
    const target=animalById(world,task.phase==='approach'?task.animalId:task.gatherId);
    if(task.phase==='gather'&&(!target||!s.ropeable(target))){delete task.gatherId;task.phase='lead';pawn.path=[];pawn.state='working';return;}
    if(!target){interruptWork(world,pawn);return;}
    const grid=roperGrid(world,ctx.blocked(),ropees.length>0);
    if(goodAttachment(world,grid,free,target,pawn)){ropeForHitch(world,pawn,task,target);return;}
    const end=pawn.path.at(-1);
    if(end&&goodAttachment(world,grid,free,target,end)&&canStep(world,pawn,pawn.path[0]!,ctx.blocked(),CIVIL_TRANSIT_BLOCKERS)){pawn.state='moving';return;}
    const goals=attachmentCells(world,grid,free,target);
    if(!goals.length){interruptWork(world,pawn);return;}
    const reach=ropeSearch377(world,pawn,ctx,grid,new Set(goals.map(c=>key(world,c))));if(!reach){pawn.path=[];return;}
    const path=goals.map(c=>routeToCell(world,c,reach)).filter((p):p is Cell[]=>!!p).sort((a,b)=>a.length-b.length)[0];
    if(!path){interruptWork(world,pawn);return;}
    assignRopePath377(task,pawn,path);return;
  }
  if(task.ropeUntil377!==undefined){
    if(effectiveCore297(world)<task.ropeUntil377){pawn.path=[];pawn.state='working';return;}
    delete task.ropeUntil377;
    const gather=nextHitchGather(world,pawn,task,ctx,s,free);
    if(gather!==undefined){task.gatherId=gather;task.phase='gather';pawn.path=[];pawn.state='working';return;}
  }
  // Goto TargetB (the spot, OnCell) at the slowest animal's pace.
  if(same(pawn,spot)){pawn.path=[];pawn.state='working';return;}
  const end=pawn.path.at(-1);
  if(end&&same(end,spot)&&canStep(world,pawn,pawn.path[0]!,ctx.blocked(),CIVIL_TRANSIT_BLOCKERS)){pawn.state='moving';return;}
  const grid=roperGrid(world,ctx.blocked(),true);
  const reach=ropeSearch377(world,pawn,ctx,grid,new Set([key(world,spot)]));if(!reach){pawn.path=[];return;}
  const path=routeToCell(world,spot,reach);
  if(!path){interruptWork(world,pawn);return;}
  assignRopePath377(task,pawn,path);
}

/** JobDriver_Unrope: go to a rope attachment cell of the animal
 * (Toils_Rope.GotoRopeAttachmentInteractionCell), then UnropeFromSpot: the
 * rope is removed at once, the animal waits and the handler works 30 ticks. */
export function processUnrope643(world:World,pawn:Pawn,task:UnropeTask643,ctx:LeadContext377,s:Pick<Hitch643Services,'handler'>):void {
  if(!allowedAreaServicesAllowed(world,pawn)||!s.handler(pawn)){interruptWork(world,pawn);return;}
  const a=animalById(world,task.animalId);
  if(!a?.domestic||a.state==='dead'){interruptWork(world,pawn);return;}
  const core=effectiveCore297(world);
  if(task.phase==='interact'){
    if(task.ropeUntil377!==undefined&&core<task.ropeUntil377){pawn.path=[];pawn.state='working';return;}
    if(!releaseWork(world,pawn))interruptWork(world,pawn);return;
  }
  if(!a.domestic.rope643||a.state==='downed'){interruptWork(world,pawn);return;}
  const nav=animalNavigation(world,true),free=(c:Cell)=>nav.free(c),grid=ctx.blocked();
  if(goodAttachment(world,grid,free,a,pawn)){
    delete a.domestic.rope643;
    // PawnUtility.ForceWait(ropee, 30, actor).
    a.path=[];if(!a.motion||a.motion.end<=effectiveLocal297(world))a.state='idle';a.nextDecision=Math.max(a.nextDecision,world.tick+Math.ceil(ROPE_WORK_TICKS377/10));
    task.phase='interact';task.ropeUntil377=core+ROPE_WORK_TICKS377;pawn.path=[];pawn.state='working';return;
  }
  const end=pawn.path.at(-1);
  if(end&&goodAttachment(world,grid,free,a,end)&&canStep(world,pawn,pawn.path[0]!,grid,CIVIL_TRANSIT_BLOCKERS)){pawn.state='moving';return;}
  const goals=attachmentCells(world,grid,free,a);
  if(!goals.length){interruptWork(world,pawn);return;}
  const reach=ropeSearch377(world,pawn,ctx,grid,new Set(goals.map(c=>key(world,c))));if(!reach){pawn.path=[];return;}
  const path=goals.map(c=>routeToCell(world,c,reach)).filter((p):p is Cell[]=>!!p).sort((x,y)=>x.length-y.length)[0];
  if(!path){interruptWork(world,pawn);return;}
  pawn.path=path;pawn.state=path.length?'moving':'working';
}

/** Pawn_RopeTracker.RopingTick of the animals roped to a spot, once per
 * macro tick: the rope breaks for a dead, downed, burning or enraged animal
 * (BreakAllRopes), a missing hitching spot unropes it (UnropeFromSpot), and
 * an animal roped by a handler or taken by a caravan is no longer on its spot
 * (CreateRope). A loop over the animals only, without any search. */
export function reconcileRopes643(world:World):void {
  if(!isHitchSchema643(world.schemaVersion))return;
  let led:Set<number>|undefined;
  for(const a of world.wildlife?.animals??[]){
    const rope=a.domestic?.rope643;if(!rope)continue;
    if(!led){led=new Set();for(const p of world.pawns){const h=p.animalHandling;if(h?.kind==='lead'&&h.phase!=='approach')for(const id of h.ropees??[])led.add(id);}}
    if(a.state==='dead'||a.state==='downed'||a.health?.death||a.burning||a.manhunter||led.has(a.id)
      ||rope.spotId!==undefined&&!hitchingSpot643(world,rope.spotId)||groupAnimalPreparation(world,a.id)?.line.gathered)delete a.domestic!.rope643;
  }
}

/** Schema 643: a formation cancelled while the animals wait at the meeting
 * point leaves the roamers roped there, to the hitching spot when the
 * meeting point is one (JobDriver_PrepareCaravan_GatherAnimals.ProcessArrivedRopee). */
export function ropeCancelledFormation643(world:World,g:PreparingGroup,roamer:(a:WildAnimal)=>boolean):void {
  if(!isHitchSchema643(world.schemaVersion)||g.phase!=='loading'||!g.animalPreparation)return;
  const spot=spotOn643(world,g.rendezvous);
  for(const line of g.animalPreparation.lines){
    if(line.mode!=='lead'||!line.gathered)continue;
    const a=animalById(world,line.animalId);
    if(!a?.domestic||!roamer(a)||a.state==='dead'||a.state==='downed'||Math.max(Math.abs(a.x-g.rendezvous.x),Math.abs(a.z-g.rendezvous.z))>2)continue;
    a.domestic.rope643={x:g.rendezvous.x,z:g.rendezvous.z,...spot?{spotId:spot.id}:{}};
  }
}
