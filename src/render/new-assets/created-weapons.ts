import type {ModelBuilder} from './model-builder';

/** Weapons lying flat on the ground, in the style of the reference page
 * (dark gun metal, olive and wood furniture, cyan glow on spacer weapons).
 * Length along x, muzzle or point towards +x. Blades and heads of material
 * weapons take the weapon's own colour (its stuff). */

const BLADE=0x5e666e,GUN=0x2c3238,GUN_LIGHT=0x454e59,BARREL=0x23282e,WOOD=0x6b472b,OLIVE=0x5c6b48,GLOW=0x52f2ff;
const ALONG=[0,0,Math.PI/2] as const;
const stuff={stuff:true} as const;

interface GunSpec {
  readonly stock?:number;readonly stockColor?:number;
  readonly body:number;readonly bodyColor?:number;readonly bodyHeight?:number;
  readonly barrel:number;readonly barrelRadius?:number;
  readonly mag?:'curved'|'box'|'drum'|'tube';
  readonly scope?:boolean;readonly bipod?:boolean;readonly grip?:boolean;
  readonly glow?:boolean;
}
function gun(spec:GunSpec):(b:ModelBuilder)=>void {
  return b=>{
    const stock=spec.stock??0,length=stock+spec.body+spec.barrel,start=-length/2,height=spec.bodyHeight??0.08;
    if(stock>0)b.taper(stock, 0.05, stock, 0.07, height * 0.9, spec.stockColor ?? WOOD, { pos: [start + stock / 2, height * 0.45, 0], mat: spec.stockColor===undefined||spec.stockColor===WOOD?'wood':'metal' });
    const bodyX=start+stock+spec.body/2;
    b.box(spec.body, height, 0.075, spec.bodyColor ?? GUN_LIGHT, { pos: [bodyX, height / 2, 0], mat: 'metal' });
    const r=spec.barrelRadius??0.022;
    b.cyl(r, r * 1.1, spec.barrel, 7, BARREL, { pos: [start + stock + spec.body + spec.barrel / 2, height * 0.55, 0], rot: ALONG, mat: 'metal' });
    if(spec.grip)b.box(0.05, 0.05, 0.10, WOOD, { pos: [bodyX - spec.body * 0.25, 0.025, 0.07], rot: [0, 0.3, 0], mat: 'wood' });
    switch(spec.mag){
      case 'curved':b.box(0.06, 0.05, 0.15, BARREL, { pos: [bodyX + spec.body * 0.15, 0.025, 0.10], rot: [0, 0.22, 0], mat: 'metal' });break;
      case 'box':b.box(0.07, 0.05, 0.12, BARREL, { pos: [bodyX, 0.025, 0.09], mat: 'metal' });break;
      case 'drum':b.cyl(0.08, 0.08, 0.07, 8, OLIVE, { pos: [bodyX + 0.02, 0.04, 0.09] });break;
      case 'tube':b.cyl(0.022, 0.022, spec.barrel * 0.8, 7, GUN, { pos: [start + stock + spec.body + spec.barrel * 0.4, height * 0.25, 0.045], rot: ALONG, mat: 'metal' });break;
    }
    if(spec.scope){
      b.cyl(0.03, 0.03, 0.22, 7, 0x1e2226, { pos: [bodyX, height + 0.03, 0], rot: ALONG, mat: 'metal' });
      b.cyl(0.027, 0.027, 0.02, 7, GLOW, { pos: [bodyX + 0.12, height + 0.03, 0], rot: ALONG, mat: 'emissive' });
    }
    if(spec.bipod)for(const z of [-0.05,0.05])b.box(0.14, 0.02, 0.02, 0x4b5561, { pos: [start + length - spec.barrel * 0.35, 0.015, z * 2], rot: [0, z > 0 ? -0.4 : 0.4, 0], mat: 'metal' });
    if(spec.glow)b.box(spec.body * 0.7, 0.02, 0.08, GLOW, { pos: [bodyX + 0.04, height + 0.01, 0], mat: 'emissive' });
  };
}

