import { allowedAreaServicesAllowed } from './allowed-area-services.ts';
import {formingCaravanAnimalIds566} from './forming-caravan-566.ts';
import { allowedAreaAllows } from './allowed-area-state.ts';
import { workPriority } from './work-types.ts';
import { isColonist } from './affiliation.ts';
import { PEN_ANIMALS, penAccessCells, penRegion, type PenRegion } from './animal-pens.ts';
import { readyDoorEntry } from './doors.ts';
import { doorAt } from './door-rules.ts';
import { pawnBody } from './health-rules.ts';
import type { AnimalHandlingTask } from './domestic-state.ts';
import { interruptWork } from './interrupted-cargo.ts';
import { adjacent, blockedCells, routeToJob, type Reachability } from './pathfinding.ts';
import { releaseWork } from './work-release.ts';
import type { NeedContext } from './needs.ts';
import type { Cell, Pawn, World } from './types.ts';
import { animalNavigation, moveAnimal } from './wildlife-navigation.ts';
import { animalBody } from './wildlife-health.ts';
import type { WildAnimal } from './wildlife-state.ts';
import { animalServiceIds } from './animal-rest-state.ts';
import { structureById,structuresOfKind } from './structure-navigation.ts';
import { isLeadSchema377,processLeading377 } from './animal-leading-377.ts';
import { roaming648 } from './roaming-648.ts';
import { balancedPen,currentPen,penBalance,severalPens,type PenBalance } from './pen-balance.ts';
import { hitchProposal643,hitchWorkPossible643,processHitching643,processUnrope643,unnecessarilyRoped643,type Hitch643Services,type UnropeTask643 } from './hitching-643.ts';

export type LeadingTask=AnimalHandlingTask & {kind:'lead';markerId:number};
/** Core 1.6.4871 JobDriver_RopeToDestination constants. */
export const MAX_ROPEES=10, ROPE_SCAN_RADIUS=10, ROPE_LENGTH=8;
export const leadRopees=(task:Pick<LeadingTask,'animalId'|'ropees'>):readonly number[]=>task.ropees??[task.animalId];
export const leadingClaimIds=(task:AnimalHandlingTask):readonly number[]=>task.kind==='lead'
  ?[task.animalId,...(task.ropees??[]),...(task.gatherId===undefined?[]:[task.gatherId])]
  :task.kind==='gather-training-food'?[]:[task.animalId];
const key=(world:World,cell:Cell)=>cell.z*world.width+cell.x;
export const livestock=(a:WildAnimal):boolean=>PEN_ANIMALS.includes(a.species);
const usable=(world:World,a:WildAnimal,markerId:number)=>{
  const found=structureById(world,markerId),marker=found?.kind==='pen-marker'?found:undefined;
  const region=penRegion(world,markerId);
  return marker?.pen?.accepted.includes(a.species)&&region?.closed&&region.accessible?region:undefined;
};
const handler=(p:Pawn)=>{
  if(!isColonist(p)||workPriority(p,'handle')===0||p.state==='dead'||p.state==='downed'||p.draft||p.mental?.crisis||p.flee||p.interruptedCargo)return false;
  const body=pawnBody(p).capacities;return body.moving>0&&body.manipulation>0;
};
// Schema 566: an animal of a forming caravan is not taken to its pen (AnimalPenUtility.GetPenAnimalShouldBeTakenTo, CanInteractWithAnimal).
const claimedIds=(world:World)=>{const ids=new Set(world.pawns.flatMap(animalServiceIds));for(const id of formingCaravanAnimalIds566(world)??[])ids.add(id);return ids;};
const ropeable=(a:WildAnimal)=>!!a.domestic&&livestock(a)&&a.state!=='dead'&&a.state!=='downed'
  &&!a.burning&&!a.flee&&!a.threat&&!a.retaliation&&!a.strike;
