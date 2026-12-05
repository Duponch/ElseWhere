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
