import {terrainBlockedMask,blockedCells} from './pathfinding.ts';
import {footprintCells} from './definitions.ts';
import {structureMaxHp} from './thing-damage-rules.ts';
import {edifice477} from './raid-avoidance-477.ts';
import {isPassageDoor} from './door-rules.ts';
import {isBedKind} from './bed-kinds.ts';
import {isColonist} from './affiliation.ts';
import {Perlin,QualityMode} from './verse-noise.ts';
import {trashableBuilding581,isInertBuilding581} from './raid-trash-581.ts';
import {TURRET_KINDS_582} from './grenade-trash-582.ts';
import {breachDirectCosts635,dangerousRoomCosts635,isRock635,naturalRockPathCost635,rockBreach635,rockBreachIndex635,rockHitPoints635,type BreachThing635} from './raid-breach-635.ts';
import type {Cell,Structure,World} from './types.ts';

/** Schema 614: Core's breaching raids (RaidStrategies_Breach.xml,
 * RaidStrategyWorker_ImmediateAttackBreaching and its Smart variant,
 * LordToil_AssaultColonyBreaching, BreachingGrid, BreachingUtility,
 * JobGiver_AIBreaching). This module holds the rules and the Lord's state;
 * raid-breach-behavior-614.ts drives the people and the machines. */
export const RAID_BREACH_SCHEMA_614=614;
export const raidBreach614=(version:unknown):boolean=>Number(version)>=RAID_BREACH_SCHEMA_614;
const F=Math.fround;

/** SimpleCurve.Evaluate: linear between points, clamped at both ends. */
export function curve614(points:readonly (readonly [number,number])[],x:number):number {
 if(x<=points[0]![0])return points[0]![1];
 for(let i=1;i<points.length;i++){const [px,py]=points[i-1]!,[cx,cy]=points[i]!;if(x<=cx)return F(py+F(F(x-px)/F(cx-px))*F(cy-py));}
 return points.at(-1)![1];
}
/** Mathf.RoundToInt: half to even. */
export const roundToInt614=(v:number):number=>{const f=Math.floor(v),d=v-f;return d>.5||d===.5&&f%2!==0?f+1:f;};

/** BreachingBase selectionWeightPerPointsCurve, with the Mechanoid faction's own
 * curve. Both breach strategies use it, so the weight is in effect doubled. */
export const breachSelectionWeight614=(points:number,mechanoid:boolean):number=>
 curve614(mechanoid?[[700,0],[1000,.25]]:[[700,0],[2000,.6]],points);
/** BreachingBase pointsFactorCurve. */
export const breachPointsFactor614=(points:number):number=>curve614([[100,1],[1000,.7],[5000,.5]],points);
/** MinRequiredPawnsForPoints: a mechanoid raid needs one good breacher. */
export const minGoodBreachers614=(points:number,mechanoid:boolean):number=>
 mechanoid?1:roundToInt614(curve614([[0,1],[200,1],[1000,3],[4000,4]],points));
/** Core arrivalTextEnemy of the two strategies, in French. */
export const BREACH_TEXT_614='Ils perceront vos murs pour rejoindre la colonie.';
export const BREACH_SMART_TEXT_614='Ils éviteront vos tourelles et certains pièges.';
/** The arrival notice with the strategy text (arrivalTextEnemy); the event
 * log keeps 240 characters, so the smart sentence, then the end of the
 * notice, give way when the faction name or the roster is long. */
export function breachNotice614(notice:string,smart:boolean):string {
 const full=`${notice} ${BREACH_TEXT_614}`,both=smart?`${full} ${BREACH_SMART_TEXT_614}`:full;
 if(both.length<=240)return both;if(full.length<=240)return full;
 return `${notice.slice(0,240-BREACH_TEXT_614.length-2)}… ${BREACH_TEXT_614}`;
}
/** LordJob_AssaultColony.BreachTimeBeforeGiveUp, 33000..38000 Core ticks. */
export const BREACH_GIVE_UP_MIN_614=3300,BREACH_GIVE_UP_SPAN_614=501;
/** LordToil_AssaultColonyBreaching.UpdateIntervalTicks (300 Core ticks). */
export const BREACH_UPDATE_TICKS_614=30;
/** BreachingUtility.TrashJobCheckOverrideInterval, IntRange(120, 300). */
export const BREACH_JOB_MIN_614=120,BREACH_JOB_MAX_614=300;
/** LordToil_AssaultColonyBreaching.MaxRangeForShooters. */
export const BREACH_MAX_RANGE_614=12;

