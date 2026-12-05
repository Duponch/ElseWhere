import {hiveDoorFreePassage256} from './cave-hive-closewalk-256.ts';
import {footprintCells} from './definitions.ts';
import {isPassageDoor} from './door-rules.ts';
import {captureStandability} from './furniture-travel.ts';
import type {ActualGenerationRegion256} from './geographic-generation-reachability-256.ts';
import {healthRandom} from './health.ts';
import {validAwakeLayDown541} from './lay-down-541.ts';
import {terrainIsWater256} from './natural-terrain-runtime-256.ts';
import {blockedCells,hasReachableCell,routeToCell,type Reachability} from './pathfinding.ts';
import {prisonerAllowedCell} from './prison-space.ts';
import {START_STRUCTURE_PHYSICS_256} from './player-start-physics-256.ts';
import {tryRandomClosewalkCellNear256} from './random-closewalk-256.ts';
import {buildRegionMap,regionMapFor,type RegionMap} from './regions.ts';
import type {RoomTopology} from './room-topology.ts';
import {serviceCell} from './service-reservations.ts';
import {captureStructureNavigation,filteredStructures} from './structure-navigation.ts';
import type {Cell,Pawn,World} from './types.ts';

export const GROUND_REST_SCHEMA_539=539;

export const hasGroundRestClaim539=(need:unknown):boolean=>!!need&&typeof need==='object'&&'groundReserved539' in need;

/** Voluntary LayDown reserves its cell. Forced collapse and historical jobs
 * keep their existing unreserved owner. */
export function validGroundRestClaim539(need:unknown,version:number):boolean {
 if(!hasGroundRestClaim539(need))return true;
 const marker=Object.getOwnPropertyDescriptor(need,'groundReserved539'),task=need as Record<string,unknown>;
 return version>=GROUND_REST_SCHEMA_539&&!!marker?.enumerable&&Object.hasOwn(marker,'value')&&marker.value===true
  &&task.kind==='sleep'&&task.bedId===null&&task.medical===undefined;
}

export function validPublishedGroundRest539(w:World,claimants:readonly Pawn[]):boolean {
 const counts=new Map<number,number>();
 for(const p of w.pawns){
  const spot=serviceCell(p,w);
  if(spot){const index=spot.z*w.width+spot.x;counts.set(index,(counts.get(index)??0)+1);}
 }
 const stand=captureStandability(w);
 for(const p of claimants){
  const task=p.need;
  if(task?.kind!=='sleep'||!task.groundReserved539||!task.target||!stand(task.target))return false;
  if(counts.get(task.target.z*w.width+task.target.x)!==1)return false;
  if(task.phase==='sleep'){
   if(p.state!=='sleeping'&&p.state!=='downed'&&!validAwakeLayDown541(p,w.schemaVersion,w.tick)||p.x!==task.target.x||p.z!==task.target.z||p.path.length)return false;
  }else if(task.phase!=='travel'||p.state!=='moving')return false;
 }
 return true;
}

const regionCells=new WeakMap<RegionMap,readonly ActualGenerationRegion256[]>();
function closewalkRegions(map:RegionMap,fences:ReadonlySet<number>):readonly ActualGenerationRegion256[] {
 const known=regionCells.get(map);if(known)return known;
 const cells:number[][]=Array.from({length:map.count},()=>[]);
 for(let cell=0;cell<map.regionOf.length;cell++){const region=map.regionOf[cell]!;if(region>=0)cells[region]!.push(cell);}
 const regions=cells.map((owned,id):ActualGenerationRegion256=>{
  let minX=map.width,maxX=-1,minZ=map.height,maxZ=-1;
  for(const cell of owned){
   const x=cell%map.width,z=Math.floor(cell/map.width);
   minX=Math.min(minX,x);maxX=Math.max(maxX,x);minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);
  }
  const portal=map.doorCell[id]!;
  return {id,type:portal<0?'normal':fences.has(portal)?'fence':'portal',cells:owned,cellCount:owned.length,
   bounds:{minX,maxX,minZ,maxZ},links:Array.from(map.links.subarray(map.linkStart[id],map.linkStart[id+1]))};
 });
 regionCells.set(map,regions);return regions;
}

/** The fallback alone builds the live closewalk reader. It samples the same
 * region weights, attempts, and shuffled exhaustion as the Core generator. */
