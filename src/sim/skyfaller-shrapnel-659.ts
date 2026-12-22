import {addFilth} from './filth.ts';
import {filthAtCell379} from './filth-directory-379.ts';
import {groundPile} from './ground-placement.ts';
import {addMaterial,materialCanFit} from './materials.ts';
import {blockedCells} from './pathfinding.ts';
import {isRoofed} from './roof-rules.ts';
import {notices659} from './notices-659.ts';
import {VerseRand,hashCombineInt,stableStringHash} from './verse-rand.ts';
import type {Cell,World} from './types.ts';

/* SkyfallerShrapnelUtility (schema 659): a crashing ship part or a meteorite
 * throws slag and rubble around it, far behind and a little to the sides. */

type Curve=readonly (readonly [number,number])[];
/** ShrapnelAngleDistribution and ShrapnelDistanceFromAngle. */
export const SHRAPNEL_ANGLE_659:Curve=[[0,0],[.1,90],[.25,135],[.5,180],[.75,225],[.9,270],[1,360]];
export const SHRAPNEL_DISTANCE_659:Curve=[[0,6],[90,4],[135,4],[180,30],[225,4],[270,4],[360,6]];
/** SkyfallerProperties: metalShrapnelCountRange, rubbleShrapnelCountRange and
 * shrapnelDistanceFactor of CrashedShipPartIncoming and MeteoriteIncoming. */
export const SHRAPNEL_COUNTS_659={metal:[6,10],rubble:[300,400]} as const;
export const SHRAPNEL_FACTOR_659={'ship-part':1,meteorite:.2} as const;

const at=(curve:Curve,x:number):number=>{
  for(let i=1;i<curve.length;i++){
    const [x1,y1]=curve[i-1]!,[x2,y2]=curve[i]!;
    if(x<=x2)return y1+(y2-y1)*(x-x1)/(x2-x1);
  }
  return curve.at(-1)![1];
};
export function shrapnelCell659(center:Cell,direction:number,factor:number,random:{readonly value:number}):Cell {
  const angle=at(SHRAPNEL_ANGLE_659,random.value),distance=at(SHRAPNEL_DISTANCE_659,angle)*random.value*factor,radians=(angle+direction-90)*Math.PI/180;
  return {x:center.x+Math.trunc(Math.sin(radians)*distance),z:center.z+Math.trunc(Math.cos(radians)*distance)};
}

/** Skyfaller.Impact, after the explosion has been queued. */
export function throwShrapnel659(world:World,center:Cell,source:keyof typeof SHRAPNEL_FACTOR_659,id:number):void {
  if(!notices659(world))return;
  const random=new VerseRand(hashCombineInt(hashCombineInt(world.seed,world.tick),stableStringHash(`Shrapnel${id}`))),factor=SHRAPNEL_FACTOR_659[source];
  const direction=random.value*360,solid=blockedCells(world,true);
  const good=(c:Cell):boolean=>c.x>=0&&c.z>=0&&c.x<world.width&&c.z<world.height&&!solid[c.z*world.width+c.x]&&!isRoofed(world,c.z*world.width+c.x);
  const {metal,rubble}=SHRAPNEL_COUNTS_659;
  for(let i=random.range(metal[0],metal[1]+1);i>0;i--){
    const cell=shrapnelCell659(center,direction,factor,random),owner={type:'ground',...cell} as const;
    if(good(cell)&&!groundPile(world,cell)&&materialCanFit(world,'chunk',1,owner,'slag-steel-chunk'))addMaterial(world,'chunk',1,owner,'slag-steel-chunk');
  }
  for(let i=random.range(rubble[0],rubble[1]+1);i>0;i--){
    const cell=shrapnelCell659(center,direction,factor,random);
    if(good(cell)&&!filthAtCell379(world,cell).some(f=>f.kind==='building-rubble'))addFilth(world,cell,'building-rubble');
  }
}