/* ---- Lord state ---- */

export type BreachDutyKind614='breach'|'escort'|'assault';
/** One owned member's duty (PawnDuty) and, for a breacher, its
 * Pawn_MindState.breachingTarget: the building and the firing position. */
export interface BreachDuty614 {
 id:number;
 kind:BreachDutyKind614;
 /** Escort: the breacher followed and BreachingUtility.EscortRadius. */
 escortee?:number;radius?:number;
 /** Schema 622: a breacher whose verb has ai_AvoidFriendlyFireRadius (a rocket
  * launcher), Core's pawnSoloAttackers, set with the Breaching duty too. */
 solo?:true;
 /** The target kept on the member's mind state (Pawn_MindState.breachingTarget).
  * Core never clears it when the member turns escort, so from schema 622 an
  * escort or a backup duty keeps painting its old firing position and danger. */
 target?:{id:number;post:Cell|null};
 /** A breaching machine's cast of its own verb at the target (warmup end,
  * then the cooldown end once cast). Schema 638: `shots` the burst shots
  * still to fire, the next one due at untilCore (never with cast). */
 shot?:{untilCore:number;cast?:true;shots?:number};
}
/** LordToilData_AssaultColonyBreaching with its BreachingGrid. The grids are
 * kept as the path the Lord drew (PawnPath nodes); the breach and walk grids
 * are that path widened, rebuilt identically after loading. */
export interface BreachLord614 {
 /** ImmediateAttackBreachingSmart: useAvoidGrid. */
 smart:boolean;
 preferMelee:boolean;
 start:Cell|null;dest:Cell|null;
 radius:number;margin:number;
 /** cell indices, start to destination */
 path:number[];
 perlinSeed:number;
 /** currentTarget (a building id) */
 targetId:number|null;
 maxRange:number;
 /** Schema 622: LordToilData.soloAttacker, the one member that fires on the
  * current target (20 % of the targets, when a solo attacker exists). */
 soloId?:number;
 /** Schema 635, a mechanoid raid's Lord: each machine's last external harm
  * (Pawn_MindState.lastHarmTick, Core ticks), sorted by id, read by
  * ThinkNode_HarmedRecently (600) of the Breaching duty. */
 harmed635?:import('./raid-breach-635.ts').MechHarm635[];
 duties:BreachDuty614[];
}
export const newBreachLord614=(smart:boolean):BreachLord614=>({smart,preferMelee:false,start:null,dest:null,radius:1,margin:2,path:[],perlinSeed:0,targetId:null,maxRange:BREACH_MAX_RANGE_614,duties:[]});
export const breachDutyOf614=(lord:BreachLord614,id:number):BreachDuty614|undefined=>lord.duties.find(d=>d.id===id);

/* ---- Map capture ---- */

/** Read-only facts of one decision. `terrain` holds every cell the terrain
 * makes impassable; `rock` (schema 635) those of natural rock, a Mineable
 * building of Core that the breach path crosses and a breacher attacks. */
