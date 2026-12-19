import type {ModelBuilder} from './model-builder';

/** New models of the asset set, created for kinds the reference page does
 * not cover, in its style: low-poly boxes, frustums and polyhedra, the same
 * wood, metal and stone palettes, thin gold accents. Models face +z, x across
 * the footprint, 1 unit per cell. Parts tagged wood (or listed as the kind's
 * stuff colours) take the structure's own material. */

const WOOD_DARK=0x5c3e26,WOOD=0x855936,WOOD_TOP=0x996b42,WOOD_TRIM=0x70492b;
const METAL_DARK=0x323940,METAL=0x5c6770,METAL_LIGHT=0xa8b4be;
const GOLD=0xe3b448;
/** Stone bodies of the monuments: replaced by the actual stuff. */
export const MONUMENT_STONE=[0xd8d2c4,0xe9e4d8,0xbdb6a8] as const;
const [STONE,STONE_LIGHT,STONE_DARK]=MONUMENT_STONE;

/** Dining chair: the reference table's chair, backrest behind (−z). */
export function buildDiningChair(b:ModelBuilder):void {
  b.box(0.40, 0.42, 0.38, WOOD_DARK, { pos: [0, 0.22, 0.02], mat: 'wood' });
  b.box(0.46, 0.06, 0.44, WOOD, { pos: [0, 0.45, 0.02], mat: 'wood' });
  b.box(0.46, 0.48, 0.06, WOOD_TRIM, { pos: [0, 0.72, -0.20], mat: 'wood' });
  b.box(0.34, 0.05, 0.03, WOOD_TOP, { pos: [0, 0.90, -0.17], mat: 'wood' });
}

function tableTop(b:ModelBuilder,width:number,depth:number):void {
  const legX=width/2-0.16,legZ=depth/2-0.16;
  for (const sx of [-legX, legX]) for (const sz of [-legZ, legZ]) b.box(0.12, 0.74, 0.12, WOOD_DARK, { pos: [sx, 0.37, sz], mat: 'wood' });
  b.box(width-0.24, 0.08, 0.06, WOOD_TRIM, { pos: [0, 0.70, -legZ], mat: 'wood' });
  b.box(width-0.24, 0.08, 0.06, WOOD_TRIM, { pos: [0, 0.70, legZ], mat: 'wood' });
  b.box(width, 0.10, depth, WOOD_TOP, { pos: [0, 0.79, 0], mat: 'wood' });
}
/** Square 2×2 table: four places and a centre dish, like the long table. */
export function buildTableSquare(b:ModelBuilder):void {
  tableTop(b,1.76,1.76);
  for (const px of [-0.44, 0.44]) for (const pz of [-0.44, 0.44]) b.cyl(0.16, 0.13, 0.03, 8, 0xebe8e0, { pos: [px, 0.855, pz] });
  b.cyl(0.20, 0.17, 0.05, 8, 0xd4a448, { pos: [0, 0.865, 0], mat: 'metal' });
}
/** Historical 1×2 table. */
export function buildTable(b:ModelBuilder):void {
  tableTop(b,0.94,1.92);
  for (const pz of [-0.46, 0.46]) b.cyl(0.15, 0.12, 0.03, 8, 0xebe8e0, { pos: [0, 0.855, pz] });
}
/** Large 3×3 table with its fifth central leg. */
export function buildTableLarge(b:ModelBuilder):void {
  tableTop(b,2.86,2.86);
  b.box(0.16, 0.70, 0.16, WOOD_DARK, { pos: [0, 0.37, 0], mat: 'wood' });
  for (const [px, pz] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9], [0, -1.02], [0, 1.02]] as const) b.cyl(0.15, 0.12, 0.03, 8, 0xebe8e0, { pos: [px, 0.855, pz] });
  b.cyl(0.26, 0.22, 0.05, 8, 0xd4a448, { pos: [0, 0.865, 0], mat: 'metal' });
}

/** Two-seat couch in the reference armchair's cushions. */
export function buildCouch(b:ModelBuilder):void {
  for (const sx of [-0.84, 0.84]) for (const sz of [-0.34, 0.34]) b.box(0.08, 0.16, 0.08, 0x4f321e, { pos: [sx, 0.08, sz], mat: 'wood' });
  b.taper(1.80, 0.80, 1.74, 0.76, 0.30, 0x9c5534, { pos: [0, 0.29, 0] });
  for (const sx of [-0.43, 0.43]) b.box(0.80, 0.14, 0.64, 0xb56741, { pos: [sx, 0.48, 0.04] });
  b.taper(1.78, 0.24, 1.80, 0.30, 0.64, 0x9c5534, { pos: [0, 0.74, -0.28], rot: [-0.14, 0, 0] });
  for (const sx of [-0.86, 0.86]) b.taper(0.20, 0.74, 0.16, 0.76, 0.32, 0x8a482a, { pos: [sx, 0.56, 0] });
}

/** One-cell storage shelf with a crate, like the reference shelf. */
export function buildSmallShelf(b:ModelBuilder):void {
  for (const sx of [-0.40, 0.40]) for (const sz of [-0.36, 0.36]) b.box(0.07, 1.48, 0.07, 0x573b24, { pos: [sx, 0.74, sz], mat: 'wood' });
  for (const sy of [0.16, 0.74, 1.32]) b.box(0.88, 0.06, 0.80, 0x8c613e, { pos: [0, sy, 0], mat: 'wood' });
  b.box(0.50, 0.36, 0.52, 0xa87c4e, { pos: [-0.08, 0.37, 0], mat: 'wood' });
  b.box(0.40, 0.24, 0.34, 0xe8edf2, { pos: [0.10, 0.89, 0] });
}
/** One-cell bookcase: the reference bookcase, four books a row. */
export function buildSmallBookcase(b:ModelBuilder):void {
  b.box(0.88, 1.72, 0.10, 0x5c3c24, { pos: [0, 0.86, -0.34], mat: 'wood' });
  for (const sx of [-0.40, 0.40]) b.box(0.08, 1.72, 0.72, 0x784e2e, { pos: [sx, 0.86, -0.02], mat: 'wood' });
  for (const sy of [0.10, 0.62, 1.14, 1.68]) b.box(0.88, 0.07, 0.76, 0x8f613c, { pos: [0, sy, 0], mat: 'wood' });
  const cols = [0x9e3630, 0x2f5a8c, 0x3b734e, 0xe0b243, 0x6b4587, 0xc76b2c];
  [0.14, 0.66, 1.18].forEach((shelfY, row) => {
    for (let i = 0; i < 5; i++) {
      if (row === 1 && i === 3) continue;
      const h = 0.30 + ((i + row) % 3) * 0.04;
      b.box(0.11, h, 0.36, cols[(i + row * 2) % cols.length]!, { pos: [-0.28 + i * 0.14, shelfY + h / 2, 0.04] });
    }
  });
}
/** Tool cabinet across two cells: steel case, pegboard, drawers. */
export function buildToolCabinet(b:ModelBuilder):void {
  b.box(1.84, 0.10, 0.74, METAL_DARK, { pos: [0, 0.05, 0], mat: 'metal' });
  b.box(1.78, 0.86, 0.70, 0xb83c32, { pos: [0, 0.53, 0], mat: 'metal' });
  for (const dx of [-0.45, 0.45]) for (const dy of [0.32, 0.58, 0.84]) b.box(0.80, 0.20, 0.04, 0xc9473c, { pos: [dx, dy, 0.36], mat: 'metal' });
  for (const dx of [-0.45, 0.45]) for (const dy of [0.32, 0.58, 0.84]) b.box(0.24, 0.03, 0.03, METAL_LIGHT, { pos: [dx, dy, 0.39], mat: 'metal' });
  b.box(1.80, 0.06, 0.72, METAL, { pos: [0, 0.99, 0], mat: 'metal' });
  b.box(1.80, 0.80, 0.06, METAL_DARK, { pos: [0, 1.42, -0.33], mat: 'metal' });
  b.box(1.70, 0.70, 0.03, METAL, { pos: [0, 1.42, -0.29], mat: 'metal' });
  b.box(0.05, 0.36, 0.03, METAL_LIGHT, { pos: [-0.60, 1.44, -0.26], mat: 'metal' });
  b.box(0.30, 0.05, 0.03, 0xb83c32, { pos: [-0.20, 1.56, -0.26] });
  b.cyl(0.07, 0.07, 0.03, 8, METAL_LIGHT, { pos: [0.30, 1.40, -0.26], rot: [Math.PI / 2, 0, 0], mat: 'metal' });
  b.box(0.04, 0.30, 0.03, 0x3a6482, { pos: [0.62, 1.40, -0.26], rot: [0, 0, 0.3], mat: 'metal' });
}

