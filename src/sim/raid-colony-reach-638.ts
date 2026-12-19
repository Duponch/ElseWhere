import {isColonist} from './affiliation.ts';
import {footprintCells} from './definitions.ts';
import {blockedCells} from './pathfinding.ts';
import {regionComponents,regionMapFor} from './regions.ts';
import type {World} from './types.ts';

/* Schema 638 (a behaviour, for every game): Core 1.6 Reachability.
 * CanReachColony(c), read for every cell at once. A walkable cell is
 * connected to the colony when
 *  - a pawn of the player's faction can reach it (SpawnedPawnsInFaction, each
 *    pawn's CanReach), or
 *  - it can touch a building of the colony (listerBuildings.allBuildingsColonist,
 *    PathEndMode.Touch, TraverseMode.PassDoors), or
 *  - it can reach the largest district that touches the map edge
 *    (CanReachBiggestMapEdgeDistrict: the most regions, PassDoors).
 * Reachability is the region graph of regions.ts (RegionMaker's 12 x 12
 * blocks, a door a region of its own): PassDoors opens every door, a
 * district is a component with the doors cut. Natural rock and walls are
 * never crossed here: a colony dug into the mountain with no way out is
 * still "reachable" from the outer edge through the last clause, which is
 * why Core's raids keep coming to it and then dig or breach their way in. */

/** Whether a structure is the colony's (Building.Faction == OfPlayer): the
 * player's buildings carry no faction in Elsewhere (raid-trash-581.ts). */
const colonyBuilding638=(w:World,factionId:number|null|undefined):boolean=>factionId===undefined||factionId!==null&&factionId===w.worldFactions?.playerFactionId;

/** CanReachColony for every cell, or null with no standing colonist (no raid
 * is planned then, as before). Computed once per arrival decision from the
 * cached regions, never per tick. */
export function colonyReach638(world:World):Uint8Array|null {
 if(!world.pawns.some(p=>isColonist(p)&&p.state!=='dead'&&p.state!=='downed'))return null;
 const width=world.width,height=world.height,size=width*height,grid=blockedCells(world),regions=regionMapFor(world,grid),regionOf=regions.regionOf;
 const through=regionComponents(regions,()=>true);
 let count=0;for(let r=0;r<through.length;r++)if(through[r]!+1>count)count=through[r]!+1;
 const colony=new Uint8Array(count);
 const mark=(i:number)=>{const r=regionOf[i]!;if(r>=0&&through[r]!>=0)colony[through[r]!]=1;};
 // The colony's pawns (a downed colonist still stands for its cell's region).
 for(const p of world.pawns)if(isColonist(p)&&p.state!=='dead'){const x=Math.round(p.x),z=Math.round(p.z);if(x>=0&&z>=0&&x<width&&z<height)mark(z*width+x);}
 // PathEndMode.Touch: inside the building, or any of the eight cells around
 // one of its cells; a corner is untouchable when both cells beside it block.
 const blocked=(x:number,z:number)=>x<0||z<0||x>=width||z>=height||grid[z*width+x]===1;
 for(const s of world.structures){
  if(!colonyBuilding638(world,s.factionId))continue;
  for(const c of footprintCells(s))for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
   const x=c.x+dx,z=c.z+dz;if(x<0||z<0||x>=width||z>=height)continue;
   if(dx&&dz&&blocked(c.x+dx,c.z)&&blocked(c.x,c.z+dz))continue;
   mark(z*width+x);
  }
 }
 // CanReachBiggestMapEdgeDistrict: districts are the components with the
 // doors cut; the first of the largest (by regions) that touches the edge.
 const districts=regionComponents(regions,()=>false);
 let districtCount=0;for(let r=0;r<districts.length;r++)if(districts[r]!+1>districtCount)districtCount=districts[r]!+1;
 const regionsIn=new Int32Array(districtCount),edge=new Uint8Array(districtCount);
 for(let r=0;r<districts.length;r++)if(districts[r]!>=0)regionsIn[districts[r]!]++;
 const touch=(i:number)=>{const r=regionOf[i]!;if(r>=0&&districts[r]!>=0)edge[districts[r]!]=1;};
 for(let x=0;x<width;x++){touch(x);touch((height-1)*width+x);}
 for(let z=1;z<height-1;z++){touch(z*width);touch(z*width+width-1);}
 let biggest=-1;for(let d=0;d<districtCount;d++)if(edge[d]&&(biggest<0||regionsIn[d]!>regionsIn[biggest]!))biggest=d;
 if(biggest>=0)for(let r=0;r<districts.length;r++)if(districts[r]===biggest){if(through[r]!>=0)colony[through[r]!]=1;break;}
 const reach=new Uint8Array(size);
 for(let i=0;i<size;i++){const r=regionOf[i]!;if(r>=0&&through[r]!>=0&&colony[through[r]!]&&(grid[i]===0||regions.doorCell[r]===i))reach[i]=1;}
 return reach;
}
