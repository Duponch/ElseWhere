import type {Structure,World} from '../../sim/types';
import type {Placement} from '../primitives';
import {buildingMaterialColor} from '../building-material-color';
import {penBoundaryAxes} from '../pen-parts';
import {ModelBuilder,placeModel,type ModelPart} from './model-builder';

/** Fences of the new asset set, in the reference pen's style: square posts
 * and two plank rails. Rails reach each linked neighbour exactly like the
 * historical fences (same boundary kinds and axes); an isolated post keeps
 * short rails along its axis. One cached model per neighbour mask. */
const POST=0x6b472b,RAIL=0x996b42;
const boundary=(s:Structure):boolean=>s.kind==='fence'||s.kind==='fence-gate'||s.kind==='wall'||s.kind==='door'||s.kind==='autodoor';
export const NEW_PEN_KINDS:ReadonlySet<Structure['kind']>=new Set(['fence','fence-gate','pen-marker']);

function fenceCell(mask:number,isolatedAxis:0|1):(b:ModelBuilder)=>void {
  const left=!!(mask&1),right=!!(mask&2),near=!!(mask&4),far=!!(mask&8);
  const horizontal=left||right,vertical=near||far;
  const axes:(0|1)[]=horizontal&&vertical?[0,1]:[horizontal?0:vertical?1:isolatedAxis];
  return b=>{
    b.box(0.11, 0.88, 0.11, POST, { pos: [0, 0.44, 0], mat: 'wood' });
    b.box(0.15, 0.05, 0.15, POST, { pos: [0, 0.905, 0], mat: 'wood' });
    for (const axis of axes) for (const y of [0.34, 0.68]) {
      const negative = axis === 0 ? left : near, positive = axis === 0 ? right : far;
      const isolated = !negative && !positive, edge = isolated ? 0.39 : 0.5, length = edge - 0.055;
      for (const side of [-1, 1]) if (isolated || (side < 0 ? negative : positive)) {
        const shift = side * (edge + 0.055) / 2;
        b.box(axis === 0 ? length : 0.06, 0.08, axis === 1 ? length : 0.06, RAIL, { pos: [axis === 0 ? shift : 0, y, axis === 1 ? shift : 0], mat: 'wood' });
      }
    }
  };
}
/** Gate posts; the leaves stay the door layer's, which opens them. */
function gatePosts(axis:0|1):(b:ModelBuilder)=>void {
  return b=>{for (const side of [-1, 1]) {
    b.box(0.12, 1.02, 0.12, POST, { pos: [axis === 0 ? side * 0.435 : 0, 0.51, axis === 1 ? side * 0.435 : 0], mat: 'wood' });
    b.box(0.16, 0.05, 0.16, POST, { pos: [axis === 0 ? side * 0.435 : 0, 1.045, axis === 1 ? side * 0.435 : 0], mat: 'wood' });
  }};
}
/** The reference pen marker: a post with a pale sign, without the fence. */
function buildPenMarker(b:ModelBuilder):void {
  b.box(0.12, 1.24, 0.12, 0x5c3c24, { pos: [0, 0.62, 0], mat: 'wood' });
  b.box(0.56, 0.38, 0.06, 0xeee5cf, { pos: [0, 1.06, 0.08] });
  b.box(0.38, 0.06, 0.07, 0x457042, { pos: [0, 1.12, 0.08] });
  b.box(0.28, 0.05, 0.07, 0x785232, { pos: [0, 0.99, 0.08] });
}

const cache=new Map<string,readonly ModelPart[]>();
function model(key:string,build:(b:ModelBuilder)=>void):readonly ModelPart[] {
  let parts=cache.get(key);if(!parts){const b=new ModelBuilder();build(b);parts=b.parts;cache.set(key,parts);}
  return parts;
}

/** Posts, rails and markers of the given fences, gates and pen markers. */
export function newPenParts(world:World,subjects:readonly Structure[],boxes:Placement[],shapes:Placement[]):void {
  const pens=subjects.filter(s=>NEW_PEN_KINDS.has(s.kind));if(!pens.length)return;
  const index=new Set<number>();
  for(const s of world.structures)if(boundary(s))index.add(s.z*world.width+s.x);
  const axes=penBoundaryAxes(world);
  const at=(x:number,z:number)=>x>=0&&z>=0&&x<world.width&&z<world.height&&index.has(z*world.width+x);
  for(const s of pens){
    const state={stuff:buildingMaterialColor(s.material,0x96734a),lit:true},axis=axes.get(s.z*world.width+s.x)??0;
    let parts:readonly ModelPart[];
    if(s.kind==='pen-marker')parts=model('marker',buildPenMarker);
    else if(s.kind==='fence-gate')parts=model(`gate:${axis}`,gatePosts(axis));
    else{
      const mask=(at(s.x-1,s.z)?1:0)|(at(s.x+1,s.z)?2:0)|(at(s.x,s.z-1)?4:0)|(at(s.x,s.z+1)?8:0);
      parts=model(`fence:${mask}:${mask?0:axis}`,fenceCell(mask,axis));
    }
    placeModel(parts,s.x,0,s.z,0,s.id,state,boxes,shapes);
  }
}
