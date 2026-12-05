import {caveRadialPattern256} from './local-cave-radial-256.ts';
import {blockedCells,routeToCell} from './pathfinding.ts';
import {prisonPlanningReach538} from './prison-break-lord-538.ts';
import {regionMapFor,regionTraversal} from './regions.ts';
import type {RoomSpace,RoomTopology} from './room-topology.ts';
import type {Pawn,World} from './types.ts';

export const PRISON_BREAK_REGIONS_SCHEMA_543=543;

/** Record rooms in radial visit order. The room id carries its first cell in
 * the live topology. PassDoors lets both the region search and the path use
 * closed doors. Doors do not spend one of the eighteen region visits. */
export function prisonBreakRooms543(world:World,topology:RoomTopology,initiator:Pawn,initial:RoomSpace,possible:ReadonlyMap<number,RoomSpace>,random:()=>number){
 const rooms=new Set<RoomSpace>();
 const {count,offsets}=caveRadialPattern256(20);
 for(let i=0;i<count;i++){
  const [x,z]=offsets[i]!;
  const found=topology.at(initiator.x+x,initiator.z+z);
  if(found?.kind==='space'&&possible.has(found.id))rooms.add(found);
 }
 const selected=[...rooms].filter(room=>room===initial||random()<.5);
 let regionMap:ReturnType<typeof regionMapFor>|undefined;
 let reach:ReturnType<typeof prisonPlanningReach538>|undefined;
 const traversal=new Map<number,ReturnType<typeof regionTraversal>>();
 const node=(room:RoomSpace)=>({x:(room.id-1)%world.width,z:Math.floor((room.id-1)/world.width)});
 const close=(from:RoomSpace,to:RoomSpace):boolean=>{
  if(from===to)return true;
  const map=regionMap??=regionMapFor(world,blockedCells(world,true));
  const start=map.regionOf[from.id-1]!,end=map.regionOf[to.id-1]!;
  if(start<0||end<0)return false;
  if(start!==end){
   let visit=traversal.get(start);
   if(!visit){visit=regionTraversal(map,from.id-1,()=>true);traversal.set(start,visit);}
   if(visit.position[end]!<0||visit.countedBefore[end]!>=18)return false;
  }
  const route=routeToCell(world,node(to),(reach??=prisonPlanningReach538(world))(node(from),new Set([to.id-1])));
  return route!==null&&route.length+1<24;
 };
 return {selected,close};
}
