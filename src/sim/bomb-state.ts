import {rocketswarmExplosive414} from './bomb-eligibility.ts';
import {ROCKET_SWARM_414} from './rocket-swarm-content-414.ts';
import {IED_SPECIAL_412,isIedSpecial412,type IedSpecial412} from './ied-special-412.ts';
import {isMortarShell404,MORTAR_SHELLS_404,type MortarShell404} from './mortar-shells-404.ts';
import {isCorePhysicalSchema297} from './physical-schema-297.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {isSchema277OrLater,isSchema271OrLater} from './schema-compatibility-257.ts';
import {isSchema256Or257} from './schema-compatibility-257.ts';
import {animalDeathExplosionRadius256,isExplosiveAnimal256,validAnimalDeathExplosionOwner256,type AnimalDeathExplosion256} from './animal-death-provenance-v256.ts';
import type { BombInstigatorKey } from './mini-turret-state.ts';
import {ANCIENT_CASKET_FLAME_RADIUS_256,type AncientCasketExplosion256} from './ancient-casket-explosive-state-256.ts';
import type { Cell,World } from './types.ts';
import type { NumericMembershipSink } from './numeric-membership.ts';
import { miniTurretExplosive } from './bomb-eligibility.ts';
import { WEAPON_QUALITIES,type WeaponQuality } from './equipment-rules.ts';
import { validWorldProjectile } from './projectile-save.ts';
import { ORDNANCE_402,isOrdnance402,ordnanceHasQuality402,type Ordnance402 } from './ordnance-402.ts';
import {SHIP_CHUNK_EXPLOSION_RADIUS,isShipChunkDropSchema} from './ship-chunk-drop-state.ts';
import {FUEL_NODE_RADIUS_630} from './ancient-decor-data-628.ts';

export const BOMB_RADIUS=3.9;
export const BOMB_AMOUNT=50;
export const BOMB_AP=.1;
export const BOMB_WICK_CORE=240;
export interface MiniTurretBombWave {
  id:number;sourceId:number;instigatorKey?:BombInstigatorKey;center:Cell;
  startedAtCore:number;advancedAtCore:number;cells:number[];nextCell:number;damagedThingKeys:string[];
  shortCircuit?:{damage:'flame'|'bomb';radius:number;seed:number};
  emp?:{quality:WeaponQuality};
  animalDeath?:AnimalDeathExplosion256;
  casketExplosion?:AncientCasketExplosion256;
  /** Schema 357: an IED trap detonation, Bomb or Flame over radius 3.9. */
  ied357?:{damage:'bomb'|'flame'}|{damage:'bomb'|'emp'|'smoke'|'foam';special412:IedSpecial412};
  /** Schema 630: the ancient fuel node's Flame explosion, radius 6.9 (CompExplosive of AncientFuelNode). */
  fuelNode630?:true;
  /** Schema 655: ScenPart_OnPawnDeathExplode, Bomb or Flame around a new corpse, by nobody. */
  scenarioDeath655?:{damage:'bomb'|'flame';radius:number};
  rocketSwarm414?:true;
  rocketTurret414?:true;
  mortarShell404?:MortarShell404;
  autocannon406?:true;
  orbitalRadius421?:number;
  inferno428?:true;
  /** Schema 612: a termite's thump shell, Core Thump 9 over radius 1.9. */
  thump612?:true;
  crashedShip462?:true;
  meteorite465?:true;
  /** Core ShipChunkIncoming: Bomb, radius 2, 25 damage, sparing its chunk (ship-chunk-drop.ts). */
  shipChunkDrop?:true;
  ordnance402?:{weapon:Ordnance402;quality:WeaponQuality;fireBurst?:1|2|3};
}
export const bombWaveRadius=(wave:MiniTurretBombWave):number=>wave.scenarioDeath655?wave.scenarioDeath655.radius:wave.fuelNode630?FUEL_NODE_RADIUS_630:wave.shipChunkDrop?SHIP_CHUNK_EXPLOSION_RADIUS:wave.meteorite465?4:wave.crashedShip462?5:wave.inferno428?2.4:wave.thump612?1.9:wave.orbitalRadius421??(wave.rocketTurret414?ROCKET_SWARM_414.turretRadius:wave.rocketSwarm414?ROCKET_SWARM_414.radius:wave.ied357&&'special412'in wave.ied357?IED_SPECIAL_412[wave.ied357.special412].radius:wave.autocannon406?5.9:wave.mortarShell404?MORTAR_SHELLS_404[wave.mortarShell404].radius:wave.ordnance402?
  wave.ordnance402.fireBurst?3.9:ORDNANCE_402[wave.ordnance402.weapon].radius:
  wave.casketExplosion?ANCIENT_CASKET_FLAME_RADIUS_256:wave.animalDeath?animalDeathExplosionRadius256(wave.animalDeath):wave.emp?1.1:wave.shortCircuit?.radius??BOMB_RADIUS);
