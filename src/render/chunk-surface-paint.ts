import * as THREE from 'three/webgpu';
import { createStylizedSurfaceTexture } from './stylized-surfaces';
import { vec2 } from 'three/tsl';
import { instancedBoxPatternUv } from './texture-variation';

/** Facets already carry a uniform local paint scale. Only the existing
 * instance phase is needed to keep neighboring fragments varied. */
export const chunkPaintUv=()=>instancedBoxPatternUv(vec2(1));

export function createChunkSurfacePaint():THREE.DataTexture {
  const map=createStylizedSurfaceTexture('fragment');
  map.name='Fragments — continuous mineral pigment';
  return map;
}
