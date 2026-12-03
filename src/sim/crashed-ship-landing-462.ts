import {crashedShipCells462} from './crashed-ship-state-462.ts';
import type {ActualCrashedShip462} from './crashed-ship-state-462.ts';
import type {World,Cell} from './types.ts';
import {assignPileOwner} from './pile-index.ts';
import {nearbyGround} from './ground-placement.ts';
import {groundOccupancyAllows} from './occupancy.ts';
import {damageResource} from './thing-damage.ts';
/** GenSpawn moves items aside before an impassable edifice appears. Retain the
 * existing local Near ordering and original IDs. Prepare every owner before
 * clearing plants; an unavailable destination postpones this physical impact. */
export function planCrashedShipLanding462(w:World,part:ActualCrashedShip462):{commit():void}|undefined {
 const footprint=new Set(crashedShipCells462(part).map(c=>c.z*w.width+c.x));
 const inFootprint=(c:Cell)=>footprint.has(c.z*w.width+c.x);
 if([...w.pawns,...w.wildlife?.animals??[],...w.mechanoids??[]].some(a=>a.state!=='dead'&&(inFootprint(a)||a.motion&&a.motion.end>w.tick&&inFootprint(a.motion.from))))return;
 const rows=[...w.piles,...w.packed].filter(p=>p.owner.type==='ground'&&inFootprint(p.owner));
 const occupied=new Set([...w.piles,...w.packed].flatMap(p=>p.owner.type==='ground'?[p.owner.z*w.width+p.owner.x]:[]));
 const view=w,moves:{row:typeof rows[number];cell:Cell}[]=[];
 for(const row of rows){
  const cell=nearbyGround(view,row.owner as Cell).find(c=>!footprint.has(c.z*w.width+c.x)&&!occupied.has(c.z*w.width+c.x)&&groundOccupancyAllows(view,c));
  if(!cell)return;occupied.add(cell.z*w.width+cell.x);moves.push({row,cell});
 }
 const plants=w.resources.filter(inFootprint);
 if(!Number.isSafeInteger(w.nextId+plants.length+1))return;
 return {commit(){for(const move of moves)assignPileOwner(move.row,{type:'ground',...move.cell});for(const plant of plants)damageResource(w,plant,99999,'replacement');}};
}
