import {bedSheetColor} from './bed-sheet-color';
import { bedSlotBodyCenter,bedSlotCell } from '../sim/bed-slots';
import { buildingMaterialColor } from './building-material-color';
import { WORLD_SCALE } from '../world/scale';
import type { Structure,World } from '../sim/types';
import type { Placement } from './primitives';

const GOLD=0xe3b448;
/** The single bed's wood tint (FurnitureLayer). */
const WOOD=0x795d41;
/** The royal bed's gold inlays and raised headboard, over the same frame. */
function royalTrim(x:number,z:number,ry:number,length:number,width:number,color:Placement['color']):Placement[] {
  const sin=Math.sin(ry),cos=Math.cos(ry),head=length/2-.05;
  const at=(side:number,along:number)=>({x:x+cos*side+sin*along,z:z-sin*side+cos*along,ry});
  return [
    {...at(0,-head),y:.80,sx:width,sy:.28,sz:.09,color},
    {...at(0,-head),y:.97,sx:width+.02,sy:.06,sz:.11,color:GOLD},
    ...[-1,1].flatMap(side=>[
      {...at(side*(width/2),-head),y:1.05,sx:.11,sy:.11,sz:.11,color:GOLD},
      {...at(side*(width/2),0),y:WORLD_SCALE.bedFrameHeight+.02,sx:.035,sy:.05,sz:length,color:GOLD},
    ]),
    {...at(0,head+.02),y:WORLD_SCALE.bedFrameHeight+.02,sx:width,sy:.05,sz:.035,color:GOLD},
  ];
}

/** One frame and mattress, two pillows aligned with the actual sleeping heads
 * (the single bed's pillow position, where a lying head rests).
 * The finished object, construction ghost and UI portrait share this builder. */
export function doubleBedPartsForStructure(bed:Structure):Placement[] {
  if(bed.kind!=='double-bed'&&bed.kind!=='royal-bed')return [];
  const a=bedSlotBodyCenter(bed,0)!,b=bedSlotBodyCenter(bed,1)!;
  const x=(a.x+b.x)/2,z=(a.z+b.z)/2,ry=bed.orientation*Math.PI/2;
  const length=WORLD_SCALE.bedLength,width=1.84,color=buildingMaterialColor(bed.material,WOOD)??WOOD;
  const parts:Placement[]=[
    {x,z,y:WORLD_SCALE.bedFrameHeight/2+.04,sx:width,sy:WORLD_SCALE.bedFrameHeight,sz:length,color,ry},
    {x,z,y:WORLD_SCALE.bedSurfaceHeight-.045,sx:width-.06,sy:.14,sz:length-.10,color:0xe5d8b7,ry},
    {x:x+Math.sin(ry)*.22,z:z+Math.cos(ry)*.22,y:WORLD_SCALE.bedSurfaceHeight+.038,sx:width-.07,sy:.045,sz:length*.60,color:bedSheetColor(bed),ry},
    {x:x-Math.sin(ry)*(length/2-.05),z:z-Math.cos(ry)*(length/2-.05),y:.35,sx:width,sy:.63,sz:.08,color,ry},
  ];
  for(const slot of [0,1] as const){const head=bedSlotCell(bed,slot)!;
    parts.push({x:head.x-Math.sin(ry)*.127,z:head.z-Math.cos(ry)*.127,y:WORLD_SCALE.bedSurfaceHeight+.07,sx:.66,sy:.12,sz:.28,color:0xf3e8d0,ry});
  }
  if(bed.kind==='royal-bed')parts.push(...royalTrim(x,z,ry,length,width,color));
  return parts.map(p=>({...p,targetId:bed.id}));
}
export const doubleBedParts=(world:Pick<World,'structures'>):Placement[]=>world.structures.flatMap(doubleBedPartsForStructure);
