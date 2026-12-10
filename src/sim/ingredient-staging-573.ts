import type {Cell,Structure} from './types.ts';
import {footprintCells,footprintContains} from './definitions.ts';
import {caveRadialPattern256} from './local-cave-radial-256.ts';

/** From schema 573 a bill worker who finds the cells next to the work spot
 * occupied drops the carried ingredient further out, in Core's order
 * (Toils_JobTransforms.IngredientPlaceCellsInOrder): the bill giver's own
 * cells by distance to its interaction cell, then the first 200 cells of
 * GenRadial.RadialPattern around that interaction cell. The worker still
 * stands on the work spot and drops from there, as Core does. */
export const INGREDIENT_STAGING_SCHEMA_573=573;
const RADIAL_CELLS_573=200;

let radialKeys:Set<number>|undefined;
const key=(dx:number,dz:number):number=>(dx+128)*256+(dz+128);
function radialOffsets():readonly (readonly [number,number,number])[] {
  return caveRadialPattern256(0).offsets.slice(0,RADIAL_CELLS_573);
}
function inRadial(dx:number,dz:number):boolean {
  radialKeys??=new Set(radialOffsets().map(([x,z])=>key(x,z)));
  return Math.abs(dx)<=16&&Math.abs(dz)<=16&&radialKeys.has(key(dx,dz));
}

/** Cells a Core bill worker may drop an ingredient on, in Core's order. */
export function coreStagingOrder573(station:Structure|undefined,spot:Cell,width:number,height:number):Cell[] {
  const cells:Cell[]=[],seen=new Set<number>(),add=(c:Cell)=>{
    if(c.x<0||c.z<0||c.x>=width||c.z>=height)return;const k=c.z*width+c.x;if(seen.has(k))return;seen.add(k);cells.push(c);
  };
  // OrderBy is stable: equal distances keep the footprint's own order.
  const own=(station?footprintCells(station):[]).map((c,i)=>({c,i,d:(c.x-spot.x)**2+(c.z-spot.z)**2})).sort((a,b)=>a.d-b.d||a.i-b.i);
  for(const {c} of own)add({x:c.x,z:c.z});
  for(const [dx,dz] of radialOffsets())add({x:spot.x+dx,z:spot.z+dz});
  return cells;
}

/** Whether a drop cell lies where Core's bill worker could have put it. */
export function inCoreStagingReach573(cell:Cell,spot:Cell,station?:Structure):boolean {
  return !!station&&footprintContains(station,cell)||inRadial(cell.x-spot.x,cell.z-spot.z);
}
