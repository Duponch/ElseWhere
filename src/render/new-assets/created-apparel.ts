import type {ModelBuilder} from './model-builder';

/** Garments folded on the ground, in the style of the reference page. The
 * cloth parts take the garment's own colour (its material or dye); trims,
 * buttons and buckles keep their authored colours. */

// Cloth and armour authored at the stuff reference brightness: the body takes
// the exact garment colour, folds and rims a little darker.
const CLOTH=0x6e6151,CLOTH_DARK=0x574c3f,ARMOR=0x63676b,ARMOR_DARK=0x4f5357;
const TRIM=0x3b2618,BUTTON=0xe3b448,FUR=0xe9e2d2,STRAP=0x5c3c24;
const cloth={stuff:true} as const;

export type GarmentCut='tshirt'|'shirt'|'jacket'|'duster'|'parka'|'pants'|'tribalwear'|'tuque'|'robe'|'hood';

export function buildGarment(cut:GarmentCut):(b:ModelBuilder)=>void {
  return b=>{
    switch(cut){
      case 'tshirt':
        b.taper(0.46, 0.36, 0.50, 0.40, 0.06, CLOTH, { pos: [0, 0.03, 0], ...cloth });
        for (const sx of [-0.27, 0.27]) b.taper(0.12, 0.14, 0.14, 0.16, 0.05, CLOTH, { pos: [sx, 0.03, -0.10], rot: [0, sx > 0 ? -0.3 : 0.3, 0], ...cloth });
        b.cyl(0.07, 0.08, 0.02, 8, CLOTH_DARK, { pos: [0, 0.065, -0.15], ...cloth });
        break;
      case 'shirt':
        b.taper(0.46, 0.38, 0.50, 0.42, 0.07, CLOTH, { pos: [0, 0.035, 0], ...cloth });
        b.box(0.24, 0.04, 0.08, CLOTH_DARK, { pos: [0, 0.08, -0.17], ...cloth });
        for (const z of [-0.08, 0.02, 0.12]) b.box(0.03, 0.02, 0.03, 0xf2ecdc, { pos: [0, 0.08, z] });
        break;
      case 'jacket':
        b.taper(0.50, 0.40, 0.54, 0.44, 0.10, CLOTH, { pos: [0, 0.05, 0], ...cloth });
        b.taper(0.30, 0.10, 0.34, 0.12, 0.06, CLOTH_DARK, { pos: [0, 0.12, -0.18], ...cloth });
        for (const z of [-0.06, 0.06]) b.box(0.035, 0.03, 0.035, BUTTON, { pos: [0.05, 0.11, z], mat: 'metal' });
        break;
      case 'duster':
        // The reference's long western coat, laid out: collar, cape, buttons.
        b.taper(0.52, 0.66, 0.58, 0.74, 0.09, CLOTH, { pos: [0, 0.045, 0.06], ...cloth });
        b.taper(0.56, 0.24, 0.50, 0.22, 0.06, CLOTH_DARK, { pos: [0, 0.11, -0.20], ...cloth });
        b.box(0.22, 0.06, 0.10, CLOTH_DARK, { pos: [0, 0.15, -0.30], ...cloth });
        for (const z of [-0.06, 0.08, 0.22]) b.box(0.04, 0.03, 0.04, BUTTON, { pos: [0, 0.10, z], mat: 'metal' });
        break;
      case 'parka':
        b.taper(0.54, 0.46, 0.58, 0.50, 0.16, CLOTH, { pos: [0, 0.08, 0.02], ...cloth });
        b.tor(0.14, 0.05, 6, 10, FUR, { pos: [0, 0.17, -0.20], rot: [Math.PI / 2, 0, 0] });
        for (const x of [-0.14, 0.14]) b.box(0.10, 0.02, 0.30, CLOTH_DARK, { pos: [x, 0.165, 0.06], ...cloth });
        break;
      case 'pants':
        b.box(0.40, 0.06, 0.12, CLOTH_DARK, { pos: [0, 0.03, -0.20], ...cloth });
        for (const sx of [-0.10, 0.10]) b.taper(0.17, 0.42, 0.15, 0.40, 0.06, CLOTH, { pos: [sx, 0.03, 0.06], rot: [0, sx > 0 ? -0.06 : 0.06, 0], ...cloth });
        b.box(0.04, 0.02, 0.04, BUTTON, { pos: [0, 0.07, -0.20], mat: 'metal' });
        break;
      case 'tribalwear':
        b.taper(0.48, 0.44, 0.52, 0.48, 0.07, CLOTH, { pos: [0, 0.035, 0], ...cloth });
        for (let i = 0; i < 5; i++) b.box(0.03, 0.02, 0.10, CLOTH_DARK, { pos: [-0.16 + i * 0.08, 0.02, 0.28], ...cloth });
        b.box(0.50, 0.02, 0.03, STRAP, { pos: [0, 0.075, 0.04] });
        b.oct(0.035, 0xc9592c, { pos: [0.22, 0.08, 0.04] });
        break;
      case 'robe':
        b.taper(0.50, 0.70, 0.56, 0.78, 0.08, CLOTH, { pos: [0, 0.04, 0.04], ...cloth });
        b.box(0.54, 0.03, 0.04, TRIM, { pos: [0, 0.085, 0.02] });
        break;
      case 'hood':
        b.ico(0.20, 0, CLOTH, { pos: [0, 0.10, 0], scale: [1, 0.7, 1.1], ...cloth });
        b.taper(0.30, 0.16, 0.34, 0.20, 0.04, CLOTH_DARK, { pos: [0, 0.02, 0.18], ...cloth });
        break;
      case 'tuque':
        b.cyl(0.17, 0.19, 0.06, 10, CLOTH_DARK, { pos: [0, 0.03, 0], ...cloth });
        b.ico(0.17, 1, CLOTH, { pos: [0, 0.10, 0], scale: [1, 0.75, 1], ...cloth });
        b.ico(0.06, 0, FUR, { pos: [0, 0.24, 0] });
        break;
    }
  };
}

