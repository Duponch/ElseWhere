import type {ModelBuilder} from './model-builder';

/** Raw goods, food and small devices in the style of the reference page.
 * Parts marked "own" take the item's own colour (meat of its animal, cloth of
 * its fibre, stone of its rock): authored at the stuff reference brightness. */

const OWN=0x6e6151,OWN_DARK=0x574c3f,OWN_LIGHT=0x857463;
const own={stuff:true} as const;
const WOOD=0x6e4c30,WOOD_DARK=0x5c3c24,METAL=0x5c6773,METAL_DARK=0x323940,GLASS=0xcfe9ee,GLOW=0x52f2ff,PAPER=0xf2ebd9,STRAW=0xc9a35a;

/** Meat: two raw cuts of the animal's meat, one with its bone. */
export function buildMeat(b:ModelBuilder):void {
  b.taper(0.30, 0.22, 0.34, 0.26, 0.10, OWN, { pos: [-0.08, 0.05, 0.02], rot: [0, 0.3, 0], ...own });
  b.taper(0.24, 0.18, 0.28, 0.22, 0.09, OWN_DARK, { pos: [0.14, 0.045, -0.06], rot: [0, -0.4, 0], ...own });
  b.cyl(0.025, 0.025, 0.22, 6, 0xf2ecdc, { pos: [-0.08, 0.11, 0.02], rot: [0, 0.3, Math.PI / 2] });
  for (const x of [-0.19, 0.03]) b.ico(0.04, 0, 0xf2ecdc, { pos: [x, 0.11, 0.02] });
}
/** Eggs: three eggs of their species' colour in a straw nest. */
export function buildEggs(b:ModelBuilder):void {
  b.tor(0.16, 0.05, 6, 10, STRAW, { pos: [0, 0.04, 0], rot: [Math.PI / 2, 0, 0] });
  for (const [x, z] of [[-0.06, -0.04], [0.06, -0.03], [0, 0.07]] as const) b.ico(0.07, 1, OWN_LIGHT, { pos: [x, 0.09, z], scale: [1, 1.3, 1], ...own });
}
/** Milk: a stoneware jug with a cork. */
export function buildMilk(b:ModelBuilder):void {
  b.cyl(0.13, 0.15, 0.30, 8, 0xe9e4d8, { pos: [0, 0.15, 0] });
  b.cyl(0.06, 0.08, 0.08, 8, 0xd8d2c4, { pos: [0, 0.34, 0] });
  b.cyl(0.045, 0.05, 0.05, 6, 0x9c6e46, { pos: [0, 0.40, 0], mat: 'wood' });
}
/** Insect jelly: amber lumps on a waxy plate. */
export function buildInsectJelly(b:ModelBuilder):void {
  b.cyl(0.24, 0.26, 0.03, 8, 0xc9a35a, { pos: [0, 0.015, 0] });
  for (const [x, z, r] of [[-0.08, -0.04, 0.10], [0.09, 0.02, 0.09], [0, 0.10, 0.08]] as const) b.ico(r, 1, 0xe8b840, { pos: [x, 0.06, z], scale: [1, 0.7, 1] });
}
/** Kibble: an open sack of brown pellets. */
export function buildKibble(b:ModelBuilder):void {
  b.taper(0.34, 0.30, 0.40, 0.36, 0.26, 0xb59c6e, { pos: [0, 0.13, 0] });
  for (const [x, z] of [[-0.06, -0.04], [0.05, 0.03], [0, -0.08], [-0.04, 0.07]] as const) b.dod(0.04, 0x7a5232, { pos: [x, 0.27, z] });
}
/** Pemmican: three bars wrapped in leaves, tied with twine. */
export function buildPemmican(b:ModelBuilder):void {
  for (let i = 0; i < 3; i++) {
    b.box(0.30, 0.07, 0.12, 0x6f8a4a, { pos: [0, 0.035 + (i === 2 ? 0.07 : 0), -0.07 + (i % 2) * 0.14 + (i === 2 ? 0.07 : 0)], rot: [0, i * 0.1, 0] });
    b.box(0.02, 0.075, 0.125, 0xb59c6e, { pos: [0, 0.036 + (i === 2 ? 0.07 : 0), -0.07 + (i % 2) * 0.14 + (i === 2 ? 0.07 : 0)], rot: [0, i * 0.1, 0] });
  }
}
/** Survival meal: two foil packs with a printed band. */
export function buildSurvivalMeal(b:ModelBuilder):void {
  for (const [x, ry] of [[-0.08, 0.2], [0.10, -0.15]] as const) {
    b.taper(0.24, 0.32, 0.26, 0.34, 0.05, 0xb8c4cf, { pos: [x, 0.025, 0], rot: [0, ry, 0], mat: 'metal' });
    b.box(0.25, 0.012, 0.08, 0x5c6b48, { pos: [x, 0.055, 0], rot: [0, ry, 0] });
  }
}
/** Nutrient paste meal: a tray of green paste with a spoon. */
export function buildNutrientPaste(b:ModelBuilder):void {
  b.taper(0.40, 0.30, 0.34, 0.24, 0.07, 0x9aa8b5, { pos: [0, 0.035, 0], mat: 'metal' });
  b.taper(0.30, 0.20, 0.32, 0.22, 0.04, 0x8fb26a, { pos: [0, 0.07, 0] });
  b.box(0.04, 0.02, 0.24, 0xb8c4cf, { pos: [0.24, 0.02, 0], mat: 'metal' });
}
/** Grain (rice): a tied sack with a heap of grain beside it. */
export function buildGrainSack(b:ModelBuilder):void {
  b.taper(0.30, 0.26, 0.36, 0.32, 0.30, 0xc2aa7c, { pos: [-0.06, 0.15, 0] });
  b.cyl(0.06, 0.08, 0.06, 6, 0xb59c6e, { pos: [-0.06, 0.33, 0] });
  b.cyl(0.14, 0.17, 0.06, 8, OWN_LIGHT, { pos: [0.20, 0.03, 0.08], ...own });
}
/** Corn: four cobs with their husks. */
export function buildCorn(b:ModelBuilder):void {
  for (let i = 0; i < 4; i++) {
    const z = -0.15 + i * 0.10, ry = (i % 2 ? 0.15 : -0.1);
    b.cyl(0.045, 0.04, 0.30, 7, 0xe8bd42, { pos: [0, 0.05 + (i === 3 ? 0.07 : 0), z], rot: [0, ry, Math.PI / 2] });
    b.taper(0.10, 0.06, 0.04, 0.03, 0.10, 0x7fb054, { pos: [-0.18, 0.05 + (i === 3 ? 0.07 : 0), z], rot: [0, ry, Math.PI / 2] });
  }
}
/** Round produce (potatoes, berries, agave fruit, fungus): a heap of its own
 * colour, the size of one piece given. */
