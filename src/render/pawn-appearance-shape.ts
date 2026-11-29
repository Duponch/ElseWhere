import { BODY_TYPES, HEAD_TYPES, HAIR_STYLES, BEARD_STYLES, type PawnAppearance, type HairShape, type BeardShape } from '../sim/pawn-appearance';
import {HUMAN_REFERENCE_SCALE} from './origami/human-geometry';

export const HAIR_PART_COUNT=15;
export const BEARD_PART_COUNT=5;
const bits=(...parts:number[])=>parts.reduce((n,i)=>n|2**i,0);
export const HAIR_MASKS:Record<HairShape,number>={
  short:bits(0,1,4,5),swept:bits(0,1,3,4,5),tails:bits(0,1,2,6,8,9),afro:bits(0,1,4,5,11,12,13),
  long:bits(0,1,2,6,8,9),bun:bits(0,1,7,4,5),messy:bits(0,1,2,4,5,12,13),
  wavy:bits(0,1,2,6,8,9,11),curly:bits(0,1,4,5,11,12,13),fringe:bits(0,1,2,4,5),
  bowl:bits(0,1,2,4,5),shaved:bits(14),mohawk:bits(10,14),
};
export const BEARD_MASKS:Record<BeardShape,number>={none:0,full:bits(0,1,3,4),goatee:bits(1,2),long:bits(0,1,2,3,4),moustache:bits(1),chops:bits(3,4),stubble:bits(0)};
export function appearanceShape(a:PawnAppearance):readonly [number,number,number,number] {
  return [BODY_TYPES.findIndex(b=>b.id===a.bodyType),HEAD_TYPES.findIndex(h=>h.id===a.headType),
    HAIR_MASKS[HAIR_STYLES.find(h=>h.id===a.hair)!.shape],BEARD_MASKS[BEARD_STYLES.find(b=>b.id===a.beard)!.shape]];
}
export const BODY_PROPORTIONS = [
  [1.02,.97,1.00,1.00], [.93,.87,1.08,.95], [.86,.80,.86,.80], [1.24,1.06,1.09,1.15], [1.20,1.49,1.30,1.38],
] as const; // shoulder, waist, hip, depth

export const HUMAN_WAIST_Y=.79*HUMAN_REFERENCE_SCALE;
export const HUMAN_CHEST_SPAN=.315*HUMAN_REFERENCE_SCALE;
export const HUMAN_PELVIS_END=.67*HUMAN_REFERENCE_SCALE;
export const HUMAN_JAW_END=1.402*HUMAN_REFERENCE_SCALE;
export const HUMAN_BUST_DEPTH=.31;

/** Numerical counterpart of the bind deformation used by the resident rig.
 * The chest and all of its clothing share the same front-only deformation. */
export function humanBindMorph([x,y,z]:readonly [number,number,number],bone:number,body:number,head:number):readonly [number,number,number] {
  const female=head>=6;
  if(bone===1){
    const jaw=head%3;
    const width=(head%6>=3?.87:1)*(female?.97:1)*(y<HUMAN_JAW_END?(jaw===1?.84:jaw===2?1.12:1):1);
    return [x*width,y,z];
  }
  const [shoulder,waist,hip,depth]=BODY_PROPORTIONS[body]!;
  const chest=Math.max(0,Math.min(1,(y-HUMAN_WAIST_Y)/HUMAN_CHEST_SPAN));
  const width=bone>=4||bone===0&&y<HUMAN_PELVIS_END?hip:bone>=2?shoulder:waist+(shoulder-waist)*chest;
  const bust=female&&bone===0?Math.max(z,0)*chest*HUMAN_BUST_DEPTH:0;
  return [x*width,y,z*depth+bust];
}

const PAWN_COLORS=[0xeab969,0x639eac,0xc57c65,0x809864,0xaa8db2];
export const pawnBaseColor=(id:number):number=>PAWN_COLORS[id%PAWN_COLORS.length]!;
