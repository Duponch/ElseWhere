import type {Structure,World} from '../../sim/types';
import type {Placement} from '../primitives';
import {buildingMaterialColor} from '../building-material-color';
import {PAINT_COLORS_438} from '../../sim/surface-paint-state-438';
import {WORLD_SCALE} from '../../world/scale';

/** Walls of the new asset set: the linked wall network keeps the body, its
 * painted paper and contours; these boxes add the reference walls' relief on
 * every plain wall cell. Timber: framing posts at the joints, dark plinth and
 * cornice. Stone: coursed blocks in light relief and a top course. Metal:
 * ribs at the joints, dark bands and a lit band. One cell, ~10 boxes. */
export const WALL_TRIMS_KEY='wall-trims';
const METALS=new Set(['steel','plasteel','silver','gold','uranium']);
type Style='timber'|'stone'|'metal';

function shade(color:number,amount:number):number {
  const c=(s:number)=>Math.max(0,Math.min(255,Math.round((color>>s&255)*amount)));
  return c(16)<<16|c(8)<<8|c(0);
}

/** Rebuilt only when a wall, its material, paint or the cut changes. */
let memo:{key:string;parts:Placement[]}|undefined;
export function newWallTrimParts(world:Pick<World,'width'|'height'|'structures'>,cutaway:boolean):Placement[] {
  const walls=world.structures.filter(s=>s.kind==='wall');
  let key=`${cutaway}:${world.width}:${world.height}`;
  for(const s of walls)key+=`|${s.id},${s.x},${s.z},${s.material??''},${s.paint438??''}`;
  if(memo?.key===key)return memo.parts;
  const at=new Set<number>();for(const s of walls)at.add(s.z*world.width+s.x);
  const wall=(x:number,z:number)=>x>=0&&z>=0&&x<world.width&&z<world.height&&at.has(z*world.width+x);
  const top=cutaway?WORLD_SCALE.wallCutawayHeight:WORLD_SCALE.wallHeight,parts:Placement[]=[];
  for(const s of walls){
    const style:Style=s.material==='wood'?'timber':METALS.has(s.material??'')?'metal':'stone';
    const body=s.paint438?PAINT_COLORS_438[s.paint438]:style==='timber'?0x875c38:buildingMaterialColor(s.material,0xa6916e)??0xa6916e;
    const box=(x:number,y:number,z:number,sx:number,sy:number,sz:number,color:number)=>parts.push({targetId:s.id,x:s.x+x,y,z:s.z+z,sx,sy,sz,color});
    const left=wall(s.x-1,s.z),right=wall(s.x+1,s.z),near=wall(s.x,s.z-1),far=wall(s.x,s.z+1);
    // A joint is framed once, by the cell on its −x (or −z) side's partner.
    const corners=(width:number,height:number,y:number,color:number,depth=width)=>{
      for(const sx of [-1,1])for(const sz of [-1,1]){
        if(sx>0&&right||sz>0&&far)continue;
        box(sx*.46,y,sz*.46,width,height,depth,color);
      }
    };
    if(style==='timber'){
      const dark=shade(body,.62);
      corners(.12,top,top/2,dark);
      box(0,.07,0,1.02,.14,1.02,shade(body,.74));
      if(!cutaway)box(0,top-.06,0,1.02,.12,1.02,shade(body,.74));
    }else if(style==='stone'){
      // Courses along the run; a crossing or a lone block keeps x.
      const alongZ=(near||far)&&!(left||right),rows=Math.ceil(top/.46);
      // Staggered bond: whole blocks on even courses, a whole block between
      // two half blocks on odd ones; half blocks meet the neighbour's.
      const EVEN=[[-.25,.48,.92],[.25,.48,1.04]] as const,ODD=[[-.38,.22,1.06],[0,.48,.94],[.38,.22,1.02]] as const;
      for(let row=0;row<rows;row++){
        const bottom=row*.46,height=Math.min(.44,top-bottom-.02);if(height<=.04)break;
        const y=bottom+.02+height/2;
        for(const [centre,width,tone] of row%2?ODD:EVEN){
          if(alongZ)box(0,y,centre,1.02,height,width,shade(body,tone));else box(centre,y,0,width,height,1.02,shade(body,tone));
        }
      }
      if(!cutaway)box(0,top-.06,0,1.02,.12,1.02,shade(body,.86));
    }else{
      const rib=shade(body,.42);
      if(left||right||!(near||far)){for(const sx of [-1,1])if(!(sx>0&&right))box(sx*.46,top/2,0,.12,top,1.02,rib);}
      else for(const sz of [-1,1])if(!(sz>0&&far))box(0,top/2,sz*.46,1.02,top,.12,rib);
      box(0,.09,0,1.02,.18,1.02,shade(body,.34));
      if(!cutaway){
        box(0,top-.08,0,1.02,.16,1.02,shade(body,.34));
        const band=top*.69,alongZ=(near||far)&&!(left||right);
        box(0,band,0,alongZ?1.01:.66,.07,alongZ?.66:1.01,0x52e8ff);
      }
    }
  }
  memo={key,parts};
  return parts;
}
