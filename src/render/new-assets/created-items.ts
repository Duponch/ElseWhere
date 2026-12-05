import type {ModelBuilder} from './model-builder';

/** Items created in the style of the reference page for item kinds the page
 * does not cover. Local origin on the ground, about one cell wide. */

const GOLD=0xebc046,GOLD_LIGHT=0xf7cf58,SILVER=0xd4dde6,SILVER_LIGHT=0xe2ebf2;

/** Herbal medicine: a bundle of healroot tied with twine beside two leaves. */
export function buildHerbalMedicine(b:ModelBuilder):void {
  for (let i = 0; i < 5; i++) b.cyl(0.035, 0.04, 0.42, 6, i % 2 ? 0x6f9a4a : 0x5c8a3c, { pos: [-0.04 + (i - 2) * 0.05, 0.05, 0.02], rot: [Math.PI / 2, 0.12 * (i - 2), 0] });
  b.cyl(0.13, 0.13, 0.05, 8, 0xb59c6e, { pos: [-0.04, 0.06, 0.02], rot: [Math.PI / 2, 0, 0] });
  b.taper(0.20, 0.10, 0.06, 0.04, 0.03, 0x7fb054, { pos: [0.22, 0.02, -0.12], rot: [0, 0.5, 0] });
  b.taper(0.18, 0.09, 0.05, 0.04, 0.03, 0x6f9a4a, { pos: [0.24, 0.02, 0.14], rot: [0, -0.4, 0] });
}
/** Gold: the reference bars without the silver coins beside them. */
export function buildGoldBars(b:ModelBuilder):void {
  for (let i = 0; i < 3; i++) b.taper(0.44, 0.16, 0.52, 0.22, 0.13, GOLD, { pos: [0, 0.065, -0.22 + i * 0.22], mat: 'metal' });
  b.taper(0.44, 0.16, 0.52, 0.22, 0.13, GOLD_LIGHT, { pos: [0.02, 0.195, -0.11], rot: [0, 0.18, 0], mat: 'metal' });
  b.taper(0.44, 0.16, 0.52, 0.22, 0.13, GOLD_LIGHT, { pos: [0.02, 0.195, 0.11], rot: [0, -0.10, 0], mat: 'metal' });
}
/** Silver: the reference coin stacks, one fallen over, and a small bar. */
export function buildSilverCoins(b:ModelBuilder):void {
  b.cyl(0.11, 0.11, 0.16, 8, SILVER, { pos: [-0.16, 0.08, 0.14], mat: 'metal' });
  b.cyl(0.11, 0.11, 0.24, 8, SILVER_LIGHT, { pos: [0.10, 0.12, 0.16], mat: 'metal' });
  b.cyl(0.11, 0.11, 0.10, 8, SILVER_LIGHT, { pos: [0.18, 0.05, -0.14], mat: 'metal' });
  b.cyl(0.11, 0.11, 0.03, 8, SILVER, { pos: [-0.12, 0.10, -0.12], rot: [0.5, 0, 0.3], mat: 'metal' });
  b.taper(0.30, 0.12, 0.36, 0.16, 0.10, 0xc5ced6, { pos: [-0.16, 0.05, -0.16], rot: [0, 0.3, 0], mat: 'metal' });
}
/** Simple meal: a clay bowl of stew with a wooden spoon. */
export function buildSimpleMeal(b:ModelBuilder):void {
  b.taper(0.30, 0.30, 0.20, 0.20, 0.14, 0xb07a4c, { pos: [0, 0.07, 0] });
  b.cyl(0.14, 0.14, 0.02, 8, 0x9a6a3a, { pos: [0, 0.135, 0] });
  b.ico(0.06, 0, 0xd8a54a, { pos: [-0.04, 0.15, 0.03] });
  b.ico(0.05, 0, 0x6f9a4a, { pos: [0.05, 0.15, -0.03] });
  b.box(0.04, 0.02, 0.30, 0x8f6642, { pos: [0.20, 0.03, 0.02], rot: [0, 0.3, 0], mat: 'wood' });
}
/** Lavish meal: the fine plate, larger, with a second dish and a cup. */
export function buildLavishMeal(b:ModelBuilder):void {
  b.taper(0.62, 0.46, 0.52, 0.38, 0.12, 0xf2f4f7, { pos: [-0.08, 0.06, 0] });
  b.box(0.24, 0.09, 0.22, 0x9c462e, { pos: [-0.18, 0.145, 0.02] });
  b.ico(0.09, 0, 0x52a848, { pos: [0.06, 0.16, -0.08] });
  b.ico(0.09, 0, 0xe8bd42, { pos: [0.05, 0.16, 0.09] });
  b.ico(0.06, 0, 0xc94238, { pos: [-0.30, 0.16, -0.10] });
  b.cyl(0.08, 0.07, 0.16, 8, 0xe3b448, { pos: [0.32, 0.08, -0.12], mat: 'metal' });
  b.box(0.04, 0.02, 0.26, 0xb8c4cf, { pos: [0.30, 0.02, 0.12], mat: 'metal' });
}
/** Textbook: the reference's navy manual with a paper block. */
export function buildTextbook(b:ModelBuilder):void {
  b.box(0.42, 0.10, 0.32, 0x2c4f7c, { pos: [0, 0.05, 0], rot: [0, 0.22, 0] });
  b.box(0.38, 0.07, 0.28, 0xf2ebd9, { pos: [0.02, 0.055, 0], rot: [0, 0.22, 0] });
  b.box(0.16, 0.012, 0.05, 0xe3b448, { pos: [0, 0.105, 0], rot: [0, 0.22, 0], mat: 'metal' });
}
/** Schematic: the reference's gold folder with its glowing plan. */
export function buildSchematic(b:ModelBuilder):void {
  b.box(0.38, 0.08, 0.28, 0xe3b448, { pos: [0, 0.04, 0], rot: [0, -0.28, 0], mat: 'metal' });
  b.box(0.20, 0.02, 0.14, 0x52f2ff, { pos: [0, 0.09, 0], rot: [0, -0.28, 0], mat: 'emissive' });
}
/** Novel: a closed book with a red cover and gilt band, a second one open. */
export function buildNovel(b:ModelBuilder):void {
  b.box(0.34, 0.07, 0.26, 0x9c3b32, { pos: [-0.08, 0.035, 0.04], rot: [0, 0.18, 0] });
  b.box(0.30, 0.05, 0.22, 0xf2ebd9, { pos: [-0.06, 0.04, 0.04], rot: [0, 0.18, 0] });
  b.box(0.04, 0.072, 0.26, 0xe3b448, { pos: [-0.22, 0.036, 0.01], rot: [0, 0.18, 0], mat: 'metal' });
  b.box(0.20, 0.02, 0.26, 0x2c4f7c, { pos: [0.16, 0.01, -0.10], rot: [0, -0.3, 0] });
  b.box(0.18, 0.02, 0.22, 0xf2ebd9, { pos: [0.16, 0.025, -0.10], rot: [0, -0.3, 0.06] });
}
/** Industrial prosthesis: a simple steel limb with a leather strap. */
export function buildProsthetic(b:ModelBuilder):void {
  b.box(0.68, 0.10, 0.46, 0x5c4a36, { pos: [0, 0.05, 0], mat: 'wood' });
  b.box(0.26, 0.09, 0.11, 0x9aa8b5, { pos: [-0.14, 0.15, 0], rot: [0, 0.18, 0], mat: 'metal' });
  b.cyl(0.055, 0.055, 0.12, 8, 0x5c6773, { pos: [0.02, 0.15, -0.02], rot: [Math.PI / 2, 0, 0], mat: 'metal' });
  b.box(0.24, 0.08, 0.09, 0x9aa8b5, { pos: [0.16, 0.15, 0.04], rot: [0, -0.22, 0], mat: 'metal' });
  b.box(0.06, 0.10, 0.13, 0x7c5434, { pos: [-0.24, 0.16, -0.02], rot: [0, 0.18, 0] });
}
