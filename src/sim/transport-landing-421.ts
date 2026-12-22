import {seededUnit340} from './blowback-340.ts';
import {footprintCells} from './definitions.ts';
import {captureStandability} from './furniture-travel.ts';
import {nearbyGround} from './ground-placement.ts';
import {roofKindAt} from './roof-rules.ts';
import {RoomTopologyCache} from './room-topology.ts';
import {isWetTerrain} from './shallow-water.ts';
import type {Cell,World} from './types.ts';

/** TransportersArrivalActionUtility calls DropCellFinder with roof punching
 * and unfogged cells. Prefer the selected room over nearby indoor spaces
 * before using the general search around the selected cell. */
export const podImpactCell421=(w:World,anchor:Cell,flightId:number):Cell|undefined=>podImpactCells658(w,anchor,flightId,1)?.[0];
/** Schema 658: every pod of a flight looks for its own cell near the same
 * target, one after the other (TransportersArrivalActionUtility.DropTravellingDropPods). */
export function podImpactCells658(w:World,anchor:Cell,flightId:number,count:number):Cell[]|undefined {
  const index=(c:Cell)=>c.z*w.width+c.x;
  const standable=captureStandability(w);
  const rooms=new RoomTopologyCache().read(w);
  const room=rooms.at(anchor.x,anchor.z);
  const blocked=new Set(w.structures.flatMap(s=>s.kind==='transport-pod'||s.kind==='pod-launcher'?footprintCells(s).map(index):[]));
  for(const a of [...w.pawns,...w.wildlife?.animals??[],...w.mechanoids??[]]){
    if(a.state!=='dead')blocked.add(index(a));
  }
  const distance=(c:Cell)=>(c.x-anchor.x)**2+(c.z-anchor.z)**2;
  const radius=16;
  const candidates=nearbyGround(w,anchor,Math.ceil(radius*Math.SQRT2)).filter(c=>{
    const i=index(c),tile=w.tiles[i]!;
    return distance(c)<=radius**2&&standable(c)&&!blocked.has(i)&&!tile.fogged
      &&!isWetTerrain(tile.terrain)&&roofKindAt(w,i)!=='natural-thick';
  });
  const closest=(cells:Cell[],salt:number):Cell|undefined=>{
    if(!cells.length)return;
    const ring=cells.reduce((best,c)=>Math.min(best,Math.max(5,Math.ceil(Math.sqrt(distance(c))))),radius);
    const options=cells.filter(c=>distance(c)<=ring**2);
    return options[Math.floor(seededUnit340(w.seed,flightId,salt)*options.length)];
  };
  const one=(free:Cell[],salt:number):Cell|undefined=>{
    if(room?.kind==='space'&&!room.touchesMapEdge){
      const sameRoom=closest(free.filter(c=>rooms.labelAt(index(c))===room.id),salt);
      if(sameRoom)return sameRoom;
      const indoors=closest(free.filter(c=>{
        const space=rooms.at(c.x,c.z);
        return space?.kind==='space'&&!space.touchesMapEdge;
      }),salt+1);
      if(indoors)return indoors;
    }
    return closest(free,salt+2);
  };
  const cells:Cell[]=[];
  for(let pod=0;pod<count;pod++){
    const cell=one(cells.length?candidates.filter(c=>!cells.some(o=>o.x===c.x&&o.z===c.z)):candidates,pod*3);
    if(!cell)return;
    cells.push(cell);
  }
  return cells;
}
