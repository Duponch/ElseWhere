import { miniTurretTargets, miniTurretView } from '../sim/mini-turret-presentation';
import { footprintCells } from '../sim/definitions';
import type { Cell, Structure, World } from '../sim/types';
import type { WorldProjectile } from '../sim/projectile-state';
import type { Placement } from './primitives';

export type TurretKind = 'mini-turret' | 'autocannon-turret' | 'uranium-slug-turret' | 'foam-turret' | 'mortar';
export type TurretTopView = {active:boolean;holdFire:boolean;shots:number;aim:{cell:Cell|null}|null};
const inactive:TurretTopView = {active:false,holdFire:false,shots:60,aim:null};
const iron=0x465659, graphite=0x303d43, steel=0x8b9b9a, ivory=0xd4c4a4, enamel=0x648f85, brass=0xb18a51;
const horizontal=Math.PI/2;

export function turretFootprintCenter(s:Structure):Cell {
  const cells=footprintCells(s);
  let x=0,z=0;
  for(const cell of cells){x+=cell.x;z+=cell.z;}
  return {x:x/cells.length,z:z/cells.length};
}
export function hasAimingTurretModel(kind:Structure['kind']):kind is 'mini-turret'|'autocannon-turret'|'uranium-slug-turret' {
  return kind==='mini-turret'||kind==='autocannon-turret'||kind==='uranium-slug-turret';
}
export function hasTurretModel(kind:Structure['kind']):kind is TurretKind {
  return hasAimingTurretModel(kind)||kind==='foam-turret'||kind==='mortar';
}
export function miniTurretFacing(s:Structure,view:TurretTopView):number {
  const cell=view.aim?.cell;
  if(!cell)return hasAimingTurretModel(s.kind)?0:(s.orientation??0)*horizontal;
  const center=turretFootprintCenter(s);
  return Math.atan2(cell.x-center.x,cell.z-center.z);
}
export function miniTurretTopColor(view:TurretTopView):number {
  return !view.active?0x829089:view.holdFire?0xb6a381:view.shots===0?0xa07c70:0x779b8c;
}

/** Authored in the same frame as the rotating parts. Effects read the muzzle
 * face, where the bore meets the end collar. */
export const turretMuzzle:Readonly<Record<TurretKind,readonly [y:number,z:number]>>={
  'mini-turret':[.91,.735], 'autocannon-turret':[1.18,1.15], 'uranium-slug-turret':[1.23,1.51],
  'foam-turret':[.71,.478], mortar:[1.62,.39],
};
export function projectileGunTurret(projectile:WorldProjectile):TurretKind|undefined {
  switch(projectile.weaponItem){
    case 'mini-turret-gun':return 'mini-turret';
    case 'autocannon-turret-gun':return 'autocannon-turret';
    case 'uranium-slug-turret-gun':return 'uranium-slug-turret';
  }
}

/** All cast pieces share one faceted resident mesh, including the stationary
 * foam and mortar hardware. Their construction ghosts read these same parts. */