export function buildProduce(size:number,count:number):(b:ModelBuilder)=>void {
  return b=>{
    for (let i = 0; i < count; i++) {
      const a = i * 2.4, r = i === 0 ? 0 : 0.10 + (i % 3) * 0.04;
      (i % 2 ? b.dod : b.oct).call(b, size, i % 2 ? OWN : OWN_LIGHT, { pos: [Math.cos(a) * r, size * 0.8 + (i > 4 ? size : 0), Math.sin(a) * r], rot: [i, i * 0.7, 0], ...own });
    }
  };
}
/** Mushrooms: caps on short stems. */
export function buildFungus(b:ModelBuilder):void {
  for (const [x, z, s] of [[-0.08, -0.04, 1], [0.09, 0.02, 0.8], [0, 0.10, 0.7]] as const) {
    b.cyl(0.03 * s, 0.035 * s, 0.10 * s, 6, 0xe9e2d2, { pos: [x, 0.05 * s, z] });
    b.taper(0.04 * s, 0.04 * s, 0.18 * s, 0.18 * s, 0.07 * s, OWN, { pos: [x, 0.12 * s, z], ...own });
  }
}
/** Leafy crops (hops, leaves): bundled green cones. */
export function buildLeaves(b:ModelBuilder):void {
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4;
    b.cone(0.07, 0.16, 6, i % 2 ? OWN : OWN_LIGHT, { pos: [Math.cos(a) * 0.13, 0.07 + (i % 2) * 0.05, Math.sin(a) * 0.12], rot: [Math.PI / 2, a, 0], ...own });
  }
  b.box(0.28, 0.02, 0.03, 0x6c8d5b, { pos: [0, 0.03, 0] });
}
/** Hay: a strapped bale. */
export function buildHay(b:ModelBuilder):void {
  b.taper(0.58, 0.38, 0.62, 0.42, 0.30, 0xd8bf6a, { pos: [0, 0.15, 0] });
  for (const x of [-0.16, 0.16]) b.box(0.03, 0.31, 0.43, 0x8a6d38, { pos: [x, 0.155, 0] });
}
/** Cloth bolt: a roll of its fibre with a tied band. */
export function buildClothBolt(b:ModelBuilder):void {
  b.cyl(0.11, 0.11, 0.56, 10, OWN, { pos: [0, 0.11, -0.06], rot: [0, 0, Math.PI / 2], ...own });
  b.cyl(0.10, 0.10, 0.50, 10, OWN_LIGHT, { pos: [0.02, 0.10, 0.16], rot: [0, 0.12, Math.PI / 2], ...own });
  for (const x of [-0.16, 0.16]) b.cyl(0.115, 0.115, 0.03, 10, 0x3b2618, { pos: [x, 0.11, -0.06], rot: [0, 0, Math.PI / 2] });
}
/** Leather: a hide of its colour, folded once. */
export function buildHide(b:ModelBuilder):void {
  b.taper(0.56, 0.44, 0.62, 0.50, 0.03, OWN, { pos: [0, 0.015, 0], ...own });
  b.taper(0.44, 0.30, 0.50, 0.36, 0.03, OWN_DARK, { pos: [0.02, 0.045, -0.04], rot: [0, 0.2, 0], ...own });
  for (const [x, z] of [[-0.30, 0.20], [0.30, 0.22], [-0.28, -0.22], [0.31, -0.20]] as const) b.box(0.08, 0.02, 0.06, OWN_DARK, { pos: [x, 0.01, z], ...own });
}
/** Wool and fur: soft round tufts of the fibre. */
export function buildWool(b:ModelBuilder):void {
  for (const [x, z, r] of [[-0.10, -0.04, 0.13], [0.10, 0.0, 0.12], [0, 0.12, 0.11], [0.02, -0.02, 0.10]] as const) b.ico(r, 1, x === 0.02 ? OWN_LIGHT : OWN, { pos: [x, r * 0.85 + (x === 0.02 ? 0.10 : 0), z], ...own });
}
/** Wood: three logs of the reference's bark, stacked. */
export function buildLogs(b:ModelBuilder):void {
  for (const [z, y] of [[-0.11, 0.11], [0.11, 0.11], [0, 0.29]] as const) {
    b.cyl(0.11, 0.11, 0.70, 8, 0x6e4c30, { pos: [0, y, z], rot: [0, 0, Math.PI / 2], mat: 'wood' });
    for (const x of [-0.355, 0.355]) b.cyl(0.10, 0.10, 0.01, 8, 0xc9ad77, { pos: [x, y, z], rot: [0, 0, Math.PI / 2] });
  }
}
/** Jade: faceted green stones. */
export function buildJade(b:ModelBuilder):void {
  b.oct(0.16, 0x5f9b7c, { pos: [-0.08, 0.12, -0.02], rot: [0.3, 0.4, 0] });
  b.dod(0.13, 0x8bb7a1, { pos: [0.13, 0.10, 0.06] });
  b.oct(0.10, 0x4a7c64, { pos: [0.02, 0.08, -0.16], rot: [0.5, 0, 0.2] });
}
/** Chemfuel: a red jerrycan with its spout. */
export function buildChemfuel(b:ModelBuilder):void {
  b.box(0.36, 0.42, 0.20, 0xc94238, { pos: [0, 0.21, 0], mat: 'metal' });
  b.box(0.30, 0.05, 0.05, 0x8a2a24, { pos: [-0.02, 0.44, 0], mat: 'metal' });
  b.cyl(0.035, 0.04, 0.10, 6, 0x2c3238, { pos: [0.13, 0.46, 0], rot: [0, 0, -0.5], mat: 'metal' });
}
/** Canister (neutroamine): a sealed blue drum with a hazard band. */
export function buildCanister(color:number):(b:ModelBuilder)=>void {
  return b=>{
    b.cyl(0.16, 0.16, 0.38, 10, color, { pos: [0, 0.19, 0], mat: 'metal' });
    b.cyl(0.165, 0.165, 0.05, 10, 0xffffff, { pos: [0, 0.22, 0], mat: 'hazard' });
    b.cyl(0.05, 0.05, 0.04, 6, METAL_DARK, { pos: [0.06, 0.40, 0], mat: 'metal' });
  };
}
/** Dye: a jar of pigment and a spilled heap of colours. */
export function buildDye(b:ModelBuilder):void {
  b.cyl(0.10, 0.12, 0.20, 8, GLASS, { pos: [-0.08, 0.10, 0], mat: 'glass' });
  b.cyl(0.09, 0.09, 0.12, 8, 0xb83c38, { pos: [-0.08, 0.08, 0] });
  for (const [x, z, c] of [[0.14, -0.06, 0x3a70a8], [0.16, 0.08, 0xe8bd42], [0.06, 0.14, 0x52a848]] as const) b.ico(0.05, 0, c, { pos: [x, 0.03, z], scale: [1, 0.5, 1] });
}
/** Bottles (beer): brown bottles with paper labels. */
export function buildBottles(color:number,count:number):(b:ModelBuilder)=>void {
  return b=>{
    for (let i = 0; i < count; i++) {
      const x = (i - (count - 1) / 2) * 0.16, z = (i % 2) * 0.08 - 0.04;
      b.cyl(0.065, 0.07, 0.26, 8, color, { pos: [x, 0.13, z], mat: 'glass' });
      b.cyl(0.03, 0.05, 0.10, 8, color, { pos: [x, 0.31, z], mat: 'glass' });
      b.cyl(0.072, 0.072, 0.08, 8, PAPER, { pos: [x, 0.13, z] });
    }
  };
}
/** Wort: a small wooden tub of malt liquid. */
export function buildWort(b:ModelBuilder):void {
  b.cyl(0.22, 0.20, 0.24, 10, 0x8f6642, { pos: [0, 0.12, 0], mat: 'wood' });
  b.cyl(0.19, 0.19, 0.02, 10, 0xb08840, { pos: [0, 0.23, 0] });
  for (const y of [0.05, 0.19]) b.tor(0.21, 0.015, 4, 12, METAL_DARK, { pos: [0, y, 0], rot: [Math.PI / 2, 0, 0], mat: 'metal' });
}
/** Pills (drugs): a bottle of its colour and a few loose pills. */
export function buildPills(color:number):(b:ModelBuilder)=>void {
  return b=>{
    b.cyl(0.08, 0.08, 0.18, 8, color, { pos: [-0.04, 0.09, 0] });
    b.cyl(0.085, 0.085, 0.04, 8, 0xf2ecdc, { pos: [-0.04, 0.20, 0] });
    for (const [x, z] of [[0.12, 0.04], [0.15, -0.05], [0.08, -0.10]] as const) b.cyl(0.025, 0.025, 0.015, 6, 0xf2ecdc, { pos: [x, 0.008, z] });
  };
}
/** Ambrosia: pink glowing fruits. */
export function buildAmbrosia(b:ModelBuilder):void {
  for (const [x, z] of [[-0.07, -0.03], [0.08, 0.02], [0, 0.10]] as const) b.ico(0.09, 1, 0xe87aa6, { pos: [x, 0.08, z], scale: [1, 1.15, 1] });
  b.cone(0.04, 0.08, 4, 0x7fb054, { pos: [0, 0.20, 0.10], rot: [0.4, 0, 0] });
}
/** Mortar shell: the high-explosive round in its open crate. */
export function buildShell(color:number):(b:ModelBuilder)=>void {
  return b=>{
    b.box(0.50, 0.10, 0.34, 0x6e5a3c, { pos: [0, 0.05, 0], mat: 'wood' });
    for (const x of [-0.12, 0.12]) {
      b.cyl(0.07, 0.07, 0.30, 8, color, { pos: [x, 0.14, 0], rot: [0, 0, Math.PI / 2] });
      b.cone(0.07, 0.10, 8, 0x9a9d96, { pos: [x + (x > 0 ? 0.20 : -0.20), 0.14, 0], rot: [0, 0, x > 0 ? -Math.PI / 2 : Math.PI / 2], mat: 'metal' });
    }
  };
}
/** Organ (natural heart, kidney, liver, lung): a sealed medical jar. */
export function buildOrgan(color:number):(b:ModelBuilder)=>void {
  return b=>{
    b.cyl(0.16, 0.17, 0.04, 8, METAL, { pos: [0, 0.02, 0], mat: 'metal' });
    b.cyl(0.15, 0.15, 0.30, 8, GLASS, { pos: [0, 0.19, 0], mat: 'glass' });
    b.ico(0.09, 1, color, { pos: [0, 0.16, 0], scale: [1, 1.2, 0.9] });
    b.cyl(0.16, 0.16, 0.05, 8, METAL, { pos: [0, 0.36, 0], mat: 'metal' });
  };
}
/** Implant (cochlear, painstopper, joywire, acidifier…): a small device
 * with its signal light. */
