import {terrainExtinguishesFire256} from './natural-terrain-runtime-256.ts';
import {canStopAt} from './pathfinding.ts';
import {notices659} from './notices-659.ts';
import {VerseRand,hashCombineInt,stableStringHash} from './verse-rand.ts';
import type {Cell,Pawn,World} from './types.ts';

/* JobGiver_JumpInWater with RCellFinder.TryFindRandomCellNearWith (schema 659):
 * a burning person first looks for water at random around them. */
export const WATER_START_RADIUS_659=5,WATER_MAX_RADIUS_659=[10,16] as const,WATER_TRIES_659=30;

const wet=(world:World,c:Cell):boolean=>terrainExtinguishesFire256(world.tiles[c.z*world.width+c.x]!);
/** Already standing in it: the flames go out at their next pulse. */
export const inWater659=(world:World,p:Pawn):boolean=>notices659(world)&&wet(world,p);
/** Thirty draws in a square, then a square half as large again, up to the
 * radius drawn for this search. A cell too deep to stand in is refused here
 * instead of failing the walk. */
export function waterGoal659(world:World,p:Pawn):Cell|undefined {
  if(!notices659(world))return;
  const random=new VerseRand(hashCombineInt(hashCombineInt(world.seed,world.tick),stableStringHash(`JumpInWater${p.id}`)));
  const max=random.range(WATER_MAX_RADIUS_659[0],WATER_MAX_RADIUS_659[1]+1);
  for(let radius=WATER_START_RADIUS_659;;radius=Math.min(Math.trunc(radius*1.5),max)){
    const x0=Math.max(0,p.x-radius),x1=Math.min(world.width-1,p.x+radius),z0=Math.max(0,p.z-radius),z1=Math.min(world.height-1,p.z+radius);
    for(let i=0;i<WATER_TRIES_659;i++){
      const cell={x:random.range(x0,x1+1),z:random.range(z0,z1+1)};
      if(wet(world,cell)&&canStopAt(world,cell))return cell;
    }
    if(radius>=max)return;
  }
}