export const WEAPON_GUNS:Readonly<Record<string,(b:ModelBuilder)=>void>>={
  revolver:gun({body:0.14,barrel:0.16,grip:true,bodyHeight:0.07}),
  autopistol:gun({body:0.20,barrel:0.08,grip:true,bodyColor:GUN,bodyHeight:0.07}),
  'machine-pistol':gun({body:0.22,barrel:0.08,grip:true,mag:'box',bodyColor:GUN}),
  'heavy-smg':gun({stock:0.12,stockColor:GUN,body:0.30,barrel:0.14,mag:'box'}),
  'bolt-action-rifle':gun({stock:0.40,body:0.16,barrel:0.38}),
  'assault-rifle':gun({stock:0.22,stockColor:GUN,body:0.30,barrel:0.26,mag:'curved'}),
  'sniper-rifle':gun({stock:0.32,stockColor:OLIVE,body:0.24,barrel:0.48,scope:true,bipod:true,barrelRadius:0.024}),
  lmg:gun({stock:0.24,body:0.34,barrel:0.34,mag:'drum',bodyHeight:0.11,barrelRadius:0.034,bipod:true}),
  'charge-rifle':gun({stock:0.24,stockColor:GUN,body:0.46,bodyColor:0xdce5ec,barrel:0.12,glow:true,bodyHeight:0.10}),
  'pump-shotgun':gun({stock:0.30,body:0.22,barrel:0.40,mag:'tube',barrelRadius:0.026}),
  'chain-shotgun':gun({stock:0.18,stockColor:GUN,body:0.30,barrel:0.30,mag:'drum',barrelRadius:0.028}),
};

