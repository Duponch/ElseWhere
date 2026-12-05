import * as THREE from 'three/webgpu';
import {texture,varying} from 'three/tsl';
import type {GraphicsStyleContext} from './graphics-style';
import {createStylizedSurfaceTexture} from './stylized-surfaces';
import {bindPersonalizedTexture} from './texture-personalization';
import {PATTERN_SPAN} from './texture-variation';

/** Pastel paint of the continuous surfaces (built floors, linked walls): the
 * same generic texture as the faces of objects and furniture (the first 64²
 * of the painted-surface atlas), so every element of a room shares one
 * Pastel look, as in Gouache. A one-cell face of an object spans
 * PATTERN_SPAN of the texture; a continuous surface keeps that density in
 * world units. Mirrored repetition joins the copies without a seam. Like
 * the generic tile of the atlas, the « drawings only » mode paints it flat. */
export const PASTEL_SURFACE_DENSITY=PATTERN_SPAN;

let white:Uint8Array|undefined;
export function createPastelSurfaceTexture(context:GraphicsStyleContext|undefined):{map:THREE.DataTexture;release:()=>void} {
  const map=createStylizedSurfaceTexture(),paint=map.image.data as Uint8Array;
  map.wrapS=map.wrapT=THREE.MirroredRepeatWrapping;map.name='pastel-continuous-surface64';
  const release=bindPersonalizedTexture(context,map,(_enabled,mode)=>mode==='drawings'?(white??=new Uint8Array(paint.length).fill(255)):paint);
  return {map,release};
}

/** RGB multiplier of the Pastel paint at a world-plane coordinate (cells). */
export function pastelSurfaceNode(map:THREE.Texture,planar:THREE.Node<'vec2'>):THREE.Node<'vec3'> {
  return texture(map,varying(planar.mul(PASTEL_SURFACE_DENSITY))).rgb;
}
