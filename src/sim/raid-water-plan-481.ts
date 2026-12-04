import {footprintCells} from './definitions.ts';
import {isPassageDoor} from './door-rules.ts';
import {blockedCells} from './pathfinding.ts';
import {isWetTerrain} from './shallow-water.ts';
import {mechanoidDefinition,type MechanoidKind} from './mechanoid-definition.ts';
import {hashCombineInt,roundToInt,VerseRand} from './verse-rand.ts';
import type {Cell,World} from './types.ts';

/** Decision-local Core 1.6.4871 water-arrival planning. No actor or map is
 * retained or mutated. The supplied random stream owns its consumed draws. */
export interface WaterRandom481 {range(minInclusive:number,maxExclusive:number):number}
export interface WaterSpawnCenter481 {center:Cell;waterCells:Cell[]}
export const WATER_SPAWN_DELAY_CORE_481=40;
const DIRECTIONS=Object.freeze([[0,-1],[-1,0],[0,1],[1,0]] as const);
const inBounds=(w:World,c:Cell)=>Number.isInteger(c.x)&&Number.isInteger(c.z)&&c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height;
const at=(w:World,i:number):Cell=>({x:i%w.width,z:Math.floor(i/w.width)});
const riverOrOcean=(terrain:unknown)=>typeof terrain==='string'&&(terrain.startsWith('river-')||terrain.startsWith('ocean-'));
const waterSurface=(tile:World['tiles'][number]):boolean=>!tile.bridge&&!tile.floor&&isWetTerrain(tile.terrain);

/** Local geographic provenance represents the supported surface maps. A
 * player-made pond alone does not create river/coast eligibility. */
export function canUseWaterArrival481(w:World):boolean {
 return w.site?.revision===3&&(w.site.river!=='none'||w.site.coastAngle!==null);
}

/** Core Map.HashOffsetTicks uses the TWO-argument integer combine, not the
 * four-argument overload's string-style multiplier. Both additions wrap. */
export const mapHashOffset481=(mapUniqueId:number):number=>hashCombineInt(mapUniqueId,169495093);
export function mapHashInterval481(core:number,mapUniqueId:number,interval:number,offset=0):boolean {
 return Number.isInteger(interval)&&interval>0&&(((core+mapHashOffset481(mapUniqueId))|0)+offset|0)%interval===0;
}
/** First congruent Core tick at or after `fromCore`, including signed int
 * rollover. No per-tick search is needed even for a long spawn interval. */
export function nextMapHashTick481(fromCore:number,mapUniqueId:number,interval:number,offset=0):number {
 if(!Number.isSafeInteger(fromCore)||fromCore<0||!Number.isInteger(interval)||interval<1||interval>2147483647||!Number.isInteger(offset))throw Error('Invalid water spawn clock');
 let tick=fromCore;
 for(let attempt=0;attempt<3;attempt++){
  const signed=(tick+mapHashOffset481(mapUniqueId)+offset)|0;
  const delta=(interval-signed%interval)%interval;
  const untilWrap=2147483647-signed;
  if(delta<=untilWrap)return tick+delta;
  tick+=untilWrap+1;
 }
 throw Error('Water spawn congruence exceeds signed clock range');
}

/** Mono desktop64 string hash (UTF-16), distinct from StableStringHash.
 * Source: Unity-Technologies/mono, unity-2022.3-mbe, system/string.cs.
 * Embedded NUL terminates each pair exactly as the managed implementation. */
export function monoThingIdHash481(thingId:string):number {
 let first=5381,second=5381;
 for(let i=0;i<thingId.length;i+=2){
  const a=thingId.charCodeAt(i);if(!a)break;first=((first<<5)+first)^a;
  const b=thingId.charCodeAt(i+1);if(!b)break;second=((second<<5)+second)^b;
 }
 return (first+Math.imul(second,1566083941))|0;
}
/** FloatRange(2,4).RandomInRangeSeeded and SecondsToTicks. This private
 * seeded draw does not advance the producer's gameplay stream. The returned
 * counter starts ticking only when the original pawn is actually spawned. */