/** Terracotta flower pot; the plant is added from the pot's actual state. */
export function buildFlowerPot(b:ModelBuilder):void {
  b.cyl(0.24, 0.18, 0.36, 8, 0xb5653d, { pos: [0, 0.18, 0] });
  b.cyl(0.27, 0.27, 0.06, 8, 0xc4744a, { pos: [0, 0.36, 0] });
  b.cyl(0.21, 0.21, 0.03, 8, 0x3b3023, { pos: [0, 0.38, 0] });
}
/** Flower pot with a plant grown to `growth` (0..1), alive or wilted. */
export function flowerPotWithPlant(growth:number,alive:boolean,rose:boolean):(b:ModelBuilder)=>void {
  return b => {
    buildFlowerPot(b);
    const h=0.16+0.30*growth,leaf=alive?0x54733d:0x796641,light=alive?0x6c8d48:0x8a7650;
    b.cone(0.12, h, 6, leaf, { pos: [0, 0.39 + h / 2, 0] });
    for (const [dx, dz, s] of [[-0.12, 0.06, 0.8], [0.12, 0.05, 0.75], [0, -0.12, 0.7]] as const) b.ico(0.08 * s + 0.05 * growth, 0, light, { pos: [dx, 0.42 + h * 0.45, dz] });
    if (rose && alive) for (const [dx, dz] of [[-0.06, 0.04], [0.07, -0.02], [0, 0.08]] as const) b.ico(0.05, 0, 0xb45461, { pos: [dx, 0.42 + h, dz] });
  };
}

/** Funerary urn: an amphora on a plinth, in the actual stone. */
export function buildUrn(b:ModelBuilder):void {
  b.box(0.50, 0.10, 0.50, STONE_DARK, { pos: [0, 0.05, 0] });
  b.cyl(0.14, 0.18, 0.10, 8, STONE, { pos: [0, 0.15, 0] });
  b.cyl(0.28, 0.16, 0.26, 8, STONE, { pos: [0, 0.33, 0] });
  b.cyl(0.16, 0.28, 0.20, 8, STONE, { pos: [0, 0.56, 0] });
  b.cyl(0.13, 0.13, 0.10, 8, STONE_LIGHT, { pos: [0, 0.71, 0] });
  b.cyl(0.18, 0.15, 0.04, 8, STONE_LIGHT, { pos: [0, 0.78, 0] });
  b.tor(0.27, 0.02, 5, 10, GOLD, { pos: [0, 0.40, 0], rot: [Math.PI / 2, 0, 0], mat: 'metal' });
}
/** Sarcophagus (1×2): carved stone chest with a ridged lid, head at −z. */
export function buildSarcophagus(b:ModelBuilder):void {
  b.box(0.92, 0.14, 1.90, STONE_DARK, { pos: [0, 0.07, 0] });
  b.taper(0.80, 1.72, 0.86, 1.80, 0.36, STONE, { pos: [0, 0.32, 0] });
  for (const dz of [-0.55, 0, 0.55]) b.box(0.84, 0.18, 0.05, STONE_DARK, { pos: [0, 0.32, dz] });
  b.box(0.96, 0.08, 1.94, STONE_LIGHT, { pos: [0, 0.54, 0] });
  b.taper(0.40, 1.50, 0.80, 1.80, 0.16, STONE, { pos: [0, 0.66, 0] });
  b.box(0.30, 0.06, 0.30, GOLD, { pos: [0, 0.76, -0.56], mat: 'metal' });
  b.box(0.10, 0.04, 0.70, STONE_DARK, { pos: [0, 0.75, 0.18] });
}
/** Commemorative stele on two steps; the grand one is 1.48 larger. */
function buildStele(b:ModelBuilder,f:number):void {
  b.box(1.86 * f, 0.22, 1.86 * f, STONE_DARK, { pos: [0, 0.11, 0] });
  b.box(1.60 * f, 0.14, 1.60 * f, STONE_LIGHT, { pos: [0, 0.29, 0] });
  b.taper(1.06 * f, 0.50 * f, 1.24 * f, 0.62 * f, 1.30 * f, STONE, { pos: [0, 0.36 + 0.65 * f, 0] });
  b.taper(0.60 * f, 0.30 * f, 1.16 * f, 0.56 * f, 0.22 * f, STONE_LIGHT, { pos: [0, 0.36 + 1.41 * f, 0] });
  b.box(0.62 * f, 0.10 * f, 0.04, GOLD, { pos: [0, 0.36 + 0.98 * f, 0.30 * f], mat: 'metal' });
  b.box(0.16 * f, 0.56 * f, 0.04, STONE_DARK, { pos: [0, 0.36 + 0.62 * f, 0.30 * f] });
  for (const dx of [-0.34, 0.34]) b.oct(0.08 * f, GOLD, { pos: [dx * f, 0.36 + 0.40 * f, 0.31 * f], mat: 'metal' });
}
export function buildSteleLarge(b:ModelBuilder):void {buildStele(b,1);}
export function buildSteleGrand(b:ModelBuilder):void {buildStele(b,1.48);}
/** Small sculpture: a carved form on a short plinth, in the actual stuff. */
export function buildSmallSculpture(b:ModelBuilder):void {
  b.box(0.56, 0.18, 0.56, 0x4f565e, { pos: [0, 0.09, 0] });
  b.box(0.44, 0.08, 0.44, 0x6b747e, { pos: [0, 0.22, 0] });
  b.taper(0.22, 0.18, 0.32, 0.28, 0.40, STONE, { pos: [0, 0.46, 0], rot: [0, 0.4, 0] });
  b.ico(0.17, 0, STONE_LIGHT, { pos: [0.03, 0.76, 0], rot: [0.3, 0.5, 0] });
}

