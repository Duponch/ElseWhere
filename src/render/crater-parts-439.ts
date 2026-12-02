import {isCrater439,CRATERS_439} from '../sim/crater-data-439';
import type {World} from '../sim/types';
import type {Placement} from './primitives';

/** Original shallow folded-earth rim. Shared resident furniture batches;
 * authored once per structure update, no mesh or geometry owner per frame. */
export function craterParts439(w:Pick<World,'structures'>):Placement[]{
 const out:Placement[]=[];
 for(const s of w.structures)if(isCrater439(s.kind)){
  const size=CRATERS_439[s.kind].size,cx=s.x+(size-1)/2,cz=s.z+(size-1)/2;
  const box=(x:number,z:number,y:number,sx:number,sy:number,sz:number,color:number,ry=0)=>out.push({targetId:s.id,key:s.id,x,z,y,sx,sy,sz,color,ry});
  box(cx,cz,.018,size*.72,.025,size*.72,0x776b5a,.04);
  for(let n=0;n<12;n++){const a=n*Math.PI/6,r=size*.40;box(cx+Math.cos(a)*r,cz+Math.sin(a)*r,.06+(n%3)*.008,size*.28,.08,size*.12,n%2?0xa29378:0x95836b,-a+Math.PI/2);}
  for(let n=0;n<5;n++){const a=n*2.39;box(cx+Math.cos(a)*size*.22,cz+Math.sin(a)*size*.2,.04,size*.14,.04,size*.06,0x8c7d65,a);}
 }
 return out;
}
