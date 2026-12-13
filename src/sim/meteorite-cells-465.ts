import {captureActualLocalDistricts256} from './actual-local-districts-256.ts';
import {terrainSupportsAffordance256} from './natural-terrain-runtime-256.ts';
import {NATURAL_TERRAIN_DEFINITIONS_256} from './local-terrain-definitions-256.ts';
import {foggedCell256} from './exploration-state-256.ts';
import {roofKindAt} from './roof-rules.ts';
import {footprintCells} from './definitions.ts';
import {isColonist} from './affiliation.ts';
import {meteoriteFootprint465,type MeteoriteWorld465} from './meteorite-state-465.ts';
import type {World,Cell} from './types.ts';

/** A rare incident capture only; never retained across terrain/actor writes. */
export function captureMeteoriteCells465(w:MeteoriteWorld465){
 const physical=captureActualLocalDistricts256(w),occupied=new Set<number>(),items=new Set<number>(),skyfallers=new Set<number>();
 for(const s of w.structures)for(const p of footprintCells(s))occupied.add(p.z*w.width+p.x);
 for(const j of w.jobs)if(j.construction==='frame')for(const p of footprintCells(j))occupied.add(p.z*w.width+p.x);
 for(const p of [...w.piles,...w.packed])if(p.owner.type==='ground')items.add(p.owner.z*w.width+p.owner.x);
 for(const p of w.meteorites465?.incoming??[])for(const c of meteoriteFootprint465(p.cell,p.reflected))skyfallers.add(c.z*w.width+c.x);
 for(const p of w.crashedShipIncoming462??[])for(let z=p.cell.z-1;z<=p.cell.z+1;z++)for(let x=p.cell.x-2;x<=p.cell.x+3;x++)skyfallers.add(z*w.width+x);
 if(w.startingArrival&&w.startingArrival.phase!=='opened')for(const p of w.startingArrival.pods)skyfallers.add(p.cell.z*w.width+p.cell.x);
 // A ship chunk in flight (ship-chunk-drop.ts) occupies its 2x2 rectangle.
 for(const p of w.shipChunkDrop?.incoming??[])for(let z=p.cell.z;z<=p.cell.z+1;z++)for(let x=p.cell.x;x<=p.cell.x+1;x++)skyfallers.add(z*w.width+x);
 const colonists=w.pawns.filter(p=>isColonist(p)&&p.state!=='dead'&&p.body?.pileId===undefined&&p.body?.lostAt===undefined);
 const admissible=(cell:Cell):boolean=>{
  if(cell.x<10||cell.z<10||cell.x>=w.width-10||cell.z>=w.height-10)return false;
  for(const p of meteoriteFootprint465(cell)){
   const i=p.z*w.width+p.x,tile=w.tiles[i];
   if(!tile||!physical.standable(i)||foggedCell256(w,i)||roofKindAt(w,i)==='natural-thick'||!terrainSupportsAffordance256(tile,'Light',w)||occupied.has(i)||items.has(i)||skyfallers.has(i))return false;
  }
  // SkyfallerUtility expands the occupied rectangle by fourteen cells.
  if(colonists.some(p=>p.x>=cell.x-14&&p.x<=cell.x+15&&p.z>=cell.z-14&&p.z<=cell.z+15))return false;
  let count=0;for(let z=cell.z-3;z<=cell.z+3;z++)for(let x=cell.x-3;x<=cell.x+3;x++)if(x>=0&&z>=0&&x<w.width&&z<w.height&&physical.standable(z*w.width+x))count++;
  return count>=20;
 };
 return {physical,admissible};
}
/** CellFinderLoose: at most one thousand independent X/Z pairs, no full-map
 * filtered list whose random consumption differs with a crowded map. */
export function findMeteoriteCell465(w:MeteoriteWorld465,draw:()=>number,capture=captureMeteoriteCells465(w)):Cell|undefined {
 if(w.width<=20||w.height<=20)return;
 for(let attempt=0;attempt<1000;attempt++){
  const c={x:10+Math.floor(draw()*(w.width-20)),z:10+Math.floor(draw()*(w.height-20))};
  if(capture.admissible(c))return c;
 }
}
/** Native MineableOwner256 needs a real retained natural substrate. */
export function meteoriteSubstrate465(w:World,index:number):boolean {const tile=w.tiles[index];return !!tile&&Object.hasOwn(NATURAL_TERRAIN_DEFINITIONS_256,tile.terrain);}