/** Plate armour of its metal or wood: breastplate, pauldrons and a belt. */
export function buildPlateArmor(b:ModelBuilder):void {
  b.taper(0.40, 0.22, 0.48, 0.28, 0.42, ARMOR, { pos: [0, 0.14, 0], rot: [-Math.PI / 2 + 0.25, 0, 0], ...cloth });
  for (const sx of [-0.28, 0.28]) b.taper(0.16, 0.20, 0.20, 0.24, 0.10, ARMOR_DARK, { pos: [sx, 0.10, -0.12], ...cloth });
  b.box(0.42, 0.04, 0.06, STRAP, { pos: [0, 0.08, 0.16] });
  b.box(0.06, 0.05, 0.07, BUTTON, { pos: [0, 0.09, 0.16], mat: 'metal' });
}
/** Simple helmet of its metal: a dome with a brim and a nose guard. */
export function buildSimpleHelmet(b:ModelBuilder):void {
  b.cyl(0.21, 0.22, 0.04, 10, ARMOR_DARK, { pos: [0, 0.02, 0], ...cloth });
  b.ico(0.19, 1, ARMOR, { pos: [0, 0.10, 0], scale: [1, 0.8, 1], ...cloth });
  b.box(0.04, 0.12, 0.04, ARMOR_DARK, { pos: [0, 0.07, 0.20], ...cloth });
}
/** Flak vest: padded panels with straps (the reference armour, no stand). */
export function buildFlakVest(b:ModelBuilder):void {
  b.taper(0.46, 0.34, 0.50, 0.38, 0.10, 0x5c6b48, { pos: [0, 0.05, 0] });
  for (const x of [-0.12, 0.12]) b.box(0.16, 0.05, 0.28, 0x4a5638, { pos: [x, 0.12, 0.02] });
  b.box(0.50, 0.03, 0.05, 0x2c3238, { pos: [0, 0.11, -0.12] });
}
/** Flak helmet: an olive dome with a chin strap. */
export function buildFlakHelmet(b:ModelBuilder):void {
  b.cyl(0.22, 0.23, 0.04, 10, 0x4a5638, { pos: [0, 0.02, 0] });
  b.ico(0.20, 1, 0x5c6b48, { pos: [0, 0.10, 0], scale: [1, 0.75, 1] });
  b.box(0.30, 0.02, 0.03, 0x2c3238, { pos: [0, 0.03, 0.16] });
}
/** Recon and marine armour: the reference's powered plates, laid flat. */
export function buildPoweredArmor(b:ModelBuilder):void {
  b.taper(0.44, 0.28, 0.54, 0.34, 0.36, 0xd8e2ea, { pos: [0, 0.14, 0], rot: [-Math.PI / 2 + 0.2, 0, 0], mat: 'metal' });
  b.box(0.30, 0.10, 0.26, 0x45525e, { pos: [0, 0.24, -0.02], mat: 'metal' });
  for (const sx of [-0.30, 0.30]) b.taper(0.18, 0.22, 0.22, 0.26, 0.14, 0x3a6482, { pos: [sx, 0.07, -0.10], mat: 'metal' });
  b.box(0.20, 0.03, 0.05, 0x52f2ff, { pos: [0, 0.30, 0.10], mat: 'emissive' });
}
/** Recon and marine helmets: the reference helmet with its cyan visor. */
export function buildPoweredHelmet(b:ModelBuilder):void {
  b.taper(0.30, 0.32, 0.34, 0.36, 0.30, 0xe2eaf0, { pos: [0, 0.15, 0], mat: 'metal' });
  b.box(0.26, 0.09, 0.06, 0x52f2ff, { pos: [0, 0.16, 0.17], mat: 'emissive' });
}
/** Utility belts (firefoam pack, smokepop belt): a belt and its canisters. */
export function buildUtilityBelt(canister:number):(b:ModelBuilder)=>void {
  return b=>{
    b.tor(0.22, 0.04, 6, 12, STRAP, { pos: [0, 0.04, 0], rot: [Math.PI / 2, 0, 0] });
    for (const a of [-0.6, 0, 0.6]) b.cyl(0.06, 0.06, 0.16, 8, canister, { pos: [Math.sin(a) * 0.22, 0.08, Math.cos(a) * 0.22] });
    b.box(0.10, 0.08, 0.05, BUTTON, { pos: [0, 0.05, -0.22], mat: 'metal' });
  };
}
/** Cowboy hat on the ground: the reference hat without its stand. */
export function buildCowboyHat(b:ModelBuilder):void {
  b.cyl(0.38, 0.36, 0.045, 10, 0x9c6638, { pos: [0, 0.03, 0], scale: [1.0, 1.0, 1.18], ...cloth });
  b.taper(0.18, 0.24, 0.22, 0.28, 0.20, 0x8a562d, { pos: [0, 0.15, 0], ...cloth });
  b.cyl(0.22, 0.23, 0.05, 8, TRIM, { pos: [0, 0.07, 0] });
  b.box(0.07, 0.06, 0.04, BUTTON, { pos: [0, 0.07, 0.23], mat: 'metal' });
}
/** Bowler hat: a round crown on a narrow curled brim. */
export function buildBowlerHat(b:ModelBuilder):void {
  b.cyl(0.24, 0.25, 0.04, 10, 0x2e2a28, { pos: [0, 0.02, 0], ...cloth });
  b.ico(0.17, 1, 0x3b3532, { pos: [0, 0.10, 0], scale: [1, 0.85, 1], ...cloth });
  b.cyl(0.175, 0.18, 0.04, 10, TRIM, { pos: [0, 0.06, 0] });
}

