import type { HumanPoint } from './origami/human-reference';
import {fitHumanHairPoint} from './human-headgear-fit';
export {HUMAN_HAIR_BACK_FIT,HUMAN_HAIR_SIDE_FIT} from './human-headgear-fit';

// Dimensions in the original atelier model units, before the uniform rig scale.
export const HUMAN_CHEST_Y = 1.02;
export const HUMAN_CHEST_RISE = .056;

export function humanTorsoFraction(y: number): number {
  return Math.max(0, Math.min(1, (y - .76) / .44));
}

/** bindPivot.w marks the few vertices that can change. Positive values carry
 * the correction to the original morphed diagonal. Negative values identify
 * the cropped hairline and locks fitted to an open headgear's own rim. */
export function fitHumanBindPoint(
  [x, y, z]: HumanPoint, fit: number, shoulderMinusWaist: number,
  female: boolean, headgear: number | false, scale: number, headWidth=1,
): HumanPoint {
  if (fit > 0) return [x + (fit - 1) * shoulderMinusWaist, y, z + (female ? HUMAN_CHEST_RISE * scale : 0)];
  if (fit < 0 && headgear) {
    return fitHumanHairPoint([x,y,z],fit,headgear,scale,headWidth);
  }
  return [x, y, z];
}
