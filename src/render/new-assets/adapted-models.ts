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

/** The reference launch pad split as the game builds it: the fuelled launcher
 * (1×2, tanks at the back) and the pod on its own cell. */
export function buildPodLauncher(b:ModelBuilder):void {
  b.box(0.92, 0.20, 1.86, 0x3b444e, { pos: [0, 0.10, 0], mat: 'metal' });
  b.box(0.94, 0.08, 0.04, 0xffffff, { pos: [0, 0.10, 0.94], mat: 'hazard' });
  b.box(0.78, 0.56, 1.10, 0x5c6875, { pos: [0, 0.48, -0.30], mat: 'metal' });
  for (const sx of [-0.20, 0.20]) b.cyl(0.17, 0.17, 0.96, 8, 0xd66a24, { pos: [sx, 0.90, -0.30], rot: [Math.PI / 2, 0, 0] });
  b.box(0.10, 0.10, 0.70, 0x2c3238, { pos: [0, 0.30, 0.58], mat: 'metal' });
}
export function buildTransportPodCapsule(b:ModelBuilder):void {
  b.cyl(0.40, 0.46, 0.20, 10, 0x454f59, { pos: [0, 0.10, 0], mat: 'metal' });
  b.cyl(0.34, 0.40, 0.74, 10, 0xdce4eb, { pos: [0, 0.57, 0], mat: 'metal' });
  b.cone(0.34, 0.40, 10, 0xc94238, { pos: [0, 1.14, 0] });
  b.box(0.20, 0.16, 0.06, 0x62f2ff, { pos: [0, 0.70, 0.37], mat: 'emissive' });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    b.box(0.05, 0.34, 0.20, 0x525d69, { pos: [Math.cos(a) * 0.42, 0.30, Math.sin(a) * 0.42], rot: [0, -a, 0], mat: 'metal' });
  }
}

/** Spike trap: a frame of sharpened wooden stakes. */
export function buildSpikeTrap(b:ModelBuilder):void {
  b.box(0.84, 0.06, 0.84, 0x5c3e26, { pos: [0, 0.03, 0], mat: 'wood' });
  for (const sx of [-0.27, 0, 0.27]) for (const sz of [-0.27, 0, 0.27]) b.cone(0.07, 0.42, 4, 0x996b42, { pos: [sx, 0.27, sz], rot: [(sz) * 0.5, 0, -(sx) * 0.5], mat: 'wood' });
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

/** The reference stellar reactor stretched to the game's 6×7 reactor: the
 * same pillars, glass chamber and gold ring on a longer plinth. The fusion
 * core shows the reactor's real phase (dark until started, amber while it
 * starts, blue once running). */
export type ShipReactorPhase='idle'|'starting'|'running';
export function buildShipReactor6x7(phase:ShipReactorPhase):(b:ModelBuilder)=>void {
  return b=>{
    b.box(5.86, 0.28, 6.86, 0x303842, { pos: [0, 0.14, 0], mat: 'metal' });
    for (const sz of [-3.02, 3.02]) {
      b.box(4.80, 0.52, 0.66, 0xd8e2ea, { pos: [0, 0.52, sz], mat: 'metal' });
      b.box(4.84, 0.08, 0.20, 0xe3b448, { pos: [0, 0.80, sz], mat: 'metal' });
    }
    b.cyl(2.50, 2.72, 0.46, 12, 0xd8e2ea, { pos: [0, 0.50, 0], mat: 'metal' });
    for (const sx of [-1.98, 1.98]) for (const sz of [-1.98, 1.98]) {
      b.taper(0.66, 0.66, 0.96, 0.96, 2.40, 0xe2eaf0, { pos: [sx, 1.48, sz], mat: 'metal' });
      b.box(0.24, 1.98, 0.70, 0xe3b448, { pos: [sx * 0.92, 1.48, sz * 0.92], rot: [0, Math.atan2(sx, sz), 0], mat: 'metal' });
    }
    b.cyl(1.70, 1.86, 0.36, 12, 0x45505c, { pos: [0, 2.72, 0], mat: 'metal' });
    b.cyl(1.40, 1.40, 1.86, 12, 0x7ef2ff, { pos: [0, 1.68, 0], mat: 'glass' });
    b.tor(1.92, 0.15, 6, 16, 0xe3b448, { pos: [0, 1.68, 0], rot: [Math.PI / 2, 0, 0], mat: 'metal' });
    if (phase === 'idle') b.ico(0.80, 1, 0x4f5e68, { pos: [0, 1.68, 0], mat: 'metal' });
    else {
      b.ico(0.80, 1, phase === 'running' ? 0x4ef4ff : 0xffc45e, { pos: [0, 1.68, 0], mat: 'emissive' });
      if (phase === 'running') b.tor(1.12, 0.09, 6, 14, 0xffffff, { pos: [0, 1.68, 0], rot: [0.6, 0.4, 0], mat: 'emissive' });
    }
    b.box(1.12, 0.40, 0.14, 0x334c58, { pos: [0, 1.04, 3.40], mat: 'metal' });
    b.box(0.74, 0.14, 0.03, phase === 'running' ? 0x9bf5c9 : phase === 'starting' ? 0xffc45e : 0x5b6f78, { pos: [0, 1.07, 3.48], mat: phase === 'idle' ? 'metal' : 'emissive' });
  };
}