/** WorkGiver_TakeToPen.JobOnThing: an animal to be released keeps its place. */
const takeable=(a:WildAnimal)=>ropeable(a)&&!a.domestic!.release364;
function destination(world:World,a:WildAnimal,pawn:Pawn):number|undefined {
  const assigned=a.domestic?.penMarkerId;
  const assignedStructure=assigned?structureById(world,assigned):undefined;
  if(assigned&&assignedStructure&&allowedAreaAllows(world,pawn,assignedStructure)&&usable(world,a,assigned))return assigned;
  return structuresOfKind(world,'pen-marker').filter(s=>allowedAreaAllows(world,pawn,s)&&usable(world,a,s.id))
    .sort((x,y)=>(x.x-a.x)**2+(x.z-a.z)**2-((y.x-a.x)**2+(y.z-a.z)**2)||x.id-y.id)[0]?.id;
}
export function leadingWanted(world:World,pawn:Pawn):boolean {
  if(!handler(pawn))return false;
  if(!world.wildlife?.animals.some(a=>a.domestic&&livestock(a)&&a.state!=='dead'&&a.state!=='downed'))return false;
  const pens=structuresOfKind(world,'pen-marker').length>0,hitch=hitchWorkPossible643(world);
  if(!pens&&!hitch)return false;
  const spots=hitch&&structuresOfKind(world,'caravan-packing-spot').length>0;
  const claimed=claimedIds(world);
  // Schema 643: with no pen for it, a roamer goes to a hitching spot or is unroped.
  return !!world.wildlife?.animals.some(a=>allowedAreaAllows(world,pawn,a)&&takeable(a)&&!claimed.has(a.id)
    &&(()=>{const id=pens?destination(world,a,pawn):undefined,r=id&&usable(world,a,id);
      return r?!r.cells.has(key(world,a)):!id&&(spots&&a.domestic?.rope643?.spotId===undefined||unnecessarilyRoped643(world,a));})());
}
const hitchServices:Hitch643Services={ropeable,handler,claimedIds,pen:(world,a,pawn)=>destination(world,a,pawn)};
/** Schema 660: what a direct order may ask for this animal, before any route:
 * its pen, a hitching spot, the unroping, or a roamer without a usable pen
 * (AnimalPenUtility.GetPenAnimalShouldBeTakenTo gives a reason then). */
export function leadingPurpose660(world:World,pawn:Pawn,a:WildAnimal):'pen'|'hitch'|'unrope'|'no-pen'|undefined {
  if(!takeable(a))return;
  const id=structuresOfKind(world,'pen-marker').length?destination(world,a,pawn):undefined,region=id&&usable(world,a,id);
  if(region)return region.cells.has(key(world,a))?undefined:'pen';
  if(unnecessarilyRoped643(world,a))return 'unrope';
  if(a.domestic?.rope643?.spotId!==undefined)return;
  if(hitchWorkPossible643(world)&&structuresOfKind(world,'caravan-packing-spot').length)return 'hitch';
  return currentPen(world,a)?undefined:'no-pen';
}
export interface LeadingProposal {task:LeadingTask|AnimalHandlingTask;path:Cell[];target:Cell}
export function leadingProposal(world:World,pawn:Pawn,reach:Reachability,only?:number):LeadingProposal|undefined {
  if(!handler(pawn))return;
  const claimed=claimedIds(world);
  let navigation:ReturnType<typeof animalNavigation>|undefined;
  // Schema 648: WorkGiver_TakeRoamingAnimalsToPen (priority 160) is tried
  // before WorkGiver_TakeToPen (130): roaming animals first.
  const animals=(world.wildlife?.animals??[]).filter(a=>(only===undefined||a.id===only)&&allowedAreaAllows(world,pawn,a)&&takeable(a)&&!claimed.has(a.id))
    .sort((a,b)=>Number(roaming648(b))-Number(roaming648(a))||(a.x-pawn.x)**2+(a.z-pawn.z)**2-((b.x-pawn.x)**2+(b.z-pawn.z)**2)||a.id-b.id);
  for(const a of animals){
    const proposal=penProposal(a);if(proposal)return proposal;
    // Schema 643 (WorkGiver_TakeToPen.JobOnThing): no pen, so a hitching
    // spot, else the unroping. An animal already in its pen is in a closed pen.
    const hitch=hitchProposal643(world,pawn,a,reach);if(hitch)return hitch;
  }
  function penProposal(a:WildAnimal):LeadingProposal|undefined {
    const markerId=destination(world,a,pawn);if(!markerId)return;
    return leadTo(world,pawn,a,markerId,reach,()=>navigation??=animalNavigation(world,true));
  }
}
function leadTo(world:World,pawn:Pawn,a:WildAnimal,markerId:number,reach:Reachability,nav:()=>ReturnType<typeof animalNavigation>,balanced?:true):LeadingProposal|undefined {
  const marker=structureById(world,markerId);if(!marker||!allowedAreaAllows(world,pawn,marker))return;
  const region=usable(world,a,markerId);if(!region||region.cells.has(key(world,a)))return;
  const path=routeToJob(world,a,reach,false);if(!path)return;
  const goals=penAccessCells(world,markerId).filter(c=>allowedAreaAllows(world,pawn,c));
  if(!goals.length||!nav().route(a,[...goals])?.length)return;
  return {task:{animalId:a.id,kind:'lead',markerId,phase:'approach',sourcePileId:0,carryPileId:null,quantity:0,step:0,progress:0,...balanced?{balanced657:true}:{}},path,target:a};
}
/** WorkGiver_RebalanceAnimalsInPens: a penned animal and the pen it should
 * move to, closest animal first. */
