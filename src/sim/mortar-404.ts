import {violentWorkRefusal} from './colonist-backgrounds.ts';
import {isColonist} from './affiliation.ts';
import {roofKindAt} from './roof-rules.ts';
import {createBulletFlight} from './bullet-flight.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {healthRandom} from './health.ts';
import {reservedSource,refreshStock} from './materials.ts';
import {materialAllowedForPlayer256} from './material-permission-256.ts';
import {MORTAR_BARREL_404,MORTAR_BARREL_SHOTS_404,MORTAR_COOLDOWN_404,MORTAR_SHOT_SPEED_404,MORTAR_WARMUP_404,isMortarShell404,type MortarShell404} from './mortar-shells-404.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {filterPileEntries} from './pile-identity-directory.ts';
import {structureById,structuresOfKind} from './structure-navigation.ts';
import {caveRadialPattern256} from './local-cave-radial-256.ts';
import {pawnBody} from './health-rules.ts';
import {raidGroup261} from './temp-map-raids-261.ts';
import type {Cell,CommandResult,Pawn,Structure,World} from './types.ts';

export interface Mortar404 {
  barrelShots:number;
  shell:MortarShell404|null;
  cooldownUntilCore:number;
  order?:{pawnId:number;target:Cell;readyCore:number};
  /** Schema 649 (mortar-man-649.ts): the forced target (Building_TurretGun.forcedTarget). */
  forced649?:Cell;
  /** Schema 649: hold fire (Building_TurretGun.holdFire). */
  holdFire649?:true;
  /** Schema 649: allowed shells when not Core's default (allowedShellsSettings). */
  shells649?:MortarShell404[];
  /** Schema 649: the colonist manning it (JobDriver_ManTurret). */
  man649?:import('./mortar-man-649.ts').MortarMan649;
}
export type MortarCommand404=
  |{type:'mortar-load';structureId:number;item:MortarShell404|typeof MORTAR_BARREL_404}
  |{type:'mortar-fire';structureId:number;target:Cell}
  |{type:'mortar-cancel';structureId:number};
export const newMortar404=():Mortar404=>({barrelShots:MORTAR_BARREL_SHOTS_404,shell:null,cooldownUntilCore:0});

/** Contact is the cell at the back of the emplacement. */
export function mortarContact404(s:Structure):Cell {
  const offsets=[[0,2],[-1,0],[0,-1],[2,0]] as const;
  const [x,z]=offsets[s.orientation??0]!;
  return {x:s.x+x,z:s.z+z};
}
/** Schema 644: a mortar of another faction (a siege camp's) belongs to it. */
export const foreignMortar644=(w:World,s:Structure):boolean=>Object.hasOwn(s,'factionId')&&s.factionId!==w.worldFactions?.playerFactionId;
/** Its operator is a raider of the siege Lord of that faction (JobGiver_ManTurrets). */
const siegeOperator644=(w:World,p:Pawn,s:Structure):boolean=>!!p.raid&&!p.raid.exiting&&s.factionId!==null&&s.factionId!==undefined
  &&(g=>g?.siege644?.factionId===s.factionId&&g.siege644.toil==='siege'&&g.siege644.builders.includes(p.id))(raidGroup261(w,p.raid.group));
