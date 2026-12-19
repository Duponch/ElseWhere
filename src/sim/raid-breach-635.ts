import {footprintCells} from './definitions.ts';
import {rockMaxHP} from './mining-rules.ts';
import {RoomTopologyCache} from './room-topology.ts';
import {sleepingTempleMech256} from './temple-mech-duty-256.ts';
import {terrainTravelDelay,FURNITURE_TRAVEL} from './furniture-travel.ts';
import {snowCorePathCost} from './snow-rules.ts';
import {plantPathCosts441} from './decorative-plants-441.ts';
import {groundFire} from './fire-rules.ts';
import {structureById} from './structure-navigation.ts';
import {STRUCTURE_DEFINITIONS} from './definitions.ts';
import type {Cell,Structure,World} from './types.ts';

/** Schema 635: the end of Core's breaching raids. The breach path crosses
 * natural rock and reads the path grid (terrain, things, snow, fire) and the
 * fogged dangerous rooms (BreachingGrid.CustomTuning); a breacher attacks a
 * natural rock wall on its path as any building (BreachingUtility
 * .ShouldBreachBuilding: a mineable is always worth it); a breaching machine
 * harmed within 600 ticks fights first (ThinkNode_HarmedRecently). */
export const RAID_BREACH_SCHEMA_635=635;
export const raidBreach635=(version:unknown):boolean=>Number(version)>=RAID_BREACH_SCHEMA_635;
const F=Math.fround;

/* ---- Natural rock as a breaching target ---- */

/** A natural rock wall (a Mineable building of Core) aimed at by a breacher.
 * Elsewhere keeps natural rock as terrain: its target id is the negative
 * -(cell index + 1), which never names a structure. */
export interface RockBreach635 {readonly rock635:true;readonly id:number;readonly index:number;readonly x:number;readonly z:number}
export type BreachThing635=Structure|RockBreach635;
export const isRock635=(t:BreachThing635):t is RockBreach635=>'rock635' in t;
export const rockBreachId635=(index:number):number=>-(index+1);
export const rockBreachIndex635=(id:number):number=>-id-1;
export function rockBreach635(w:Pick<World,'width'|'height'|'tiles'>,index:number):RockBreach635|undefined {
 if(!Number.isSafeInteger(index)||index<0||index>=w.width*w.height||w.tiles[index]?.terrain!=='rock')return undefined;
 return {rock635:true,id:rockBreachId635(index),index,x:index%w.width,z:Math.floor(index/w.width)};
}
/** The building or the natural rock a breaching id names, if it still stands. */
export function breachThingById635(w:World,id:number|null|undefined):BreachThing635|undefined {
 if(typeof id!=='number')return undefined;
 return id<0?rockBreach635(w,rockBreachIndex635(id)):structureById(w,id);
}
export const breachThingCells635=(t:BreachThing635):readonly Cell[]=>isRock635(t)?[{x:t.x,z:t.z}]:footprintCells(t);
/** The hit points left in a natural rock cell. */
export const rockHitPoints635=(w:Pick<World,'tiles'>,index:number):number=>{const tile=w.tiles[index]!;return Math.max(0,rockMaxHP(tile)-(tile.miningDamage??0));};

/* ---- BreachingGrid.CreateBreachPath: the cell costs ---- */

/** CustomTuning.SetupOffsetGrid: tweakNaturalWallExtraCost (20) for a
 * destroyable edifice that is not artificial. */
export const NATURAL_WALL_EXTRA_635=20;
/** BreachingGrid.DangerousRoomPathCost. */
export const DANGEROUS_ROOM_COST_635=600;
/** The cost of crossing one natural rock cell on the breach path:
 * PathGridJob.CostForCell for a destroyable building (costBlockedWallBase 20
 * plus RoundToInt(hit points x 0.015)), then the custom offsets (the same
 * again, cast to ushort, and the natural wall extra 20). */
export function naturalRockPathCost635(hitPoints:number):number {
 const perHp=F(hitPoints*F(.015)),f=Math.floor(perHp),d=perHp-f,rounded=d>.5||d===.5&&f%2!==0?f+1:f;
 return 20+rounded+Math.trunc(F(20+perHp))+NATURAL_WALL_EXTRA_635;
}
/** PathGrid.CalculatedCostAt(perceivedStatic) of a walkable cell, as Core's
 * pathGridDirect: the largest of the terrain's path cost, the path costs of
 * the things on it (buildings, chunks, material piles, plants) and the snow
 * add-on, plus 1000 for a fire on the cell and 150 for each fire next to it.
 * Captured once per breach path. */
export function breachDirectCosts635(w:World):(index:number)=>number {
 const things=new Map<number,number>(),fires=new Map<number,number>();
 const raise=(i:number,v:number)=>{if(v>(things.get(i)??0))things.set(i,v);};
 for(const s of w.structures){const travel=FURNITURE_TRAVEL[s.kind];if(!travel||STRUCTURE_DEFINITIONS[s.kind]?.blocksMovement)continue;const cost=Math.round(travel.delay*10);if(cost>0)for(const c of footprintCells(s))if(c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height)raise(c.z*w.width+c.x,cost);}
 for(const p of w.piles){
  if(p.owner.type!=='ground')continue;const i=p.owner.z*w.width+p.owner.x;
  if(p.kind==='chunk')raise(i,42);
  else if(p.kind==='steel'||p.kind==='blocks'||p.kind==='component'||p.kind==='gold'||p.kind==='plasteel'||p.kind==='advanced-component')raise(i,14);
 }
 for(const [i,v] of plantPathCosts441(w))raise(i,Math.min(v,14));
 for(const f of w.fires?.items??[]){
  if(!groundFire(f))continue;
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const x=f.x+dx,z=f.z+dz;if(x<0||z<0||x>=w.width||z>=w.height)continue;const i=z*w.width+x;fires.set(i,(fires.get(i)??0)+(dx||dz?150:1000));}
 }
 return i=>{
  const tile=w.tiles[i]!;
  let cost=Math.max(Math.round(terrainTravelDelay(w,i)*10),things.get(i)??0,w.snow?snowCorePathCost(tile.snowDepth??0):0);
  cost+=fires.get(i)??0;
  return cost;
 };
}
/** BreachingGrid.DangerousRoomCost: a fogged room containing, or touching, a
 * dormant pawn (a sleeping ancient or crashed-ship machine), an insect hive or
 * an ancient cryptosleep casket costs 600 on its cells and its border cells
 * (tweakAvoidDangerousRooms). Undefined when no cell is fogged. */
