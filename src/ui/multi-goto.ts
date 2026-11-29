import type {Cell} from '../sim/types';

/** Core `MultiPawnGotoController.RecomputeDestinations`: pawn j of n goes
 * near the point j/(n−1) of the dragged line from its start to its end
 * (`Vector3.ToIntVec3` truncates). The simulation then picks the nearest free
 * standable cell of each root, distinct between them, like
 * `RCellFinder.BestOrderedGotoDestNear`. */
export function gotoLineRoots(from:Cell,to:Cell,count:number):Cell[] {
  const steps=count<=1?1:count-1;
  return Array.from({length:Math.max(0,count)},(_,index)=>({x:Math.trunc(from.x+(to.x-from.x)*index/steps),z:Math.trunc(from.z+(to.z-from.z)*index/steps)}));
}

/** Elsewhere's rule for the right button, which also turns the 3D camera:
 * with two drafted colonists or more selected (selection tool), a right drag
 * that starts on the map draws their line of destinations (Core
 * `Selector.HandleMultiselectGoto`). Alt keeps camera rotation even with a
 * drafted group. Ctrl and Meta keep OrbitControls' existing pan gesture.
 * A right click without drag keeps the ordinary orders. */
export const MULTI_GOTO_MIN_PAWNS=2;
export const multiGotoGesture=(draftedSelected:number,cameraGesture:boolean,tool:string):boolean=>!cameraGesture&&tool==='select'&&draftedSelected>=MULTI_GOTO_MIN_PAWNS;
