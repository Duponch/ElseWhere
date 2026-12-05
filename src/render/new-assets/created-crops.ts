import * as THREE from 'three/webgpu';
import type {ResidentCropKind} from '../flora-presentation';
import type {NaturalPaintMotif} from '../natural-surface-art';
import {ModelBuilder,type ModelPart} from './model-builder';
import {createPropGeometry} from './prop-shapes';

/** One crop plant per cell, after the fields of the reference page (their
 * soil box is the growing zone's, not the plant's). The crop layer keeps its
 * own growth, ripeness colour and painting: each part only names the motif
 * its pigment uses, read from its authored colour. */

const STEM=0x4ca848,STEM_DARK=0x458c3c,LEAF=0x5ca848,LEAF_LIGHT=0x9ed458,SEED=0xe8cf68,COB=0xf2c94c,TASSEL=0xd9b859;
const HAY=0xd4a842,HAY_LIGHT=0xe6c35c,BUSH=0x498a42,BOLL=0xf7f5f0,CAP=0xb82936,STALK=0xe8dfd0,HOP=0xb7cf7d,POLE=0x6e4c30;

const MOTIFS:Readonly<Record<number,NaturalPaintMotif>>={
  [STEM]:'grass',[STEM_DARK]:'grass',[LEAF]:'leaf',[LEAF_LIGHT]:'leaf',[SEED]:'seed',[COB]:'seed',[TASSEL]:'seed',
  [HAY]:'grass',[HAY_LIGHT]:'grass',[BUSH]:'leaf',[BOLL]:'cotton',[CAP]:'mushroom',[STALK]:'grass',[HOP]:'hop-cone',[POLE]:'grass',
};

const BUILDS:Readonly<Record<ResidentCropKind,(b:ModelBuilder)=>void>>={
  rice:b=>{
    for (const [x, z] of [[-0.16, -0.12], [0.15, 0.13]] as const) {
      b.cyl(0.16, 0.08, 0.46, 6, STEM, { pos: [x, 0.23, z] });
      b.cone(0.12, 0.20, 6, LEAF_LIGHT, { pos: [x, 0.56, z] });
      b.box(0.06, 0.14, 0.06, SEED, { pos: [x + 0.05, 0.64, z], rot: [0.3, 0, 0.35] });
    }
  },
  corn:b=>{
    b.cyl(0.05, 0.065, 1.42, 6, STEM_DARK, { pos: [0, 0.71, 0] });
    b.box(0.42, 0.05, 0.12, LEAF, { pos: [0.10, 0.62, 0], rot: [0, 0.5, 0.30] });
    b.box(0.40, 0.05, 0.12, LEAF, { pos: [-0.10, 0.92, 0.02], rot: [0, -0.6, -0.30] });
    b.cyl(0.06, 0.05, 0.26, 6, COB, { pos: [0.09, 0.86, 0.06], rot: [0.2, 0, -0.4] });
    b.cone(0.08, 0.22, 5, TASSEL, { pos: [0, 1.52, 0] });
  },
  haygrass:b=>{
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1, x = Math.cos(a) * 0.16, z = Math.sin(a) * 0.16;
      b.cone(0.20, 0.66, 6, HAY, { pos: [x, 0.33, z], rot: [0.08 * Math.cos(a), a, 0.08 * Math.sin(a)] });
      b.cone(0.14, 0.50, 5, HAY_LIGHT, { pos: [x * 0.4, 0.25, z * 0.4 + 0.04] });
    }
  },
  cotton:b=>{
    b.cyl(0.04, 0.05, 0.24, 6, STEM_DARK, { pos: [0, 0.12, 0] });
    b.ico(0.30, 0, BUSH, { pos: [0, 0.40, 0] });
    for (const [x, y, z] of [[-0.16, 0.54, 0.14], [0.18, 0.52, 0.10], [0.02, 0.64, -0.10], [-0.14, 0.44, -0.18], [0.16, 0.42, -0.16]] as const) b.ico(0.095, 0, BOLL, { pos: [x, y, z] });
  },
  potato:b=>{
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26, x = Math.cos(a) * 0.18, z = Math.sin(a) * 0.18;
      b.oct(0.20, i % 2 ? LEAF : BUSH, { pos: [x, 0.20 + (i % 2) * 0.08, z], rot: [0, a, 0], scale: [1, 0.55, 1.2] });
    }
    b.ico(0.05, 0, BOLL, { pos: [0, 0.40, 0] });
  },
  hops:b=>{
    b.cyl(0.035, 0.05, 1.15, 5, POLE, { pos: [0, 0.575, 0] });
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4, x = Math.cos(a) * 0.19, z = Math.sin(a) * 0.19, y = 0.26 + i * 0.17;
      b.oct(0.19, LEAF, { pos: [x, y, z], rot: [0, a, 0], scale: [1, 0.38, 1.2] });
      if (i > 1) b.cone(0.09, 0.22, 5, HOP, { pos: [x * 0.85, y - 0.08, z * 0.85], rot: [Math.PI, 0, 0] });
    }
  },
  devilstrand:b=>{
    for (const [x, z, s] of [[0, 0, 1.0], [-0.22, 0.18, 0.65], [0.20, -0.16, 0.72]] as const) {
      b.cyl(0.06 * s, 0.08 * s, 0.30 * s, 7, STALK, { pos: [x, 0.15 * s, z] });
      b.cone(0.26 * s, 0.20 * s, 8, CAP, { pos: [x, 0.38 * s, z] });
    }
  },
};

const unit=new THREE.BoxGeometry(1,1,1);
/** The new crop's parts as separate non-indexed geometries in the crop's
 * own space, with the motif each part's pigment uses. */
export function newCropParts(kind:ResidentCropKind):{geometries:THREE.BufferGeometry[];motifs:NaturalPaintMotif[]} {
  const b=new ModelBuilder([0,0,0],false);BUILDS[kind](b);
  return {geometries:b.parts.map(partGeometry),motifs:b.parts.map(part=>MOTIFS[part.color]??'leaf')};
}
function partGeometry(part:ModelPart):THREE.BufferGeometry {
  const source=part.shape?createPropGeometry(part.shape):unit.clone().toNonIndexed();
  const geometry=source.index?source.toNonIndexed():source;
  if(geometry!==source)source.dispose();
  for(const name of Object.keys(geometry.attributes))if(name!=='position'&&name!=='normal'&&name!=='uv')geometry.deleteAttribute(name);
  return geometry.applyMatrix4(part.matrix);
}
