import { miniTurretTargets,miniTurretView } from '../sim/mini-turret-presentation';
import { footprintCells } from '../sim/definitions';
import type { Cell, Structure, World } from '../sim/types';
import type { Placement } from './primitives';

export const MINI_TURRET_MUZZLE_HEIGHT=1.12;
export const MINI_TURRET_TOP_PART_COUNT=18;
export type TurretTopView={active:boolean;holdFire:boolean;shots:number;aim:{cell:Cell|null}|null};
export function turretFootprintCenter(s:Structure):Cell {
  const cells=footprintCells(s);
  let x=0,z=0;
  for(const cell of cells){x+=cell.x;z+=cell.z;}
  return {x:x/cells.length,z:z/cells.length};
}
export function hasAimingTurretModel(kind:Structure['kind']):boolean {
  return kind==='mini-turret'||kind==='autocannon-turret'||kind==='uranium-slug-turret';
}
export function miniTurretFacing(s:Structure,view:TurretTopView):number {
  const cell=view.aim?.cell;
  if(!cell)return 0;
  const center=turretFootprintCenter(s);
  return Math.atan2(cell.x-center.x,cell.z-center.z);
}
export function miniTurretTopColor(view:TurretTopView):number {
  return !view.active?0x829089:view.holdFire?0xb6a381:view.shots===0?0xa07c70:0x779b8c;
}

/** The same complete gun head is used by retained aiming and by a new,
 * inactive construction ghost. No intrinsic gun state is created. */
export function miniTurretTopPartsForStructure(s:Structure,view:TurretTopView={active:false,holdFire:false,shots:60,aim:null},ry=miniTurretFacing(s,view)):Placement[] {
  const slug=s.kind==='uranium-slug-turret',heavy=s.kind==='autocannon-turret'||slug,scale=heavy?1.55:1;
  const center=turretFootprintCenter(s);
  const color=miniTurretTopColor(view),sin=Math.sin(ry),cos=Math.cos(ry),parts:Placement[]=[];
  const part=(dx:number,y:number,dz:number,sx:number,sy:number,sz:number,tint:number):void=>{
    parts.push({targetId:s.id,x:center.x+(cos*dx+sin*dz)*scale,z:center.z+(-sin*dx+cos*dz)*scale,y:heavy?y+.16:y,sx:sx*scale,sy:sy*scale,sz:sz*scale,ry,color:tint});
  };
  if(slug){
    part(0,1.02,-.05,.51,.28,.59,color);
    part(0,MINI_TURRET_MUZZLE_HEIGHT,.58,.13,.12,1.05,0x69716a);
    part(0,MINI_TURRET_MUZZLE_HEIGHT,.31,.23,.21,.23,0x818775);
    part(0,MINI_TURRET_MUZZLE_HEIGHT,1.10,.24,.21,.17,0x526359);
    part(0,MINI_TURRET_MUZZLE_HEIGHT,1.19,.13,.10,.018,0x293832);
    part(.27,1.075,-.22,.13,.24,.30,0xaaa271);
    return parts;
  }
  part(0,1.04,0,.48,.25,.43,color);
  // Three joint sections form a stepped, narrower crown instead of a square
  // beam. These same primitives are retained by the construction ghost.
  part(0,MINI_TURRET_MUZZLE_HEIGHT,.36,.14,.075,.68,0x4f685e);
  part(0,MINI_TURRET_MUZZLE_HEIGHT+.05125,.36,.092,.0275,.68,0x60766b);
  part(0,MINI_TURRET_MUZZLE_HEIGHT-.05125,.36,.092,.0275,.68,0x43594f);
  part(0,MINI_TURRET_MUZZLE_HEIGHT,.23,.19,.17,.10,0x61796d);
  // A raised collar surrounds the small dark muzzle rather than painting a
  // symbol onto a flat end. The muzzle remains at the existing shot origin.
  part(0,MINI_TURRET_MUZZLE_HEIGHT+.076,.705,.18,.028,.05,0x71887c);
  part(0,MINI_TURRET_MUZZLE_HEIGHT-.076,.705,.18,.028,.05,0x43594f);
  part(-.076,MINI_TURRET_MUZZLE_HEIGHT,.705,.028,.124,.05,0x4f685e);
  part(.076,MINI_TURRET_MUZZLE_HEIGHT,.705,.028,.124,.05,0x4f685e);
  part(0,MINI_TURRET_MUZZLE_HEIGHT,.727,.122,.120,.008,0x25302d);
  part(-.29,.99,-.19,.19,.18,.18,0x687c6f);
  part(-.30,1.033,-.0375,.05,.035,.30,0x45564d);
  // Three visible linked cartridges suggest the feed belt; they are model
  // detail, never an additional reserve or an independent ammunition state.
  for(const dz of [-.14,-.045,.05]){
    part(-.30,1.066,dz,.12,.05,.052,0xb69c58);
    part(-.225,1.066,dz,.03,.031,.032,0xa87f42);
  }
  return parts;
}
/** Static installed mortar, in the existing furniture box batch. */
export function mortarParts404(s:Structure):Placement[]{
  const {x,z}=turretFootprintCenter(s),ry=(s.orientation??0)*Math.PI/2;
  const base=(dx:number,dz:number,y:number,sx:number,sy:number,sz:number,color:number):Placement=>
    ({targetId:s.id,x:x+Math.cos(ry)*dx+Math.sin(ry)*dz,z:z-Math.sin(ry)*dx+Math.cos(ry)*dz,y,sx,sy,sz,ry,color});
  return [
    base(0,0,.10,1.32,.20,1.27,0x62756b),
    base(-.44,0,.28,.18,.30,.92,0x889185),
    base(.44,0,.28,.18,.30,.92,0x889185),
    base(0,0,.35,.48,.48,.54,0x717e74),
    base(0,.18,.82,.35,1.22,.35,0x495851),
    base(0,.18,1.43,.43,.15,.43,0x819085),
    base(0,.18,1.51,.28,.035,.28,0x2e3831),
  ];
}