export interface BreachMap614 {
 w:World;width:number;height:number;
 terrain:Uint8Array;rock:Uint8Array;solid:Uint8Array;door:Uint8Array;never:Uint8Array;
 /** the edifice on each cell (its id), 0 when none */
 edifice:Int32Array;
 byId:Map<number,Structure>;
}
const NEVER_TRASH=new Set(['pen-marker','hidden-conduit','fence']);
let turrets:ReadonlySet<string>|undefined;
const isTurret=(kind:string)=>(turrets??=new Set(TURRET_KINDS_582)).has(kind);
export function captureBreachMap614(w:World,blocked?:Uint8Array):BreachMap614 {
 const size=w.width*w.height,terrainMask=terrainBlockedMask(w.tiles),terrain=new Uint8Array(size);
 terrain.set(terrainMask.length<=size?terrainMask:terrainMask.subarray(0,size));
 const physical=blocked??blockedCells(w,true),solid=new Uint8Array(size),door=new Uint8Array(size),never=new Uint8Array(size),edifice=new Int32Array(size),byId=new Map<number,Structure>(),rock=new Uint8Array(size);
 for(let i=0;i<size;i++){if(physical[i]&&!terrain[i])solid[i]=1;if(terrain[i]&&w.tiles[i]?.terrain==='rock')rock[i]=1;}
 for(const s of w.structures){
  byId.set(s.id,s);
  if(!edifice477(s))continue;
  for(const c of footprintCells(s)){
   if(c.x<0||c.z<0||c.x>=w.width||c.z>=w.height)continue;const i=c.z*w.width+c.x;
   edifice[i]=s.id;if(isPassageDoor(s.kind))door[i]=1;if(NEVER_TRASH.has(s.kind))never[i]=1;
  }
 }
 return {w,width:w.width,height:w.height,terrain,rock,solid,door,never,edifice,byId};
}
const inBounds=(m:BreachMap614,x:number,z:number)=>x>=0&&z>=0&&x<m.width&&z<m.height;
/** BreachingUtility.BlocksBreaching. */
export function blocksBreaching614(m:BreachMap614,i:number):boolean {
 if(m.edifice[i]&&m.never[i])return false;
 return !!m.terrain[i]||!!m.solid[i]||!!m.door[i];
}
const hitPoints=(m:BreachMap614,s:Structure)=>Math.max(0,structureMaxHp(s,Number(m.w.schemaVersion))-(s.damage??0));
/** PathUtility.IsDestroyable for a building. */
const destroyable=(m:BreachMap614,s:Structure|undefined):s is Structure=>!!s&&structureMaxHp(s,Number(m.w.schemaVersion))>0;

/* ---- BreachingGrid.CreateBreachPath ---- */

/** Breaching.perlin* tweak values. */
export const breachNoise614=(seed:number)=>new Perlin(F(.06581),F(1.5516),F(1.6569),4,seed,QualityMode.Medium);
class Heap {
 private keys:number[]=[];private items:number[]=[];
 get size(){return this.items.length;}
 push(item:number,key:number){const k=this.keys,it=this.items;k.push(key);it.push(item);let i=k.length-1;
  while(i>0){const p=(i-1)>>1;if(k[p]!<=key)break;k[i]=k[p]!;it[i]=it[p]!;i=p;}k[i]=key;it[i]=item;}
 pop():number{const k=this.keys,it=this.items,top=it[0]!,lastK=k.pop()!,lastI=it.pop()!;
  if(it.length){let i=0;const n=it.length;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&k[c+1]!<k[c]!)c++;if(k[c]!>=lastK)break;k[i]=k[c]!;it[i]=it[c]!;i=c;}k[i]=lastK;it[i]=lastI;}
  return top;}
}
/** Schema 635: the costs CreateBreachPath also reads, captured once per path:
 * the path grid of the walkable cells (pathGridDirect) and the fogged
 * dangerous rooms (600). */
export interface BreachPathCosts635 {direct?:(index:number)=>number;rooms?:Uint16Array}
export function breachPathCosts635(w:World):BreachPathCosts635 {
 const rooms=dangerousRoomCosts635(w);
 return {direct:breachDirectCosts635(w),...rooms?{rooms}:{}};
}
/** The breach path with TraverseMode.PassAllDestroyableThings: a destroyable
 * impassable building costs costBlockedWallBase 20 plus 0.015 per hit point
 * (PathGridJob.CostForCell), every destroyable edifice adds the same again
 * (CustomTuning), a cell inside the noise adds 30, the smart variant reads the
 * avoid grid (8 per point). Schema 635: natural rock is crossed too, with the
 * natural wall extra 20; a walkable cell costs its path grid value, a cell of
 * a fogged dangerous room or its border 600. Moves cost 13 and 18 ticks.
 * Cells, start first. */