export function chooseGroundRest539(w:World,p:Pawn,reach:Reachability,reserved:ReadonlySet<number>,allows:(cell:Cell)=>boolean,topology?:RoomTopology):{target:Cell;path:Cell[]}|undefined {
 const {width,height}=w,root=p.z*width+p.x,cellAt=(i:number):Cell=>({x:i%width,z:Math.floor(i/width)});
 const geometry=captureStructureNavigation(w),stand=captureStandability(w,geometry);
 const eligible=(i:number,c:Cell)=>{
  const tile=w.tiles[i];
  return !!tile&&(!terrainIsWater256(tile.terrain)&&tile.terrain!=='mud'||!!tile.floor||!!tile.bridge)
   &&stand(c)&&!reserved.has(i)&&allows(c)&&prisonerAllowedCell(w,p,c,topology)
   &&!geometry.at(c).some(s=>s.kind==='fence'||isPassageDoor(s.kind))&&hasReachableCell(reach,i);
 };
 if(eligible(root,p))return {target:{x:p.x,z:p.z},path:[]};

 const grid=blockedCells(w,true,geometry),doors=new Map<number,World['structures'][number]>(),fences=new Set<number>();
 const physical=filteredStructures(w,'passage-doors',s=>isPassageDoor(s.kind));
 for(const s of physical)for(const c of footprintCells(s))doors.set(c.z*width+c.x,s);
 for(const s of filteredStructures(w,'ground-rest-fences-539',s=>s.kind==='fence'))for(const c of footprintCells(s))fences.add(c.z*width+c.x);
 const map=fences.size||doors.size!==physical.length?buildRegionMap(width,height,grid,[...doors.keys(),...fences]):regionMapFor(w,grid);
 const regions=closewalkRegions(map,fences),passable=new Map<number,boolean>();
 const doorOpen=(cell:number)=>{
  const known=passable.get(cell);if(known!==undefined)return known;
  const door=doors.get(cell),open=!!door&&hiveDoorFreePassage256(w,door);passable.set(cell,open);return open;
 };
 const capture={width,height,physical:{standable:(cell:number)=>!doors.has(cell)&&!fences.has(cell)&&stand(cellAt(cell))},regions,
  regionAt:(cell:number)=>regions[map.regionOf[cell]!],adjustNonStandableRoot(cell:number){
   const origin=cellAt(cell),thing=geometry.at(origin).find(s=>START_STRUCTURE_PHYSICS_256[s.kind].passability!==0);
   const bounds=thing?footprintCells(thing):[origin],minX=Math.min(...bounds.map(c=>c.x))-1,maxX=Math.max(...bounds.map(c=>c.x))+1,
    minZ=Math.min(...bounds.map(c=>c.z))-1,maxZ=Math.max(...bounds.map(c=>c.z))+1;
   const neighbour=(x:number,z:number)=>{
    const index=z*width+x;
    return stand({x,z})&&!doors.has(index)&&!fences.has(index)?index:null;
   };
   for(let x=minX;x<=maxX;x++){const next=neighbour(x,minZ);if(next!==null)return next;}
   for(let z=minZ+1;z<=maxZ;z++){const next=neighbour(maxX,z);if(next!==null)return next;}
   for(let x=maxX-1;x>=minX;x--){const next=neighbour(x,maxZ);if(next!==null)return next;}
   for(let z=maxZ-1;z>minZ;z--){const next=neighbour(minX,z);if(next!==null)return next;}
   return cell;
  }};
 const random={
  value:()=>Math.fround(healthRandom(w)),
  integer(min:number,max:number){if(max<=min)return min;healthRandom(w);return min+Math.abs((w.rng|0)%(max-min));},
  float(min:number,max:number){return max<=min?min:Math.fround(min+Math.fround(this.value()*Math.fround(max-min)));},
 };
 const valid=(cell:number)=>eligible(cell,cellAt(cell));
 const closewalk=(radius:number,fenceBlocked:boolean)=>tryRandomClosewalkCellNear256(capture,root,radius,random,valid,
  r=>r.type==='normal'||r.type==='fence'&&!fenceBlocked||r.type==='portal'&&doorOpen(r.cells[0]!));
 const picked=closewalk(4,true)??closewalk(12,true)??closewalk(4,false)??closewalk(4,true);
 if(picked===null)return;
 const target=cellAt(picked),path=routeToCell(w,target,reach);
 if(path)return {target,path};
}
