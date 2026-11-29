/** Paper/fill mask coordinates that keep world proportions on rectangular
 * faces. The historical mask is authored for a square face: its irregular
 * unpainted border and its paper grain occupy a fixed fraction of [0,1]².
 * Sampling it with the raw face UV of a long table top, a bed side or a wall
 * stretched that border along the long axis. Each axis is now sliced in world
 * units against one reference length R: the first and last R/2 keep the
 * square mapping (same border thickness on every edge), the middle runs a
 * continuous mirrored band of the mask interior at the same scale, so the
 * irregular contour is neither stretched nor seamed. A square face (L = R)
 * keeps exactly its previous coordinates. Pure vertex/fragment arithmetic:
 * no texture, attribute or draw is added. */
import type * as THREE from 'three/webgpu';
import {float,vec2} from 'three/tsl';

/** Floors use the interior of the paper, following a continuous diagonal
 * field across both cell and chunk boundaries. The ink owns the perimeter
 * and joints, so there is no paper border to restart on individual panels. */
export function continuousPaintMaskUvNode(planar:THREE.Node<'vec2'>):THREE.Node<'vec2'> {
  const phase=vec2(planar.x.add(planar.y.mul(.37)).mul(.173),planar.y.sub(planar.x.mul(.21)).mul(.137));
  return phase.fract().mul(2).sub(1).abs().mul(.44).add(.28);
}

/** Half range of the mirrored middle band, around the mask centre. */
export const FACE_MASK_MIDDLE_AMPLITUDE=.2;

/** CPU reference of {@link physicalFaceMaskAxisNode}, for tests and tools. */
export function physicalFaceMaskAxis(x:number,length:number,reference:number):number {
  const scale=1/Math.max(reference,1e-6),span=Math.max(length,1e-6)*scale;
  const left=x*scale,right=span-left,wing=span<1?span/4:.5;
  if(left<=wing)return left;
  if(right<=wing)return 1-right;
  if(span<1)return wing+(1-2*wing)*(left-wing)/(span-2*wing);
  const wave=(Math.min(left,right)-.5)/FACE_MASK_MIDDLE_AMPLITUDE;
  return .5+FACE_MASK_MIDDLE_AMPLITUDE*(1-Math.abs((wave+1)%4-2));
}

/** One axis: position x in [0,L] world units, reference R (same units). For
 * L < R a continuous middle transition keeps the ends at the reference scale. */
export function physicalFaceMaskAxisNode(x:THREE.Node<'float'>,length:THREE.Node<'float'>,reference:THREE.Node<'float'>):THREE.Node<'float'> {
  const scale=reference.max(1e-6).reciprocal(),span=length.max(1e-6).mul(scale).toVar();
  const left=x.mul(scale).toVar(),right=span.sub(left).toVar(),short=span.lessThan(1);
  const wing=short.select(span.mul(.25),float(.5)).toVar();
  const phase=left.min(right).sub(.5).div(FACE_MASK_MIDDLE_AMPLITUDE);
  const wave=float(1).sub(phase.add(1).mod(4).sub(2).abs());
  const band=wave.mul(FACE_MASK_MIDDLE_AMPLITUDE).add(.5);
  const transition=left.sub(wing).mul(float(1).sub(wing.mul(2))).div(span.sub(wing.mul(2)).max(1e-6)).add(wing);
  return left.lessThanEqual(wing).select(left,right.lessThanEqual(wing).select(float(1).sub(right),short.select(transition,band)));
}

/** Face mask UV from the raw [0,1]² face UV and its physical metric (A,C,D)
 * (see physicalPaintMetric): A is the face width, D its height. The shorter
 * side is the reference, so borders are equally thick along both axes and a
 * square face is unchanged. Callers must only pass faces whose raw UV spans
 * one planar rectangle (unit boxes, door leaves, capsule panels). */
export function physicalFaceMaskUvNode(raw:THREE.Node<'vec2'>,metric:THREE.Node<'vec3'>):THREE.Node<'vec2'> {
  const width=metric.x.max(1e-6),height=metric.z.max(1e-6),reference=width.min(height);
  return vec2(physicalFaceMaskAxisNode(raw.x.mul(width),width,reference),physicalFaceMaskAxisNode(raw.y.mul(height),height,reference));
}