/** Barricade: stacked blocks of the actual stuff, waist high. */
export function buildBarricade(b:ModelBuilder):void {
  b.box(0.92, 0.12, 0.78, WOOD_DARK, { pos: [0, 0.06, 0], mat: 'wood' });
  for (const [dx, y, w] of [[-0.22, 0.24, 0.44], [0.24, 0.24, 0.42], [0, 0.44, 0.50], [-0.30, 0.44, 0.26], [0.32, 0.44, 0.24]] as const) b.taper(w * 0.94, 0.64, w, 0.70, 0.20, WOOD, { pos: [dx, y, 0], mat: 'wood' });
  b.box(0.98, 0.08, 0.80, WOOD_TOP, { pos: [0, 0.58, 0], mat: 'wood' });
  for (const sx of [-0.42, 0.42]) b.box(0.10, 0.60, 0.84, WOOD_TRIM, { pos: [sx, 0.30, 0], mat: 'wood' });
}

/** One cell of sandbags in the reference's courses: tapered bags in three
 * staggered rows, waist high, continuous with the neighbouring cells. */
export const SANDBAG_CLOTH=[0xc2aa7c,0xb59c6e,0xcbb588] as const;
export function buildSandbagCell(b:ModelBuilder):void {
  const cols = SANDBAG_CLOTH;
  const course = (y:number, xs:readonly (readonly [number, number])[], row:number) => xs.forEach(([x, w], i) =>
    b.taper(w * 0.86, 0.80, w, 0.90, 0.24, cols[(i + row) % 3]!, { pos: [x, y, row === 1 ? 0.03 : -0.02], rot: [0, (i % 2 ? 0.06 : -0.06), 0] }));
  course(0.12, [[-0.25, 0.50], [0.25, 0.50]], 0);
  course(0.34, [[-0.375, 0.25], [0, 0.50], [0.375, 0.25]], 1);
  course(0.56, [[-0.25, 0.50], [0.25, 0.50]], 2);
}

/** Wall appliances sit in the wall's window between these heights. */
export function wallApplianceModels(bottom:number,top:number){
  const h=top-bottom,mid=bottom+h/2;
  /** The reference cooler fitted to the wall window: cold blue grille on
   * the +z side (as before), red exhaust with its fan cross on −z. */
  const cooler=(b:ModelBuilder):void=>{
    b.box(1.00, h, 0.88, 0xb8c4ce, { pos: [0, mid, 0], mat: 'metal' });
    b.box(0.84, h - 0.08, 0.05, 0x2e75b5, { pos: [0, mid, 0.45] });
    for (const dy of [-0.12, 0, 0.12]) b.box(0.68, 0.05, 0.05, 0x74d4ff, { pos: [0, mid + dy * h / 0.48, 0.48], mat: 'emissive' });
    b.box(0.84, h - 0.08, 0.05, 0xb83c32, { pos: [0, mid, -0.45] });
    b.box(0.34, 0.06, 0.03, 0xd8e0e8, { pos: [0, mid, -0.49], rot: [0, 0, 0.6], mat: 'metal' });
    b.box(0.06, 0.34, 0.03, 0xd8e0e8, { pos: [0, mid, -0.49], rot: [0, 0, 0.6], mat: 'metal' });
    b.cyl(0.05, 0.05, 0.04, 8, 0x3b424a, { pos: [0, mid, -0.50], rot: [Math.PI / 2, 0, 0], mat: 'metal' });
  };
  /** Vent: frame and louvers, open (slats) or closed (shutter). */
  const vent=(open:boolean)=>(b:ModelBuilder):void=>{
    for (const sx of [-0.45, 0.45]) b.box(0.10, h, 0.96, 0x5c6873, { pos: [sx, mid, 0], mat: 'metal' });
    for (const y of [bottom + 0.05, top - 0.05]) b.box(0.80, 0.10, 0.96, 0x7a8794, { pos: [0, y, 0], mat: 'metal' });
    if (open) for (let i = 1; i <= 4; i++) b.box(0.80, 0.035, 0.18, 0xa8b4be, { pos: [0, bottom + 0.06 + (h - 0.12) * i / 5, 0], rot: [0.5, 0, 0], mat: 'metal' });
    else b.box(0.80, h - 0.20, 0.70, 0x8c988f, { pos: [0, mid, 0], mat: 'metal' });
    for (const sign of [-1, 1]) b.box(0.80, 0.04, 0.04, 0xbac1ad, { pos: [0, mid, sign * 0.48], mat: 'metal' });
  };
  return {cooler,vent};
}

/** Wall lamp: plate on the supporting wall (+z), arm, shade and glowing
 * bulb, which takes the lamp's light colour. */
export const WALL_LAMP_BULB=0xfff0b8;
export function wallLampModel(height:number):(b:ModelBuilder)=>void {
  return b=>{
    b.box(0.26, 0.34, 0.05, 0x3b444e, { pos: [0, height, 0.47], mat: 'metal' });
    b.cyl(0.025, 0.025, 0.22, 6, 0x9aa8b5, { pos: [0, height + 0.02, 0.36], rot: [Math.PI / 2, 0, 0], mat: 'metal' });
    b.cyl(0.10, 0.17, 0.14, 8, 0x454f59, { pos: [0, height + 0.06, 0.24], mat: 'metal' });
    b.ico(0.10, 0, WALL_LAMP_BULB, { pos: [0, height - 0.04, 0.24], mat: 'emissive' });
  };
}

