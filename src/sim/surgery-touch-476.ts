/** A medicine Thing occupies one cell and has no edifice corner exemption.
 * Core Touch includes inside, cardinals and diagonals with one open side. */
import {singleCellTouch366} from './view-art-366.ts';
import {captureStructureNavigation,type StructureNavigationGeometry} from './structure-navigation.ts';
import {canStandAt} from './furniture-travel.ts';
import {allowedAreaAllows} from './allowed-area-state.ts';
import {routeToBestCellByCostAndLength,type Reachability} from './pathfinding.ts';
import type {NeedContext} from './needs.ts';
import type {Cell,Pawn,World} from './types.ts';

const OFFSETS:readonly Cell[]=[{x:0,z:-1},{x:1,z:0},{x:0,z:1},{x:-1,z:0},
 {x:1,z:1},{x:1,z:-1},{x:-1,z:-1},{x:-1,z:1},{x:0,z:0}];
export const surgicalDoseTouch476=(w:World,actor:Cell,target:Cell,geometry?:StructureNavigationGeometry):boolean=>
 singleCellTouch366(w,actor,target,geometry?c=>geometry.at(c):undefined);

/** Only this task's nine local candidates; no roster, pile or map scan. */
export function surgicalDoseTouchCells476(w:World,doctor:Pawn,target:Cell,geometry=captureStructureNavigation(w)):Cell[] {
 return OFFSETS.map(c=>({x:target.x+c.x,z:target.z+c.z})).filter(c=>c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height
  &&canStandAt(w,c,geometry)&&allowedAreaAllows(w,doctor,c)&&surgicalDoseTouch476(w,c,target,geometry));
}
export function surgicalDoseTouchRoute476(w:World,doctor:Pawn,from:Cell,target:Cell,reach:Reachability):Cell[]|null {
 const geometry=captureStructureNavigation(w);
 return surgicalDoseTouch476(w,from,target,geometry)?[]:routeToBestCellByCostAndLength(w,surgicalDoseTouchCells476(w,doctor,target,geometry),reach);
}

/** Keep an already saved valid route. Only a changed contact/route asks the
 * ordinary search owner for another path; a pending budget makes no decision. */
export function approachSurgicalDoseTouch476(w:World,doctor:Pawn,target:Cell,context:NeedContext):boolean {
 const cells=surgicalDoseTouchCells476(w,doctor,target),end=doctor.path.at(-1);
 if(!cells.length)return false;
 if(end&&cells.some(c=>c.x===end.x&&c.z===end.z)){context.move(end,true);return true;}
 const reach=context.search(new Set(cells.map(c=>c.z*w.width+c.x)));if(!reach)return true;
 const path=routeToBestCellByCostAndLength(w,cells,reach);if(!path)return false;
 doctor.path=path;doctor.planCooldown=0;
 const destination=path.at(-1);if(destination)context.move(destination,true);
 return true;
}