export function breachPath614(m:BreachMap614,start:Cell,dest:Cell,seed:number,avoid?:Uint8Array,extra:BreachPathCosts635={}):number[] {
 const {width,height}=m,size=width*height,startIndex=start.z*width+start.x,destIndex=dest.z*width+dest.x;
 const noise=breachNoise614(seed),noiseCost=new Int8Array(size);
 const cellCost=(i:number):number=>{
  // CustomTuning sets the dangerous room cost, then adds the noise and walls.
  let cost=extra.rooms?.[i]??0;
  if(m.rock[i])cost+=naturalRockPathCost635(rockHitPoints635(m.w,i));
  else if(m.terrain[i])return -1;
  const s=m.edifice[i]?m.byId.get(m.edifice[i]!):undefined;
  if(m.solid[i]){if(!destroyable(m,s))return -1;cost+=20+roundToInt614(F(hitPoints(m,s)*F(.015)));}
  else if(!m.terrain[i]&&extra.direct)cost+=extra.direct(i);
  if(destroyable(m,s))cost+=Math.trunc(F(20+F(hitPoints(m,s)*F(.015))));
  if(!noiseCost[i])noiseCost[i]=noise.getValue(i%width,0,Math.floor(i/width))>=.5?2:1;
  if(noiseCost[i]===2)cost+=30;
  if(avoid)cost+=(avoid[i]??0)*8;
  return cost;
 };
 const hard=(i:number)=>!!m.terrain[i]||!!m.solid[i];
 const dist=new Float64Array(size).fill(Infinity),parent=new Int32Array(size).fill(-1),closed=new Uint8Array(size),heap=new Heap();
 const h=(i:number)=>{const dx=Math.abs(i%width-dest.x),dz=Math.abs(Math.floor(i/width)-dest.z);return 13*Math.max(dx,dz)+5*Math.min(dx,dz);};
 dist[startIndex]=0;heap.push(startIndex,h(startIndex));
 while(heap.size){
  const i=heap.pop();if(closed[i])continue;closed[i]=1;if(i===destIndex)break;
  const x=i%width,z=Math.floor(i/width);
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
   if(!dx&&!dz)continue;const nx=x+dx,nz=z+dz;if(!inBounds(m,nx,nz))continue;const j=nz*width+nx;if(closed[j])continue;
   if(dx&&dz&&(hard(z*width+nx)||hard(nz*width+x)))continue;
   const c=cellCost(j);if(c<0)continue;
   const next=dist[i]!+(dx&&dz?18:13)+c;
   if(next<dist[j]!){dist[j]=next;parent[j]=i;heap.push(j,next+h(j));}
  }
 }
 if(!closed[destIndex])return [];
 const path:number[]=[];for(let i=destIndex;i!==-1;i=parent[i]!)path.push(i);
 return path.reverse();
}

/* ---- Derived grids ---- */

export interface BreachGrids614 {breach:Uint8Array;walk:Uint8Array}
const grids=new WeakMap<number[],BreachGrids614>();
function widen(grid:Uint8Array,width:number,height:number):void {
 const add:number[]=[];
 for(let i=0;i<grid.length;i++)if(grid[i]){const x=i%width,z=Math.floor(i/width);
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dz)continue;const nx=x+dx,nz=z+dz;if(nx>=0&&nz>=0&&nx<width&&nz<height)add.push(nz*width+nx);}}
 for(const i of add)grid[i]=1;
}
/** The path widened by the breach radius, then by the walk margin. */
export function breachGrids614(w:Pick<World,'width'|'height'>,lord:BreachLord614):BreachGrids614 {
 let g=grids.get(lord.path);if(g)return g;
 const size=w.width*w.height,breach=new Uint8Array(size),walk=new Uint8Array(size);
 for(const i of lord.path){breach[i]=1;walk[i]=1;}
 for(let k=0;k<lord.radius;k++){widen(breach,w.width,w.height);widen(walk,w.width,w.height);}
 for(let k=0;k<lord.margin;k++)widen(walk,w.width,w.height);
 g={breach,walk};grids.set(lord.path,g);return g;
}
/** WalkReachabilityPainter: a cardinal flood from the start over the walk
 * grid, through cells that do not block breaching. */