/** Stool: round seat on a tapered post and a ring foot. */
export function buildStool(b:ModelBuilder):void {
  b.cyl(0.20, 0.24, 0.06, 8, WOOD_DARK, { pos: [0, 0.03, 0], mat: 'wood' });
  b.taper(0.08, 0.08, 0.12, 0.12, 0.34, WOOD_DARK, { pos: [0, 0.23, 0], mat: 'wood' });
  b.cyl(0.22, 0.20, 0.06, 8, WOOD, { pos: [0, 0.42, 0], mat: 'wood' });
}
/** Bedroll on the ground, head at −z; the border takes the owner colour. */
export const BEDROLL_BORDER=0x3e6f7a,BEDROLL_CLOTH=0xb5a384,BEDROLL_ROLL=0xa08a66;
export function buildBedroll(width:number):(b:ModelBuilder)=>void {
  return b=>{
    b.box(width - 0.02, 0.06, 1.86, BEDROLL_BORDER, { pos: [0, 0.03, 0] });
    b.taper(width - 0.14, 1.52, width - 0.10, 1.60, 0.07, BEDROLL_CLOTH, { pos: [0, 0.095, 0.12], stuff: true });
    for (const px of width > 1 ? [-0.5, 0.5] : [0]) b.taper(0.54, 0.26, 0.62, 0.34, 0.10, 0xe0d4b6, { pos: [px, 0.15, -0.66] });
    b.cyl(0.07, 0.07, width - 0.16, 8, BEDROLL_ROLL, { pos: [0, 0.13, 0.82], rot: [0, 0, Math.PI / 2], stuff: true });
  };
}
/** Flood light: braced mast and two angled lamp heads. */
export const FLOOD_LIGHT_GLASS=0xfff6d8;
export function buildFloodLight(b:ModelBuilder):void {
  b.cyl(0.28, 0.34, 0.12, 8, METAL_DARK, { pos: [0, 0.06, 0], mat: 'metal' });
  b.cyl(0.05, 0.07, 1.80, 7, 0x8c9aa6, { pos: [0, 1.00, 0], mat: 'metal' });
  b.box(0.80, 0.06, 0.08, METAL, { pos: [0, 1.90, 0], mat: 'metal' });
  for (const sx of [-0.30, 0.30]) {
    b.box(0.30, 0.24, 0.22, 0x454f59, { pos: [sx, 1.96, 0.06], rot: [-0.45, 0, 0], mat: 'metal' });
    b.box(0.24, 0.18, 0.03, FLOOD_LIGHT_GLASS, { pos: [sx, 1.92, 0.18], rot: [-0.45, 0, 0], mat: 'emissive' });
  }
}
/** Power switch: a breaker box whose lever and light show the state. */
export function buildPowerSwitch(closed:boolean):(b:ModelBuilder)=>void {
  return b=>{
    b.box(0.64, 0.24, 0.64, 0x5c6873, { pos: [0, 0.12, 0], mat: 'metal' });
    b.box(0.52, 0.04, 0.52, 0x2c343d, { pos: [0, 0.26, 0], mat: 'metal' });
    b.box(0.10, 0.10, 0.30, closed ? 0x52c96b : 0xd98a45, { pos: [0, 0.34, closed ? 0.10 : -0.10], rot: [closed ? 0.5 : -0.5, 0, 0], mat: 'metal' });
    b.oct(0.05, closed ? 0x52ff9b : 0xff8c45, { pos: [0.20, 0.32, 0.20], mat: 'emissive' });
  };
}
/** Hopper: an open steel bin (its contents stay real piles). */
export function buildHopper(b:ModelBuilder):void {
  b.box(0.90, 0.12, 0.90, METAL_DARK, { pos: [0, 0.06, 0], mat: 'metal' });
  for (const s of [-0.43, 0.43]) {
    b.taper(0.10, 0.90, 0.08, 0.86, 0.58, 0x8da6a0, { pos: [s, 0.41, 0], mat: 'metal' });
    b.taper(0.80, 0.10, 0.76, 0.08, 0.58, 0x8da6a0, { pos: [0, 0.41, s], mat: 'metal' });
  }
  b.box(0.92, 0.05, 0.12, 0xd9a126, { pos: [0, 0.72, -0.43], mat: 'metal' });
}
/** Flat-screen television (2 cells) on a low stand. */
export function buildFlatscreenTV(b:ModelBuilder):void {
  b.box(1.60, 0.36, 0.48, 0x5c3e26, { pos: [0, 0.18, -0.02], mat: 'wood' });
  b.box(0.20, 0.30, 0.12, 0x2c343d, { pos: [0, 0.50, -0.06], mat: 'metal' });
  b.box(1.70, 0.92, 0.08, 0x262b30, { pos: [0, 1.10, -0.06], mat: 'metal' });
  b.box(1.58, 0.80, 0.02, 0xffffff, { pos: [0, 1.10, -0.015], mat: 'tv' });
}
/** Megascreen television (3 cells): wide panel on two legs. */
export function buildMegascreenTV(b:ModelBuilder):void {
  b.box(2.38, 0.18, 0.54, 0x3b444e, { pos: [0, 0.09, 0], mat: 'metal' });
  for (const sx of [-0.75, 0.75]) b.box(0.14, 0.64, 0.18, 0x5c6873, { pos: [sx, 0.42, -0.02], mat: 'metal' });
  b.box(2.86, 1.14, 0.16, 0x262b30, { pos: [0, 1.02, 0], mat: 'metal' });
  b.box(2.66, 0.94, 0.02, 0xffffff, { pos: [0, 1.02, 0.09], mat: 'tv' });
}
/** Telescope on its tripod, the objective raised towards −z (the old
 * model's lens side), the eyepiece low at the back. */
export function buildTelescope(b:ModelBuilder):void {
  for (const a of [0, 2.09, 4.19]) b.box(0.05, 0.98, 0.05, 0x5c3e26, { pos: [Math.sin(a) * 0.20, 0.47, Math.cos(a) * 0.20], rot: [-Math.cos(a) * 0.30, 0, Math.sin(a) * 0.30], mat: 'wood' });
  b.box(0.14, 0.12, 0.14, METAL_DARK, { pos: [0, 0.98, 0], mat: 'metal' });
  b.cyl(0.11, 0.08, 1.02, 8, 0x3a6482, { pos: [0, 1.12, 0], rot: [-0.85, 0, 0], mat: 'metal' });
  b.cyl(0.125, 0.125, 0.10, 8, GOLD, { pos: [0, 1.44, -0.36], rot: [-0.85, 0, 0], mat: 'metal' });
  b.cyl(0.035, 0.035, 0.16, 6, METAL_DARK, { pos: [0, 0.74, 0.44], rot: [-0.85, 0, 0], mat: 'metal' });
}
/** Fuelled smithy: the reference smithy with a stone hearth, a chimney and
 * a coal bin; embers show only while the smithy holds fuel (its real fuel
 * level, never a fire it does not have). */
export function buildFueledSmithy(fuelled:boolean):(b:ModelBuilder)=>void {
  return b=>{
    for (const sx of [-1.32, 1.32]) for (const sz of [-0.36, 0.36]) b.box(0.12, 0.78, 0.12, 0x2f363e, { pos: [sx, 0.39, sz], mat: 'metal' });
    b.box(2.86, 0.10, 0.90, 0x4b545e, { pos: [0, 0.82, 0], mat: 'metal' });
    b.taper(0.80, 0.70, 0.92, 0.80, 0.56, 0x6b6560, { pos: [-0.94, 1.15, -0.04] });
    b.box(0.46, 0.20, 0.05, 0x2b2724, { pos: [-0.94, 1.08, 0.38] });
    if (fuelled) b.box(0.38, 0.12, 0.04, 0xc2461c, { pos: [-0.94, 1.06, 0.40] });
    b.cyl(0.12, 0.14, 1.10, 8, 0x2a2f35, { pos: [-1.12, 1.98, -0.28], mat: 'metal' });
    b.box(0.56, 0.16, 0.24, 0x626e7a, { pos: [0.16, 1.16, 0.06], mat: 'metal' });
    b.box(0.26, 0.24, 0.20, 0x2b3138, { pos: [0.18, 0.98, 0.06], mat: 'metal' });
    b.cone(0.11, 0.34, 6, 0x626e7a, { pos: [-0.26, 1.18, 0.06], rot: [0, 0, Math.PI / 2], mat: 'metal' });
    b.cyl(0.28, 0.24, 0.56, 8, 0x6e4c30, { pos: [1.06, 0.56, 0.02], mat: 'wood' });
    b.cyl(0.24, 0.24, 0.04, 8, 0x3a82b5, { pos: [1.06, 0.82, 0.02] });
    b.box(0.40, 0.18, 0.30, 0x3b3530, { pos: [-0.40, 0.96, 0.24], mat: 'metal' });
    if (fuelled) for (let i = 0; i < 3; i++) b.dod(0.07, 0x262626, { pos: [-0.52 + i * 0.12, 1.07, 0.24] });
  };
}
/** Electric crematorium (3×2): chamber of its stuff with a glowing hatch at
 * the front. */
