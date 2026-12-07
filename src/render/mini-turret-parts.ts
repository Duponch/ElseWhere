import { miniTurretTargets, miniTurretView } from '../sim/mini-turret-presentation';
import { footprintCells } from '../sim/definitions';
import type { Cell, Structure, World } from '../sim/types';
import type { WorldProjectile } from '../sim/projectile-state';
import type { Placement } from './primitives';
import { buildingMaterialColor } from './building-material-color';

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

/** Every head piece is a plain block, like the colonists, animals and
 * furniture: square barrels and boxy housings, no round or faceted drum.
 * Their construction ghosts read these same parts. */
export function miniTurretTopPartsForStructure(s:Structure,view:TurretTopView=inactive,ry=miniTurretFacing(s,view)):Placement[] {
  if(!hasTurretModel(s.kind))return [];
  const center=turretFootprintCenter(s),sin=Math.sin(ry),cos=Math.cos(ry),parts:Placement[]=[];
  const color=miniTurretTopColor(view);
  const part=(x:number,y:number,z:number,width:number,height:number,depth:number,tint:number,rx=0)=>{
    parts.push({targetId:s.id,x:center.x+cos*x+sin*z,y,z:center.z-sin*x+cos*z,
      sx:width,sy:height,sz:depth,rx,ry,color:tint,shape:'turret-cast'});
  };
  const [muzzleY,muzzleZ]=turretMuzzle[s.kind];
  // A barrel is a square bar along the facing; its dark bore is a thin plate
  // flush with the muzzle face, where the effects start.
  const barrel=(x:number,y:number,z:number,size:number,length:number,tint:number)=>part(x,y,z,size,size,length,tint);
  const bore=(x:number,y:number,z:number,size:number)=>barrel(x,y,z-.003,size,.006,graphite);
  switch(s.kind){
    case 'mini-turret':
      part(0,.63,0,.36,.16,.38,graphite);
      part(0,.80,-.10,.40,.22,.50,color);
      part(0,.95,-.14,.30,.08,.34,steel);
      part(-.25,.80,-.18,.12,.18,.28,iron);
      part(-.25,.905,-.18,.10,.03,.22,brass);
      barrel(0,muzzleY,.30,.10,.72,iron);
      barrel(0,muzzleY,.17,.17,.16,steel);
      barrel(0,muzzleY,muzzleZ-.045,.15,.09,iron);
      bore(0,muzzleY,muzzleZ,.08);
      part(.15,.99,-.21,.09,.05,.09,0xcac097);
      break;
    case 'autocannon-turret':
      part(0,.54,0,1.06,.22,1.02,graphite);
      part(0,.82,-.10,1.16,.46,1.10,color);
      part(0,1.10,-.22,.96,.14,.78,0x596f70);
      for(const x of [-.52,.52]){
        part(x,.86,-.26,.24,.46,.56,0x657277);
        part(x,1.11,-.26,.16,.05,.36,0xc29d5e);
      }
      barrel(0,muzzleY,.36,.52,.30,iron);
      for(const x of [-.12,.12])for(const y of [-.12,.12]){
        barrel(x,muzzleY+y,.83,.13,.64,iron);
        bore(x,muzzleY+y,muzzleZ,.08);
      }
      barrel(0,muzzleY,.80,.40,.08,steel);
      barrel(0,muzzleY,1.07,.42,.09,iron);
      break;
    case 'uranium-slug-turret':
      part(0,.53,0,.86,.22,.88,iron);
      part(0,.85,-.16,.64,.46,1.22,color);
      part(0,1.07,-.34,.50,.28,.88,0x626e80);
      part(.35,.87,-.50,.22,.30,.50,0xa48e5f);
      part(-.36,.91,-.44,.14,.22,.70,steel);
      barrel(0,muzzleY,.36,.26,1.04,iron);
      barrel(0,muzzleY,1.04,.15,.76,steel);
      barrel(0,muzzleY,1.43,.32,.16,iron);
      bore(0,muzzleY,muzzleZ,.12);
      part(0,1.25,-.35,.17,.06,.36,0xc1bdab);
      break;
    case 'foam-turret':
      part(0,.38,-.07,.68,.56,.62,ivory);
      part(0,.55,-.07,.70,.10,.64,0xa99f78);
      part(0,.68,-.07,.56,.12,.52,enamel);
      part(0,.76,-.16,.36,.06,.26,iron);
      part(-.24,.74,-.14,.10,.08,.10,view.active?0x80a990:0xb16151);
      barrel(0,muzzleY,.22,.20,.32,enamel);
      barrel(0,muzzleY,.41,.30,.14,steel);
      bore(0,muzzleY,muzzleZ,.20);
      part(.24,.37,.215,.13,.22,.16,0x719489);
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
    // Core draws the base in its Stuff color; steel keeps the authored plate.
    const stuff=s.material&&s.material!=='steel'&&(s.kind==='mini-turret'||s.kind==='mortar')?buildingMaterialColor(s.material):undefined;
    const base=(dx:number,y:number,dz:number,sx:number,sy:number,sz:number,color:number,ry=0)=>{
      parts.push({targetId:s.id,x:x+Math.cos(orientation)*dx+Math.sin(orientation)*dz,y,
        z:z-Math.sin(orientation)*dx+Math.cos(orientation)*dz,sx,sy,sz,ry:ry+orientation,color});
    };
    switch(s.kind){
      case 'mini-turret':
        base(0,.06,0,.66,.12,.66,stuff??enamel);
        base(0,.15,0,.44,.06,.44,iron);
        base(0,.38,0,.20,.46,.20,iron);
        for(const dx of [-.26,.26])for(const dz of [-.26,.26])base(dx,.135,dz,.10,.03,.10,steel);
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
        base(0,.10,0,1.40,.20,1.40,0x576a75);
        base(0,.31,0,.92,.22,.92,0x7a8990);
        for(const dx of [-.56,.56])for(const dz of [-.56,.56])base(dx,.14,dz,.22,.26,.22,iron);
        break;
      case 'foam-turret':
        base(0,.100,0,.80,.20,.73,0x586f6e);
        for(const dx of [-.344,.344])for(const dz of [-.294,.294])base(dx,.202,dz,.10,.056,.10,steel);
        break;
      case 'mortar':
        base(0,.075,0,1.33,.15,1.28,stuff??0x666d63);
        base(0,.18,-.09,.72,.10,.72,0x828673);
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