/** Tribal headdress: a band of its cloth with upright feathers. */
export function buildHeaddress(b:ModelBuilder):void {
  b.tor(0.17, 0.035, 6, 12, CLOTH, { pos: [0, 0.035, 0], rot: [Math.PI / 2, 0, 0], ...cloth });
  [0xc94238, 0xf2c94c, 0xf2ecdc, 0x3a70a8, 0xf2ecdc].forEach((color, i) => {
    const a = -0.8 + i * 0.4;
    b.cone(0.035, 0.30, 4, color, { pos: [Math.sin(a) * 0.17, 0.17, -Math.cos(a) * 0.17], rot: [-0.25, a, 0] });
  });
}
/** Cloth mask: a cloth face cover with its ties. */
export function buildClothMask(b:ModelBuilder):void {
  b.taper(0.26, 0.16, 0.30, 0.20, 0.03, CLOTH, { pos: [0, 0.015, 0], ...cloth });
  for (const sx of [-1, 1]) b.box(0.18, 0.01, 0.02, CLOTH_DARK, { pos: [sx * 0.22, 0.01, -0.04], rot: [0, sx * 0.3, 0], ...cloth });
}
/** War veil: a band with a long draped veil of its cloth. */
export function buildWarVeil(b:ModelBuilder):void {
  b.taper(0.30, 0.44, 0.36, 0.52, 0.03, CLOTH, { pos: [0, 0.015, 0.08], ...cloth });
  b.box(0.34, 0.04, 0.05, CLOTH_DARK, { pos: [0, 0.04, -0.18], ...cloth });
  b.box(0.06, 0.03, 0.06, BUTTON, { pos: [0.12, 0.05, -0.18], mat: 'metal' });
}
/** Wooden war mask: a carved face with eye slits and painted stripes. */
export function buildWarMask(b:ModelBuilder):void {
  b.taper(0.26, 0.30, 0.30, 0.34, 0.06, 0x8f6642, { pos: [0, 0.03, 0], mat: 'wood' });
  for (const x of [-0.06, 0.06]) b.box(0.07, 0.02, 0.025, 0x2a2622, { pos: [x, 0.065, -0.05] });
  for (const x of [-0.09, 0.09]) b.box(0.02, 0.015, 0.14, 0xc94238, { pos: [x, 0.066, 0.06] });
}