export const CREMATORIUM_BODY=0x8b8580;
export function buildCrematorium(b:ModelBuilder):void {
  b.box(2.84, 0.18, 1.82, 0x2e343b, { pos: [0, 0.09, 0], mat: 'metal' });
  b.taper(2.60, 1.50, 2.76, 1.70, 1.10, CREMATORIUM_BODY, { pos: [0, 0.73, -0.04] });
  b.box(2.80, 0.12, 1.74, 0x9a958f, { pos: [0, 1.34, -0.04] });
  b.box(1.40, 0.62, 0.05, 0x2b3138, { pos: [0, 0.68, 0.82], mat: 'metal' });
  b.box(1.20, 0.46, 0.04, 0xff7a24, { pos: [0, 0.68, 0.85], mat: 'emissive' });
  b.cyl(0.24, 0.30, 0.90, 8, 0x30363d, { pos: [0.92, 1.70, -0.40], mat: 'metal' });
  b.box(0.22, 0.14, 0.04, 0x52ff9b, { pos: [1.10, 0.96, 0.84], mat: 'emissive' });
}
/** Wall torch on its bracket (+z is the wall); flames are drawn while lit. */
export function buildWallTorch(height:number,lit:boolean):(b:ModelBuilder)=>void {
  return b=>{
    b.box(0.30, 0.44, 0.06, 0x5c3c24, { pos: [0, height - 0.16, 0.47], mat: 'wood' });
    b.cyl(0.05, 0.06, 0.50, 7, 0x7c5434, { pos: [0, height - 0.14, 0.32], rot: [0.30, 0, 0], mat: 'wood' });
    b.cyl(0.13, 0.08, 0.16, 7, 0x3b424a, { pos: [0, height + 0.08, 0.26], mat: 'metal' });
    if (lit) {
      b.cone(0.10, 0.26, 6, 0xff841c, { pos: [0, height + 0.28, 0.26], mat: 'emissive' });
      b.cone(0.05, 0.16, 5, 0xffe67a, { pos: [0, height + 0.24, 0.26], mat: 'emissive' });
    }
  };
}
/** Moisture pump: a squat pump with a pipe into the ground. */
export function buildMoisturePump(b:ModelBuilder):void {
  b.box(0.80, 0.12, 0.80, METAL_DARK, { pos: [0, 0.06, 0], mat: 'metal' });
  b.cyl(0.26, 0.30, 0.52, 8, 0x5c6873, { pos: [0, 0.38, 0], mat: 'metal' });
  b.cyl(0.30, 0.26, 0.10, 8, 0x3a70a8, { pos: [0, 0.69, 0], mat: 'metal' });
  b.cyl(0.05, 0.05, 0.40, 6, 0x9aa8b5, { pos: [0.24, 0.84, 0], rot: [0, 0, 0.6], mat: 'metal' });
  b.oct(0.05, 0x52ff9b, { pos: [-0.18, 0.62, 0.22], mat: 'emissive' });
}

/** Animal sleeping spot: a flattened ring of straw, three pieces. */
export function buildAnimalSleepingSpot(b:ModelBuilder):void {
  b.cyl(0.40, 0.42, 0.03, 8, 0xc9a85c, { pos: [0, 0.015, 0] });
  b.cyl(0.26, 0.30, 0.02, 8, 0xb08d48, { pos: [0, 0.035, 0] });
  b.tor(0.36, 0.035, 4, 8, 0xd8b968, { pos: [0, 0.04, 0], rot: [Math.PI / 2, 0, 0] });
}
/** Animal sleeping box: a low wooden crate with a straw bed. */
export function buildAnimalSleepingBox(b:ModelBuilder):void {
  b.box(0.86, 0.08, 0.86, WOOD_DARK, { pos: [0, 0.04, 0], mat: 'wood' });
  for (const sx of [-0.40, 0.40]) b.box(0.06, 0.26, 0.86, WOOD, { pos: [sx, 0.17, 0], mat: 'wood' });
  b.box(0.80, 0.26, 0.06, WOOD, { pos: [0, 0.17, -0.40], mat: 'wood' });
  b.box(0.80, 0.14, 0.06, WOOD, { pos: [0, 0.11, 0.40], mat: 'wood' });
  b.cyl(0.32, 0.34, 0.06, 8, 0xc9a85c, { pos: [0, 0.11, 0] });
}

/** Ship structural beam (2×6): a white plasteel spine on a dark keel, gold
 * edge strips and cross ribs, in the reference ship's palette. */
export function buildShipBeam(b:ModelBuilder):void {
  b.box(1.86, 0.20, 5.86, 0x303842, { pos: [0, 0.10, 0], mat: 'metal' });
  b.taper(1.24, 5.60, 1.52, 5.72, 0.86, 0xdce5ec, { pos: [0, 0.63, 0], mat: 'metal' });
  for (const sx of [-0.70, 0.70]) b.box(0.10, 0.12, 5.70, GOLD, { pos: [sx, 0.38, 0], mat: 'metal' });
  b.box(0.52, 0.18, 5.64, 0x45505c, { pos: [0, 1.15, 0], mat: 'metal' });
  for (const sz of [-2.25, -0.75, 0.75, 2.25]) {
    b.box(1.66, 0.22, 0.22, 0xe2eaf0, { pos: [0, 0.98, sz], mat: 'metal' });
    b.box(0.60, 0.04, 0.12, GOLD, { pos: [0, 1.26, sz], mat: 'metal' });
  }
  for (const sz of [-2.78, 2.78]) b.box(1.72, 1.10, 0.18, 0x5c6773, { pos: [0, 0.65, sz], mat: 'metal' });
}
/** Ship sensor cluster (2×2): a plasteel pedestal, a raised dish and a mast
 * light, in the reference ship's palette. */
export function buildShipSensors(b:ModelBuilder):void {
  b.box(1.86, 0.20, 1.86, 0x2b333c, { pos: [0, 0.10, 0], mat: 'metal' });
  b.taper(1.30, 1.30, 1.62, 1.62, 0.56, 0xe2eaf0, { pos: [0, 0.48, 0], mat: 'metal' });
  b.cyl(0.58, 0.64, 0.14, 8, GOLD, { pos: [0, 0.83, 0], mat: 'metal' });
  b.cyl(0.12, 0.16, 0.86, 8, 0x5c6773, { pos: [0, 1.32, 0], mat: 'metal' });
  b.cone(0.82, 0.34, 12, 0xdce5ec, { pos: [0, 1.88, 0.06], rot: [Math.PI - 0.5, 0, 0], mat: 'metal' });
  b.cyl(0.03, 0.03, 0.56, 6, 0x9aa8b5, { pos: [0, 2.02, 0.22], rot: [-0.5, 0, 0], mat: 'metal' });
  b.oct(0.07, 0x5ef7ff, { pos: [0, 2.30, 0.36], mat: 'emissive' });
  for (const sx of [-0.62, 0.62]) b.box(0.06, 0.30, 0.04, 0x5ef7ff, { pos: [sx, 0.48, 0.80], mat: 'emissive' });
}

/** Impact crater (size × size cells): scorched floor, a darker pit, a ring
 * of thrown-up rocks and a few fragments. Deterministic, no RNG. */