function* rebalances(world:World,pawn:Pawn):Generator<{a:WildAnimal;pens:(refused:ReadonlySet<number>)=>number|undefined}> {
  if(!handler(pawn)||!severalPens(world))return;
  const claimed=claimedIds(world);let balance:PenBalance|undefined;
  const animals=(world.wildlife?.animals??[]).filter(a=>allowedAreaAllows(world,pawn,a)&&takeable(a)&&!claimed.has(a.id))
    .sort((a,b)=>(a.x-pawn.x)**2+(a.z-pawn.z)**2-((b.x-pawn.x)**2+(b.z-pawn.z)**2)||a.id-b.id);
  for(const a of animals){
    const current=currentPen(world,a);if(!current)continue;
    const pens=(refused:ReadonlySet<number>)=>balancedPen(world,a,current,balance??=penBalance(world,livestock),marker=>allowedAreaAllows(world,pawn,marker),refused)?.id;
    if(pens(new Set())!==undefined)yield {a,pens};
  }
}
export function rebalanceWanted(world:World,pawn:Pawn):boolean {return !rebalances(world,pawn).next().done;}
export function rebalanceProposal(world:World,pawn:Pawn,reach:Reachability,only?:number):LeadingProposal|undefined {
  let navigation:ReturnType<typeof animalNavigation>|undefined;
  for(const {a,pens} of rebalances(world,pawn)){
    if(only!==undefined&&a.id!==only)continue;
    // A better pen the animal cannot be led to does not hide the next one.
    const refused=new Set<number>();
    for(let id=pens(refused);id!==undefined;id=pens(refused)){
      const proposal=leadTo(world,pawn,a,id,reach,()=>navigation??=animalNavigation(world,true),true);
      if(proposal)return proposal;
      refused.add(id);
    }
  }
}
/** JobDriver_RopeToPen.ShouldOpportunisticallyRopeAnimal: only an animal whose
 * own destination, under the job's priority, is this very pen. */
