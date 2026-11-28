import {footprintCells} from './definitions.ts';
import {bookcaseRoomBonus383,isBookcaseKind383} from './bookcase-383.ts';
import {groundPilesAt} from './ground-placement.ts';
import {structureFamily379} from './structure-family-379.ts';
import {RoomTopologyCache,type RoomTopology} from './room-topology.ts';
import {roomWithoutStats303} from './room-region-limit-303.ts';
import type {Cell,World} from './types.ts';

/** Core's room statistic is only relevant to actual academic activity.
 * Reuse the existing structure-family and pile-cell indices inside the closed
 * simulation. No broad new periodic scan and no retained mutable book count. */
export function bookcaseBonusAt383(world:World,cell:Cell,captured?:RoomTopology|(()=>RoomTopology|undefined)):number {
  if(world.schemaVersion<383)return 1;
  const candidates=structureFamily379(world,'bookcases-383',isBookcaseKind383);
  if(!candidates.length)return 1;
  let books=0,spaceId:number|undefined,topology=typeof captured==='function'?undefined:captured;
  for(const s of candidates){
    if(!isBookcaseKind383(s.kind))continue;
    if(!topology)topology=(typeof captured==='function'?captured():undefined)??new RoomTopologyCache().read(world);
    if(spaceId===undefined){const room=topology.at(cell.x,cell.z);if(!room||room.kind!=='space'||room.touchesMapEdge||roomWithoutStats303(world.schemaVersion,topology,room.id))return 1;spaceId=room.id;}
    const room=topology.at(s.x,s.z);if(room?.kind!=='space'||room.id!==spaceId)continue;
    for(const occupied of footprintCells(s))for(const p of groundPilesAt(world,occupied))if(p.kind==='book')books++;
  }
  return bookcaseRoomBonus383(books);
}
