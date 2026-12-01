import {bombInstigatorKey,BOMB_WICK_CORE} from './bomb-state.ts';
import {rocketswarmExplosive414} from './bomb-eligibility.ts';
import type {TurretWick} from './mini-turret-state.ts';
import {isColonist} from './affiliation.ts';
import {createBulletFlight} from './bullet-flight.ts';
import {violentWorkRefusal} from './colonist-backgrounds.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {healthRandom} from './health.ts';
import {isPowerActive} from './power-rules.ts';
import {PROJECTILE_HIT} from './projectile-rules.ts';
import {ROCKET_SWARM_414 as facts} from './rocket-swarm-content-414.ts';
import {structureById} from './structure-navigation.ts';
import type {Cell,CommandResult,Pawn,Structure,World} from './types.ts';

type RocketOrder={target:Cell;nextCore:number;targets:Cell[];fired:number;operatorId?:number};
export interface RocketSwarm414 {cooldownUntilCore?:number;order?:RocketOrder;wick?:TurretWick}
export type RocketSwarmCommand414={type:'rocket-swarm-fire';structureId:number;target:Cell}|{type:'rocket-swarm-cancel';structureId:number};
const inMap=(w:World,c:Cell)=>Number.isInteger(c.x)&&Number.isInteger(c.z)&&c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height;
const inRange=(s:Structure,c:Cell)=>(c.x-s.x)**2+(c.z-s.z)**2<=facts.range**2;
const operational=(s:Structure)=>isPowerActive(s)&&!s.emp&&!s.breakdown&&s.fuel!==undefined;
const fail=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});

function canOperate(w:World,p:Pawn,s:Structure):boolean {
  const dx=Math.max(s.x-p.x,p.x-s.x-1,0),dz=Math.max(s.z-p.z,p.z-s.z-1,0);
  return dx+dz===1&&isColonist(p)&&!violentWorkRefusal(p)&&!p.prisoner&&!p.stun&&!p.burning&&!p.mental?.crisis
    &&p.state!=='downed'&&p.state!=='dead'&&(p.motion?.end??0)<=w.tick&&!p.path.length&&!p.shooting?.order&&!p.melee?.order;
}

/** Project the Core spiral onto the horizontal plane and fire at the nearer
 * cells first. The list belongs to the order to preserve it on reload. */
function disperse(s:Structure,target:Cell,rotation:number):Cell[] {
  const distanceSquared=(s.x-target.x)**2+(s.z-target.z)**2;
  const radius=facts.spread*(distanceSquared<9?0:distanceSquared<25?.5:distanceSquared<49?.8:1);
  const goldenRatio=(1+Math.sqrt(5))/2;
  const sin=Math.sin(rotation),cos=Math.cos(rotation);
  return Array.from({length:facts.shots},(_,i)=>{
    const latitude=1-2*(i+.5)/facts.shots;
    const x=Math.trunc(Math.cos(2*Math.PI*i/goldenRatio)*Math.sqrt(1-latitude**2)*radius);
    const z=Math.trunc(latitude*radius);
    return {x:target.x+Math.round(x*cos+z*sin),z:target.z+Math.round(-x*sin+z*cos)};
  }).sort((a,b)=>(a.x-s.x)**2+(a.z-s.z)**2-(b.x-s.x)**2-(b.z-s.z)**2);
}

export function applyRocketSwarm414(w:World,c:RocketSwarmCommand414):CommandResult {
  const s=structureById(w,c.structureId),swarm=s?.rocketSwarm414;
  if(w.schemaVersion<414||s?.kind!=='rocket-swarm-turret'||!swarm)return fail('Lance-roquettes indisponible.');
  if(c.type==='rocket-swarm-cancel'){
    if(swarm.order?.operatorId===undefined)return fail('Une salve amorcée doit se terminer.');
    delete swarm.order;return {ok:true};
  }
  if(!operational(s)||s.fuel!.ticks<facts.capacity)return fail('Il faut du courant et douze roquettes pour tirer.');
  if(swarm.order)return fail('Une salve est en cours.');
  if(!c.target||!inMap(w,c.target)||!inRange(s,c.target))return fail('Choisissez une case à 29,9 cases ou moins.');
  const core=effectiveCore297(w),operator=w.pawns.find(p=>canOperate(w,p,s));
  if(core<(swarm.cooldownUntilCore??0))return fail('La tourelle refroidit.');
  if(!operator)return fail('Placez un colon au contact pour amorcer la tourelle.');
  swarm.order={target:{x:c.target.x,z:c.target.z},nextCore:core+facts.activation,fired:0,
    targets:disperse(s,c.target,healthRandom(w)*2*Math.PI),operatorId:operator.id};
  return {ok:true};
}