export function breachReachable614(m:BreachMap614,lord:BreachLord614):Uint8Array {
 const {walk}=breachGrids614(m,lord),reached=new Uint8Array(m.width*m.height);if(!lord.start)return reached;
 const origin=lord.start.z*m.width+lord.start.x,pass=(i:number)=>!!walk[i]&&!blocksBreaching614(m,i);
 if(!pass(origin))return reached;
 const queue=[origin];reached[origin]=1;
 for(let head=0;head<queue.length;head++){const i=queue[head]!,x=i%m.width;
  for(const j of [i-m.width,x+1<m.width?i+1:-1,i+m.width,x?i-1:-1])if(j>=0&&j<reached.length&&!reached[j]&&pass(j)){reached[j]=1;queue.push(j);}}
 return reached;
}

/* ---- BreachingUtility ---- */

/** ShouldBreachBuilding: a destroyable colony edifice blocking breaching.
 * (Natural rock, always one, is a cell of `m.rock`: findBuildingToBreach614.) */
export function shouldBreachBuilding614(m:BreachMap614,s:Structure):boolean {
 if(!trashableBuilding581(m.w,s)||!edifice477(s)||!destroyable(m,s))return false;
 if(s.x<0||s.z<0||s.x>=m.width||s.z>=m.height)return false;
 return blocksBreaching614(m,s.z*m.width+s.x);
}
const CARDINAL:readonly (readonly [number,number])[]=[[0,1],[1,0],[0,-1],[-1,0]];
function onEdgeOfPath(m:BreachMap614,grid:Uint8Array,x:number,z:number):boolean {
 for(const [dx,dz] of CARDINAL){const nx=x+dx,nz=z+dz;if(inBounds(m,nx,nz)&&!grid[nz*m.width+nx])return true;}
 return false;
}
function sufficientlyClear(m:BreachMap614,grid:Uint8Array,radius:number,x:number,z:number,rx:number,rz:number):boolean {
 const span=radius*2+1,bx=x-rx,bz=z-rz;
 if(!inBounds(m,bx,bz)||grid[bz*m.width+bx])return false;
 let cx=x,cz=z,n=0;
 while(inBounds(m,cx,cz)&&grid[cz*m.width+cx]&&blocksBreaching614(m,cz*m.width+cx)&&n<=span){cx+=rx;cz+=rz;n++;}
 let clear=0;
 while(inBounds(m,cx,cz)&&grid[cz*m.width+cx]&&!blocksBreaching614(m,cz*m.width+cx)&&n<=span){cx+=rx;cz+=rz;n++;clear++;}
 return clear>=Math.max(2,span-2);
}
/** IsWorthBreachingBuilding (a building or, schema 635, natural rock). */
export function worthBreaching614(m:BreachMap614,lord:BreachLord614,s:BreachThing635):boolean {
 const i=s.z*m.width+s.x;
 if(!m.solid[i]&&!m.terrain[i]||m.door[i])return true;
 const {breach}=breachGrids614(m,lord);
 if(onEdgeOfPath(m,breach,s.x,s.z)){
  for(const [dx,dz] of CARDINAL)if(sufficientlyClear(m,breach,lord.radius,s.x,s.z,dx,dz))return false;
  return true;
 }
 for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
  if(!dx&&!dz)continue;const nx=s.x+dx,nz=s.z+dz;if(!inBounds(m,nx,nz))continue;const j=nz*m.width+nx;
  if(breach[j]&&blocksBreaching614(m,j))return true;
 }
 return false;
}
/** CountReachableAdjacentCells. */
export function reachableSides614(m:BreachMap614,reach:Uint8Array,s:BreachThing635):number {
 let n=0;for(const [dx,dz] of CARDINAL){const x=s.x+dx,z=s.z+dz;if(inBounds(m,x,z)&&reach[z*m.width+x])n++;}return n;
}
/** BreachingGrid.FindBuildingToBreach: a cardinal flood over the breach grid
 * from the start; the building with the most reachable sides wins, the search
 * stopping two steps past the best one found. Schema 635: a natural rock cell
 * is a Mineable building, always worth breaching when it is worth it. */
