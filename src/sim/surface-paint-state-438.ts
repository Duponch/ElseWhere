import {PAINT_COLORS_438,PAINTABLE_BUILDINGS_438,type PaintColor438} from './surface-paint-data-438.ts';
import type {World,Tile,Structure,Cell} from './types.ts';
export {PAINT_COLORS_438,type PaintColor438};
/** Core PaintBuilding/PaintFloor and RemovePaint*: one dye and 60 Core ticks.
 * Removal restores one dye. Colour belongs to the surface, never its stuff. */
export interface PaintDesignation438 {target:'building'|'floor';id:number;color?:PaintColor438}
export interface PaintTask438 {targets:PaintDesignation438[];dyes:{pileId:number;count:number}[];phase:'collect'|'approach'|'work';progress:number;lastWorkedAt:number}
export type PaintTool438='paint-building'|'paint-floor'|'remove-building-paint'|'remove-floor-paint';
export type SurfacePaintCommand438={type:'surface-paint';target:'building'|'floor';ids:number[];color?:PaintColor438;cancel?:true};
export const isPaintColor438=(v:unknown):v is PaintColor438=>typeof v==='string'&&Object.hasOwn(PAINT_COLORS_438,v);
export const isPaintTool438=(v:unknown):v is PaintTool438=>typeof v==='string'&&['paint-building','paint-floor','remove-building-paint','remove-floor-paint'].includes(v);
export const paintableBuilding438=(s:Pick<Structure,'kind'>):boolean=>PAINTABLE_BUILDINGS_438.has(s.kind)&&s.kind!=='animal-sleeping-spot';
export const paintableFloor438=(t:Tile):boolean=>!!t.bridge||!!t.floor&&!t.floor.startsWith('carpet-')&&!['broken-asphalt','burned-wood','burned-carpet','straw-matting','burned-straw-matting'].includes(t.floor);
export const paintCell438=(w:World,d:PaintDesignation438):Cell|undefined=>d.target==='building'?w.structures.find(s=>s.id===d.id):w.tiles[d.id]?{x:d.id%w.width,z:Math.floor(d.id/w.width)}:undefined;
export const samePaintTarget438=(a:PaintDesignation438,b:PaintDesignation438):boolean=>a.target===b.target&&a.id===b.id;
export const samePaintOrder438=(a:PaintDesignation438,b:PaintDesignation438):boolean=>samePaintTarget438(a,b)&&a.color===b.color;
const plain=(v:unknown,keys:readonly string[],optional:readonly string[]=[]):v is Record<string,unknown>=>{
 if(!v||typeof v!=='object'||Array.isArray(v)||Object.getPrototypeOf(v)!==Object.prototype)return false;
 const own=Reflect.ownKeys(v);return own.every(k=>typeof k==='string'&&(keys.includes(k)||optional.includes(k))&&(()=>{const d=Object.getOwnPropertyDescriptor(v,k)!;return d.enumerable&&Object.hasOwn(d,'value');})())&&keys.every(k=>Object.hasOwn(v,k));
};
const dense=(v:unknown,max:number):v is unknown[]=>Array.isArray(v)&&Object.getPrototypeOf(v)===Array.prototype&&v.length<=max&&Reflect.ownKeys(v).length===v.length+1&&Array.from({length:v.length},(_,i)=>Object.getOwnPropertyDescriptor(v,String(i))).every(d=>d?.enumerable&&Object.hasOwn(d,'value'));
export function validPaintDesignation438(v:unknown,nextId:number,cells:number):v is PaintDesignation438 {
 return plain(v,['target','id'],['color'])&&(v.target==='floor'||v.target==='building')&&Number.isSafeInteger(v.id)&&Number(v.id)>=(v.target==='floor'?0:1)&&Number(v.id)<(v.target==='floor'?cells:nextId)&&(!Object.hasOwn(v,'color')||isPaintColor438(v.color));
}
export function validSurfacePaintField438(owner:object,version:number,eligible:boolean):boolean {
 const d=Object.getOwnPropertyDescriptor(owner,'paint438');return d?version>=438&&eligible&&d.enumerable===true&&Object.hasOwn(d,'value')&&isPaintColor438(d.value):!('paint438'in owner);
}
export function validPaintDesignationsField438(w:World,version:number):boolean {
 const d=Object.getOwnPropertyDescriptor(w,'paint438');if(!d)return !('paint438'in w);
 if(version<438||!d.enumerable||!Object.hasOwn(d,'value')||!dense(d.value,w.tiles.length+w.structures.length)||!d.value.length)return false;
 const seen=new Set<string>();return d.value.every(v=>{if(!validPaintDesignation438(v,w.nextId,w.tiles.length))return false;const key=v.target+v.id;if(seen.has(key))return false;seen.add(key);return true;});
}
export function validPaintTaskField438(p:object,version:number,tick:number,nextId:number,cells:number):boolean {
 const d=Object.getOwnPropertyDescriptor(p,'paintTask438');if(!d)return !('paintTask438'in p);
 if(version<438||!d.enumerable||!Object.hasOwn(d,'value')||!plain(d.value,['targets','dyes','phase','progress','lastWorkedAt']))return false;
 const t=d.value;if(!dense(t.targets,100)||!t.targets.length||!dense(t.dyes,100)||!['collect','approach','work'].includes(String(t.phase))||typeof t.progress!=='number'||!Number.isFinite(t.progress)||t.progress<0||t.progress>=60||t.phase!=='work'&&t.progress!==0||!Number.isSafeInteger(t.lastWorkedAt)||Number(t.lastWorkedAt)<0||Number(t.lastWorkedAt)>tick)return false;
 const seen=new Set<string>();if(!t.targets.every(v=>{if(!validPaintDesignation438(v,nextId,cells))return false;const k=v.target+v.id;if(seen.has(k))return false;seen.add(k);return true;}))return false;
 const first=t.targets[0] as PaintDesignation438;if(!t.targets.every(v=>(v as PaintDesignation438).target===first.target&&((v as PaintDesignation438).color===undefined)===(first.color===undefined)))return false;
 const dyes=new Set<number>();return t.dyes.every(v=>plain(v,['pileId','count'])&&Number.isSafeInteger(v.pileId)&&Number(v.pileId)>0&&Number(v.pileId)<nextId&&!dyes.has(Number(v.pileId))&&!!dyes.add(Number(v.pileId))&&Number.isSafeInteger(v.count)&&Number(v.count)>0&&Number(v.count)<=100);
}