export function waterStunCore481(thingId:string):number {
 const seconds=new VerseRand(monoThingIdHash481(thingId)).rangeFloat(2,4);
 return roundToInt(Math.fround(seconds*60));
}
export function waterSpawnIntervals481(total:number):{smallIntervalCore:number;largeIntervalCore:number} {
 if(!Number.isSafeInteger(total)||total<1)throw Error('Invalid water spawn population');
 const seconds=Math.fround(8/total);
 return {smallIntervalCore:roundToInt(Math.fround(seconds*60)),largeIntervalCore:roundToInt(Math.fround(Math.fround(seconds*Math.fround(2.7))*60))};
}

/** Cardinal connected components of the physical grid. Doors are traversable
 * even when closed/forbidden (PassDoors); no actor occupancy or standability
 * restriction is added to Core Walkable. Built walls remain solid. */
function captureColonyReach(w:World):(cell:Cell)=>boolean {
 const grid=blockedCells(w,true),size=w.width*w.height,doors=new Uint8Array(size);
 for(const s of w.structures)if(isPassageDoor(s.kind))for(const c of footprintCells(s))doors[c.z*w.width+c.x]=1;
 const labels=new Int32Array(size),queue=new Int32Array(size);let serial=0;
 const visit=(root:number,id:number,excludeDoors=false,limitBlock=false):number=>{
  let head=0,tail=1;queue[0]=root;labels[root]=id;const rx=root%w.width,rz=Math.floor(root/w.width),bx=Math.floor(rx/12),bz=Math.floor(rz/12);
  while(head<tail){const i=queue[head++]!,x=i%w.width,z=Math.floor(i/w.width);
   for(const [dx,dz] of DIRECTIONS){const nx=x+dx,nz=z+dz,n=nz*w.width+nx;
    if(nx<0||nz<0||nx>=w.width||nz>=w.height||labels[n]||grid[n]||excludeDoors&&doors[n]||limitBlock&&(Math.floor(nx/12)!==bx||Math.floor(nz/12)!==bz))continue;
    labels[n]=id;queue[tail++]=n;
   }
  }return tail;
 };
 for(let i=0;i<size;i++)if(!grid[i]&&!labels[i])visit(i,++serial);
 const components=labels.slice(),reached=new Set<number>(),parent=w.worldFactions?.playerFactionId;
 const add=(c:Cell)=>{if(inBounds(w,c)){const id=components[c.z*w.width+c.x]!;if(id)reached.add(id);}};
 for(const p of w.pawns){const faction=p.worldAffiliation259?.factionId??((p.faction??'colony')==='colony'?parent:undefined);if(p.state!=='dead'&&(parent===undefined?(p.faction??'colony')==='colony':faction===parent))add(p);}
 for(const m of w.mechanoids??[])if(m.state!=='dead'&&parent!==undefined&&m.worldFaction259?.factionId===parent)add(m);
 for(const a of w.wildlife?.animals??[])if(a.state!=='dead'&&a.domestic)add(a);
 for(const s of w.structures){const faction=s.factionId===undefined?parent:s.factionId;if(parent===undefined?Object.hasOwn(s,'factionId'):faction!==parent)continue;
  for(const c of footprintCells(s)){add(c);for(const [dx,dz] of DIRECTIONS)add({x:c.x+dx,z:c.z+dz});}
 }
 // Districts do not merge through doorway regions. Rank edge districts by
 // count of their 12x12 region pieces, rather than area or number of exits.
 // Equal-size districts use map-cell order, the local derived-region order.
 labels.fill(0);serial=0;let bestRegions=0,bestRoot=-1;
 const districts:number[][]=[];
 for(let i=0;i<size;i++)if(!grid[i]&&!doors[i]&&!labels[i]){const n=visit(i,++serial,true);districts.push(Array.from(queue.subarray(0,n)));}
 const districtLabels=labels.slice();labels.fill(0);
 const regionCounts=new Int32Array(serial+1);
 for(let i=0;i<size;i++)if(!grid[i]&&!doors[i]&&!labels[i]){visit(i,1,true,true);regionCounts[districtLabels[i]!]!++;}
 for(const cells of districts){if(!cells.some(i=>i%w.width===0||i%w.width===w.width-1||i<w.width||i>=size-w.width))continue;
  const count=regionCounts[districtLabels[cells[0]!]!]!;if(count>bestRegions){bestRegions=count;bestRoot=cells[0]!;}
 }
 if(bestRoot>=0)reached.add(components[bestRoot]!);
 return c=>inBounds(w,c)&&!grid[c.z*w.width+c.x]&&reached.has(components[c.z*w.width+c.x]!);
}