export function findBuildingToBreach614(m:BreachMap614,lord:BreachLord614):BreachThing635|undefined {
 if(!lord.start)return undefined;
 const {breach}=breachGrids614(m,lord),reach=breachReachable614(m,lord),origin=lord.start.z*m.width+lord.start.x;
 if(!breach[origin])return undefined;
 const depth=new Int32Array(m.width*m.height).fill(-1),queue=[origin];depth[origin]=0;
 const at=new Map<number,Structure[]>();
 for(const s of m.w.structures)for(const c of footprintCells(s))if(inBounds(m,c.x,c.z)){const i=c.z*m.width+c.x;if(breach[i]){const l=at.get(i);if(l)l.push(s);else at.set(i,[s]);}}
 let best:BreachThing635|undefined,bestDist=Number.MAX_SAFE_INTEGER,bestSides=0;
 for(let head=0;head<queue.length;head++){
  const i=queue[head]!,d=depth[i]!;
  const rock=m.rock[i]?rockBreach635(m.w,i):undefined;
  for(const s of rock?[rock]:at.get(i)??[]){
   if(!isRock635(s)&&!shouldBreachBuilding614(m,s)||!worthBreaching614(m,lord,s))continue;
   const n=reachableSides614(m,reach,s);
   if(n>0&&n>bestSides){best=s;bestDist=d;bestSides=n;break;}
  }
  if(d-2>bestDist)break;
  const x=i%m.width;
  for(const j of [i-m.width,x+1<m.width?i+1:-1,i+m.width,x?i-1:-1])if(j>=0&&j<depth.length&&depth[j]<0&&breach[j]){depth[j]=d+1;queue.push(j);}
 }
 return best;
}

/** The marker grid: firing positions (180) and the cells another breacher's
 * attack endangers (10): its line of sight past the first five cells and the
 * splash around the target (radius 2, or the explosion's if larger). */
export const MARKER_FIRING_614=180,MARKER_DANGER_614=10;
export function lineCells614(from:Cell,to:Cell,visit:(x:number,z:number)=>void):void {
 let x=from.x,z=from.z;const dx=Math.abs(to.x-x),dz=Math.abs(to.z-z),sx=x<to.x?1:-1,sz=z<to.z?1:-1;let err=dx-dz;
 for(;;){visit(x,z);if(x===to.x&&z===to.z)break;const e2=2*err;if(e2>-dz){err-=dz;x+=sx;}if(e2<dx){err+=dx;z+=sz;}}
}
export function visitDangerousCells614(m:Pick<BreachMap614,'width'|'height'>,post:Cell,target:Cell,splash:number,visit:(i:number)=>void):void {
 let skip=5;
 lineCells614(post,target,(x,z)=>{if(skip-->0)return;if(x>=0&&z>=0&&x<m.width&&z<m.height)visit(z*m.width+x);});
 const r=Math.max(2,splash),span=Math.ceil(r);
 for(let dz=-span;dz<=span;dz++)for(let dx=-span;dx<=span;dx++){
  if(dx*dx+dz*dz>r*r)continue;const x=Math.min(m.width-1,Math.max(0,target.x+dx)),z=Math.min(m.height-1,Math.max(0,target.z+dz));visit(z*m.width+x);
 }
}
export function breachMarkers614(m:BreachMap614,lord:BreachLord614,splashOf:(id:number)=>number|undefined,exceptId?:number):Uint8Array {
 const marker=new Uint8Array(m.width*m.height);
 for(const d of lord.duties){
  if(d.id===exceptId||!d.target?.post)continue;const s=d.target.id<0?rockBreach635(m.w,rockBreachIndex635(d.target.id)):m.byId.get(d.target.id);const splash=splashOf(d.id);if(!s||splash===undefined)continue;
  const p=d.target.post,pi=p.z*m.width+p.x;if(!marker[pi])marker[pi]=MARKER_FIRING_614;
  if(splash>=0)visitDangerousCells614(m,p,s,splash,i=>{marker[i]=MARKER_DANGER_614;});
 }
 return marker;
}

