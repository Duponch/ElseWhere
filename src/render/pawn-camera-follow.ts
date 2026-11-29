import {isColonist} from '../sim/affiliation';
import type {Pawn,World} from '../sim/types';
import {knownPosition256} from '../ui/exploration-readers-256';
import type {WallGrid} from './wall-network';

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
const PROBE_RANGE = 18;
const ARM_DEADBAND = .12;
const BLOCK_DELAY = .20;
const RELEASE_DELAY = .32;
const PULL_RATE = 6;
const RELEASE_RATE = 2.5;
const MIN_ARM = .85;
const near = (offset:number,delta:number,low:number,high:number):number =>
  delta>0?(low-offset)/delta:delta<0?(high-offset)/delta:offset>=low&&offset<=high?-Infinity:Infinity;

export class FollowArm {
  private blockedFor=0;
  private releaseIn=0;
  private desiredPull=0;
  private pull=0;

  update(distance:number,clearance:number,dt:number):number {
    if (clearance+ARM_DEADBAND<distance) {
      this.blockedFor=Math.min(BLOCK_DELAY,this.blockedFor+dt);
      if (this.blockedFor>=BLOCK_DELAY) {
        this.desiredPull=distance-Math.max(MIN_ARM,clearance);
        this.releaseIn=RELEASE_DELAY;
      }
    } else if (this.blockedFor>0||this.releaseIn>0) {
      // Hold the current correction on exit, not the last obstruction's goal.
      if (this.blockedFor>0) this.desiredPull=this.pull;
      this.blockedFor=0;
      this.releaseIn-=dt;
      if (this.releaseIn<=0) this.desiredPull=0;
    }
    if (this.desiredPull===0&&this.pull===0)return distance;
    const limit=distance-MIN_ARM;
    this.pull=Math.min(this.pull,limit);
    const delta=Math.min(this.desiredPull,limit)-this.pull;
    this.pull+=Math.max(-RELEASE_RATE*dt,Math.min(PULL_RATE*dt,delta));
    return distance-this.pull;
  }
}

/** Probe solid walls and rock, starting at the target. The useful local
 * corridor tops out at 18 cells even when the player takes a wider shot.
 * Doors and their lintels are presentation occluders, not arm stops. */
export function followClearance(
  map:CollisionMap, walls:WallGrid|undefined, target:Point, eye:Point,
  distance:number,
):number {
  const dx=eye.x-target.x, dy=eye.y-target.y, dz=eye.z-target.z;
  const startY=Math.max(0,near(target.y,dy,-CLEARANCE,ROCK_TOP+CLEARANCE));
  const endY=Math.min(1,PROBE_RANGE/distance,-near(-target.y,dy,-ROCK_TOP-CLEARANCE,CLEARANCE));
  if(startY>endY)return distance;
  const alongX=Math.abs(dx)>=Math.abs(dz);
  const a=alongX?target.x:target.z, b=alongX?target.z:target.x;
  const da=alongX?dx:dz, db=alongX?dz:dx;
  const outerEnd=(alongX?map.width:map.height)-1, innerEnd=(alongX?map.height:map.width)-1;
  const from=a+da*startY,to=a+da*endY;
  const lo=Math.max(0,Math.ceil(Math.min(from,to)-HALF)),hi=Math.min(outerEnd,Math.floor(Math.max(from,to)+HALF));
  const step=da<0?-1:1;
  let clear=1;
  for(let i=da<0?hi:lo;i>=lo&&i<=hi;i+=step){
    const start=Math.max(startY,near(a,da,i-HALF,i+HALF));
    if(start>=clear)break;
    const end=Math.min(endY,-near(-a,da,-i-HALF,-i+HALF));
    const b0=b+db*start,b1=b+db*end;
    for(let j=Math.max(0,Math.ceil(Math.min(b0,b1)-HALF));j<=Math.min(innerEnd,Math.max(b0,b1)+HALF);j++){
      const index=alongX?j*map.width+i:i*map.width+j;
      const code=walls?.codes[index]??0, rock=map.tiles[index]?.terrain==='rock';
      const kind=code>>1&3;
      if(!rock&&(!code||kind===1||kind===2))continue;
      const top=rock?ROCK_TOP:walls!.top;
      const enter=Math.max(start,near(b,db,j-HALF,j+HALF),near(target.y,dy,-CLEARANCE,top+CLEARANCE));
      const leave=Math.min(end,-near(-b,db,-j-HALF,-j+HALF),-near(-target.y,dy,-top-CLEARANCE,CLEARANCE));
      if(enter<=leave)clear=Math.min(clear,enter);
    }
  }
  return clear*distance;
}
