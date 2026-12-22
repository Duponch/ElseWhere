import {incrementRecord652} from './pawn-records-652.ts';
import {snowClearingWanted,snowClearingProposal,processSnowClearing} from './snow-clearing.ts';
import { workPriority } from './work-types.ts';
import { allowedAreaAllows,captureAllowedArea,type AllowedAreaPolicy } from './allowed-area-state.ts';
import { backgroundWorkRefusal } from './colonist-backgrounds.ts';
import { isColonist } from './affiliation.ts';
import { medicalWorkRefusal } from './health-rules.ts';
import { clearQueuedOrders } from './player-orders.ts';
import { planCommandDrops,releaseWork } from './work-release.ts';
import { inHome } from './repairs.ts';
import { blockedCells,reachableCells,routeToBestCellByCostAndLength,canStopAt,workNeighbours,type Reachability } from './pathfinding.ts';
import { fireTouch } from './firefighting.ts';
import { captureCleanliness,type CleanlinessCapture } from './filth-room.ts';
import { FILTH_DEFINITIONS,type FilthRecord } from './filth-rules.ts';
import { FLOOR_DEFINITIONS } from './flooring.ts';
import { thinFilth } from './filth.ts';
import type { NeedContext } from './needs.ts';
import type { Cell,Pawn,World } from './types.ts';
import { compareSearchKeys,type RegionSearch } from './region-search.ts';
import {filthById379,filthInHome379} from './filth-directory-379.ts';

export interface CleaningTask {snowCell?:number;targets:number[];forced:boolean;phase:'approach'|'clean';progress:number}
export interface CommandCleaning extends Cell {type:'clean-room';pawnId:number}
export interface CleaningProposal {task:CleaningTask;path:Cell[];target:Cell;id:number}
const distance=(a:Cell,b:Cell)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
/** Filth ids in another pawn's cleaning task: the same answer as scanning
 * every pawn's targets for each filth (Set and includes share SameValueZero). */
const claimedByOthers=(w:World,p:Pawn):ReadonlySet<number>=>{const ids=new Set<number>();for(const q of w.pawns)if(q!==p&&q.cleaning)for(const id of q.cleaning.targets)ids.add(id);return ids;};
const eligible=(w:World,p:Pawn,f:FilthRecord,forced=false,policy?:AllowedAreaPolicy,claimed?:ReadonlySet<number>)=>(!policy||allowedAreaAllows(w,p,f,policy))&&inHome(w,f.z*w.width+f.x)&&(forced||w.tick*10-f.grownCore>=600)&&!(claimed?claimed.has(f.id):w.pawns.some(q=>q!==p&&q.cleaning?.targets.includes(f.id)));
/** WorkGiver_CleanFilth.HasJobOnThing: in the home area and 600 ticks after the last thickening, forced or not. */
export const filthCleanable660=(w:World,f:FilthRecord):boolean=>inHome(w,f.z*w.width+f.x)&&w.tick*10-f.grownCore>=600;
const able=(p:Pawn)=>isColonist(p)&&!p.prisoner&&!p.draft&&!p.mental?.crisis&&!p.burning&&!medicalWorkRefusal(p);
export function cleaningWanted(w:World,p:Pawn):boolean {const policy=captureAllowedArea(w,p);if(!workPriority(p,'clean')||!able(p))return false;const claimed=claimedByOthers(w,p);return !!(filthInHome379(w)??w.filth?.items)?.some(f=>eligible(w,p,f,false,policy,claimed))||snowClearingWanted(w,p);}
function route(w:World,p:Pawn,f:FilthRecord,reach:Reachability):Cell[]|null {
  const cells=[f,...workNeighbours(f,'mine')].filter(c=>fireTouch(w,c,f)&&canStopAt(w,c,reach));
  return routeToBestCellByCostAndLength(w,cells,reach);
}
function sameCleaningRoom(w:World,origin:Cell,target:Cell,capture:CleanlinessCapture):boolean {
  const a=capture.topology.at(origin.x,origin.z),b=capture.topology.at(target.x,target.z);
  if(a?.kind==='space'&&b?.kind==='space')return a.id===b.id;
  return !!a&&a.kind==='space'&&b?.kind==='doorway'&&workNeighbours(target).some(c=>{const r=capture.topology.at(c.x,c.z);return r?.kind==='space'&&r.id===a.id;});
}
/** With `search` (schema 301 family), filth is taken in RimWorld's order
 * (WorkGiver_CleanFilth: the first of the 4 nearest regions holding filth,
 * the closest filth in it, else the closest filth overall, in straight-line
 * distance); otherwise by the historical Manhattan distance. */