/** Full water body within the inclusive 30-cell horizontal radius, in Core
 * flood insertion order. Do not truncate at 51: destinations use this set. */
export function waterBodyCells481(w:World,center:Cell,physicalGrid=blockedCells(w,true)):Cell[] {
 if(!inBounds(w,center))return [];
 const start=center.z*w.width+center.x,seen=new Set<number>(),queue:number[]=[];
 const allowed=(i:number,x:number,z:number)=>!physicalGrid[i]&&waterSurface(w.tiles[i]!)&&(x-center.x)**2+(z-center.z)**2<=900;
 if(!allowed(start,center.x,center.z))return [];
 seen.add(start);queue.push(start);
 for(let head=0;head<queue.length;head++){const i=queue[head]!,x=i%w.width,z=Math.floor(i/w.width);
  for(const [dx,dz] of DIRECTIONS){const nx=x+dx,nz=z+dz,n=nz*w.width+nx;if(nx<0||nz<0||nx>=w.width||nz>=w.height||seen.has(n)||!allowed(n,nx,nz))continue;seen.add(n);queue.push(n);}
 }
 return queue.map(i=>at(w,i));
}
/** 20 attempts at RandomCellWith, each 1000 independent x-then-z draws.
 * Once a valid center exists an undersized body fails immediately. */
export function resolveWaterSpawnCenter481(w:World,random:WaterRandom481):WaterSpawnCenter481|null {
 if(!canUseWaterArrival481(w))return null;
 const grid=blockedCells(w,true);let reach:ReturnType<typeof captureColonyReach>|undefined;
 for(let attempt=0;attempt<20;attempt++){
  let center:Cell|undefined;
  for(let trial=0;trial<1000;trial++){const c={x:random.range(0,w.width),z:random.range(0,w.height)},i=c.z*w.width+c.x;
   if(!riverOrOcean(w.tiles[i]!.terrain)||!waterSurface(w.tiles[i]!)||grid[i])continue;
   reach??=captureColonyReach(w);if(reach(c)){center=c;break;}
  }
  if(center){const waterCells=waterBodyCells481(w,center,grid);return waterCells.length>50?{center,waterCells}:null;}
 }
 return null;
}

export interface WaterSpawn481<T> {actor:T;cell:Cell;stunCore:number}
export interface WaterSpawnPartition481<T> {
 small:WaterSpawn481<T>[];large:WaterSpawn481<T>[];smallIntervalCore:number;largeIntervalCore:number;
}
/** Destination draws occur in original pawn order, before partitioning. The
 * slot array emulates HashSet enumeration after removals (holes retained),
 * rather than swapping in the last element and changing later draws. */
export function partitionWaterSpawns481<T extends {id:number;mechKind:MechanoidKind}>(actors:readonly T[],waterCells:readonly Cell[],random:WaterRandom481,thingId:(actor:T)=>string):WaterSpawnPartition481<T>|null {
 if(!actors.length||waterCells.length<actors.length||new Set(actors.map(a=>a.id)).size!==actors.length||new Set(waterCells.map(c=>`${c.x},${c.z}`)).size!==waterCells.length)return null;
 const remaining=new Uint8Array(waterCells.length);remaining.fill(1);let count=waterCells.length;
 const result:WaterSpawnPartition481<T>={small:[],large:[],...waterSpawnIntervals481(actors.length)};
 for(const actor of actors){let rank=random.range(0,count),index=0;
  for(;index<remaining.length;index++)if(remaining[index]&&rank--===0)break;
  remaining[index]=0;count--;
  const entry={actor,cell:{...waterCells[index]!},stunCore:waterStunCore481(thingId(actor))};
  (mechanoidDefinition(actor.mechKind).bodySize>1.5?result.large:result.small).push(entry);
 }
 return result;
}