/** EMP launcher: a blue-grey tube with a cyan muzzle and a grip. */
export function buildEmpLauncher(b:ModelBuilder):void {
  b.cyl(0.07, 0.07, 0.62, 8, 0x546e77, { pos: [0, 0.07, 0], rot: ALONG, mat: 'metal' });
  b.cyl(0.09, 0.09, 0.06, 8, 0x293f4b, { pos: [0.32, 0.07, 0], rot: ALONG, mat: 'metal' });
  b.cyl(0.06, 0.06, 0.02, 8, GLOW, { pos: [0.355, 0.07, 0], rot: ALONG, mat: 'emissive' });
  b.box(0.06, 0.05, 0.12, WOOD, { pos: [-0.05, 0.025, 0.10], mat: 'wood' });
}
/** Bows: a curved wooden stave and its string, lying on the side. */
export function buildBow(length:number):(b:ModelBuilder)=>void {
  return b=>{
    const half=length/2;
    b.box(0.12, 0.04, 0.05, 0x3b2618, { pos: [0, 0.03, -0.06] });
    for (const side of [-1, 1]) {
      b.box(half * 0.62, 0.035, 0.04, WOOD, { pos: [side * half * 0.34, 0.025, -0.04], rot: [0, side * 0.18, 0], mat: 'wood' });
      b.box(half * 0.42, 0.03, 0.035, WOOD, { pos: [side * half * 0.80, 0.025, 0.02], rot: [0, side * 0.42, 0], mat: 'wood' });
    }
    b.box(length * 0.96, 0.01, 0.01, 0xe9e2d2, { pos: [0, 0.03, 0.10] });
  };
}
/** Knife: a blade of its stuff, a dark guard and a wrapped handle. */
export function buildKnife(b:ModelBuilder):void {
  b.taper(0.24, 0.04, 0.26, 0.05, 0.018, BLADE, { pos: [0.08, 0.012, 0], ...stuff });
  b.cone(0.025, 0.07, 4, BLADE, { pos: [0.235, 0.012, 0], rot: [0, 0, -Math.PI / 2], ...stuff });
  b.box(0.025, 0.035, 0.09, GUN, { pos: [-0.05, 0.018, 0], mat: 'metal' });
  b.cyl(0.02, 0.022, 0.12, 6, 0x4f321e, { pos: [-0.12, 0.02, 0], rot: ALONG, mat: 'wood' });
}
/** Longsword: the reference sword without its stand; the blade in its stuff. */
export function buildLongsword(b:ModelBuilder):void {
  b.cyl(0.024, 0.026, 0.22, 6, 0x4f321e, { pos: [-0.36, 0.026, 0], rot: ALONG, mat: 'wood' });
  b.oct(0.045, 0xe3b448, { pos: [-0.48, 0.03, 0], mat: 'metal' });
  b.box(0.045, 0.05, 0.28, 0xe3b448, { pos: [-0.24, 0.025, 0], mat: 'metal' });
  b.taper(0.56, 0.08, 0.62, 0.08, 0.022, BLADE, { pos: [0.06, 0.015, 0], ...stuff });
  b.cone(0.04, 0.14, 4, BLADE, { pos: [0.40, 0.015, 0], rot: [0, 0, -Math.PI / 2], ...stuff });
}
/** Mace: a wooden haft and a flanged head of its stuff. */
export function buildMace(b:ModelBuilder):void {
  b.cyl(0.025, 0.03, 0.56, 6, 0x5c3c24, { pos: [-0.08, 0.035, 0], rot: ALONG, mat: 'wood' });
  b.dod(0.09, BLADE, { pos: [0.24, 0.08, 0], ...stuff });
  for (let i = 0; i < 4; i++) b.box(0.10, 0.04, 0.03, BLADE, { pos: [0.24, 0.08, 0], rot: [i * Math.PI / 4, 0, 0], ...stuff });
  b.cyl(0.035, 0.035, 0.05, 6, 0x3b2618, { pos: [-0.34, 0.035, 0], rot: ALONG });
}
/** Spear: a long wooden haft and a leaf head of its stuff. */
export function buildSpear(b:ModelBuilder):void {
  b.cyl(0.02, 0.022, 1.10, 6, 0x6e4c30, { pos: [-0.06, 0.025, 0], rot: ALONG, mat: 'wood' });
  b.taper(0.12, 0.016, 0.14, 0.02, 0.06, BLADE, { pos: [0.55, 0.025, 0], rot: [0, 0, 0], ...stuff });
  b.cone(0.035, 0.10, 4, BLADE, { pos: [0.66, 0.025, 0], rot: [0, 0, -Math.PI / 2], ...stuff });
  b.box(0.04, 0.035, 0.035, 0x3b2618, { pos: [0.47, 0.025, 0] });
}
/** Elephant tusk: a curved ivory horn in three tapered pieces. */
export function buildTusk(b:ModelBuilder):void {
  b.cyl(0.06, 0.075, 0.30, 8, 0xe9e2d2, { pos: [-0.18, 0.07, 0], rot: [0, 0, Math.PI / 2] });
  b.cyl(0.045, 0.06, 0.26, 8, 0xf2ecdc, { pos: [0.08, 0.06, 0.04], rot: [0, -0.3, Math.PI / 2] });
  b.cone(0.045, 0.18, 8, 0xf4f1e8, { pos: [0.27, 0.05, 0.12], rot: [0, -0.6, -Math.PI / 2] });
}
/** Thrumbo horn: a spiralling horn, ringed, of pale bone. */
export function buildThrumboHorn(b:ModelBuilder):void {
  b.cyl(0.07, 0.085, 0.20, 8, 0xb2a386, { pos: [-0.20, 0.08, 0], rot: ALONG });
  b.cyl(0.055, 0.07, 0.20, 8, 0xd9cfb8, { pos: [0.0, 0.075, 0.02], rot: [0, -0.15, Math.PI / 2] });
  b.cone(0.055, 0.24, 8, 0xeee8d7, { pos: [0.21, 0.07, 0.05], rot: [0, -0.3, -Math.PI / 2] });
  for (const x of [-0.24, -0.12, 0.02]) b.tor(0.075, 0.012, 4, 10, 0x9c8f74, { pos: [x, 0.08, 0], rot: [0, Math.PI / 2, 0] });
}