export function buildCrater(size:number):(b:ModelBuilder)=>void {
  return b=>{
    b.cyl(size * 0.36, size * 0.42, 0.03, 12, 0x5a4f42, { pos: [0, 0.015, 0] });
    b.cyl(size * 0.20, size * 0.26, 0.02, 10, 0x3d362e, { pos: [0, 0.035, 0] });
    const rocks = 8 + size * 2;
    for (let i = 0; i < rocks; i++) {
      const a = (i / rocks) * Math.PI * 2 + (i % 3) * 0.12, r = size * (0.40 + (i % 2) * 0.05), s = size * 0.06 + (i % 3) * 0.04;
      const color = [0x8c7b63, 0x75695a, 0x9c8b70][i % 3]!, opts = { pos: [Math.cos(a) * r, s * 0.45, Math.sin(a) * r], rot: [i * 0.7, i * 1.3, 0] };
      if (i % 2) b.dod(s, color, opts); else b.ico(s, 0, color, opts);
    }
    for (let i = 0; i < 2 + size; i++) {
      const a = i * 2.39, r = size * (0.12 + (i % 3) * 0.05);
      b.oct(0.06 + (i % 2) * 0.04, 0x4a4239, { pos: [Math.cos(a) * r, 0.06, Math.sin(a) * r], rot: [i, i * 0.5, 0] });
    }
  };
}
/** Psychic emanator (1x1 drawn over 2x2, schema 641): a squat steel plinth,
 * three slanted fins holding a lavender crystal that glows while powered,
 * and a thin halo ring around it. Original low-poly shapes. */
export function buildPsychicEmanator(b:ModelBuilder):void {
  const STEEL = 0x5d6670, PALE = 0x9aa4ae, LILAC = 0xc6b4e8;
  b.cyl(0.42, 0.48, 0.16, 8, STEEL, { pos: [0, 0.08, 0], mat: 'metal' });
  b.cyl(0.16, 0.22, 0.52, 6, PALE, { pos: [0, 0.42, 0], mat: 'metal' });
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    b.box(0.06, 0.62, 0.22, STEEL, { pos: [Math.sin(a) * 0.26, 0.62, Math.cos(a) * 0.26], rot: [0, a, Math.sin(a) * 0.25 - 0.05], mat: 'metal' });
  }
  b.oct(0.2, LILAC, { pos: [0, 1.02, 0], mat: 'emissive' });
  b.tor(0.34, 0.025, 4, 12, PALE, { pos: [0, 1.02, 0], rot: [Math.PI / 2, 0, 0], mat: 'metal' });
}
/** Vanometric power cell (1x2, schema 641): a low capsule cradle, a long
 * pale cell with three bright bands that glow, and two capped ends. */
export function buildVanometricPowerCell(b:ModelBuilder):void {
  const CRADLE = 0x48525c, SHELL = 0xd9dccf, GLOW = 0xe3e9a8;
  b.box(0.8, 0.14, 1.84, CRADLE, { pos: [0, 0.07, 0], mat: 'metal' });
  for (const z of [-0.62, 0.62]) b.box(0.66, 0.36, 0.14, CRADLE, { pos: [0, 0.3, z], mat: 'metal' });
  b.cyl(0.28, 0.28, 1.5, 8, SHELL, { pos: [0, 0.5, 0], rot: [Math.PI / 2, 0, 0] });
  for (const z of [-0.4, 0, 0.4]) b.cyl(0.3, 0.3, 0.1, 8, GLOW, { pos: [0, 0.5, z], rot: [Math.PI / 2, 0, 0], mat: 'emissive' });
  for (const z of [-0.8, 0.8]) b.cyl(0.2, 0.26, 0.12, 8, CRADLE, { pos: [0, 0.5, z], rot: [Math.PI / 2, 0, 0], mat: 'metal' });
}
/** Infinite chemreactor (2x2, schema 641): a hazard-edged base, two upright
 * reaction drums in pastel orange, a squat condenser block, linking pipes
 * and a short vent stack; a green lamp shows it is running. */
export function buildInfiniteChemreactor(b:ModelBuilder):void {
  const BASE = 0x3a4047, DRUM = 0xe0915a, BLOCK = 0x6d7a86, PIPE = 0x2e343a;
  b.box(1.84, 0.14, 1.84, BASE, { pos: [0, 0.07, 0], mat: 'metal' });
  b.box(1.86, 0.06, 0.04, 0xffffff, { pos: [0, 0.08, 0.93], mat: 'hazard' });
  for (const x of [-0.46, 0.08]) {
    b.cyl(0.32, 0.34, 1.2, 10, DRUM, { pos: [x, 0.74, -0.38] });
    b.cyl(0.24, 0.32, 0.16, 10, DRUM, { pos: [x, 1.42, -0.38] });
  }
  b.box(0.62, 0.72, 0.7, BLOCK, { pos: [0.5, 0.5, 0.42], mat: 'metal' });
  b.cyl(0.07, 0.07, 1.0, 6, PIPE, { pos: [-0.19, 1.0, -0.38], rot: [0, 0, Math.PI / 2], mat: 'metal' });
  b.cyl(0.07, 0.07, 0.9, 6, PIPE, { pos: [0.3, 0.86, 0.02], rot: [Math.PI / 2, 0, 0], mat: 'metal' });
  b.cyl(0.1, 0.12, 0.7, 7, PIPE, { pos: [0.62, 1.2, 0.56], mat: 'metal' });
  b.box(0.22, 0.06, 0.04, 0x52ff9b, { pos: [0.5, 0.7, 0.78], mat: 'emissive' });
}
/** Snowman (1x1, schema 623): three packed snowballs, a carrot nose, two lumps
 * of coal for eyes, a row of coal buttons and two twig arms. */
export function buildSnowman(b:ModelBuilder):void {
  const SNOW = 0xf3f8fb, SHADE = 0xe3ecf2, COAL = 0x2d2f33, CARROT = 0xe8892f, TWIG = 0x6b4a2e;
  b.ico(0.36, 1, SNOW, { pos: [0, 0.31, 0] });
  b.ico(0.26, 1, SHADE, { pos: [0, 0.78, 0] });
  b.ico(0.19, 1, SNOW, { pos: [0, 1.15, 0] });
  b.cone(0.045, 0.22, 6, CARROT, { pos: [0, 1.15, 0.27], rot: [Math.PI / 2, 0, 0] });
  for (const sx of [-0.07, 0.07]) b.oct(0.030, COAL, { pos: [sx, 1.23, 0.175] });
  for (const y of [0.88, 0.74, 0.60]) b.oct(0.032, COAL, { pos: [0, y, 0.25] });
  for (const sx of [-1, 1]) b.cyl(0.015, 0.015, 0.46, 5, TWIG, { pos: [sx * 0.36, 0.86, 0], rot: [0, 0, sx * 1.05] });
}
/** Ship chunk (2×2): torn plasteel plates of the reference ship, a broken
 * gold-edged beam and loose cable. */