/** Schema 651: or the crew of a faction settlement's mortar (settlement-lord-651.ts). */
const settlementOperator651=(w:World,p:Pawn,s:Structure):boolean=>w.worldDefence263?.factionId===s.factionId&&p.faction==='outlaws'&&!!w.worldDefence263?.base651?.crew.some(c=>c.pawnId===p.id);
function capable(p:Pawn,w:World,s:Structure):boolean {
  const c=mortarContact404(s);
  // Schema 649: the colonist manning it, drafted or not (mortar-man-649.ts).
  const manning=s.mortar404?.man649?.pawnId===p.id&&s.mortar404.man649.phase==='man';
  return p.x===c.x&&p.z===c.z&&(foreignMortar644(w,s)?siegeOperator644(w,p,s)||settlementOperator651(w,p,s):(!!p.draft||manning)&&isColonist(p)&&!violentWorkRefusal(p))&&!p.prisoner&&!p.stun&&!p.burning&&!p.mental?.crisis
    &&p.state!=='downed'&&p.state!=='dead'&&(p.motion?.end??0)<=w.tick&&p.path.length===0&&!p.shooting?.order&&!p.melee?.order;
}
export const mortarOperator404=(w:World,s:Structure)=>w.pawns.find(p=>capable(p,w,s));
export const mortarCapable404=(w:World,s:Structure,pawnId:number):boolean=>(p=>!!p&&capable(p,w,s))(w.pawns.find(q=>q.id===pawnId));
const inMap=(w:World,c:Cell)=>Number.isInteger(c.x)&&Number.isInteger(c.z)&&c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height;
const roofAtMortar=(w:World,s:Structure)=>{
  const index=s.z*w.width+s.x;
  return roofKindAt(w,index)!==undefined;
};
const inRange=(s:Structure,c:Cell)=>{
  const d=(c.x-s.x)**2+(c.z-s.z)**2;
  return d>=29.9**2&&d<=500**2;
};
const reject=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});
export function applyMortarCommand404(w:World,command:MortarCommand404):CommandResult {
  const s=structureById(w,command.structureId),m=s?.mortar404;
  if(w.schemaVersion<404||s?.kind!=='mortar'||!m)return reject('Mortier indisponible.');
  if(foreignMortar644(w,s))return reject('Ce mortier n’appartient pas à la colonie.');
  if(command.type==='mortar-cancel'){delete m.order;if(w.schemaVersion>=649)delete m.forced649;return {ok:true};}
  // Schema 649: Building_TurretGun.OrderAttack sets the forced target, manned
  // or not; the operator fires at it while he mans the mortar.
  if(command.type==='mortar-fire'&&w.schemaVersion>=649){
    if(!inMap(w,command.target)||!inRange(s,command.target))return reject('La cible doit être sur la carte, entre 29,9 et 500 cases.');
    const changed=!m.forced649||m.forced649.x!==command.target.x||m.forced649.z!==command.target.z;
    m.forced649={x:command.target.x,z:command.target.z};
    if(changed&&m.order){const core=effectiveCore297(w);m.order={pawnId:m.order.pawnId,target:{...m.forced649},readyCore:core+MORTAR_WARMUP_404};}
    return {ok:true};
  }
  const p=mortarOperator404(w,s),core=effectiveCore297(w);
  if(!p)return reject('Placez un colon mobilisé à la case de service du mortier.');
  if(m.order)return reject('Le mortier prépare déjà un tir.');
  if(command.type==='mortar-fire'){
    if(!m.shell||!m.barrelShots)return reject('Il manque un obus ou un canon utilisable.');
    if(core<m.cooldownUntilCore||s.emp||roofAtMortar(w,s))return reject('Mortier indisponible sous ce toit, pendant le cycle ou pendant l’IEM.');
    if(!inMap(w,command.target)||!inRange(s,command.target))return reject('La cible doit être sur la carte, entre 29,9 et 500 cases.');
    if(structuresOfKind(w,'mortar').some(other=>other.mortar404?.order?.pawnId===p.id))return reject('Ce colon sert déjà un mortier.');
    m.order={pawnId:p.id,target:{...command.target},readyCore:core+MORTAR_WARMUP_404};
    return {ok:true};
  }
  const item=command.item;
  if(item===MORTAR_BARREL_404?m.barrelShots!==0:!isMortarShell404(item)||m.shell!==null)return reject('Le canon ou la chambre est déjà garni.');
  const source=w.piles.find(q=>q.item===item&&q.owner.type==='ground'&&materialAllowedForPlayer256(q)
    &&Math.abs(q.owner.x-p.x)+Math.abs(q.owner.z-p.z)<=1&&q.quantity>reservedSource(w,q.id));
  if(!source)return reject('Déposez le stock voulu au contact de la case de service.');
  if(source.quantity===1)w.piles=filterPileEntries(w.piles,q=>q!==source);
  else markPileContentWrite379(source).quantity--;
  if(item===MORTAR_BARREL_404)m.barrelShots=MORTAR_BARREL_SHOTS_404;
  else m.shell=item;
  refreshStock(w);
  return {ok:true};
}