function joinsPen(world:World,pawn:Pawn,task:Pick<LeadingTask,'balanced657'>,region:PenRegion):(a:WildAnimal)=>boolean {
  let balance:PenBalance|undefined;
  return a=>{
    const current=currentPen(world,a);
    if(!task.balanced657&&current)return false;
    const id=current?balancedPen(world,a,current,balance??=penBalance(world,livestock),marker=>allowedAreaAllows(world,pawn,marker))?.id:destination(world,a,pawn);
    return id!==undefined&&penRegion(world,id)?.cells===region.cells;
  };
}
/** Schema 643: JobDriver_Unrope. */
export function processUnroping643(world:World,pawn:Pawn,task:UnropeTask643,ctx:NeedContext & {blocked?():Uint8Array}):void {
  if(!ctx.blocked){interruptWork(world,pawn);return;}
  processUnrope643(world,pawn,task,ctx as Parameters<typeof processUnrope643>[3],hitchServices);
}
export function startLeading(world:World,pawn:Pawn,proposal:LeadingProposal):void {
  const animal=world.wildlife?.animals.find(a=>a.id===proposal.task.animalId);
  if(animal?.domestic&&proposal.task.kind==='lead'&&!proposal.task.hitch643)animal.domestic.penMarkerId=proposal.task.markerId;
  pawn.animalHandling=proposal.task;pawn.path=proposal.path;pawn.state=proposal.path.length?'moving':'working';pawn.planCooldown=0;
}
function nextGather(world:World,pawn:Pawn,task:LeadingTask,ctx:NeedContext):number|undefined {
  if(leadRopees(task).length>=MAX_ROPEES)return;
  const region=usable(world,world.wildlife!.animals.find(a=>a.id===task.animalId)!,task.markerId);
  if(!region)return;
  const claims=claimedIds(world),joins=joinsPen(world,pawn,task,region);
  const candidates=world.wildlife!.animals.filter(a=>allowedAreaAllows(world,pawn,a)&&ropeable(a)&&!claims.has(a.id)&&!region.cells.has(key(world,a))
    &&!!usable(world,a,task.markerId)&&(a.x-pawn.x)**2+(a.z-pawn.z)**2<=ROPE_SCAN_RADIUS**2&&joins(a))
    .sort((a,b)=>(a.x-pawn.x)**2+(a.z-pawn.z)**2-((b.x-pawn.x)**2+(b.z-pawn.z)**2)||a.id-b.id);
  if(!candidates.length)return;
  const reach=ctx.search();if(!reach)return;
  return candidates.find(a=>!!routeToJob(world,a,reach,false))?.id;
}
/** Attached animals advance on confirmed simulation edges only. The handler
 * waits while a ropee is still traversing its edge. Routes are computed only
 * when a follower needs one, never from a render frame. */