/* ---- GenAI.RandomRaidDest ---- */

/** Cells reachable from `start` when every destroyable thing may be passed
 * (schema 635: natural rock too; impassable terrain still stops). */
export function passAllReach614(m:BreachMap614,start:Cell):Uint8Array {
 const reached=new Uint8Array(m.width*m.height),origin=start.z*m.width+start.x;if(m.terrain[origin]&&!m.rock[origin])return reached;
 const wall=(i:number)=>!!m.terrain[i]&&!m.rock[i];
 const queue=[origin];reached[origin]=1;
 for(let head=0;head<queue.length;head++){const i=queue[head]!,x=i%m.width,z=Math.floor(i/m.width);
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dz)continue;const nx=x+dx,nz=z+dz;if(!inBounds(m,nx,nz))continue;const j=nz*m.width+nx;
   if(!reached[j]&&!wall(j)&&!(dx&&dz&&(m.terrain[z*m.width+nx]||m.terrain[nz*m.width+x]))){reached[j]=1;queue.push(j);}}}
 return reached;
}
/** RandomRaidDest: an owned bed, else a random cell next to a colony building
 * that is neither inert, combat-dangerous nor never trashed (500 tries), else a
 * free colonist; each reachable when passing every destroyable thing. */
export function randomRaidDest614(m:BreachMap614,start:Cell,draw:()=>number):Cell {
 const w=m.w,reach=passAllReach614(m,start),reached=(c:Cell)=>inBounds(m,c.x,c.z)&&!!reach[c.z*m.width+c.x];
 const owned=new Set(w.pawns.filter(p=>p.state!=='dead'&&(isColonist(p)||!!p.prisoner)&&p.bedId!==null&&p.bedId!==undefined).map(p=>p.bedId));
 const beds=w.structures.filter(s=>isBedKind(s.kind)&&owned.has(s.id)&&(s.factionId===undefined||s.factionId===w.worldFactions?.playerFactionId)&&reached(s));
 if(beds.length){const b=beds[Math.floor(draw()*beds.length)]!;return {x:b.x,z:b.z};}
 const source=w.structures.filter(s=>(s.factionId===undefined||s.factionId===w.worldFactions?.playerFactionId)&&edifice477(s)&&!isInertBuilding581(s)&&!NEVER_TRASH.has(s.kind)&&!isTurret(s.kind));
 if(source.length)for(let k=0;k<500;k++){
  const s=source[Math.floor(draw()*source.length)]!,o=Math.floor(draw()*8),off=[[0,1],[1,1],[1,0],[1,-1],[0,-1],[-1,-1],[-1,0],[-1,1]][o]!;
  const c={x:s.x+off[0]!,z:s.z+off[1]!};if(!inBounds(m,c.x,c.z))continue;const i=c.z*m.width+c.x;
  if(!m.terrain[i]&&!m.solid[i]&&reach[i])return c;
 }
 const colonists=w.pawns.filter(p=>isColonist(p)&&p.state!=='dead'&&p.state!=='downed'&&!p.prisoner&&reached(p));
 if(colonists.length){const p=colonists[Math.floor(draw()*colonists.length)]!;return {x:p.x,z:p.z};}
 return {...start};
}

/* ---- LordToil_AssaultColonyBreaching ---- */

/** BreachRadiusFromNumRaiders and WalkMarginFromNumRaiders. */
export const breachRadiusFor614=(n:number)=>roundToInt614(curve614([[0,1],[120,2]],n));
export const walkMarginFor614=(n:number)=>roundToInt614(curve614([[0,2],[60,4]],n));
/** Data.Reset and the new path: the first owned member's cell, a raid
 * destination, the path between them. */
