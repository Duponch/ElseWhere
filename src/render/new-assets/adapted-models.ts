import type {ModelBuilder} from './model-builder';

/** Reference models adapted to the game's own structures. Same style and
 * pieces as the reference; only what the game draws separately is removed. */

/** Reference grave while it waits for a body: the same frame and stele over
 * an open pit, without the mound and the flowers. */
export function buildGraveEmpty(b:ModelBuilder):void {
  b.box(0.88, 0.06, 1.84, 0x5c5347, { pos: [0, 0.03, 0] });
  b.box(0.70, 0.03, 1.40, 0x2c251c, { pos: [0, 0.065, 0.10] });
  b.box(0.68, 0.18, 0.26, 0x7a7e82, { pos: [0, 0.18, -0.70] });
  b.taper(0.46, 0.14, 0.56, 0.18, 0.86, 0x9ca2a8, { pos: [0, 0.68, -0.70] });
}

/** Reference battery without its fixed gauge: a dark display where the real
 * stored charge lights its four segments (effect anchors gauge0..3). */
export function buildBatteryWithDisplay(b:ModelBuilder):void {
  b.box(0.86, 0.12, 1.82, 0x2f363e, { pos: [0, 0.06, 0], mat: 'metal' });
  b.box(0.78, 0.62, 1.68, 0x5c6773, { pos: [0, 0.42, 0], mat: 'metal' });
  b.taper(0.68, 1.54, 0.78, 1.68, 0.12, 0x7f8c99, { pos: [0, 0.79, 0], mat: 'metal' });
  b.cyl(0.09, 0.10, 0.16, 7, 0xc94238, { pos: [-0.20, 0.91, -0.54] });
  b.cyl(0.09, 0.10, 0.16, 7, 0x3a70a8, { pos: [0.20, 0.91, -0.54] });
  b.box(0.28, 0.02, 0.80, 0x1f262c, { pos: [0, 0.86, 0.235], mat: 'metal' });
}

/** Reference wind turbine raised to the hub of the game's turning blades
 * (the wind layer draws and turns them): mast, nacelle and tail fin. */
export function buildWindTurbineMast(b:ModelBuilder):void {
  const lift = 0.17;
  b.cyl(0.86, 0.96, 0.24, 8, 0x464e57, { pos: [0, 0.12, 0], mat: 'metal' });
  b.cyl(0.18, 0.36, 3.2 + lift, 8, 0xd8dfe6, { pos: [0, 1.84 + lift / 2, 0] });
  b.cyl(0.21, 0.23, 0.26, 8, 0xc94238, { pos: [0, 2.95 + lift, 0] });
  b.taper(0.42, 0.98, 0.48, 1.12, 0.44, 0xd8dfe6, { pos: [0, 3.56 + lift, -0.08] });
  b.box(0.06, 0.56, 0.62, 0xc94238, { pos: [0, 3.64 + lift, -0.92] });
  b.oct(0.07, 0xff4c42, { pos: [0, 3.86 + lift, -0.25], mat: 'emissive' });
  b.cone(0.20, 0.38, 8, 0x3b444d, { pos: [0, 3.56 + lift, 0.66], rot: [Math.PI / 2, 0, 0], mat: 'metal' });
}

/** Reference dining table (4×2) without its four chairs: chairs are their
 * own structures in the game. */
export function buildDiningTableWithoutChairs(b:ModelBuilder):void {
  for (const sx of [-1.52, 1.52]) for (const sz of [-0.58, 0.58]) b.box(0.12, 0.74, 0.12, 0x5c3e26, { pos: [sx, 0.37, sz], mat: 'wood' });
  b.box(3.56, 0.10, 1.52, 0x996b42, { pos: [0, 0.79, 0], mat: 'wood' });
  b.box(3.30, 0.08, 0.06, 0x70492b, { pos: [0, 0.70, -0.70], mat: 'wood' });
  b.box(3.30, 0.08, 0.06, 0x70492b, { pos: [0, 0.70, 0.70], mat: 'wood' });
  for (const px of [-0.85, 0.85]) for (const pz of [-0.42, 0.42]) b.cyl(0.16, 0.13, 0.03, 8, 0xebe8e0, { pos: [px, 0.855, pz] });
  b.cyl(0.24, 0.20, 0.05, 8, 0xd4a448, { pos: [0, 0.865, 0], mat: 'metal' });
}
