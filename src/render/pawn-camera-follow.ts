import {isColonist} from '../sim/affiliation';
import type {Pawn,World} from '../sim/types';
import {knownPosition256} from '../ui/exploration-readers-256';
import {wallCodeBottom,type WallGrid} from './wall-network';

export type FollowPose = {x:number;y:number;z:number;yaw:number};
type Point = Omit<FollowPose,'yaw'>;
type CollisionMap = Pick<World,'width'|'height'|'tiles'>;

export function canFollowPawn(world:World,pawn:Pawn|undefined):boolean {
  return !!pawn && isColonist(pawn) && !pawn.prisoner && pawn.state!=='dead'
    && !pawn.health?.death && knownPosition256(world,pawn);
}

// Expand the cell by enough to keep the eye and its near plane clear.
const CLEARANCE = .18;
const HALF = .5 + CLEARANCE;
const ROCK_TOP = 3.52; // Upper bound of the rockCorner profile.
const near = (offset:number,delta:number,low:number,high:number):number =>
  delta>0?(low-offset)/delta:delta<0?(high-offset)/delta:offset>=low&&offset<=high?-Infinity:Infinity;

/** Intersect the target-to-eye segment with the occupied strip of cells.
 * Scan along the dominant axis so the number of reads grows with distance,
 * independent of map size. Each candidate is tested with a padded box. */
export function followClearance(
  map:CollisionMap, walls:WallGrid|undefined, target:Point, eye:Point,
  doorClosed:(id:number)=>boolean,
):number {
  const dx=eye.x-target.x, dy=eye.y-target.y, dz=eye.z-target.z;
  if(Math.min(target.y,eye.y)>ROCK_TOP+CLEARANCE)return 1;
  const alongX=Math.abs(dx)>=Math.abs(dz);
  const a=alongX?target.x:target.z, b=alongX?target.z:target.x;
  const da=alongX?dx:dz, db=alongX?dz:dx;
  const outerEnd=(alongX?map.width:map.height)-1, innerEnd=(alongX?map.height:map.width)-1;
  let clear=1;
  for(let i=Math.max(0,Math.ceil(Math.min(a,a+da)-HALF));i<=Math.min(outerEnd,Math.max(a,a+da)+HALF);i++){
    const start=Math.max(0,near(a,da,i-HALF,i+HALF));
    const end=Math.min(1,-near(-a,da,-i-HALF,-i+HALF));
    const b0=b+db*start,b1=b+db*end;
    for(let j=Math.max(0,Math.ceil(Math.min(b0,b1)-HALF));j<=Math.min(innerEnd,Math.max(b0,b1)+HALF);j++){
      const index=alongX?j*map.width+i:i*map.width+j;
      const code=walls?.codes[index]??0, rock=map.tiles[index]?.terrain==='rock';
      if(!rock&&!code)continue;
      const kind=code>>1&3;
      const closed=(kind===1||kind===2)&&doorClosed(walls!.ids[index]!);
      const bottom=rock||closed?0:wallCodeBottom(code,walls!.cutaway);
      const top=rock?ROCK_TOP:walls!.top;
      const enter=Math.max(start,near(b,db,j-HALF,j+HALF),near(target.y,dy,bottom-CLEARANCE,top+CLEARANCE));
      const leave=Math.min(end,-near(-b,db,-j-HALF,-j+HALF),-near(-target.y,dy,-top-CLEARANCE,-bottom+CLEARANCE));
      if(enter<=leave)clear=Math.min(clear,enter);
    }
    if(clear===0)break;
  }
  return clear;
}
