import type {Cell,World} from './types.ts';

/** An optional transient payload. It is never read from or written to a save. */
export interface DesignationStroke {from:Cell;to:Cell;cells?:readonly number[]}

export function strokeBounds({from,to}:DesignationStroke) {
  return {minX:Math.min(from.x,to.x),maxX:Math.max(from.x,to.x),minZ:Math.min(from.z,to.z),maxZ:Math.max(from.z,to.z)};
}

/** A stroke that covers exactly these cells, whatever their shape. */
export function strokeOfCells({width}:Pick<World,'width'>,cells:readonly number[]):{from:Cell;to:Cell;cells:number[]} {
  const xs=cells.map(c=>c%width),zs=cells.map(c=>Math.floor(c/width));
  return {from:{x:Math.min(...xs),z:Math.min(...zs)},to:{x:Math.max(...xs),z:Math.max(...zs)},cells:[...cells]};
}
/** Validate the entire payload before any designation can modify the map. */
export function validStrokeCells(world:Pick<World,'width'|'height'>,stroke:DesignationStroke):boolean {
  const {cells}=stroke;
  if(cells===undefined)return true;
  const {minX,maxX,minZ,maxZ}=strokeBounds(stroke),{width,height}=world;
  if(!Array.isArray(cells)||cells.length===0||cells.length>(maxX-minX+1)*(maxZ-minZ+1))return false;
  const span=maxX-minX+1,found=new Uint8Array(Math.ceil(span*(maxZ-minZ+1)/8));
  for(const cell of cells){
    if(!Number.isSafeInteger(cell)||cell<0||cell>=width*height)return false;
    const x=cell%width,z=Math.floor(cell/width);
    if(x<minX||x>maxX||z<minZ||z>maxZ)return false;
    const index=(z-minZ)*span+x-minX,byte=index>>3,bit=1<<(index&7);
    if(found[byte]!&bit)return false;
    found[byte]!|=bit;
  }
  return true;
}