export function buildShipChunk(b:ModelBuilder):void {
  b.box(1.66, 0.18, 1.58, 0x3a424c, { pos: [0, 0.09, 0], rot: [0, 0.11, 0], mat: 'metal' });
  b.taper(0.70, 1.20, 0.86, 1.36, 0.58, 0xd8e2ea, { pos: [-0.28, 0.46, 0.12], rot: [0.08, -0.18, 0.10], mat: 'metal' });
  b.box(0.62, 0.34, 0.86, 0xb8c4cf, { pos: [0.46, 0.34, -0.30], rot: [0, 0.42, -0.12], mat: 'metal' });
  b.box(0.12, 0.08, 1.20, GOLD, { pos: [-0.62, 0.70, 0.10], rot: [0.08, -0.18, 0.10], mat: 'metal' });
  b.box(0.90, 0.10, 0.50, 0xe2eaf0, { pos: [-0.10, 0.82, 0.30], rot: [0, -0.18, 0.18], mat: 'metal' });
  b.cyl(0.04, 0.04, 0.80, 6, 0x2a2f35, { pos: [0.34, 0.30, 0.50], rot: [1.2, 0.3, 0.4], mat: 'metal' });
  b.box(0.30, 0.22, 0.06, 0x245c4b, { pos: [0.40, 0.42, 0.10], rot: [0, 0.42, 0], mat: 'metal' });
  b.dod(0.14, 0x6b6560, { pos: [-0.72, 0.16, -0.48] });
}
/** Ancient cryptosleep casket (1×2): the reference casket aged and dark, its
 * pane opaque so it never reveals whether someone sleeps inside. */
export function buildAncientCasket(b:ModelBuilder):void {
  b.taper(0.86, 1.80, 0.94, 1.90, 0.36, 0x4a4f4c, { pos: [0, 0.18, 0], mat: 'metal' });
  b.taper(0.80, 1.72, 0.86, 1.80, 0.24, 0xa9aea2, { pos: [0, 0.48, 0], mat: 'metal' });
  b.taper(0.56, 1.28, 0.72, 1.54, 0.20, 0x3a4a4c, { pos: [0, 0.69, 0.04], mat: 'metal' });
  b.box(0.84, 0.50, 0.36, 0x5a5f58, { pos: [0, 0.64, -0.76], mat: 'metal' });
  b.box(0.44, 0.10, 0.05, 0x2a3132, { pos: [0, 0.76, -0.57], mat: 'metal' });
  for (const sx of [-0.40, 0.40]) b.box(0.04, 0.20, 0.60, 0x7a5a3a, { pos: [sx, 0.42, 0.30], mat: 'metal' });
}
/** Ancient road barrier: a weathered concrete block with faded stripes. */
export function buildRoadBarrier(b:ModelBuilder):void {
  b.taper(0.86, 0.40, 0.94, 0.66, 0.24, 0x8f8c82, { pos: [0, 0.12, 0] });
  b.taper(0.80, 0.26, 0.86, 0.40, 0.40, 0xb9b6a7, { pos: [0, 0.44, 0] });
  for (const sx of [-0.25, 0.25]) b.box(0.14, 0.22, 0.02, sx < 0 ? 0xc9b47a : 0x5c6568, { pos: [sx, 0.42, -0.20] });
  b.box(0.30, 0.06, 0.08, 0x7d6a52, { pos: [0.18, 0.66, 0.02] });
}
/** Ancient road lamp: a corroded pole and an arm whose lamp is long dead. */
export function buildRoadLamp(b:ModelBuilder):void {
  b.cyl(0.18, 0.22, 0.20, 8, 0x8c9189, { pos: [0, 0.10, 0] });
  b.cyl(0.05, 0.07, 2.06, 7, 0x6e7774, { pos: [0, 1.20, 0], mat: 'metal' });
  b.box(0.40, 0.07, 0.08, 0x7d6a52, { pos: [0.18, 2.20, 0], mat: 'metal' });
  b.taper(0.12, 0.10, 0.30, 0.22, 0.16, 0x5c6366, { pos: [0.34, 2.10, 0], mat: 'metal' });
  b.box(0.20, 0.02, 0.14, 0x3f4748, { pos: [0.34, 2.01, 0], mat: 'metal' });
}

/** Watermill generator (5 across × 6 along): the generator house on a
 * timber deck at the back, the paddle wheel over the water at the front. */
export function buildWatermill(b:ModelBuilder):void {
  b.box(4.50, 0.22, 2.70, WOOD_DARK, { pos: [0, 0.11, -1.20], mat: 'wood' });
  b.box(2.45, 1.20, 1.55, 0x8b7d6b, { pos: [0, 0.82, -1.25] });
  b.taper(2.40, 1.50, 2.80, 1.86, 0.36, 0x5a4636, { pos: [0, 1.60, -1.25], mat: 'wood' });
  b.cyl(0.32, 0.36, 0.40, 8, METAL, { pos: [0.95, 0.62, -0.30], rot: [0, 0, Math.PI / 2], mat: 'metal' });
  b.box(0.50, 0.30, 0.06, 0x3a70a8, { pos: [-0.60, 1.00, -0.46], mat: 'metal' });
  for (const sx of [-2.0, 2.0]) {
    b.box(0.26, 1.30, 0.26, WOOD_DARK, { pos: [sx, 0.65, 1.90], mat: 'wood' });
    b.box(0.30, 0.10, 2.20, WOOD_TRIM, { pos: [sx, 0.12, 1.30], mat: 'wood' });
  }
  b.cyl(0.08, 0.08, 4.10, 8, METAL_DARK, { pos: [0, 1.08, 1.90], rot: [0, 0, Math.PI / 2], mat: 'metal' });
  for (const sx of [-1.40, 1.40]) b.tor(0.96, 0.06, 6, 16, WOOD_TRIM, { pos: [sx, 1.08, 1.90], rot: [0, Math.PI / 2, 0], mat: 'wood' });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    b.box(2.86, 0.06, 0.34, WOOD, { pos: [0, 1.08 + Math.sin(a) * 0.92, 1.90 + Math.cos(a) * 0.92], rot: [-a, 0, 0], mat: 'wood' });
  }
}

/** Rocket swarm turret (2×2): the reference heavy turret base under a fixed
 * twelve-tube launcher facing +z (the historical model's front). */
export function buildRocketSwarmLauncher(b:ModelBuilder):void {
  b.box(1.82, 0.24, 1.82, 0x353c45, { pos: [0, 0.12, 0], mat: 'metal' });
  b.box(1.84, 0.08, 0.04, 0xffffff, { pos: [0, 0.12, 0.92], mat: 'hazard' });
  b.cyl(0.66, 0.78, 0.36, 8, 0x525d69, { pos: [0, 0.42, 0], mat: 'metal' });
  b.taper(1.28, 1.00, 1.36, 1.10, 0.66, 0x5c6975, { pos: [0, 0.93, -0.02], rot: [-0.12, 0, 0], mat: 'metal' });
  for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++) {
    b.cyl(0.11, 0.11, 0.22, 8, 0x262c33, { pos: [(col - 1.5) * 0.28, 0.76 + row * 0.19, 0.50 + row * 0.02], rot: [Math.PI / 2 - 0.12, 0, 0], mat: 'metal' });
  }
  b.box(0.30, 0.34, 0.40, 0x8a6d38, { pos: [0.76, 0.84, -0.20], mat: 'metal' });
  b.box(0.20, 0.10, 0.08, 0xff9a2e, { pos: [-0.46, 1.30, 0.30], mat: 'emissive' });
}

