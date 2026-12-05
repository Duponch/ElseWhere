import type {Structure} from '../../sim/types';
import type {Placement} from '../primitives';
import {ModelBuilder,placeModel,type ModelPart} from './model-builder';
import type {PropShape} from './prop-shapes';

/** Turret heads of the new asset set: the reference's rotating groups, drawn
 * by the turret layer that aims them. Bases are ordinary new models. Heads
 * face +z at rest, like the historical heads; the pivot is the reference's. */
export type NewTurretKind='mini-turret'|'autocannon-turret'|'uranium-slug-turret'|'foam-turret'|'mortar';
interface Head {readonly pivot:readonly [number,number,number];readonly build:(b:ModelBuilder)=>void;readonly muzzle:readonly [y:number,z:number]}

const HEADS:Readonly<Record<NewTurretKind,Head>>={
  'mini-turret':{pivot:[0,1.02,0],muzzle:[1.04,0.91],build:sub=>{
    sub.box(0.38, 0.28, 0.56, 0x62707d, { pos: [0, 0, -0.04], mat: 'metal' });
    sub.box(0.16, 0.20, 0.24, 0xb8893a, { pos: [0.24, -0.02, -0.02], mat: 'metal' });
    sub.cyl(0.045, 0.055, 0.74, 7, 0x262c33, { pos: [0, 0.02, 0.54], rot: [Math.PI / 2, 0, 0], mat: 'metal' });
    sub.oct(0.055, 0xff4238, { pos: [-0.14, 0.14, 0.24], mat: 'emissive' });
  }},
  'autocannon-turret':{pivot:[0,0.96,0],muzzle:[1.00,1.76],build:sub=>{
    sub.taper(0.86, 1.04, 1.04, 1.24, 0.56, 0x5c6975, { pos: [0, 0, -0.10], mat: 'metal' });
    sub.box(0.34, 0.42, 0.58, 0x8a6d38, { pos: [0.64, -0.04, -0.12], mat: 'metal' });
    for (const cx of [-0.18, 0.18]) sub.cyl(0.07, 0.09, 1.48, 8, 0x262c33, { pos: [cx, 0.04, 1.02], rot: [Math.PI / 2, 0, 0], mat: 'metal' });
    sub.box(0.24, 0.14, 0.12, 0xff9a2e, { pos: [-0.36, 0.30, 0.36], mat: 'emissive' });
  }},
  'uranium-slug-turret':{pivot:[0,1.04,0],muzzle:[1.08,2.08],build:sub=>{
    sub.taper(0.76, 1.18, 0.96, 1.38, 0.52, 0xcad6de, { pos: [0, 0, -0.14], mat: 'metal' });
    sub.box(0.24, 0.20, 1.92, 0x353e47, { pos: [0, 0.04, 1.12], mat: 'metal' });
    for (let i = 0; i < 4; i++) sub.box(0.28, 0.06, 0.12, 0x52ff7a, { pos: [0, 0.14, 0.52 + i * 0.36], mat: 'emissive' });
    sub.cyl(0.16, 0.16, 0.36, 8, 0x52ff7a, { pos: [0, 0.34, -0.44], mat: 'emissive' });
  }},
  'foam-turret':{pivot:[0,0.92,0],muzzle:[0.98,1.61],build:sub=>{
    sub.box(0.84, 0.44, 0.96, 0xc93b32, { pos: [0, 0, -0.08] });
    for (const sx of [-0.52, 0.52]) sub.cyl(0.20, 0.20, 0.84, 8, 0xf0f5fa, { pos: [sx, 0.02, -0.06], rot: [Math.PI / 2, 0, 0] });
    sub.cyl(0.11, 0.14, 1.24, 8, 0x3b7ab5, { pos: [0, 0.06, 0.92], rot: [Math.PI / 2, 0, 0], mat: 'metal' });
    sub.cyl(0.14, 0.12, 0.14, 8, 0x62f2ff, { pos: [0, 0.06, 1.54], rot: [Math.PI / 2, 0, 0], mat: 'emissive' });
  }},
  // The reference mortar tube and bipod, centred on the base so it turns
  // with the actual fire direction.
  mortar:{pivot:[0,0.30,0.06],muzzle:[1.50,0.45],build:sub=>{
    sub.cyl(0.18, 0.22, 1.48, 10, 0x52614d, { pos: [0, 0.58, -0.02], rot: [0.58, 0, 0], mat: 'metal' });
    sub.box(0.08, 0.96, 0.08, 0x353c44, { pos: [-0.28, 0.24, 0.32], rot: [-0.2, 0, -0.25], mat: 'metal' });
    sub.box(0.08, 0.96, 0.08, 0x353c44, { pos: [0.28, 0.24, 0.32], rot: [-0.2, 0, 0.25], mat: 'metal' });
  }},
};

/** Static base of the new mortar: plate, turntable and shell crate. */
export function buildMortarBase(b:ModelBuilder):void {
  b.box(1.78, 0.14, 1.78, 0x464e57, { pos: [0, 0.07, 0], mat: 'metal' });
  b.cyl(0.46, 0.52, 0.22, 8, 0x353c44, { pos: [0, 0.24, 0.06], mat: 'metal' });
  b.box(0.56, 0.32, 0.72, 0x6b5a3c, { pos: [0.62, 0.30, -0.40], mat: 'wood' });
  for (let i = 0; i < 3; i++) {
    b.cyl(0.065, 0.065, 0.34, 7, 0xd4a448, { pos: [0.62, 0.58, -0.60 + i * 0.20], mat: 'metal' });
    b.cone(0.065, 0.14, 7, 0xc94238, { pos: [0.62, 0.82, -0.60 + i * 0.20] });
  }
}

export const isNewTurretKind=(kind:string):kind is NewTurretKind=>Object.hasOwn(HEADS,kind);
export const newTurretMuzzle=(kind:NewTurretKind):readonly [number,number]=>HEADS[kind].muzzle;

/** Turret-head slots hold only primitives of the short atlas range: a
 * complex primitive would land in another instance batch. */
const SHORT:Partial<Record<PropShape,PropShape>>={'prop-cyl12':'prop-cyl8','prop-dod':'prop-ico'};
const compiled=new Map<NewTurretKind,readonly ModelPart[]>();
function headParts(kind:NewTurretKind):readonly ModelPart[] {
  let parts=compiled.get(kind);
  if(!parts){
    const head=HEADS[kind],b=new ModelBuilder([...head.pivot] as [number,number,number]);head.build(b);
    parts=b.parts.map(p=>p.shape&&SHORT[p.shape]?{...p,shape:SHORT[p.shape]}:p);compiled.set(kind,parts);
  }
  return parts;
}
/** Head parts at rest (facing +z), centred on the turret footprint centre. */
export function newTurretHeadParts(s:Structure,center:{x:number;z:number},active:boolean):Placement[] {
  if(!isNewTurretKind(s.kind))return [];
  const out:Placement[]=[];
  placeModel(headParts(s.kind),center.x,0,center.z,0,s.id,{stuff:undefined,lit:active},out,out);
  return out;
}