/** `only` (schema 660) keeps one filth as the first target, for a direct order. */
export function cleaningProposal(w:World,p:Pawn,reach:Reachability,search?:RegionSearch,only?:number):CleaningProposal|undefined {
  if(!workPriority(p,'clean')||!able(p))return;
  const policy=captureAllowedArea(w,p),claimed=claimedByOthers(w,p),eligibleFilth=(filthInHome379(w)??w.filth?.items??[]).filter(f=>eligible(w,p,f,false,policy,claimed));
  if(!eligibleFilth.length&&!snowClearingWanted(w,p))return;
  const targets=search?eligibleFilth.map(f=>({f,key:search.key(f,'CleanFilth'),near:(f.x-p.x)**2+(f.z-p.z)**2})).sort((a,b)=>compareSearchKeys(a.key,b.key)||a.near-b.near||a.f.id-b.f.id).map(e=>e.f)
    :eligibleFilth.sort((a,b)=>distance(a,p)-distance(b,p)||a.id-b.id);
  for(const f of only===undefined?targets:targets.filter(f=>f.id===only)){const path=route(w,p,f,reach);if(!path)continue;
    const capture=captureCleanliness(w),near:FilthRecord[]=[];
    for(const v of targets)if(v!==f&&(v.x-f.x)**2+(v.z-f.z)**2<=30&&sameCleaningRoom(w,f,v,capture)){near.push(v);if(near.length===14)break;}
    return {id:f.id,target:{x:f.x,z:f.z},path,task:{targets:[f.id,...near.map(v=>v.id)],forced:false,phase:'approach',progress:0}};
  }
  if(only===undefined)return snowClearingProposal(w,p,reach);
}
export function startCleaning(p:Pawn,proposal:CleaningProposal):void {p.cleaning=proposal.task;p.path=proposal.path;p.state=proposal.path.length?'moving':'working';}
/** Explicit room command: unlike automatic WorkGiver, Core does not enforce
 * the 600-Core aging delay here. It still requires home, room and real access. */
export function applyCleanRoom(w:World,command:CommandCleaning,preview=false):string|null {
  const p=w.pawns.find(p=>p.id===command.pawnId);if(!p||!able(p))return 'Ce colon ne peut pas nettoyer maintenant.';
  // FloatMenuOptionProvider_CleanRoom: only a colonist who can never clean is
  // excluded; a priority of 0 does not count, and the area is read per filth.
  const refusal=backgroundWorkRefusal(p,'clean');if(refusal)return refusal;
  const capture=captureCleanliness(w),room=capture.room(command);
  if(!room||room.cells.size-room.covered>=300)return 'Choisissez une pièce fermée qui ne soit pas un grand espace à ciel ouvert.';
  const policy=captureAllowedArea(w,p),claimed=claimedByOthers(w,p),candidates=(w.filth?.items??[]).filter(f=>eligible(w,p,f,true,policy,claimed)&&sameCleaningRoom(w,command,f,capture)).sort((a,b)=>distance(a,p)-distance(b,p)||a.id-b.id);
  if(!candidates.length)return 'Aucune salissure disponible dans le foyer de cette pièce.';
  const reach=reachableCells(w,p,blockedCells(w),new Set()),targets=candidates.filter(f=>route(w,p,f,reach)!==null);
  if(!targets.length)return 'Les salissures de cette pièce sont inaccessibles.';
  const drops=planCommandDrops(w,command);if(!drops)return 'La cargaison doit être déposée avant cet ordre.';
  if(preview)return null;
  clearQueuedOrders(w,p);delete p.priorityWork;releaseWork(w,p,drops);
  p.cleaning={targets:targets.map(f=>f.id),forced:true,phase:'approach',progress:0};p.path=[];p.planCooldown=0;return null;
}
export function processCleaning(w:World,p:Pawn,context:NeedContext):boolean {
  const task=p.cleaning;if(!task)return false;
  const snow=processSnowClearing(w,p,task,context);if(snow!==undefined)return snow;
  if(backgroundWorkRefusal(p,'clean')||!able(p)||!task.forced&&!workPriority(p,'clean')){delete p.cleaning;p.path=[];p.planCooldown=0;if(p.state==='working')p.state='idle';return false;}
  const policy=captureAllowedArea(w,p);
  let f:FilthRecord|undefined;
  while(task.targets.length){f=filthById379(w,task.targets[0]!);if(f&&(!policy||allowedAreaAllows(w,p,f,policy))&&inHome(w,f.z*w.width+f.x))break;f=undefined;task.targets.shift();task.progress=0;p.path=[];}
  if(!f){delete p.cleaning;p.planCooldown=0;if(p.state==='working')p.state='idle';return false;}
  if(p.moveCooldown>0)return true;
  if(!fireTouch(w,p,f)){
    task.phase='approach';
    if(!p.path.length){const goals=[f,...workNeighbours(f,'mine')].filter(c=>c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height&&fireTouch(w,c,f));const reach=context.search(new Set(goals.map(c=>c.z*w.width+c.x)));if(!reach)return true;
      const path=route(w,p,f,reach);if(!path){task.targets.shift();task.progress=0;p.planCooldown=20;if(!task.targets.length){delete p.cleaning;p.state='idle';}return true;}p.path=path;}
    const last=p.path.at(-1);if(last)context.move(last,true);return true;
  }
  p.path=[];p.state='working';task.phase='clean';const floor=w.tiles[f.z*w.width+f.x]!.floor,factor=floor?FLOOR_DEFINITIONS[floor].cleaningTime:1;
  // Preserve the strict Core boundary and discard remainder for each layer.
  for(let core=0;core<10;core++){
    if(task.progress+1/factor>FILTH_DEFINITIONS[f.kind].work){
      if(f.thickness===1&&!Number.isSafeInteger(w.filth!.cleaned+1))return true;
      const complete=f.thickness===1;if(complete){w.filth!.cleaned++;incrementRecord652(w,p,'MessesCleaned');}
      thinFilth(w,f);task.progress=0;if(complete)break;
    }else task.progress+=1/factor;
  }
  return true;
}