/** Hoopstone ring: a stone pad, a post of the structure's stuff and a ring
 * at its top, with the throwing stones lying around. */
export function buildHoopstoneRing(b:ModelBuilder):void {
  b.cyl(0.34, 0.38, 0.05, 8, STONE_DARK, { pos: [0, 0.025, 0] });
  b.cyl(0.05, 0.06, 0.80, 7, WOOD_DARK, { pos: [0, 0.45, 0], mat: 'wood' });
  b.tor(0.20, 0.035, 6, 12, WOOD, { pos: [0, 0.86, 0], rot: [Math.PI / 2, 0, 0], mat: 'wood' });
  for (const [x, z] of [[0.24, 0.26], [-0.27, 0.18], [0.21, -0.28]] as const) b.dod(0.05, STONE, { pos: [x, 0.05, z] });
}
/** Royal game of Ur: a low board of twenty inlaid squares, long side across
 * the structure's facing, two pieces in play. */
export function buildGameOfUr(b:ModelBuilder):void {
  b.box(0.88, 0.08, 0.52, WOOD_DARK, { pos: [0, 0.04, 0], mat: 'wood' });
  b.box(0.84, 0.04, 0.48, WOOD_TOP, { pos: [0, 0.10, 0], mat: 'wood' });
  const step = 0.095;
  for (let col = 0; col < 8; col++) for (let row = -1; row <= 1; row++) {
    if (row !== 0 && (col === 4 || col === 5)) continue;
    const rosette = (col === 0 || col === 6) && row !== 0 || col === 3 && row === 0;
    b.box(step * 0.84, 0.012, step * 0.84, rosette ? 0xb83c38 : (col + row) % 2 ? 0xebe3cf : 0xc9a35a, { pos: [(col - 3.5) * step, 0.126, row * step * 1.05] });
  }
  b.cyl(0.022, 0.026, 0.03, 7, 0x2a2622, { pos: [-0.36, 0.145, 0.10] });
  b.cyl(0.022, 0.026, 0.03, 7, 0xf2ecdc, { pos: [0.30, 0.145, -0.10] });
}

/** Rope colour of the sleeping spots: replaced by the owner's sheet colour. */
export const SPOT_ROPE=0x3e6f7a;
function ropeOutline(b:ModelBuilder,width:number,depth:number,color:number):void {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cyl(0.035, 0.045, 0.12, 6, WOOD_DARK, { pos: [sx * width / 2, 0.06, sz * depth / 2], mat: 'wood' });
  for (const sz of [-1, 1]) b.box(width, 0.025, 0.035, color, { pos: [0, 0.03, sz * depth / 2] });
  for (const sx of [-1, 1]) b.box(0.035, 0.025, depth, color, { pos: [sx * width / 2, 0.03, 0] });
}
/** Sleeping spot (one or two places, head at −z): a rope outline on pegs
 * and a flat stone at each head; a red cross marks a medical spot. */
export function buildSleepingSpot(places:number,medical:boolean):(b:ModelBuilder)=>void {
  return b=>{
    ropeOutline(b, places > 1 ? 1.80 : 0.80, 1.76, SPOT_ROPE);
    for (const px of places > 1 ? [-0.5, 0.5] : [0]) b.taper(0.30, 0.16, 0.36, 0.22, 0.05, STONE, { pos: [px, 0.025, -0.68] });
    if (medical) {
      b.box(0.30, 0.02, 0.08, 0xc94238, { pos: [0, 0.02, 0] });
      b.box(0.08, 0.02, 0.30, 0xc94238, { pos: [0, 0.02, 0] });
    }
  };
}
/** Crafting and butcher spots: a pegged rope square and the working tools
 * laid at the back (−z); the butcher's cleaver beside a dark stain. */
export function buildWorkSpot(butcher:boolean):(b:ModelBuilder)=>void {
  return b=>{
    ropeOutline(b, 0.84, 0.84, butcher ? 0x8a5a48 : 0xb59c6e);
    b.cyl(0.14, 0.16, 0.12, 8, WOOD_DARK, { pos: [0.24, 0.06, -0.30], mat: 'wood' });
    if (butcher) {
      b.cyl(0.20, 0.22, 0.01, 8, 0x5a2a24, { pos: [-0.05, 0.006, 0.05] });
      b.box(0.20, 0.025, 0.10, METAL_LIGHT, { pos: [-0.12, 0.02, -0.32], rot: [0, 0.3, 0], mat: 'metal' });
      b.box(0.12, 0.03, 0.035, WOOD_DARK, { pos: [0.02, 0.02, -0.37], rot: [0, 0.3, 0], mat: 'wood' });
    } else {
      b.box(0.22, 0.03, 0.04, WOOD_DARK, { pos: [-0.14, 0.02, -0.32], rot: [0, -0.2, 0], mat: 'wood' });
      b.box(0.08, 0.05, 0.12, METAL, { pos: [-0.25, 0.03, -0.30], rot: [0, -0.2, 0], mat: 'metal' });
      b.box(0.14, 0.02, 0.03, METAL_LIGHT, { pos: [0.24, 0.13, -0.30], rot: [0, 0.4, 0], mat: 'metal' });
    }
  };
}
/** Party spot: a short post with bunting and a ring of painted stones. */
export function buildPartySpot(b:ModelBuilder):void {
  b.cyl(0.05, 0.06, 1.00, 7, WOOD_DARK, { pos: [0, 0.50, 0], mat: 'wood' });
  [0xe64c42, 0xf2c94c, 0x4ec978, 0x4aa8ff].forEach((color, i) => {
    const a = (i / 4) * Math.PI * 2;
    b.cone(0.07, 0.18, 3, color, { pos: [Math.cos(a) * 0.10, 0.88, Math.sin(a) * 0.10], rot: [Math.PI, a, 0] });
    b.dod(0.05, color, { pos: [Math.cos(a + 0.6) * 0.36, 0.04, Math.sin(a + 0.6) * 0.36] });
  });
}
/** Marriage spot (two cells across): two flower rings side by side. */
export function buildMarriageSpot(b:ModelBuilder):void {
  for (const sx of [-0.5, 0.5]) {
    b.cyl(0.32, 0.34, 0.02, 10, 0xe3c4b8, { pos: [sx, 0.01, 0] });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      b.ico(0.05, 0, i % 2 ? 0xf4f1e8 : 0xd46a7e, { pos: [sx + Math.cos(a) * 0.30, 0.05, Math.sin(a) * 0.30] });
    }
  }
}
/** Caravan packing spot: two posts with a pennant over crossed ropes. */
export function buildCaravanPackingSpot(b:ModelBuilder):void {
  b.box(0.70, 0.025, 0.05, 0xc0ad76, { pos: [0, 0.015, 0] });
  b.box(0.05, 0.025, 0.70, 0xc0ad76, { pos: [0, 0.015, 0] });
  for (const sx of [-0.28, 0.28]) b.cyl(0.04, 0.05, 0.70, 6, WOOD_DARK, { pos: [sx, 0.35, 0], mat: 'wood' });
  b.box(0.58, 0.03, 0.03, WOOD, { pos: [0, 0.66, 0], mat: 'wood' });
  b.box(0.30, 0.20, 0.02, 0xc9592c, { pos: [0.10, 0.54, 0] });
}
