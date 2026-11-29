import type { HumanPoint } from './origami/human-reference';

// Dimensions in the original atelier model units, before the uniform rig scale.
export const HUMAN_CHEST_Y = 1.02;
export const HUMAN_CHEST_RISE = .056;
export const HUMAN_HAIR_RIM = 1.49;
export const HUMAN_HAIR_SIDE_SETBACK = .095;
export const HUMAN_HAIR_BACK_FIT = -1;
export const HUMAN_HAIR_SIDE_FIT = -2;

export function humanTorsoFraction(y: number): number {
  return Math.max(0, Math.min(1, (y - .76) / .44));
}

/** bindPivot.w marks the few vertices that can change. Positive values carry
 * the correction to the original morphed diagonal. Negative values identify
 * the back and side locks that survive below an open rim. */
export function fitHumanBindPoint(
  [x, y, z]: HumanPoint, fit: number, shoulderMinusWaist: number,
  female: boolean, headgear: boolean, scale: number,
): HumanPoint {
  if (fit > 0) return [x + (fit - 1) * shoulderMinusWaist, y, z + (female ? HUMAN_CHEST_RISE * scale : 0)];
  if (fit < 0 && headgear) {
    return [x, Math.min(y, HUMAN_HAIR_RIM * scale), z - (fit === HUMAN_HAIR_SIDE_FIT ? HUMAN_HAIR_SIDE_SETBACK * scale : 0)];
  }
  return [x, y, z];
}
