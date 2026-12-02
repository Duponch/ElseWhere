import { clearShotSegment,type ShotGrid } from './combat-space.ts';
import { STRUCTURE_SHOT_FILL } from './combat-content.ts';
import { footprintCells } from './definitions.ts';
import { isRoomDoor } from './door-rules.ts';
import { captureStructureNavigation } from './structure-navigation.ts';
import { verifyTerrainWriteCaches } from './terrain-mutation-journal.ts';
import { terrainJournalReadOwner } from './terrain-read-scope.ts';
import type { Cell,Structure,World } from './types.ts';

const center=(cells:readonly Cell[]):Cell=>({x:cells.reduce((n,c)=>n+c.x,0)/cells.length,z:cells.reduce((n,c)=>n+c.z,0)/cells.length});
function centerDistance(desk:readonly Cell[],analyzer:readonly Cell[]):number {
  const a=center(desk),b=center(analyzer);
  return Math.hypot(a.x-b.x,a.z-b.z);
}
const opaqueStructure=(s:Structure):boolean=>STRUCTURE_SHOT_FILL[s.kind]>.99&&!(isRoomDoor(s.kind)&&s.door?.open);
export function researchFacilityDistance(station:Structure,facility:Structure):number {
  return centerDistance(footprintCells(station),footprintCells(facility));
}
/** Core limits one analyzer definition per desk, while one installation can
 * link to several desks. Range is eight units between occupied true centers;
 * an unobstructed ray between either footprint is also required. */
export function researchFacilityLinked(world:World,station:Structure,facility:Structure):boolean {
  if(station.kind!=='hi-tech-research-bench'||facility.kind!=='multi-analyzer')return false;
  const desk=footprintCells(station),analyzer=footprintCells(facility);
  if(centerDistance(desk,analyzer)>8)return false;
  const {width,height}=world,excluded=new Set([...desk,...analyzer].map(c=>c.z*width+c.x));
  const trace=(blocksSight:(x:number,z:number,index:number)=>boolean):boolean=>{
    const grid:ShotGrid={width,height,coverAt:()=>undefined,blocksSight:(x,z)=>{
      const index=z*width+x;
      return !excluded.has(index)&&(world.tiles[index]?.terrain==='rock'||blocksSight(x,z,index));
    }};
    return desk.some(a=>analyzer.some(b=>clearShotSegment(grid,a,b)));
  };
  const exhaustive=():boolean=>{
    const opaque=new Set<number>();
    for(const s of world.structures)if(opaqueStructure(s))for(const c of footprintCells(s))opaque.add(c.z*width+c.x);
    return trace((_x,_z,index)=>opaque.has(index));
  };
  // The owned map already indexes footprints. Door state still comes from
  // the live occupants of each cell traversed by the original sight line.
  if(!terrainJournalReadOwner())return exhaustive();
  const geometry=captureStructureNavigation(world);
  const linked=trace((x,z)=>geometry.at({x,z}).some(opaqueStructure));
  if(verifyTerrainWriteCaches&&linked!==exhaustive())throw Error('Indexed research facility sight differs from the full structure scan');
  return linked;
}
