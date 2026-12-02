import {MEGASCREEN_442} from './megascreen-442.ts';
import { captureRoomQuality } from './room-quality.ts';
import { isPowerActive } from './power-rules.ts';
import type { RoomTopology } from './room-topology.ts';
import type { Cell,Structure,World } from './types.ts';
import {FLATSCREEN_413,isTelevision} from './flatscreen-413.ts';

export const TELEVISION_GAIN_FACTOR=1.2;
export const TELEVISION_MAX_PARTICIPANTS=8;
export const TELEVISION_WEIGHT=3.5;
const directions=[[0,1],[1,0],[0,-1],[-1,0]] as const;
type TelevisionPosition=Pick<Structure,'x'|'z'|'orientation'>&Partial<Pick<Structure,'kind'>>;

/** Geometric area only. A real seat, room, sight and reservations still apply. */
export function televisionWatchCells(tv:TelevisionPosition):Cell[] {
  const [dx,dz]=directions[tv.orientation]!,cells:Cell[]=[];
  const flat=tv.kind==='flatscreen-television',furthest=tv.kind==='megascreen-television'?MEGASCREEN_442.distance:flat?FLATSCREEN_413.distance:4,end=tv.kind==='megascreen-television'?4:flat?FLATSCREEN_413.width/2:2;
  for(let distance=2;distance<=furthest;distance++)for(let side=-2;side<=end;side++)
    cells.push({x:tv.x+dx*distance+dz*side,z:tv.z+dz*distance-dx*side});
  return cells;
}
export function isTelevisionCell(tv:TelevisionPosition,cell:Cell):boolean {
  const [dx,dz]=directions[tv.orientation]!,x=cell.x-tv.x,z=cell.z-tv.z;
  const distance=x*dx+z*dz,side=x*dz-z*dx;
  const flat=tv.kind==='flatscreen-television';
  return Number.isInteger(cell.x)&&Number.isInteger(cell.z)&&distance>=2&&distance<=(tv.kind==='megascreen-television'?MEGASCREEN_442.distance:flat?FLATSCREEN_413.distance:4)&&side>=-2&&side<=(tv.kind==='megascreen-television'?4:flat?FLATSCREEN_413.width/2:2);
}
export const tvActive=(tv:Structure):boolean=>isTelevision(tv.kind)&&isPowerActive(tv);
export const televisionGain=(kind:unknown):number=>kind==='megascreen-television'?MEGASCREEN_442.joyGain:kind==='flatscreen-television'?FLATSCREEN_413.joyGain:TELEVISION_GAIN_FACTOR;
export const televisionCapacity=(kind:unknown):number=>kind==='megascreen-television'?8:kind==='flatscreen-television'?FLATSCREEN_413.width*(FLATSCREEN_413.distance-1):TELEVISION_MAX_PARTICIPANTS;

/** The engine supplies its current light topology; isolated callers use the
 * ordinary room cache. No room-quality calculation is requested. */
export function televisionSameRoom(world:World,tv:Cell,cell:Cell,readTopology?:()=>RoomTopology):boolean {
  const topology=readTopology?.()??captureRoomQuality(world).topology;
  const source=topology.at(tv.x,tv.z),target=topology.at(cell.x,cell.z);
  return source?.kind==='space'&&target?.kind==='space'&&source.id===target.id;
}
