import type {Cell} from './types.ts';

/** Pure installed Core facts. No runtime, navigation or filth dependency. */
export const CRATERS_439={
 'crater-small':{def:'CraterSmall',size:2,work:1250},
 'crater-medium':{def:'CraterMedium',size:3,work:2500},
 'crater-large':{def:'CraterLarge',size:5,work:6250},
} as const;
export type CraterKind439=keyof typeof CRATERS_439;
export const isCrater439=(v:unknown):v is CraterKind439=>v==='crater-small'||v==='crater-medium'||v==='crater-large';
export function craterCells439(c:Cell&{kind:CraterKind439}):Cell[]{const size=CRATERS_439[c.kind].size;return Array.from({length:size*size},(_,i)=>({x:c.x+i%size,z:c.z+Math.floor(i/size)}));}
