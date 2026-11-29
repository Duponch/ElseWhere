import type { Object3D } from 'three';
import { castsFamily, SHADOW_FAMILIES, type ShadowFamily, type ShadowSettings } from './shadow-settings';

// Layer 0 still controls the visible draw. The two map shadow cameras use the
// other bits, so Three can reject excluded casters in its ordinary culling.
const familyBits = Object.fromEntries(SHADOW_FAMILIES.map(({ id }, index) => [id, 1 << (index + 8)])) as Record<ShadowFamily, number>;
export const SHADOW_FAMILY_BITS = Object.values(familyBits).reduce((mask, bit) => mask | bit, 0);
// Three inherits the view's layers if the shadow camera has no higher bits.
const noCasters = 1 << 30;

export function markShadowFamily(object: Object3D, family: ShadowFamily): void {
  object.layers.mask |= familyBits[family];
}

export function shadowCasterMask(settings: ShadowSettings, warmup = false): number {
  let mask = noCasters;
  for (const { id } of SHADOW_FAMILIES) if (warmup || castsFamily(settings, id)) mask |= familyBits[id];
  return mask;
}