/** Called from the physical owner queue only while the mortar has an order. */
export function advanceMortar404(w:World,s:Structure,core:number):boolean {
  const m=s.mortar404,order=m?.order;
  if(!m||!order||core<order.readyCore)return false;
  const p=w.pawns.find(pawn=>pawn.id===order.pawnId);
  delete m.order;
  if(!p||!capable(p,w,s)||!m.shell||!m.barrelShots||s.emp||roofAtMortar(w,s)||!Number.isSafeInteger(w.nextId+2))return true;
  if((w.projectiles?.length??0)>=w.width*w.height||(w.bombWaves?.length??0)>=w.width*w.height)return true;
  // Verb_LaunchProjectile's forced miss: ForcedMissRadius 9 times the
  // operator's MortarMissRadiusFactor, adjusted to the distance, then a cell
  // of GenRadial's pattern within that radius; a missed cell draws its hit flags.
  const random={rng:w.rng},{target}=order;
  const radius=mortarAdjustedMiss404(9*mortarMissFactor404(p),{x:target.x-s.x,z:target.z-s.z});
  let cell={x:target.x,z:target.z};
  if(radius>.5){const {count,offsets}=caveRadialPattern256(radius),o=offsets[Math.floor(healthRandom(random)*count)]!;cell={x:target.x+o[0],z:target.z+o[1]};if(cell.x!==target.x||cell.z!==target.z)healthRandom(random);}
  const origin={x:s.x+.5,z:s.z+.5},destination={x:cell.x+.5,z:cell.z+.5};
  const flight=createBulletFlight({launcherKey:`structure:${s.id}`,intendedKey:null,usedKey:null,equipmentKey:null,
    flags:0,preventFriendlyFire:false,origin,destination,speedPerCoreTick:MORTAR_SHOT_SPEED_404});
  (w.projectiles??=[]).push({id:w.nextId++,mortarShell404:m.shell,quality:'normal',emittedAtCore:core,advancedAtCore:core,
    flight,relations:{friendlyPawnIds:[],friendlyFireFactor:1},arrival:null});
  w.rng=random.rng;m.barrelShots--;m.shell=null;m.cooldownUntilCore=core+MORTAR_COOLDOWN_404;
  return true;
}

/** StatDef MortarMissRadiusFactor: 1, Shooting 0.2 - 0.025 a level, Sight
 * (at most 1) scale -1, Manipulation scale -0.5, at least 0. */
export function mortarMissFactor404(p:Pawn):number {
  const body=pawnBody(p),sight=Math.min(body.capacities.sight,1),manipulation=body.capacities.manipulation;
  return Math.max(0,1+(.2-.025*p.skills.shooting.level)+(sight-1)*-1+(manipulation-1)*-.5);
}
/** VerbUtility.CalculateAdjustedForcedMiss. */
export function mortarAdjustedMiss404(radius:number,v:Cell):number {
  const d=v.x*v.x+v.z*v.z;
  return d<9?0:d<25?radius*.5:d<49?radius*.8:radius;
}
export function validMortar404(w:World,s:Structure,version:number):boolean {
  const m=s.mortar404;
  if(s.kind!=='mortar')return !Object.hasOwn(s,'mortar404');
  if(version<404||!m||typeof m!=='object'||Array.isArray(m)||Object.keys(m).some(k=>!['barrelShots','shell','cooldownUntilCore','order',...(version>=649?['forced649','holdFire649','shells649','man649']:[])].includes(k))
    ||!Number.isInteger(m.barrelShots)||m.barrelShots<0||m.barrelShots>MORTAR_BARREL_SHOTS_404
    ||m.shell!==null&&!isMortarShell404(m.shell)||!Number.isSafeInteger(m.cooldownUntilCore)||m.cooldownUntilCore<0)return false;
  const o=m.order;
  if(!o)return !Object.hasOwn(m,'order');
  return !!m.shell&&m.barrelShots>0&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===3
    &&Number.isSafeInteger(o.pawnId)&&w.pawns.some(p=>p.id===o.pawnId)
    &&!!o.target&&Object.keys(o.target).length===2&&inMap(w,o.target)&&inRange(s,o.target)
    &&Number.isSafeInteger(o.readyCore)&&o.readyCore>effectiveCore297(w)&&o.readyCore<=effectiveCore297(w)+MORTAR_WARMUP_404;
}