export function planBreach614(m:BreachMap614,lord:BreachLord614,first:Cell,owned:number,draw:()=>number,avoid?:Uint8Array):void {
 lord.targetId=null;delete lord.soloId;
 lord.preferMelee=draw()<.5;
 lord.start={x:first.x,z:first.z};
 lord.dest=randomRaidDest614(m,lord.start,draw);
 lord.radius=breachRadiusFor614(owned);lord.margin=walkMarginFor614(owned);
 lord.perlinSeed=Math.floor(draw()*4294967296)|0;
 lord.path=breachPath614(m,lord.start,lord.dest,lord.perlinSeed,avoid,breachPathCosts635(m.w));
 if(!lord.path.length)lord.path=[lord.start.z*m.width+lord.start.x];
}
/** Notify_ReachedDutyLocation: Data.Reset (a new path on the next update). */
export function resetBreach614(lord:BreachLord614):void {
 lord.start=null;lord.dest=null;lord.targetId=null;delete lord.soloId;lord.path=[];
}
/** The roles UpdateAllDuties reads off each owned member's breaching verb. */
export type BreachRole614='lost'|'escort'|'melee-destructive'|'ranged-destructive'|'ranged-general'|'solo';
/** BalanceAndSetDuties after the members were sorted into roles. Escort
 * targets and radii are drawn in the order Core sets them. */
export function assignBreachDuties614(lord:BreachLord614,members:readonly {id:number;role:BreachRole614;range:number;rangedWeapon:boolean}[],draw:()=>number):void {
 const of=(role:BreachRole614)=>members.filter(p=>p.role===role).map(p=>p.id);
 const lost=of('lost'),escort=of('escort'),melee=of('melee-destructive'),ranged=of('ranged-destructive'),general=of('ranged-general'),solo=of('solo');
 lord.maxRange=BREACH_MAX_RANGE_614;
 for(const p of members)if(p.role==='ranged-destructive')lord.maxRange=Math.min(lord.maxRange,p.range);
 const old=new Map(lord.duties.map(d=>[d.id,d]));
 const next:BreachDuty614[]=[];
 // The breaching target outlives a change of duty (breachingTarget is on the
 // mind state, Core resets it only for a breacher, in UpdateBreachingTarget).
 const keep=(id:number,duty:BreachDuty614)=>{const o=old.get(id);if(o?.target)duty.target=o.target;if(o?.shot&&duty.kind==='breach')duty.shot=o.shot;next.push(duty);};
 const radiusOf=(id:number)=>{const ranged=members.find(p=>p.id===id)!.rangedWeapon;return ranged?F(15+F(draw()*4)):F(23+F(draw()*3));};
 const balance=(breachers:number[],solos:number[],e1:number[],e2:number[],e3:number[])=>{
  if(!e1.length&&!e2.length&&!e3.length){
   if(solos.length){e3.push(...solos);solos.length=0;}
   else if(breachers.length>1)e3.push(breachers.shift()!);
  }
  for(const id of breachers)keep(id,{id,kind:'breach'});
  for(const id of solos)keep(id,{id,kind:'breach',solo:true});
  for(const group of [e1,e2,e3])for(const id of group){const escortee=breachers[Math.floor(draw()*breachers.length)]!;keep(id,{id,kind:'escort',escortee,radius:radiusOf(id)});}
 };
 if(melee.length&&(!ranged.length||lord.preferMelee))balance(melee,solo,ranged,general,escort);
 else if(ranged.length)balance(ranged,solo,general,melee,escort);
 else if(general.length)balance(general,solo,melee,ranged,escort);
 else for(const id of [...melee,...ranged,...general,...solo,...escort])keep(id,{id,kind:'assault'});
 for(const id of lost)keep(id,{id,kind:'assault'});
 next.sort((a,b)=>a.id-b.id);lord.duties=next;
 // A solo attacker that no longer holds the solo duty no longer silences the others.
 if(lord.soloId!==undefined&&!next.some(d=>d.id===lord.soloId&&d.solo))delete lord.soloId;
}