export function miniTurretTopPartsForStructure(s:Structure,view:TurretTopView=inactive,ry=miniTurretFacing(s,view)):Placement[] {
  if(!hasTurretModel(s.kind))return [];
  const center=turretFootprintCenter(s),sin=Math.sin(ry),cos=Math.cos(ry),parts:Placement[]=[];
  const color=miniTurretTopColor(view);
  const part=(x:number,y:number,z:number,width:number,height:number,depth:number,tint:number,rx=0)=>{
    parts.push({targetId:s.id,x:center.x+cos*x+sin*z,y,z:center.z-sin*x+cos*z,
      sx:width,sy:height,sz:depth,rx,ry,color:tint,shape:'turret-cast'});
  };
  const [muzzleY,muzzleZ]=turretMuzzle[s.kind];
  const drum=(x:number,y:number,z:number,diameter:number,length:number,tint:number)=>part(x,y,z,diameter,length,diameter,tint,horizontal);
  const bore=(x:number,y:number,z:number,diameter:number)=>drum(x,y,z-.003,diameter,.007,graphite);
  switch(s.kind){
    case 'mini-turret':
      part(0,.63,0,.39,.17,.42,graphite);
      part(0,.81,-.115,.40,.22,.52,color);
      part(0,.95,-.15,.31,.06,.36,steel);
      part(-.219,.79,-.205,.18,.19,.3,iron);
      part(-.219,.901,-.205,.142,.043,.218,brass);
      drum(0,muzzleY,.29,.12,.76,iron);
      drum(0,muzzleY,.21,.176,.18,steel);
      drum(0,muzzleY,muzzleZ-.046,.154,.092,iron);
      bore(0,muzzleY,muzzleZ,.095);
      part(.156,.956,-.213,.094,.035,.092,0xcac097);
      break;
    case 'autocannon-turret':
      part(0,.54,0,1.08,.22,1.04,graphite);
      part(0,.82,-.094,1.19,.47,1.17,color);
      part(0,1.055,-.20,1.04,.17,.86,0x596f70);
      for(const x of [-.51,.51]){
        part(x,.86,-.25,.25,.49,.59,0x657277);
        part(x,1.126,-.25,.16,.047,.38,0xc29d5e);
      }
      drum(0,muzzleY,.20,.63,.40,iron);
      for(const [x,y] of [[-.17,0],[.17,0],[0,.17],[0,-.17]] as const){
        drum(x,muzzleY+y,.63,.137,1.02,iron);
        bore(x,muzzleY+y,muzzleZ,.083);
      }
      drum(0,muzzleY,.77,.50,.105,steel);
      drum(0,muzzleY,1.061,.52,.11,iron);
      break;
    case 'uranium-slug-turret':
      part(0,.53,0,.89,.23,.90,iron);
      part(0,.85,-.16,.65,.48,1.26,color);
      part(0,1.06,-.34,.51,.31,.91,0x626e80);
      part(.35,.871,-.50,.24,.31,.53,0xa48e5f);
      part(-.36,.91,-.44,.15,.23,.72,steel);
      drum(0,muzzleY,.37,.247,1.10,iron);
      drum(0,muzzleY,1.04,.144,.78,steel);
      drum(0,muzzleY,1.43,.32,.16,iron);
      bore(0,muzzleY,muzzleZ,.13);
      part(0,1.285,-.349,.173,.06,.37,0xc1bdab);
      part(-.135,1.235,-.36,.065,.09,.29,0x929eab);
      break;
    case 'foam-turret':
      part(0,.38,-.068,.69,.56,.63,ivory);
      part(0,.55,-.068,.70,.098,.64,0xa99f78);
      part(0,.682,-.068,.56,.116,.52,enamel);
      part(0,.758,-.161,.361,.06,.262,iron);
      part(-.239,.739,-.143,.106,.08,.102,view.active?0x80a990:0xb16151);
      drum(0,muzzleY,.215,.22,.32,enamel);
      drum(0,muzzleY,.407,.323,.142,steel);
      bore(0,muzzleY,muzzleZ,.223);
      part(.241,.37,.215,.13,.22,.16,0x719489);
      break;
    case 'mortar': {
      const pitch=.40, lowerY=muzzleY-Math.cos(pitch)*1.12,lowerZ=muzzleZ-Math.sin(pitch)*1.12;
      const tube=(length:number,fromMuzzle:number,diameter:number,tint:number)=>part(0,
        muzzleY-Math.cos(pitch)*fromMuzzle,muzzleZ-Math.sin(pitch)*fromMuzzle,diameter,length,diameter,tint,pitch);
      part(0,lowerY,lowerZ,.50,.29,.58,iron);
      for(const x of [-.34,.34])part(x,.40,.06,.13,.54,.15,steel,.26);
      tube(1.12,.56,.309,iron);
      tube(.105,.438,.388,steel);
      tube(.17,.085,.424,0x858d76);
      tube(.011,.002,.302,graphite);
      part(.266,.53,-.115,.22,.113,.226,brass);
      break;
    }
  }
  return parts;
}

export function miniTurretBaseParts(world:Pick<World,'structures'>):Placement[] {
  const parts:Placement[]=[];
  for(const s of world.structures){
    if(!hasTurretModel(s.kind))continue;
    const {x,z}=turretFootprintCenter(s),orientation=hasAimingTurretModel(s.kind)?0:s.orientation*horizontal;
    const base=(dx:number,y:number,dz:number,sx:number,sy:number,sz:number,color:number,ry=0)=>{
      parts.push({targetId:s.id,x:x+Math.cos(orientation)*dx+Math.sin(orientation)*dz,y,
        z:z-Math.sin(orientation)*dx+Math.cos(orientation)*dz,sx,sy,sz,ry:ry+orientation,color});
    };
    switch(s.kind){
      case 'mini-turret':
        base(0,.34,0,.205,.57,.205,iron);
        for(const angle of [0,Math.PI*2/3,-Math.PI*2/3]){
          base(Math.sin(angle)*.235,.133,Math.cos(angle)*.235,.142,.25,.377,iron,angle);
          base(Math.sin(angle)*.366,.05,Math.cos(angle)*.366,.19,.10,.196,enamel,angle);
        }
        break;
      case 'autocannon-turret':
        base(0,.135,0,1.63,.27,1.42,iron);
        base(0,.295,0,1.27,.20,1.20,0x6a8082);
        for(const dx of [-.72,.72]){
          base(dx,.15,0,.28,.30,1.40,0x7d8470);
          for(const dz of [-.50,.50])base(dx,.332,dz,.16,.059,.19,brass);
        }
        break;
      case 'uranium-slug-turret':
        base(0,.107,0,1.30,.20,1.40,0x576a75,Math.PI/4);
        base(0,.299,0,.94,.33,.94,0x7a8990,Math.PI/4);
        for(const dx of [-.56,.56])for(const dz of [-.56,.56])base(dx,.131,dz,.21,.24,.21,iron,Math.PI/4);
        break;
      case 'foam-turret':
        base(0,.100,0,.80,.20,.73,0x586f6e);
        for(const dx of [-.344,.344])for(const dz of [-.294,.294])base(dx,.202,dz,.10,.056,.10,steel);
        break;
      case 'mortar':
        base(0,.075,0,1.33,.15,1.28,0x666d63);
        base(0,.18,-.09,.73,.11,.73,0x828673,Math.PI/4);
        for(const dx of [-.47,.47])base(dx,.174,.02,.22,.17,.86,0x777e70);
        break;
    }
  }
  return parts;
}
export function miniTurretTopParts(world:World):Placement[] {
  const turrets=world.structures.filter(s=>hasTurretModel(s.kind));
  if(!turrets.length)return [];
  const targets=miniTurretTargets(world);
  return turrets.flatMap(s=>miniTurretTopPartsForStructure(s,miniTurretView(world,s,targets)??inactive));
}
