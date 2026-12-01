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
import {blockedCells,reachableCells,routeToBestCellByCostAndLength} from './pathfinding.ts';
import {cancelMelee} from './melee-state.ts';
import {cancelShooting} from './shooting-state.ts';
import {clearQueuedOrders} from './player-orders.ts';
import {structureById,structuresOfKind} from './structure-navigation.ts';
import {planPawnDrops,releaseWork} from './work-release.ts';
import type {NeedContext} from './needs.ts';
import type {Cell,CommandResult,Pawn,Structure,World} from './types.ts';

type RocketOrder={target:Cell;nextCore:number;targets:Cell[];fired:number;operatorId?:number;approach415?:Cell};
export interface RocketSwarm414 {cooldownUntilCore?:number;order?:RocketOrder;wick?:TurretWick}
export type RocketSwarmCommand414={type:'rocket-swarm-fire';structureId:number;target:Cell;pawnId?:number}|{type:'rocket-swarm-cancel';structureId:number};
const inMap=(w:World,c:Cell)=>Number.isInteger(c.x)&&Number.isInteger(c.z)&&c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height;
const inRange=(s:Structure,c:Cell)=>(c.x-s.x)**2+(c.z-s.z)**2<=facts.range**2;
const operational=(s:Structure)=>isPowerActive(s)&&!s.emp&&!s.breakdown&&s.fuel!==undefined;
const fail=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});

const contact=(s:Structure,c:Cell)=>Math.max(s.x-c.x,c.x-s.x-1,0)+Math.max(s.z-c.z,c.z-s.z-1,0)===1;
const operatorAvailable=(p:Pawn)=>isColonist(p)&&!violentWorkRefusal(p)&&!p.prisoner&&!p.stun&&!p.burning&&!p.mental?.crisis
  &&p.state!=='downed'&&p.state!=='dead'&&!p.shooting?.stance&&!p.melee?.strike;
const canOperate=(w:World,p:Pawn,s:Structure)=>contact(s,p)&&operatorAvailable(p)
  &&(p.motion?.end??0)<=w.tick&&!p.path.length&&!p.shooting?.order&&!p.melee?.order;

function routeToOperatorContact(w:World,p:Pawn,s:Structure,blocked:Uint8Array):Cell[]|null {
  const cells:Cell[]=[];
  for(let z=s.z-1;z<=s.z+2;z++)for(let x=s.x-1;x<=s.x+2;x++){
    const c={x,z};if(inMap(w,c)&&contact(s,c))cells.push(c);
  }
  const goals=new Set(cells.map(c=>c.z*w.width+c.x));
  const occupied=new Set(w.pawns.filter(other=>other!==p&&other.state!=='dead').map(other=>other.z*w.width+other.x));
  return routeToBestCellByCostAndLength(w,cells,reachableCells(w,p,blocked,occupied,goals));
}

export function rocketOperators415(w:World):ReadonlyMap<number,Structure>|undefined {
  if(w.schemaVersion<415)return;
  let operators:Map<number,Structure>|undefined;
  for(const s of structuresOfKind(w,'rocket-swarm-turret')){
    const id=s.rocketSwarm414?.order?.operatorId;
    if(id!==undefined)(operators??=new Map()).set(id,s);
  }
  return operators;
}

export function stopOperatingRockets415(w:World,pawnId:number):void {
  if(w.schemaVersion<415)return;
  for(const s of structuresOfKind(w,'rocket-swarm-turret'))
    if(s.rocketSwarm414?.order?.operatorId===pawnId)delete s.rocketSwarm414!.order;
}
export function isRocketOperator415(w:World,pawnId:number):boolean {
  return w.schemaVersion>=415&&structuresOfKind(w,'rocket-swarm-turret').some(s=>s.rocketSwarm414?.order?.operatorId===pawnId);
}

function endRocketOperator415(w:World,order:RocketOrder):void {
  if(w.schemaVersion<415||order.operatorId===undefined)return;
  const operator=w.pawns.find(p=>p.id===order.operatorId);
  if(!operator)return;
  operator.path=[];
  if(operator.state==='working'||operator.state==='moving')operator.state='idle';
}
export function retireRocketOperator415(w:World,s:Structure):void {
  const order=s.rocketSwarm414?.order;
  if(order?.operatorId!==undefined){endRocketOperator415(w,order);delete s.rocketSwarm414!.order;}
}

