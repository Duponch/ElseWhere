import {isRoofed} from './roof-rules.ts';
import {clearShotSegment} from './combat-space.ts';
import type {Cell,World} from './types.ts';

/** Core BlindSmoke is a byte of density per exposed cell. The gas stays in
 * place, while outdoor density decays twice as fast as density under roofs. */
export function saturateBlindSmoke402(w:World,index:number):boolean {
  const cells=w.blindSmoke402??={};
  if(cells[index]===255)return false;
  cells[index]=255;
  return true;
}
export function advanceBlindSmoke402(w:World):void {
  const cells=w.blindSmoke402!;
  let remaining=false;
  for(const key of Object.keys(cells)){
    const index=Number(key),next=cells[index]!-(isRoofed(w,index)?2:4);
    if(next>0){cells[index]=next;remaining=true;}
    else delete cells[index];
  }
  if(!remaining)delete w.blindSmoke402;
}
export function blindSmokeOnLine402(w:World,from:Cell,to:Cell):boolean {
  const cells=w.blindSmoke402;
  if(!cells)return false;
  const smoked=(x:number,z:number)=>!!cells[z*w.width+x];
  return smoked(from.x,from.z)||smoked(to.x,to.z)||!clearShotSegment({
    width:w.width,height:w.height,blocksSight:smoked,coverAt:()=>undefined,
  },from,to);
}
export function validBlindSmoke402(w:Pick<World,'width'|'height'|'blindSmoke402'>,version:number):boolean {
  if(!Object.hasOwn(w,'blindSmoke402'))return true;
  const cells=w.blindSmoke402;
  if(version<402||!cells||Object.getPrototypeOf(cells)!==Object.prototype)return false;
  const entries=Object.entries(cells);
  return entries.length>0&&entries.every(([key,value])=>/^(0|[1-9]\d*)$/.test(key)&&Number(key)<w.width*w.height
    &&Number.isInteger(value)&&value>=1&&value<=255);
}