/** Cardboard foot, pressure tank, pivot and short two-tone nozzle. */
function foamTurretParts406(s:Structure):Placement[]{
  const {x,z}=turretFootprintCenter(s),ry=(s.orientation??0)*Math.PI/2;
  const part=(dz:number,y:number,sx:number,sy:number,sz:number,color:number):Placement=>
    ({targetId:s.id,x:x+Math.sin(ry)*dz,z:z+Math.cos(ry)*dz,y,sx,sy,sz,ry,color});
  return [
    part(0,.09,.91,.18,.87,0x64756b),
    part(0,.38,.66,.46,.68,0xb5b586),
    part(0,.64,.44,.18,.45,0x6a8a80),
    part(.17,.77,.47,.20,.61,0xbac8b2),
    part(.47,.77,.55,.23,.17,0x738a86),
    part(.57,.77,.36,.13,.03,0x3f4d46),
  ];
}

export function miniTurretBaseParts(world:World):Placement[] {
  return world.structures.filter(s=>hasAimingTurretModel(s.kind)||s.kind==='mortar'||s.kind==='foam-turret').flatMap(s=>{
    if(s.kind==='foam-turret')return foamTurretParts406(s);
    if(s.kind==='mortar')return mortarParts404(s);
    const {x,z}=turretFootprintCenter(s);
    if(s.kind!=='mini-turret')return [
      {targetId:s.id,x,z,y:.15,sx:1.81,sy:.30,sz:1.86,color:0x6b8177},
      {targetId:s.id,x,z,y:.45,sx:1.28,sy:.40,sz:1.13,color:0x889e88},
    ];
    return [
    {targetId:s.id,x:s.x,z:s.z,y:.09,sx:.87,sy:.18,sz:.87,color:0x6e837a},
    {targetId:s.id,x:s.x,z:s.z,y:.40,sx:.58,sy:.50,sz:.58,color:0x91ada1},
    {targetId:s.id,x:s.x,z:s.z,y:.78,sx:.24,sy:.28,sz:.24,color:0x62796e},
    ];
  });
}
/** Aiming only changes the shared top batch; the static furniture stays intact. */
export function miniTurretTopParts(world:World):Placement[] {
  const turrets=world.structures.filter(s=>hasAimingTurretModel(s.kind));if(!turrets.length)return [];
  const targets=miniTurretTargets(world);
  return turrets.flatMap(s=>miniTurretTopPartsForStructure(s,miniTurretView(world,s,targets)!));
}