export function advanceRocketSwarm414(w:World,s:Structure,core:number):boolean {
  const swarm=s.rocketSwarm414,order=swarm?.order;
  if(!swarm||!order||core<order.nextCore)return false;
  if(!operational(s)||s.fuel!.ticks<facts.fuelPerShot||!Number.isSafeInteger(w.nextId+2)
    ||(w.projectiles?.length??0)>=w.width*w.height||(w.bombWaves?.length??0)>=w.width*w.height){delete swarm.order;return true;}
  if(order.operatorId!==undefined){
    if(!w.pawns.some(p=>p.id===order.operatorId&&canOperate(w,p,s))){delete swarm.order;return true;}
    delete order.operatorId;swarm.cooldownUntilCore=core+facts.cooldown;
  }
  const target=order.targets[order.fired]!;
  const origin={x:s.x+1,z:s.z+1},destination={x:target.x+.5,z:target.z+.5};
  const flags=healthRandom(w)<.5?PROJECTILE_HIT.all:PROJECTILE_HIT.world;
  const flight=createBulletFlight({launcherKey:'structure:'+s.id,intendedKey:null,usedKey:null,equipmentKey:null,
    flags,preventFriendlyFire:false,origin,destination,speedPerCoreTick:facts.speed});
  (w.projectiles??=[]).push({id:w.nextId++,rocketSwarm414:true,quality:'normal',emittedAtCore:core,advancedAtCore:core,
    flight,relations:{friendlyPawnIds:[],friendlyFireFactor:1},arrival:null});
  s.fuel!.ticks-=facts.fuelPerShot;
  s.fuel!.burned+=facts.fuelPerShot;
  order.fired++;order.nextCore=core+facts.interval;
  if(order.fired===facts.shots)delete swarm.order;
  return true;
}

export function validRocketSwarm414(w:World,s:Structure,version:number):boolean {
  const profile=s.rocketSwarm414;
  if(s.kind!=='rocket-swarm-turret')return !Object.hasOwn(s,'rocketSwarm414');
  if(version<414||!profile||typeof profile!=='object'||Array.isArray(profile)
    ||Object.keys(profile).some(key=>key!=='order'&&key!=='cooldownUntilCore'&&key!=='wick'))return false;
  const now=effectiveCore297(w);
  if(Object.hasOwn(profile,'cooldownUntilCore')&&(!Number.isSafeInteger(profile.cooldownUntilCore)||profile.cooldownUntilCore!<0||profile.cooldownUntilCore!>now+facts.cooldown))return false;
  const wick=profile.wick;
  if(Object.hasOwn(profile,'wick')&&(!wick||typeof wick!=='object'||Object.keys(wick).length!==(wick.instigatorKey===undefined?2:3)
    ||!rocketswarmExplosive414(s.id)||!Number.isSafeInteger(wick.startedAtCore)||wick.startedAtCore<0||wick.startedAtCore>now
    ||wick.endCore!==wick.startedAtCore+BOMB_WICK_CORE||wick.endCore<=now
    ||wick.instigatorKey!==undefined&&!bombInstigatorKey(wick.instigatorKey,version)))return false;
  const order=profile.order;
  if(order===undefined)return !Object.hasOwn(profile,'order');
  const arming=order?.operatorId!==undefined;
  return !!order&&typeof order==='object'&&Object.keys(order).length===(arming?5:4)&&!!order.target
    &&Object.keys(order.target).length===2&&inMap(w,order.target)&&inRange(s,order.target)
    &&Number.isInteger(order.fired)&&order.fired>=0&&order.fired<facts.shots
    &&(!arming||order.fired===0&&w.pawns.some(p=>p.id===order.operatorId))
    &&(s.fuel?.ticks??0)>=(facts.shots-order.fired)*facts.fuelPerShot
    &&Number.isSafeInteger(order.nextCore)&&order.nextCore>now&&order.nextCore<=now+(arming?facts.activation:facts.interval)
    &&Array.isArray(order.targets)&&order.targets.length===facts.shots
    &&order.targets.every(t=>!!t&&Object.keys(t).length===2&&Number.isInteger(t.x)&&Number.isInteger(t.z)
      &&Math.hypot(t.x-order.target.x,t.z-order.target.z)<=facts.spread+1);
}
