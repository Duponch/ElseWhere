import { ITEM_DEFINITIONS, type ItemId } from '../sim/items';
import type { Placement } from './primitives';
import { stonePileColor } from './stone-palette';
import { noise } from './StaticGeometry';
import { chunkContourPoints } from './chunk-shape';

export const CHUNK_ITEMS = ['granite-chunk','limestone-chunk','marble-chunk','sandstone-chunk','slate-chunk','legacy-chunk','slag-steel-chunk'] as const;
export const chunkCargoKind=(item:ItemId):number=>5+CHUNK_ITEMS.indexOf(item as typeof CHUNK_ITEMS[number]);
/** A single fragment with a stable contour and ground contact. Slag is a
 * low metal plate and stays in the resident box batch. */
export function chunkParts(x:number,z:number,item:ItemId):Placement[] {
  const color=ITEM_DEFINITIONS[item].color;
  const salt=77+Math.max(0,CHUNK_ITEMS.indexOf(item as typeof CHUNK_ITEMS[number]))*19;
  const turn=noise(x,z,salt)*Math.PI*2, tint=stonePileColor(color,x,z,0);
  const variation=noise(x,z,salt+1);
  if(item==='slag-steel-chunk')return [{x,z,y:.185,sx:.64+variation*.10,sy:.37,sz:.52,ry:turn,color:tint}];
  const size=.41+variation*.065, key=Math.floor(noise(x,z,salt+20)*0x7fffffff);
  const points=chunkContourPoints(key,false);
  return [{x,z,y:-Math.min(...points.map(p=>p[1]))*size+.0005,
    sx:size,sy:size,sz:size,ry:turn,key,color:tint,shape:'rounded-rock'}];
}
