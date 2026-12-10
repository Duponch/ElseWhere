import {singleCellTouch366} from './view-art-366.ts';
import type {Cell,World} from './types.ts';
/** Schema 565: a caravan loader reaches a ground item as Core's
 * PathEndMode.Touch does (TouchPathEndModeUtility): its own cell, the four
 * sides, or a diagonal with one walkable doorless side between them. Before,
 * only the four sides counted, so an item on a shelf boxed in by other
 * shelves and a wall could never be loaded and the formation waited forever. */
export const GROUP_TOUCH_SCHEMA_565=565;
export function groupTouch565(w:World,actor:Cell,target:Cell):boolean {
 if(w.schemaVersion<GROUP_TOUCH_SCHEMA_565)return Math.abs(actor.x-target.x)+Math.abs(actor.z-target.z)<=1;
 return singleCellTouch366(w,actor,target);
}
