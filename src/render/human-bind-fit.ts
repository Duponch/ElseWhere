import type { HumanPoint } from './origami/human-reference';
import {fitHumanHairPoint} from './human-headgear-fit';
export {HUMAN_HAIR_BACK_FIT,HUMAN_HAIR_SIDE_FIT} from './human-headgear-fit';

// Dimensions in the original atelier model units, before the uniform rig scale.
export const HUMAN_CHEST_Y = 1.02;
export const HUMAN_CHEST_RISE = .135;
export const HUMAN_CHEST_PEAK_X = .115;
export const HUMAN_CHEST_EDGE_X = .218;
export const HUMAN_CHEST_LOWER_Y = .91;
export const HUMAN_CHEST_UPPER_Y = 1.125;
export const HUMAN_CHEST_STEPS = 64;

/** Fractional projection of the crest, in the unscaled rig. The sternum and
 * the outer facets taper into the same profile in every clothing layer. */
export function humanChestRise(x:number,y:number):number {
  const width=Math.abs(x);
  const across=width<=HUMAN_CHEST_PEAK_X
    ? .34+.66*width/HUMAN_CHEST_PEAK_X
    : Math.max(0,(HUMAN_CHEST_EDGE_X-width)/(HUMAN_CHEST_EDGE_X-HUMAN_CHEST_PEAK_X));
  const height=Math.max(0,Math.min(
    (y-HUMAN_CHEST_LOWER_Y)/(HUMAN_CHEST_Y-HUMAN_CHEST_LOWER_Y),
    (HUMAN_CHEST_UPPER_Y-y)/(HUMAN_CHEST_UPPER_Y-HUMAN_CHEST_Y),
  ));
  return Math.round(across*height*HUMAN_CHEST_STEPS);
}

/** An open coat keeps its own thickness on a large body. Its panels follow
 * the body depth only within this half-depth (atelier units, before the rig
 * scale, just inside the vest front); beyond it they are carried, not
 * stretched. Bodies at or below unit depth keep the plain proportional morph. */
export const COAT_BODY_HALF_DEPTH = .19;
export function coatDepth(z: number, depth: number, scale: number): number {
  if (depth <= 1) return z * depth;
  const half = COAT_BODY_HALF_DEPTH * scale;
  return z + Math.max(-half, Math.min(half, z)) * (depth - 1);
}

export function humanTorsoFraction(y: number): number {
  return Math.max(0, Math.min(1, (y - .76) / .44));
}

/** bindPivot.w marks the few vertices that can change. Positive values carry
 * the correction to the original morphed diagonal and the chest profile.
 * Negative values identify
 * the cropped hairline and locks fitted to an open headgear's own rim. */
export function fitHumanBindPoint(
  [x, y, z]: HumanPoint, fit: number, shoulderMinusWaist: number,
  female: boolean, headgear: number | false, scale: number, headWidth=1,
): HumanPoint {
  if (fit > 0) {
    const rise=Math.floor(fit*.5);
    return [x + (fit - 2*rise - 1) * shoulderMinusWaist, y, z + (female ? rise*HUMAN_CHEST_RISE*scale/HUMAN_CHEST_STEPS : 0)];
  }
  if (fit < 0 && headgear) {
    return fitHumanHairPoint([x,y,z],fit,headgear,scale,headWidth);
  }
  return [x, y, z];
}