export const bombDetonationCore=(wave:MiniTurretBombWave):number=>wave.startedAtCore+(wave.ordnance402?ORDNANCE_402[wave.ordnance402.weapon].fuse:0);
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const integer=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):v is number=>Number.isSafeInteger(v)&&Number(v)>=min&&Number(v)<=max;
const keys=(v:Record<string,unknown>,allowed:readonly string[])=>Object.keys(v).every(k=>allowed.includes(k));
const dense=(v:unknown[])=>Object.keys(v).length===v.length&&Object.keys(v).every((key,index)=>key===String(index));
export const bombThingKey=(v:unknown,version=194):v is string=>typeof v==='string'&&(version>=194||!v.startsWith('mech:'))&&(isSchema256Or257(version)||!v.startsWith('starting-pod:'))&&/^(pawn|animal|mech|structure|resource|pile|fire|starting-pod):[1-9]\d*$/.test(v)&&integer(Number(v.slice(v.indexOf(':')+1)),1);
export const bombInstigatorKey=(v:unknown,version=194):v is BombInstigatorKey=>bombThingKey(v,version)&&/^(pawn|animal|mech|structure):/.test(v);
export const bombCellCore=(w:Pick<World,'width'>,wave:MiniTurretBombWave,index:number)=>bombDetonationCore(wave)+Math.floor(Math.hypot(index%w.width-wave.center.x,Math.floor(index/w.width)-wave.center.z)*1.5);
export function validBombWaveShape(value:unknown,version=193,coreNow297?:number):value is MiniTurretBombWave {
  if(version<193||!object(value)||!keys(value,['id','sourceId','instigatorKey','center','startedAtCore','advancedAtCore','cells','nextCell','damagedThingKeys',...version>=201?['shortCircuit']:[],...version>=208?['emp']:[],...version>=256?['animalDeath','casketExplosion']:[],...version>=357?['ied357']:[],...version>=402?['ordnance402']:[],...version>=404?['mortarShell404']:[],...version>=414?['rocketSwarm414','rocketTurret414']:[],...version>=406?['autocannon406']:[],...version>=421?['orbitalRadius421']:[],...version>=428?['inferno428']:[],...version>=612?['thump612']:[],...version>=462?['crashedShip462']:[],...version>=465?['meteorite465']:[],...isShipChunkDropSchema(version)?['shipChunkDrop']:[],...version>=630?['fuelNode630']:[],...version>=655?['scenarioDeath655']:[]]))return false;
  const blast=value.scenarioDeath655;
  if(Object.hasOwn(value,'scenarioDeath655')&&(version<655||!object(blast)||Object.keys(blast).length!==2||blast.damage!=='bomb'&&blast.damage!=='flame'||typeof blast.radius!=='number'||!(blast.radius>=.1&&blast.radius<=50)
    ||Object.keys(value).some(k=>!['id','sourceId','center','startedAtCore','advancedAtCore','cells','nextCell','damagedThingKeys','scenarioDeath655'].includes(k))))return false;
  if(Object.hasOwn(value,'fuelNode630')&&(version<630||value.fuelNode630!==true||Object.keys(value).some(k=>!['id','sourceId','instigatorKey','center','startedAtCore','advancedAtCore','cells','nextCell','damagedThingKeys','fuelNode630'].includes(k))))return false;
  if(Object.hasOwn(value,'shipChunkDrop')&&(!isShipChunkDropSchema(version)||value.shipChunkDrop!==true||['instigatorKey','meteorite465','crashedShip462','inferno428','autocannon406','rocketTurret414','rocketSwarm414','mortarShell404','ordnance402','shortCircuit','emp','animalDeath','casketExplosion','ied357','orbitalRadius421'].some(k=>Object.hasOwn(value,k))))return false;
  if(Object.hasOwn(value,'meteorite465')&&(version<465||value.meteorite465!==true||['instigatorKey','crashedShip462','inferno428','autocannon406','rocketTurret414','rocketSwarm414','mortarShell404','ordnance402','shortCircuit','emp','animalDeath','casketExplosion','ied357','orbitalRadius421'].some(k=>Object.hasOwn(value,k))))return false;
  if(Object.hasOwn(value,'crashedShip462')&&(version<462||value.crashedShip462!==true||typeof value.instigatorKey!=='string'||value.instigatorKey!==`structure:${value.sourceId}`||['inferno428','autocannon406','rocketTurret414','rocketSwarm414','mortarShell404','ordnance402','shortCircuit','emp','animalDeath','casketExplosion','ied357','orbitalRadius421'].some(k=>Object.hasOwn(value,k))))return false;
  if(Object.hasOwn(value,'inferno428')&&(version<428||value.inferno428!==true||typeof value.instigatorKey!=='string'||!/^mech:[1-9]\d*$/.test(value.instigatorKey)||['autocannon406','rocketTurret414','rocketSwarm414','mortarShell404','ordnance402','shortCircuit','emp','animalDeath','casketExplosion','ied357','orbitalRadius421'].some(k=>Object.hasOwn(value,k))))return false;
  if(Object.hasOwn(value,'thump612')&&(version<612||value.thump612!==true||typeof value.instigatorKey!=='string'||!/^mech:[1-9]\d*$/.test(value.instigatorKey)||['inferno428','crashedShip462','meteorite465','shipChunkDrop','autocannon406','rocketTurret414','rocketSwarm414','mortarShell404','ordnance402','shortCircuit','emp','animalDeath','casketExplosion','ied357','orbitalRadius421'].some(k=>Object.hasOwn(value,k))))return false;
  const orbital=value.orbitalRadius421;
  if(Object.hasOwn(value,'orbitalRadius421')&&(typeof orbital!=='number'||!Number.isFinite(orbital)||orbital<6||orbital>8||
    typeof value.instigatorKey!=='string'||!/^pawn:[1-9]\d*$/.test(value.instigatorKey)||
    ['autocannon406','rocketTurret414','rocketSwarm414','mortarShell404','ordnance402','shortCircuit','emp','animalDeath','casketExplosion','ied357'].some(k=>Object.hasOwn(value,k))))return false;
  if(Object.hasOwn(value,'autocannon406')&&(version<406||value.autocannon406!==true||['mortarShell404','ordnance402','shortCircuit','emp','animalDeath','casketExplosion','ied357'].some(k=>Object.hasOwn(value,k))))return false;
  if(Object.hasOwn(value,'rocketSwarm414')&&(value.rocketSwarm414!==true||typeof value.instigatorKey!=='string'
    ||!/^structure:[1-9]\d*$/.test(value.instigatorKey)
    ||['autocannon406','mortarShell404','ordnance402','shortCircuit','emp','animalDeath','casketExplosion','ied357'].some(k=>Object.hasOwn(value,k))))return false;
  if(Object.hasOwn(value,'rocketTurret414')&&(value.rocketTurret414!==true||!rocketswarmExplosive414(Number(value.sourceId))
    ||['rocketSwarm414','autocannon406','mortarShell404','ordnance402','shortCircuit','emp','animalDeath','casketExplosion','ied357'].some(k=>Object.hasOwn(value,k))))return false;
  const ordnance=value.ordnance402,mortar=value.mortarShell404;
  if(Object.hasOwn(value,'mortarShell404')&&(!isMortarShell404(mortar)||typeof value.instigatorKey!=='string'||!/^structure:[1-9]\d*$/.test(value.instigatorKey)
    ||['ordnance402','shortCircuit','emp','animalDeath','casketExplosion','ied357'].some(k=>Object.hasOwn(value,k))))return false;
  if(Object.hasOwn(value,'ordnance402')){
    if(!object(ordnance)||!keys(ordnance,['weapon','quality','fireBurst'])||!isOrdnance402(ordnance.weapon)
      ||!WEAPON_QUALITIES.includes(ordnance.quality as WeaponQuality)||!ordnanceHasQuality402(ordnance.weapon,version)&&ordnance.quality!=='normal'
      ||Object.hasOwn(ordnance,'fireBurst')&&(ordnance.weapon!=='doomsday-rocket-launcher'||!integer(ordnance.fireBurst,1,3))
      ||typeof value.instigatorKey!=='string'||!/^pawn:[1-9]\d*$/.test(value.instigatorKey)
      ||Number(value.instigatorKey.slice(5))>=Number(value.sourceId)
      ||['shortCircuit','emp','animalDeath','casketExplosion','ied357'].some(k=>Object.hasOwn(value,k)))return false;
  }
  if(Object.hasOwn(value,'ied357')){
    const d=Object.getOwnPropertyDescriptor(value,'ied357'),v=d?.value as Record<string,unknown>|undefined;
    if(version<357||!d?.enumerable||!Object.hasOwn(d,'value')||!object(v)||Object.getPrototypeOf(v)!==Object.prototype
      ||('special412'in v?version<412||Reflect.ownKeys(v).length!==2||!isIedSpecial412(v.special412)||v.damage!==IED_SPECIAL_412[v.special412].damage:Reflect.ownKeys(v).length!==1||v.damage!=='bomb'&&v.damage!=='flame')
      ||['shortCircuit','emp','animalDeath','casketExplosion'].some(k=>Object.hasOwn(value,k)))return false;
  }
  if(Object.hasOwn(value,'casketExplosion')){
    const d=Object.getOwnPropertyDescriptor(value,'casketExplosion');
    if(!isSchema256Or257(version)||!d?.enumerable||!Object.hasOwn(d,'value')||!object(d.value)||Object.getPrototypeOf(d.value)!==Object.prototype)return false;
    const player=Object.hasOwn(d.value,'player271'),ship=Object.hasOwn(d.value,'ship277');
    if(player&&ship||Reflect.ownKeys(d.value).length!==(player||ship?2:1))return false;
    for(const [field,allowed]of [['player271',isSchema271OrLater(version)],['ship277',isSchema277OrLater(version)]] as const)if(Object.hasOwn(d.value,field)){
      const marker=Object.getOwnPropertyDescriptor(d.value,field);if(!allowed||!marker?.enumerable||!Object.hasOwn(marker,'value')||marker.value!==true)return false;
    }
    const a=Object.getOwnPropertyDescriptor(d.value,'ignoredThingKeys');if(!a?.enumerable||!Object.hasOwn(a,'value')||!Array.isArray(a.value)||Object.getPrototypeOf(a.value)!==Array.prototype||!dense(a.value)||(player||ship?a.value.length>4:a.value.length!==3)||Reflect.ownKeys(a.value).some(k=>typeof k!=='string'||!Object.hasOwn(Object.getOwnPropertyDescriptor(a.value,k)!,'value')))return false;
    if(a.value.some((key,n,all)=>typeof key!=='string'||!/^pile:[1-9]\d*$/.test(key)||!integer(Number(key.slice(5)),1,Number(value.id)-1)||Number(key.slice(5))===value.sourceId||n>0&&all[n-1]>=key)||Object.hasOwn(value,'animalDeath')||Object.hasOwn(value,'shortCircuit')||Object.hasOwn(value,'emp'))return false;
  }
  // Prospective receipt admission precedes every direct scalar read.
  if('animalDeath'in value){const a=Object.getOwnPropertyDescriptor(value,'animalDeath');if(!a?.enumerable||!Object.hasOwn(a,'value'))return false;if(a.value&&typeof a.value==='object'&&'deathAtCore297'in a.value){const d=Object.getOwnPropertyDescriptor(a.value,'deathAtCore297');if(!isCorePhysicalSchema297(version)||!d?.enumerable||!Object.hasOwn(d,'value'))return false;}}
  const variant=value.shortCircuit;
  if(Object.hasOwn(value,'animalDeath')&&(!object(value.animalDeath)||!keys(value.animalDeath,['species','lifeStage','deathTick',...(isCorePhysicalSchema297(version)?['deathAtCore297']:[])])||Object.keys(value.animalDeath).length!==3+(Object.hasOwn(value.animalDeath,'deathAtCore297')?1:0)||!isExplosiveAnimal256(value.animalDeath.species)||!['baby','juvenile','adult'].includes(String(value.animalDeath.lifeStage))||!integer(value.animalDeath.deathTick)||Object.hasOwn(value,'shortCircuit')||Object.hasOwn(value,'emp')||Object.hasOwn(value,'instigatorKey')||(Object.hasOwn(value.animalDeath,'deathAtCore297')?(!isCorePhysicalSchema297(version)||!Number.isSafeInteger(coreNow297)||!integer(value.animalDeath.deathAtCore297,0,coreNow297)||Math.floor(Number(value.animalDeath.deathAtCore297)/10)!==value.animalDeath.deathTick||value.startedAtCore!==value.animalDeath.deathAtCore297):Number(value.startedAtCore)<Math.max(0,(Number(value.animalDeath.deathTick)-1)*10)||Number(value.startedAtCore)>Number(value.animalDeath.deathTick)*10)))return false;
  if(Object.hasOwn(value,'emp')&&(!object(value.emp)||!keys(value.emp,['quality'])
    ||!WEAPON_QUALITIES.includes(value.emp.quality as WeaponQuality)||Object.hasOwn(value,'shortCircuit')
    ||typeof value.instigatorKey!=='string'||!/^pawn:[1-9]\d*$/.test(value.instigatorKey)
    ||Number(value.instigatorKey.slice(5))>=Number(value.sourceId)))return false;
  if(Object.hasOwn(value,'shortCircuit')&&(!object(variant)||!keys(variant,['damage','radius','seed'])
    ||variant.damage!=='flame'&&variant.damage!=='bomb'||typeof variant.radius!=='number'||!Number.isFinite(variant.radius)
    ||variant.radius<(variant.damage==='flame'?1.5:1.05)||variant.radius>(variant.damage==='flame'?14.9:14.9*.3)
    ||variant.damage==='bomb'&&variant.radius<=3.5*.3||!integer(variant.seed,1,0xffffffff)||Object.hasOwn(value,'instigatorKey')))return false;
  const c=value.center;
  return integer(value.id,1)&&integer(value.sourceId,1,Number(value.id)-1)&&(!Object.hasOwn(value,'instigatorKey')||bombInstigatorKey(value.instigatorKey,version)&&Number(value.instigatorKey.slice(value.instigatorKey.indexOf(':')+1))<Number(value.id))
    &&object(c)&&keys(c,['x','z'])&&integer(c.x)&&integer(c.z)&&integer(value.startedAtCore)&&integer(value.advancedAtCore,Number(value.startedAtCore))
    &&Array.isArray(value.cells)&&value.cells.length>0&&value.cells.length<=(value.emp?9:blast?10_000:variant||ordnance||mortar||orbital||value.fuelNode630||object(value.ied357)&&'special412'in value.ied357?961:value.rocketTurret414?169:81)&&value.cells.every(i=>integer(i))&&new Set(value.cells).size===value.cells.length
    &&integer(value.nextCell,0,value.cells.length)&&Array.isArray(value.damagedThingKeys)&&value.damagedThingKeys.length<=131072
    &&value.damagedThingKeys.every(k=>bombThingKey(k,version))&&new Set(value.damagedThingKeys).size===value.damagedThingKeys.length
    &&(!value.inferno428&&!value.thump612&&!value.fuelNode630&&!value.scenarioDeath655&&!value.emp&&!value.animalDeath&&!value.casketExplosion&&!value.ied357&&!ordnance&&!mortar&&!value.rocketTurret414&&!value.rocketSwarm414||dense(value.cells)&&dense(value.damagedThingKeys));
}
/** Captured LOS is historical. Validate geometry/cursor, never recompute it from
 * today's opened walls. Completed waves stay inert through their arrival tick. */