export function dangerousRoomCosts635(w:World):Uint16Array|undefined {
 const size=w.width*w.height;
 let fog=false;for(let i=0;i<size;i++)if(w.tiles[i]?.fogged){fog=true;break;}
 if(!fog)return undefined;
 const dangers:Cell[]=[];
 for(const s of w.structures)if(s.kind==='insect-hive'||s.kind==='ancient-cryptosleep-casket')dangers.push(...footprintCells(s));
 for(const m of w.mechanoids??[])if(m.state!=='dead'&&!m.health?.death&&sleepingTempleMech256(m))dangers.push({x:Math.round(m.x),z:Math.round(m.z)});
 if(!dangers.length)return undefined;
 const topology=new RoomTopologyCache().read(w),rooms=new Set<number>();
 for(const c of dangers)for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
  const x=c.x+dx,z=c.z+dz;if(x<0||z<0||x>=w.width||z>=w.height)continue;
  const label=topology.labelAt(z*w.width+x)??0;
  // Room.Fogged reads the first region's cell; a room's id is its first cell + 1.
  if(label>0&&w.tiles[label-1]?.fogged)rooms.add(label);
 }
 if(!rooms.size)return undefined;
 const costs=new Uint16Array(size);
 for(let i=0;i<size;i++){
  const label=topology.labelAt(i)??0;if(label<=0||!rooms.has(label))continue;
  costs[i]=DANGEROUS_ROOM_COST_635;
  const x=i%w.width,z=Math.floor(i/w.width);
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const nx=x+dx,nz=z+dz;if(nx<0||nz<0||nx>=w.width||nz>=w.height)continue;const j=nz*w.width+nx;if(topology.labelAt(j)!==label)costs[j]=DANGEROUS_ROOM_COST_635;}
 }
 return costs;
}

/* ---- ThinkNode_HarmedRecently of a breaching machine ---- */

/** Duties_Misc Breaching: ThinkNode_HarmedRecently thresholdTicks 600, then
 * JobGiver_AIFightEnemies with targetAcquireRadius 65. */
export const HARMED_RECENTLY_CORE_635=600,HARMED_FIGHT_RADIUS_635=65;
/** One machine's Pawn_MindState.lastHarmTick, kept by the breach Lord of a
 * mechanoid raid (the only duty of a machine that reads it). */
export interface MechHarm635 {id:number;core:number}
export function noteMechHarm635(harmed:MechHarm635[],id:number,core:number):MechHarm635[] {
 const next=harmed.filter(h=>h.id!==id);next.push({id,core});next.sort((a,b)=>a.id-b.id);return next;
}
export const mechHarmedRecently635=(harmed:readonly MechHarm635[]|undefined,id:number,core:number):boolean=>{
 const h=harmed?.find(x=>x.id===id);return !!h&&core<h.core+HARMED_RECENTLY_CORE_635;
};

/* ---- GenLeaving.DoLeavingsFor: the detritus cell ---- */

/** CellFinder.TryFindRandomCellNear(root, map, 1, Standable): twenty random
 * cells of the 3 x 3 square (x then z, Rand.RangeInclusive; Core clamps the
 * high bound to the map size itself), then every cell of the shuffled rows
 * and columns, then the root. */
export function randomCellNear635(w:Pick<World,'width'|'height'>,root:Cell,valid:(c:Cell)=>boolean,draw:()=>number):Cell {
 let x0=root.x-1,x1=root.x+1,z0=root.z-1,z1=root.z+1;
 if(x0<0)x0=0;if(z0<0)z0=0;if(x1>w.width)x1=w.width;if(z1>w.height)z1=w.height;
 const range=(lo:number,hi:number)=>hi<=lo?lo:lo+Math.min(hi-lo,Math.floor(draw()*(hi-lo+1)));
 const ok=(c:Cell)=>c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height&&valid(c);
 for(let k=0;k<20;k++){const c={x:range(x0,x1),z:range(z0,z1)};if(ok(c))return c;}
 const xs:number[]=[],zs:number[]=[];for(let x=x0;x<=x1;x++)xs.push(x);for(let z=z0;z<=z1;z++)zs.push(z);
 // GenList.Shuffle: from the last element down, swap with Rand.RangeInclusive(0, i).
 const shuffle=(a:number[])=>{for(let i=a.length-1;i>0;i--){const j=range(0,i);const t=a[i]!;a[i]=a[j]!;a[j]=t;}};
 shuffle(xs);shuffle(zs);
 for(const x of xs)for(const z of zs)if(ok({x,z}))return {x,z};
 return {x:root.x,z:root.z};
}