function followRopees(world:World,pawn:Pawn,task:LeadingTask,activeId:number|null):boolean {
  let allNear=true;
  let plan:ReturnType<typeof animalNavigation>|undefined,physical:ReturnType<typeof animalNavigation>|undefined;
  const region=penRegion(world,task.markerId);
  for(const id of leadRopees(task)){
    if(id===activeId)continue;
    const a=world.wildlife?.animals.find(item=>item.id===id);
    if(!a||region?.cells.has(key(world,a)))continue;
    if(a.motion&&a.motion.end>world.tick){allNear=false;continue;}
    if(Math.max(Math.abs(a.x-pawn.x),Math.abs(a.z-pawn.z))<=1){a.path=[];continue;}
    allNear=false;
    if(!a.path.length){
      const goals=[pawn,{x:pawn.x-1,z:pawn.z},{x:pawn.x+1,z:pawn.z},{x:pawn.x,z:pawn.z-1},{x:pawn.x,z:pawn.z+1}]
        .filter(c=>c.x>=0&&c.z>=0&&c.x<world.width&&c.z<world.height);
      a.path=(plan??=animalNavigation(world,true)).route(a,goals)??[];
      if(!a.path.length){interruptWork(world,pawn);return false;}
    }
    const next=a.path[0]!;
    if(doorAt(world,next)?.door?.forbidden){interruptWork(world,pawn);return false;}
    if(!readyDoorEntry(world,pawn,next))continue;
    if(!(physical??=animalNavigation(world)).step(a,next)){a.path=[];continue;}
    moveAnimal(world,a,physical.step,animalBody(a).capacities.moving);
    a.nextDecision=world.tick;
  }
  return allNear;
}
export function processLeading(world:World,pawn:Pawn,task:LeadingTask,ctx:NeedContext & {blocked?():Uint8Array}):void {
  if(task.hitch643){if(!ctx.blocked){interruptWork(world,pawn);return;}processHitching643(world,pawn,task,ctx as Parameters<typeof processHitching643>[3],hitchServices);return;}
  if(isLeadSchema377(world.schemaVersion)&&ctx.blocked){processLeading377(world,pawn,task,ctx as Parameters<typeof processLeading377>[3],{ropeable,usable,handler,claimedIds,joins:joinsPen});return;}
  if(!allowedAreaServicesAllowed(world,pawn)){interruptWork(world,pawn);return;}
  const animal=world.wildlife?.animals.find(a=>a.id===task.animalId);
  if(!animal||!ropeable(animal)||!handler(pawn)||leadRopees(task).some(id=>!world.wildlife?.animals.some(a=>a.id===id&&ropeable(a)))) {interruptWork(world,pawn);return;}
  const region=usable(world,animal,task.markerId);
  if(!region){interruptWork(world,pawn);return;}
  const attached=leadRopees(task).map(id=>world.wildlife!.animals.find(a=>a.id===id)!);
  if(attached.every(a=>region.cells.has(key(world,a)))){
    for(const a of attached){a.domestic!.penMarkerId=task.markerId;a.path=[];}
    // The handler must clear the leaf before it can close. This is still a
    // physical move, so an occupied or blocked landing cell postpones release.
    if(doorAt(world,pawn)){
      const blocked=blockedCells(world),choices=[{x:pawn.x-1,z:pawn.z},{x:pawn.x+1,z:pawn.z},{x:pawn.x,z:pawn.z-1},{x:pawn.x,z:pawn.z+1}];
      const exit=choices.find(c=>c.x>=0&&c.z>=0&&c.x<world.width&&c.z<world.height&&!region.cells.has(key(world,c))&&!blocked[key(world,c)]);
      if(exit){ctx.move(exit,true);return;}
    }
    if(!releaseWork(world,pawn))interruptWork(world,pawn);return;
  }
  if(task.phase==='approach'){
    if(animal.motion&&animal.motion.end>world.tick)return;
    if(!adjacent(pawn,animal)&&(pawn.x!==animal.x||pawn.z!==animal.z)){ctx.move(animal,false);return;}
    delete animal.animalThermalRefuge288;animal.path=[];delete animal.meal;animal.nextDecision=world.tick;
    if(!animal.motion||animal.motion.end<=world.tick)animal.state='idle';
    task.ropees=[animal.id];
    task.gatherId=nextGather(world,pawn,task,ctx);
    task.phase=task.gatherId===undefined?'lead':'gather';
    pawn.path=[];pawn.state='working';return;
  }
  if(task.phase==='gather'){
    const target=world.wildlife?.animals.find(a=>a.id===task.gatherId);
    if(!target||!ropeable(target)||!usable(world,target,task.markerId)||region.cells.has(key(world,target))){
      delete task.gatherId;task.phase='lead';for(const a of attached)a.path=[];return;
    }
    if(!followRopees(world,pawn,task,null))return;
    if(target.motion&&target.motion.end>world.tick)return;
    if(!adjacent(pawn,target)&&(pawn.x!==target.x||pawn.z!==target.z)){ctx.move(target,false);return;}
    delete target.animalThermalRefuge288;target.path=[];delete target.meal;target.nextDecision=world.tick;
    if(!target.motion||target.motion.end<=world.tick)target.state='idle';
    target.domestic!.penMarkerId=task.markerId;
    task.ropees=[...leadRopees(task),target.id];delete task.gatherId;
    task.gatherId=nextGather(world,pawn,task,ctx);
    task.phase=task.gatherId===undefined?'lead':'gather';
    for(const a of world.wildlife!.animals)if(task.ropees.includes(a.id))a.path=[];
    pawn.path=[];pawn.state='working';return;
  }
  const active=attached.find(a=>!region.cells.has(key(world,a)));
  if(!active)return;
  if(!followRopees(world,pawn,task,active.id))return;
  if(active.motion&&active.motion.end>world.tick)return;
  task.phase='lead';pawn.state='working';pawn.path=[];
  if(!active.path.length){
    if(active.nextDecision>world.tick)return;
    const goals=penAccessCells(world,task.markerId).filter(c=>allowedAreaAllows(world,pawn,c));
    // One global animal route only when beginning or after a failed edge.
    const path=goals.length?animalNavigation(world,true).route(active,[...goals]):undefined;
    if(!path?.length){interruptWork(world,pawn);return;}
    active.path=path;
  }
  const next=active.path[0]!;
  if(!adjacent(pawn,next)&&!(pawn.x===next.x&&pawn.z===next.z)){ctx.move(next,false);return;}
  if(doorAt(world,next)?.door?.forbidden){active.path=[];active.nextDecision=world.tick+100;return;}
  if(!readyDoorEntry(world,pawn,next))return;
  const nav=animalNavigation(world);
  if(!nav.step(active,next)){active.path=[];active.nextDecision=world.tick+100;return;}
  moveAnimal(world,active,nav.step,animalBody(active).capacities.moving);
  active.nextDecision=world.tick;
}