export function validateBombWaves(w:World,errors:string[],ids?:NumericMembershipSink):void {
  if(!Object.hasOwn(w,'bombWaves'))return;
  const waves=w.bombWaves,end=effectiveCore297(w);
  if(w.schemaVersion<193||!Array.isArray(waves)||!waves.length||waves.length>w.width*w.height){errors.push('Invalid bomb wave collection.');return;}
  // Other entries may already be malformed while this entry is valid. Pair
  // checks borrow only independently validated shapes; the loop reports all
  // rejected entries without dereferencing a null or incomplete neighbor.
  const shaped=waves.filter(other=>object(other)&&Object.hasOwn(other,'shortCircuit')&&validBombWaveShape(other,w.schemaVersion,isCorePhysicalSchema297(Number(w.schemaVersion))?effectiveCore297(w):undefined));
  let prior=0;const seen=ids??new Set([...w.pawns,...w.structures,...w.jobs,...w.resources,...w.piles].map(t=>t.id));
  let ordnanceSources:Set<string>|undefined;
  for(const wave of waves){
    if(!validBombWaveShape(wave,w.schemaVersion,isCorePhysicalSchema297(Number(w.schemaVersion))?effectiveCore297(w):undefined)){errors.push('Invalid bomb wave shape.');continue;}
    if(wave.shortCircuit){
      const report=w.miscIncidents?.shortCircuits?.last;
      if(!object(report)||report.outcome!=='discharge'||report.conduitId!==wave.sourceId||!object(report.center)||report.center.x!==wave.center.x||report.center.z!==wave.center.z
        ||report.at*10!==wave.startedAtCore||(wave.shortCircuit.damage==='flame'?report.flameRadius:report.bombRadius)!==wave.shortCircuit.radius)
        errors.push('Invalid short-circuit wave provenance.');
      const peers=shaped.filter(other=>other.shortCircuit?.damage===wave.shortCircuit!.damage);
      if(peers.length!==1)errors.push('Duplicate short-circuit wave kind.');
      const flame=shaped.find(other=>other.shortCircuit?.damage==='flame'),bomb=shaped.find(other=>other.shortCircuit?.damage==='bomb');
      if(bomb&&(!flame||bomb.id!==flame.id+1||bomb.shortCircuit!.seed!==flame.shortCircuit!.seed)
        ||wave.shortCircuit.damage==='flame'&&wave.advancedAtCore===wave.startedAtCore&&report?.bombRadius!==undefined&&!bomb)
        errors.push('Invalid short-circuit wave pair.');
    }
    if(wave.casketExplosion&&(waves.some(other=>other!==wave&&validBombWaveShape(other,w.schemaVersion,isCorePhysicalSchema297(Number(w.schemaVersion))?effectiveCore297(w):undefined)&&other.sourceId===wave.sourceId)||wave.casketExplosion.ignoredThingKeys.some(key=>wave.damagedThingKeys.includes(key))))errors.push('Invalid duplicate casket source/ignored target.');
    if(wave.animalDeath&&!validAnimalDeathExplosionOwner256(w,wave))errors.push('Invalid animal death explosion provenance.');
    if(wave.emp){
      const source=w.projectiles?.find(p=>p&&p.id===wave.sourceId);
      if(source?(!validWorldProjectile(source,w,w.schemaVersion,isCorePhysicalSchema297(Number(w.schemaVersion))?end:undefined)||source.weaponItem!=='emp-launcher'||source.quality!==wave.emp.quality||source.flight.launcherKey!==wave.instigatorKey
        ||source.arrival?.kind!=='impact'||source.advancedAtCore!==wave.startedAtCore
        ||Math.floor(source.arrival.point.x)!==wave.center.x||Math.floor(source.arrival.point.z)!==wave.center.z):seen.has(wave.sourceId))
        errors.push('Invalid EMP projectile provenance.');
    }
    if(wave.mortarShell404||wave.rocketSwarm414){
      const source=w.projectiles?.find(p=>p.id===wave.sourceId),key=`mortar:${wave.sourceId}`;
      ordnanceSources??=new Set();
      if(ordnanceSources.has(key)||(source?source.mortarShell404!==wave.mortarShell404||source.rocketSwarm414!==wave.rocketSwarm414||source.arrival?.kind!=='impact'
        ||source.advancedAtCore!==wave.startedAtCore||source.flight.launcherKey!==wave.instigatorKey
        ||Math.floor(source.arrival.point.x)!==wave.center.x||Math.floor(source.arrival.point.z)!==wave.center.z:seen.has(wave.sourceId)))
        errors.push('Invalid mortar projectile provenance.');
      ordnanceSources.add(key);
    }
    if(wave.crashedShip462){
      const source=w.structures.find(s=>s.id===wave.sourceId),key=`ship:${wave.sourceId}`;ordnanceSources??=new Set();
      if(ordnanceSources.has(key)||source&&(!source.crashedShip462||source.crashedShip462.landedAtCore!==wave.startedAtCore||source.x!==wave.center.x||source.z!==wave.center.z))errors.push('Invalid crashed-ship impact provenance.');
      ordnanceSources.add(key);
    }
    if(wave.meteorite465){
      const key=`meteorite:${wave.sourceId}`;ordnanceSources??=new Set();
      if(ordnanceSources.has(key)||wave.sourceId>=wave.id)errors.push('Invalid meteorite impact provenance.');
      ordnanceSources.add(key);
    }
    if(wave.shipChunkDrop){
      // The chunk's identity is reserved just before its explosion; the chunk
      // itself is the one Thing the explosion ignores.
      const key=`shipchunk:${wave.sourceId}`;ordnanceSources??=new Set();
      if(ordnanceSources.has(key)||wave.sourceId>=wave.id||!wave.damagedThingKeys.includes(`structure:${wave.sourceId}`))errors.push('Invalid ship chunk impact provenance.');
      ordnanceSources.add(key);
    }
    if(wave.inferno428){
      const source=w.projectiles?.find(p=>p&&p.id===wave.sourceId),key=`inferno:${wave.sourceId}`;ordnanceSources??=new Set();
      if(ordnanceSources.has(key)||(source?(!validWorldProjectile(source,w,w.schemaVersion,end)||source.weaponItem!=='inferno-gun'||source.flight.launcherKey!==wave.instigatorKey||source.arrival?.kind!=='impact'||source.advancedAtCore!==wave.startedAtCore||Math.floor(source.arrival.point.x)!==wave.center.x||Math.floor(source.arrival.point.z)!==wave.center.z):seen.has(wave.sourceId)))errors.push('Invalid inferno projectile provenance.');
      ordnanceSources.add(key);
    }
    if(wave.thump612){
      const source=w.projectiles?.find(p=>p&&p.id===wave.sourceId),key=`thump:${wave.sourceId}`;ordnanceSources??=new Set();
      if(ordnanceSources.has(key)||(source?(!validWorldProjectile(source,w,w.schemaVersion,end)||source.weaponItem!=='thump-cannon'||source.flight.launcherKey!==wave.instigatorKey||source.arrival?.kind!=='impact'||source.advancedAtCore!==wave.startedAtCore||Math.floor(source.arrival.point.x)!==wave.center.x||Math.floor(source.arrival.point.z)!==wave.center.z):seen.has(wave.sourceId)))errors.push('Invalid thump projectile provenance.');
      ordnanceSources.add(key);
    }
    if(wave.ordnance402){
      const {weapon,quality,fireBurst}=wave.ordnance402,source=w.projectiles?.find(p=>p&&p.id===wave.sourceId);
      const key=`${wave.sourceId}:${fireBurst??0}`;
      ordnanceSources??=new Set();
      if(ordnanceSources.has(key)||(source?(!validWorldProjectile(source,w,w.schemaVersion,end)||source.weaponItem!==weapon
        ||source.quality!==quality||source.flight.launcherKey!==wave.instigatorKey||source.arrival?.kind!=='impact'
        ||source.advancedAtCore!==wave.startedAtCore
        ||Math.abs(Math.floor(source.arrival.point.x)-wave.center.x)>(fireBurst?5:0)
        ||Math.abs(Math.floor(source.arrival.point.z)-wave.center.z)>(fireBurst?5:0)):seen.has(wave.sourceId)))
        errors.push('Invalid ordnance projectile provenance.');
      ordnanceSources.add(key);
      if(wave.advancedAtCore<bombDetonationCore(wave)&&(wave.cells.length!==1||wave.cells[0]!==wave.center.z*w.width+wave.center.x||wave.nextCell!==0||wave.damagedThingKeys.length))
        errors.push('Invalid undetonated ordnance.');
    }
    if(wave.id<=prior||wave.id>=w.nextId||seen.has(wave.id)||wave.center.x>=w.width||wave.center.z>=w.height||wave.startedAtCore>end||wave.advancedAtCore>end
      ||(wave.shortCircuit?seen.has(wave.sourceId)&&!w.structures.some(s=>s.id===wave.sourceId&&s.kind==='power-conduit'&&s.x===wave.center.x&&s.z===wave.center.z)
        :wave.meteorite465||wave.shipChunkDrop?seen.has(wave.sourceId):wave.scenarioDeath655||wave.crashedShip462||wave.inferno428||wave.thump612||wave.emp||wave.animalDeath||wave.ordnance402||wave.mortarShell404||wave.rocketSwarm414||wave.orbitalRadius421?false:wave.ied357||wave.casketExplosion||wave.rocketTurret414||wave.fuelNode630?seen.has(wave.sourceId):seen.has(wave.sourceId)||!miniTurretExplosive(wave.sourceId))||wave.cells.length>w.width*w.height||wave.nextCell<wave.cells.length&&wave.advancedAtCore!==end
      ||wave.nextCell===wave.cells.length&&wave.advancedAtCore<=end-10)errors.push('Invalid bomb wave ownership/clock.');
    seen.add(wave.id);prior=wave.id;
    let last=-1,lastCore=-1;
    for(const [n,index] of wave.cells.entries()){
      const date=bombCellCore(w,wave,index),distance=(index%w.width-wave.center.x)**2+(Math.floor(index/w.width)-wave.center.z)**2;
      if(index>=w.width*w.height||distance>bombWaveRadius(wave)**2||date<lastCore||date===lastCore&&index<=last
        ||n<wave.nextCell&&(wave.advancedAtCore<=wave.startedAtCore||date>wave.advancedAtCore)
        ||n>=wave.nextCell&&wave.advancedAtCore>wave.startedAtCore&&date<=wave.advancedAtCore)errors.push('Invalid bomb wave cells/cursor.');
      last=index;lastCore=date;
    }
    if(wave.damagedThingKeys.some(key=>Number(key.slice(key.indexOf(':')+1))>=w.nextId)||wave.damagedThingKeys.some((key,n,all)=>n>0&&all[n-1]!>=key))errors.push('Invalid bomb wave affected identities.');
  }
}