/** Club: a heavy knobbed haft, the head of its stuff. */
export function buildClub(b:ModelBuilder):void {
  b.cyl(0.03, 0.035, 0.46, 6, 0x5c3c24, { pos: [-0.10, 0.035, 0], rot: ALONG, mat: 'wood' });
  b.taper(0.16, 0.12, 0.20, 0.14, 0.24, BLADE, { pos: [0.22, 0.07, 0], rot: ALONG, ...stuff });
  b.dod(0.05, BLADE, { pos: [0.33, 0.07, 0], ...stuff });
}
/** Gladius: a short broad blade of its stuff with a round pommel. */
export function buildGladius(b:ModelBuilder):void {
  b.cyl(0.022, 0.024, 0.14, 6, 0x4f321e, { pos: [-0.24, 0.024, 0], rot: ALONG, mat: 'wood' });
  b.ico(0.035, 0, 0xe3b448, { pos: [-0.32, 0.026, 0], mat: 'metal' });
  b.box(0.04, 0.04, 0.16, 0x3b2618, { pos: [-0.16, 0.022, 0] });
  b.taper(0.34, 0.10, 0.38, 0.10, 0.022, BLADE, { pos: [0.05, 0.014, 0], ...stuff });
  b.cone(0.05, 0.10, 4, BLADE, { pos: [0.27, 0.014, 0], rot: [0, 0, -Math.PI / 2], ...stuff });
}
/** Ikwa: a short stabbing spear with a long broad head of its stuff. */
export function buildIkwa(b:ModelBuilder):void {
  b.cyl(0.02, 0.022, 0.62, 6, 0x6e4c30, { pos: [-0.12, 0.025, 0], rot: ALONG, mat: 'wood' });
  b.taper(0.22, 0.05, 0.26, 0.06, 0.03, BLADE, { pos: [0.30, 0.025, 0], ...stuff });
  b.cone(0.04, 0.10, 4, BLADE, { pos: [0.46, 0.025, 0], rot: [0, 0, -Math.PI / 2], ...stuff });
}
/** Breach axe: a long haft and a heavy wedge of its stuff. */
export function buildBreachAxe(b:ModelBuilder):void {
  b.cyl(0.025, 0.03, 0.70, 6, 0x5c3c24, { pos: [-0.06, 0.03, 0], rot: ALONG, mat: 'wood' });
  b.taper(0.10, 0.06, 0.14, 0.24, 0.05, BLADE, { pos: [0.24, 0.03, 0.08], ...stuff });
  b.box(0.08, 0.06, 0.08, GUN, { pos: [0.24, 0.035, -0.04], mat: 'metal' });
}
/** Grenades: three grenades of their charge's colour. */
export function buildGrenades(color:number):(b:ModelBuilder)=>void {
  return b=>{
    for (const [x, z] of [[-0.10, -0.06], [0.10, -0.04], [0, 0.10]] as const) {
      b.ico(0.08, 1, color, { pos: [x, 0.075, z] });
      b.cyl(0.025, 0.025, 0.05, 6, GUN, { pos: [x, 0.16, z], mat: 'metal' });
    }
  };
}
/** Launchers: one or three tubes of their charge's colour on a grip. */
export function buildLauncher(color:number,tubes:number):(b:ModelBuilder)=>void {
  return b=>{
    for (let i = 0; i < tubes; i++) {
      const z = tubes > 1 ? (i - 1) * 0.12 : 0;
      b.cyl(0.06, 0.06, 0.70, 8, color, { pos: [0, 0.07, z], rot: ALONG, mat: 'metal' });
      b.cyl(0.065, 0.065, 0.04, 8, BARREL, { pos: [0.35, 0.07, z], rot: ALONG, mat: 'metal' });
    }
    b.box(0.06, 0.05, 0.12, WOOD, { pos: [-0.08, 0.025, tubes > 1 ? 0.22 : 0.10], mat: 'wood' });
  };
}
export const MORE_GUNS:Readonly<Record<string,(b:ModelBuilder)=>void>>={
  'charge-lance':gun({stock:0.26,stockColor:GUN,body:0.52,bodyColor:0xdce5ec,barrel:0.30,glow:true,scope:true,bodyHeight:0.10}),
  minigun:gun({stock:0.10,stockColor:GUN,body:0.36,barrel:0.40,mag:'drum',bodyHeight:0.12,barrelRadius:0.05}),
};
