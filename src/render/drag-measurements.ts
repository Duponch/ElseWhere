import type {AreaAction,Cell} from '../sim/types';

/** Designators whose drag shows side lengths (Core
 * `Designator.DragDrawMeasurements` is true): zones and their removal, the
 * home, roof, snow and allowed areas, mining, smoothing, floors, bridges,
 * plans and every drawn construction line. Thing orders (cut, harvest,
 * chop, haul, cancel, deconstruct, forbid, strip) show the area only. */
const MEASURED:ReadonlySet<string>=new Set<AreaAction|'allowed'>(['stockpile','remove-stockpile','growing','remove-growing','home','remove-home','build-roof','remove-roof','ignore-roof',
  'snow-clear','remove-snow-clear','mine','smooth-floor','smooth-wall','smooth-surface','lay-floor','remove-floor','build-bridge','remove-bridge','plan','allowed']);
export const dragShowsSideLengths=(action:string,line:boolean):boolean=>line||MEASURED.has(action);

export interface DragMeasure {x:number;z:number;label:string}
/** Core `DesignationDragger.DraggerOnGUI`: each side of 5 cells or more gets
 * its length, on the start row (width) and the start column (depth); a line
 * (`DrawStyle` Line: no short side, no area) names only its long side; a
 * rectangle of at least 3 × 3 also shows its number of cells at its centre.
 * Cells are map coordinates (cell centres at integers). */
export function dragMeasures(from:Cell,to:Cell,line:boolean,sideLengths=true,count?:number):DragMeasure[] {
  const width=Math.abs(to.x-from.x)+1,depth=Math.abs(to.z-from.z)+1,wide=width>=depth,result:DragMeasure[]=[];
  if(sideLengths&&width>=5&&(!line||wide))result.push({x:(from.x+to.x)/2,z:from.z,label:String(width)});
  if(sideLengths&&depth>=5&&(!line||!wide))result.push({x:from.x,z:(from.z+to.z)/2,label:String(depth)});
  const area=count??width*depth;
  if(!line&&width>=3&&depth>=3&&area>0)result.push({x:(from.x+to.x)/2,z:(from.z+to.z)/2,label:String(area)});
  return result;
}
