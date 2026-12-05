import type {Cell,Orientation,Structure,StructureKind} from '../../sim/types.ts';
import {footprintCells} from '../../sim/definitions.ts';
import {RoomFront,structureFront} from '../../sim/room-front.ts';

/** Furniture whose rotation only changes its picture, in Core as here: no
 * interaction cell, seat, watching direction or linked side depends on it. */
export const FREE_FRONT_KINDS:ReadonlySet<StructureKind>=new Set<StructureKind>(['end-table','dresser','small-shelf','shelf','small-bookcase','bookcase','tool-cabinet']);

export const ABSENT_ROTATION_FRONT_NOTE='Rotation absente de la sauvegarde (nord implicite) : face tournée vers la pièce plutôt que vers le mur, mêmes cases.';

const key=(c:Cell)=>`${c.x},${c.z}`;
/** RimWorld writes <rot> only when it is not North (the Scribe default), so a
 * missing rotation is North by omission, not a visible choice. For the
 * furniture above, keep that North unless its front touches a wall, rock or
 * the map edge; then turn it to the best free side that keeps exactly the
 * same cells. An explicit rotation is never changed. Returns true if turned. */
export function faceAbsentRotationToRoom(front:RoomFront,s:Structure):boolean {
 const current=structureFront(s);
 if(!front.walledSides(s)[current])return false;
 const cells=footprintCells(s),target=new Set(cells.map(key)),options=new Map<Orientation,{x:number;z:number;orientation:Orientation}>();
 for(const orientation of [0,1,2,3] as const)for(const c of cells){
  const next={...s,x:c.x,z:c.z,orientation},face=structureFront(next);
  if(options.has(face))break;
  const placed=footprintCells(next);
  if(placed.length===target.size&&placed.every(p=>target.has(key(p)))){options.set(face,{x:c.x,z:c.z,orientation});break;}
 }
 const best=front.best(s,[...options.keys()]);
 if(best===current)return false;
 const choice=options.get(best)!;s.x=choice.x;s.z=choice.z;s.orientation=choice.orientation;
 return true;
}