export function buildImplant(light:number):(b:ModelBuilder)=>void {
  return b=>{
    b.box(0.30, 0.06, 0.22, METAL_DARK, { pos: [0, 0.03, 0], mat: 'metal' });
    b.taper(0.16, 0.12, 0.20, 0.16, 0.06, 0xe2eaf0, { pos: [0, 0.09, 0], mat: 'metal' });
    b.oct(0.04, light, { pos: [0, 0.14, 0], mat: 'emissive' });
    b.cyl(0.01, 0.01, 0.20, 5, 0xe3b448, { pos: [0.14, 0.04, 0.05], rot: [0, 0.4, Math.PI / 2], mat: 'metal' });
  };
}
/** Archotech limb or eye: the reference bionic in white and gold. */
export function buildArchotech(b:ModelBuilder):void {
  b.box(0.68, 0.12, 0.48, 0x2b333c, { pos: [0, 0.06, 0], mat: 'metal' });
  b.box(0.26, 0.10, 0.13, 0xf4f1e8, { pos: [-0.14, 0.16, 0], rot: [0, 0.18, 0], mat: 'metal' });
  b.cyl(0.07, 0.07, 0.13, 8, 0xe3b448, { pos: [0.02, 0.16, -0.02], rot: [Math.PI / 2, 0, 0], mat: 'metal' });
  b.box(0.24, 0.09, 0.11, 0xf4f1e8, { pos: [0.16, 0.16, 0.04], rot: [0, -0.22, 0], mat: 'metal' });
  b.box(0.20, 0.04, 0.04, 0xe3b448, { pos: [-0.14, 0.22, 0], rot: [0, 0.18, 0], mat: 'emissive' });
}
/** Power claw: a gauntlet with three steel claws. */
export function buildPowerClaw(b:ModelBuilder):void {
  b.taper(0.20, 0.16, 0.24, 0.20, 0.30, METAL, { pos: [-0.06, 0.08, 0], rot: [0, 0, Math.PI / 2], mat: 'metal' });
  for (const z of [-0.06, 0, 0.06]) b.cone(0.03, 0.22, 4, 0xb8c4cf, { pos: [0.20, 0.06, z], rot: [0, 0, -Math.PI / 2], mat: 'metal' });
  b.oct(0.04, 0xff4c42, { pos: [-0.06, 0.18, 0], mat: 'emissive' });
}
/** Skull: a bone skull. */
export function buildSkull(b:ModelBuilder):void {
  b.ico(0.13, 1, 0xe9e2d2, { pos: [0, 0.12, -0.02], scale: [1, 0.9, 1.1] });
  b.box(0.14, 0.08, 0.10, 0xd8d2c4, { pos: [0, 0.05, 0.08] });
  for (const x of [-0.05, 0.05]) b.box(0.04, 0.04, 0.02, 0x3b3530, { pos: [x, 0.12, 0.12] });
}
/** Serum (healer or resurrector mech serum): a glowing vial in a cradle. */
export function buildSerum(glow:number):(b:ModelBuilder)=>void {
  return b=>{
    b.box(0.34, 0.06, 0.20, METAL_DARK, { pos: [0, 0.03, 0], mat: 'metal' });
    b.cyl(0.05, 0.05, 0.28, 8, glow, { pos: [0, 0.10, 0], rot: [0, 0, Math.PI / 2], mat: 'emissive' });
    for (const x of [-0.16, 0.16]) b.cyl(0.055, 0.055, 0.04, 8, 0xe3b448, { pos: [x, 0.10, 0], rot: [0, 0, Math.PI / 2], mat: 'metal' });
  };
}
/** Subpersona core: a small gold-rimmed cube with a cyan heart. */
export function buildSubpersonaCore(b:ModelBuilder):void {
  b.box(0.22, 0.20, 0.22, 0x232a33, { pos: [0, 0.10, 0], mat: 'metal' });
  b.box(0.24, 0.03, 0.24, 0xe8bd52, { pos: [0, 0.21, 0], mat: 'metal' });
  b.oct(0.06, GLOW, { pos: [0, 0.27, 0], mat: 'emissive' });
}
/** Workpiece: a board carrying a rough lump of the work's material and a tool. */
export function buildWorkpiece(b:ModelBuilder):void {
  b.box(0.50, 0.04, 0.36, WOOD_DARK, { pos: [0, 0.02, 0], mat: 'wood' });
  b.taper(0.26, 0.20, 0.30, 0.24, 0.16, OWN, { pos: [-0.04, 0.12, 0], rot: [0, 0.2, 0], ...own });
  b.box(0.04, 0.03, 0.22, WOOD, { pos: [0.18, 0.055, 0.04], rot: [0, -0.4, 0], mat: 'wood' });
  b.box(0.08, 0.05, 0.05, METAL, { pos: [0.21, 0.06, -0.05], rot: [0, -0.4, 0], mat: 'metal' });
}
/** Stone chunk: a heap of rock of its own colour. */
export function buildChunk(b:ModelBuilder):void {
  b.dod(0.24, OWN, { pos: [-0.06, 0.18, 0.02], rot: [0.3, 0.5, 0.1], ...own });
  b.dod(0.17, OWN_DARK, { pos: [0.17, 0.12, -0.08], rot: [0.8, 0.2, 0.4], ...own });
  b.oct(0.12, OWN_LIGHT, { pos: [0.06, 0.08, 0.20], rot: [0.2, 1.1, 0], ...own });
}
/** Stone blocks: a neat stack of cut blocks of its rock. */
export function buildBlocks(b:ModelBuilder):void {
  for (let layer = 0; layer < 2; layer++) for (let i = 0; i < (layer ? 2 : 3); i++) {
    const z = layer ? -0.10 + i * 0.20 : -0.20 + i * 0.20;
    b.taper(0.40, 0.16, 0.44, 0.19, 0.15, (i + layer) % 2 ? OWN : OWN_LIGHT, { pos: [0, 0.075 + layer * 0.155, z], rot: [0, layer ? 0.05 : 0, 0], ...own });
  }
}