export function processRocketOperator415(w:World,p:Pawn,s:Structure,context:NeedContext):boolean {
  const swarm=s.rocketSwarm414,order=swarm?.order;
  if(!order||order.operatorId!==p.id||structureById(w,s.id)!==s)return false;
  if(!operatorAvailable(p)||!operational(s)||s.fuel!.ticks<facts.capacity){
    endRocketOperator415(w,order);delete swarm!.order;return false;
  }
  if(p.draft)p.draft.lastActiveTick=w.tick;
  if(order.approach415){
    if(p.x!==order.approach415.x||p.z!==order.approach415.z){context.move(order.approach415,true);return true;}
    delete order.approach415;p.path=[];order.nextCore=effectiveCore297(w)+facts.activation;
  }
  p.state='working';
  return true;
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
    endRocketOperator415(w,swarm.order);
    delete swarm.order;return {ok:true};
  }
  if(!operational(s)||s.fuel!.ticks<facts.capacity)return fail('Il faut du courant et douze roquettes pour tirer.');
  if(swarm.order)return fail('La tourelle a déjà un ordre.');
  if(!c.target||!inMap(w,c.target)||!inRange(s,c.target))return fail('Choisissez une case à 29,9 cases ou moins.');
  const core=effectiveCore297(w);
  if(core<(swarm.cooldownUntilCore??0))return fail('La tourelle refroidit.');
  if(w.schemaVersion>=415){
    if(c.pawnId!==undefined&&!Number.isSafeInteger(c.pawnId))return fail('Colon invalide.');
    const reserved=rocketOperators415(w),blocked=blockedCells(w);
    const distance=(p:Pawn)=>(p.x-s.x)**2+(p.z-s.z)**2;
    const candidates=w.pawns.filter(p=>(c.pawnId===undefined||c.pawnId===p.id)&&operatorAvailable(p)&&!reserved?.has(p.id))
      .sort((a,b)=>distance(a)-distance(b)||a.id-b.id);
    for(const operator of candidates){
      const path=routeToOperatorContact(w,operator,s,blocked);
      if(!path)continue;
      const drops=planPawnDrops(w,new Set([operator.id]));
      if(!drops||!releaseWork(w,operator,drops))continue;
      clearQueuedOrders(w,operator);cancelShooting(operator);cancelMelee(operator);
      if(operator.draft){operator.draft.target=null;operator.draft.queue=[];operator.draft.lastActiveTick=w.tick;}
      const goal=path.at(-1),approach=goal?{...goal}:(operator.motion?.end??0)>w.tick?{x:operator.x,z:operator.z}:undefined;
      swarm.order={target:{x:c.target.x,z:c.target.z},nextCore:approach?0:core+facts.activation,fired:0,
        targets:disperse(s,c.target,healthRandom(w)*2*Math.PI),operatorId:operator.id,...approach?{approach415:approach}:{}};
      operator.path=path;operator.state=approach?'moving':'working';
      return {ok:true};
    }
    return fail('Aucun colon disponible ne peut atteindre cette tourelle.');
  }
  if(c.pawnId!==undefined)return fail('Ce choix demande une sauvegarde plus récente.');
  const operator=w.pawns.find(p=>canOperate(w,p,s));
  if(!operator)return fail('Placez un colon au contact pour amorcer la tourelle.');
  swarm.order={target:{x:c.target.x,z:c.target.z},nextCore:core+facts.activation,fired:0,
    targets:disperse(s,c.target,healthRandom(w)*2*Math.PI),operatorId:operator.id};
  return {ok:true};
}

export function advanceRocketSwarm414(w:World,s:Structure,core:number):boolean {
  const swarm=s.rocketSwarm414,order=swarm?.order;
  if(!swarm||!order)return false;
  if(order.approach415)return false;
  if(core<order.nextCore)return false;
  if(!operational(s)||s.fuel!.ticks<facts.fuelPerShot||!Number.isSafeInteger(w.nextId+2)
    ||(w.projectiles?.length??0)>=w.width*w.height||(w.bombWaves?.length??0)>=w.width*w.height){
    endRocketOperator415(w,order);delete swarm.order;return true;
  }
  if(order.operatorId!==undefined){
    if(!w.pawns.some(p=>p.id===order.operatorId&&canOperate(w,p,s))){endRocketOperator415(w,order);delete swarm.order;return true;}
    endRocketOperator415(w,order);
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
  const approach=order?.approach415;
  return !!order&&typeof order==='object'&&Object.keys(order).length===(arming?5:4)+(approach?1:0)&&!!order.target
    &&Object.keys(order.target).length===2&&inMap(w,order.target)&&inRange(s,order.target)
    &&Number.isInteger(order.fired)&&order.fired>=0&&order.fired<facts.shots
    &&(!arming||order.fired===0&&w.pawns.some(p=>p.id===order.operatorId))
    &&(version<415||!arming||!w.structures.some(other=>other!==s&&other?.kind==='rocket-swarm-turret'&&other.rocketSwarm414?.order?.operatorId===order.operatorId))
    &&(s.fuel?.ticks??0)>=(facts.shots-order.fired)*facts.fuelPerShot
    &&(approach?version>=415&&arming&&Object.keys(approach).length===2&&inMap(w,approach)&&contact(s,approach)&&order.nextCore===0:
      Number.isSafeInteger(order.nextCore)&&order.nextCore>now&&order.nextCore<=now+(arming?facts.activation:facts.interval))
    &&Array.isArray(order.targets)&&order.targets.length===facts.shots
    &&order.targets.every(t=>!!t&&Object.keys(t).length===2&&Number.isInteger(t.x)&&Number.isInteger(t.z)
      &&Math.hypot(t.x-order.target.x,t.z-order.target.z)<=facts.spread+1);
}
