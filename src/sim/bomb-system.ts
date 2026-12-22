import {battleThing653,loggedDamage653,noteBlast653,noteStun653} from './battle-log-653.ts';
import {spawnAntigrainCrater439} from './crater-439.ts';
import {THUMP_EXPLOSION_612} from './mechanoid-ranged-profile.ts';
import {ROCKET_SWARM_414} from './rocket-swarm-content-414.ts';
import {MORTAR_SHELLS_404} from './mortar-shells-404.ts';
import {applyFirefoamActor290,firefoamExposedActor290} from './firefoam-actor-290.ts';
import {addFilth,filthWalkable} from './filth.ts';
import {fuelNodePuddleDraw630,FUEL_NODE_PUDDLE_CHANCE_630} from './ancient-decor-data-628.ts';
import type {LivingTargetKey} from './combat-target.ts';
import {receiveShieldHit396} from './shield-belt-396.ts';
import { isIedTrapKind357 } from './ied-traps-357.ts';
import {IED_SPECIAL_412} from './ied-special-412.ts';
import {isCorePhysicalSchema297} from './physical-schema-297.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {notifySiteAmbushExplosion263} from './world-site-ambush-state-263.ts';
import {landedStartingPods256,damageStartingPod256} from './starting-pod-damage-256.ts';
import {destroyBridge} from './bridge.ts';
import {actualBombWick256} from './ancient-casket-explosive-state-256.ts';
import {SHIP_CHUNK_EXPLOSION_DAMAGE} from './ship-chunk-drop-state.ts';
import { BOMB_AMOUNT,BOMB_RADIUS,bombCellCore,bombDetonationCore,bombWaveRadius,validBombWaveShape,type MiniTurretBombWave } from './bomb-state.ts';
import { ORDNANCE_402,isOrdnance402 } from './ordnance-402.ts';
import { healthRandom } from './health.ts';
import { saturateBlindSmoke402 } from './blind-smoke-402.ts';
import { SHOT_LAYER,structureShotLayer } from './combat-content.ts';
import { STRUCTURE_DEFINITIONS } from './definitions.ts';
import { isRoomDoor } from './door-rules.ts';
import { damageStructure,damageResource,damagePile,type StructureDamageCause } from './thing-damage.ts';
import { structureMaxHp,resourceMaxHp,pileMaxHp } from './thing-damage-rules.ts';
import { damagePawnWithBomb,damageAnimalWithBomb,damageMechanoidWithBomb } from './bomb-medical.ts';
import { destroyFireFromBomb,applyFlameWaveCell,startFire,extinguishFire } from './fire.ts';
import { captureBombCells } from './bomb-cells.ts';
import { reconcileTemperature } from './temperature.ts';
import { firePosition } from './fire-rules.ts';
import { projectileThingsAt } from './projectile-world.ts';
import type { BombInstigatorKey } from './mini-turret-state.ts';
import type { Structure,World } from './types.ts';
import type { WorldProjectile } from './projectile-state.ts';
import { projectileProfile } from './ranged-statistics.ts';
import { applyEmpEffect } from './emp-effects.ts';
import { structureById } from './structure-navigation.ts';
import {strikeMineable} from './mining.ts';

/** Arrival owns the centre; the normal event queue advances this new wave on
 * the next Core substep. No thermal, flame or physical damage is emitted. */
export function startEmpExplosion(w:World,p:WorldProjectile,core:number):boolean {
  if(w.schemaVersion<208||p.weaponItem!=='emp-launcher'||!w.projectiles?.includes(p)||p.arrival?.kind!=='impact'
    ||p.advancedAtCore!==core||!Number.isSafeInteger(core)||(isCorePhysicalSchema297(Number(w.schemaVersion))?core!==effectiveCore297(w):core<Math.max(0,(w.tick-1)*10)||core>w.tick*10)
    ||!Number.isSafeInteger(w.nextId+1)||(w.bombWaves?.length??0)>=w.width*w.height
    ||w.bombWaves?.some(wave=>wave.emp&&wave.sourceId===p.id))return false;
  const center={x:Math.floor(p.arrival.point.x),z:Math.floor(p.arrival.point.z)};
  if(center.x<0||center.z<0||center.x>=w.width||center.z>=w.height)return false;
  const wave:MiniTurretBombWave={id:w.nextId,sourceId:p.id,instigatorKey:p.flight.launcherKey as BombInstigatorKey,center,
    startedAtCore:core,advancedAtCore:core,cells:captureBombCells(w,center,1.1,true),nextCell:0,damagedThingKeys:[],emp:{quality:p.quality}};
  if(!validBombWaveShape(wave,w.schemaVersion))return false;
  w.nextId++;(w.bombWaves??=[]).push(wave);return true;
}

export function startMortarExplosion404(w:World,p:WorldProjectile,core:number):void {
  const shell=p.mortarShell404,arrival=p.arrival;
  if((!p.rocketSwarm414&&!shell)||arrival?.kind!=='impact'||p.advancedAtCore!==core||!Number.isSafeInteger(w.nextId+1))throw new RangeError('Invalid mortar impact');
  const center={x:Math.floor(arrival.point.x),z:Math.floor(arrival.point.z)};
  const wave:MiniTurretBombWave={id:w.nextId++,sourceId:p.id,instigatorKey:p.flight.launcherKey as BombInstigatorKey,center,
    startedAtCore:core,advancedAtCore:core,cells:captureBombCells(w,center,p.rocketSwarm414?ROCKET_SWARM_414.radius:MORTAR_SHELLS_404[shell!].radius,true),
    nextCell:0,damagedThingKeys:[],...p.rocketSwarm414?{rocketSwarm414:true}:{mortarShell404:shell!}};
  (w.bombWaves??=[]).push(wave);
  if(shell==='shell-antigrain')spawnAntigrainCrater439(w,center);
}
export function startOrbitalBombWave421(w:World,sourceId:number,instigatorKey:BombInstigatorKey,center:{x:number;z:number},radius:number,core:number):boolean {
  if(!Number.isSafeInteger(w.nextId+1)||(w.bombWaves?.length??0)>=w.width*w.height)return false;
  const cells=captureBombCells(w,center,radius,true);
  (w.bombWaves??=[]).push({id:w.nextId++,sourceId,instigatorKey,center,orbitalRadius421:radius,
    startedAtCore:core,advancedAtCore:core,cells,nextCell:0,damagedThingKeys:[]});
  const layout=reconcileTemperature(w),region=w.thermal?.regions[layout.indices[center.z*w.width+center.x]!];
  if(region)region.temperature=Math.min(1000,region.temperature+5*cells.length/region.cells.length);
  return true;
}
/** Schema 655, ScenPart_OnPawnDeathExplode: GenExplosion.DoExplosion with no
 * instigator on the cell of the corpse, with the damage of its DamageDef. */
export function startScenarioDeathExplosion655(w:World,sourceId:number,center:{x:number;z:number},blast:{damage:'bomb'|'flame';radius:number},core:number):boolean {
  if(!Number.isSafeInteger(w.nextId+1)||(w.bombWaves?.length??0)>=w.width*w.height)return false;
  const cells=captureBombCells(w,center,blast.radius,true);if(!cells.length)return false;
  (w.bombWaves??=[]).push({id:w.nextId++,sourceId,center:{x:center.x,z:center.z},scenarioDeath655:{...blast},startedAtCore:core,advancedAtCore:core,cells,nextCell:0,damagedThingKeys:[]});
  const layout=reconcileTemperature(w),region=w.thermal?.regions[layout.indices[center.z*w.width+center.x]!];
  if(region)region.temperature=Math.min(1000,region.temperature+(blast.damage==='flame'?15:5)*cells.length/region.cells.length);
  return true;
}
export function startInfernoExplosion428(w:World,p:WorldProjectile,core:number):void {
 if(w.schemaVersion<428||p.weaponItem!=='inferno-gun'||!w.projectiles?.includes(p)||p.arrival?.kind!=='impact'||p.advancedAtCore!==core||!Number.isSafeInteger(w.nextId+1)||(w.bombWaves?.length??0)>=w.width*w.height)throw Error('Invalid intrinsic inferno impact');
 const center={x:Math.floor(p.arrival.point.x),z:Math.floor(p.arrival.point.z)};
 const wave:MiniTurretBombWave={id:w.nextId,sourceId:p.id,instigatorKey:p.flight.launcherKey as BombInstigatorKey,center,startedAtCore:core,advancedAtCore:core,cells:captureBombCells(w,center,2.4,true),nextCell:0,damagedThingKeys:[],inferno428:true};
 if(!validBombWaveShape(wave,w.schemaVersion))throw Error('Invalid inferno wave');
 w.nextId++;(w.bombWaves??=[]).push(wave);
}
/** Schema 612 Core Projectile_Explosive of Bullet_ThumpCannon: Thump 9 over
 * radius 1.9 at the impact cell, instigated by the termite. */
export function startThumpExplosion612(w:World,p:WorldProjectile,core:number):void {
 if(w.schemaVersion<612||p.weaponItem!=='thump-cannon'||!w.projectiles?.includes(p)||p.arrival?.kind!=='impact'||p.advancedAtCore!==core||!Number.isSafeInteger(w.nextId+1)||(w.bombWaves?.length??0)>=w.width*w.height)throw Error('Invalid thump impact');
 const center={x:Math.floor(p.arrival.point.x),z:Math.floor(p.arrival.point.z)};
 const wave:MiniTurretBombWave={id:w.nextId,sourceId:p.id,instigatorKey:p.flight.launcherKey as BombInstigatorKey,center,startedAtCore:core,advancedAtCore:core,cells:captureBombCells(w,center,THUMP_EXPLOSION_612.radius,true),nextCell:0,damagedThingKeys:[],thump612:true};
 if(!validBombWaveShape(wave,w.schemaVersion))throw Error('Invalid thump wave');
 w.nextId++;(w.bombWaves??=[]).push(wave);
}
/** Core DamageDef building factors: Thump 15 impassable / 7.5 passable. */
export const thumpBuildingFactor612=(s:Structure)=>isRoomDoor(s.kind)||STRUCTURE_DEFINITIONS[s.kind].blocksMovement?THUMP_EXPLOSION_612.buildingImpassable:THUMP_EXPLOSION_612.buildingPassable;
export function startOrdnanceExplosion402(w:World,p:WorldProjectile,core:number):void {
  if(w.schemaVersion<402||!isOrdnance402(p.weaponItem)||p.arrival?.kind!=='impact'||p.advancedAtCore!==core)
    throw new RangeError('Invalid ordnance impact');
  const weapon=p.weaponItem,facts=ORDNANCE_402[weapon],center={x:Math.floor(p.arrival.point.x),z:Math.floor(p.arrival.point.z)};
  const count=weapon==='doomsday-rocket-launcher'?4:1;
  if(!Number.isSafeInteger(w.nextId+count)||(w.bombWaves?.length??0)+count>w.width*w.height)
    throw new RangeError('Ordnance wave capacity exceeded');
  const create=(at:typeof center,fireBurst?:1|2|3):MiniTurretBombWave=>({
    id:w.nextId+(fireBurst??0),sourceId:p.id,instigatorKey:p.flight.launcherKey as BombInstigatorKey,
    center:at,startedAtCore:core,advancedAtCore:core,
    cells:facts.fuse?[at.z*w.width+at.x]:captureBombCells(w,at,fireBurst?3.9:facts.radius,true),
    nextCell:0,damagedThingKeys:[],ordnance402:{weapon,quality:p.quality,...fireBurst?{fireBurst}:{}},
  });
  const waves=[create(center)],random={rng:w.rng};
  if(count===4){
    const minX=Math.max(0,center.x-5),minZ=Math.max(0,center.z-5);
    const width=Math.min(w.width,center.x+6)-minX,height=Math.min(w.height,center.z+6)-minZ;
    for(const burst of [1,2,3] as const){
      const cell=Math.floor(healthRandom(random)*width*height);
      waves.push(create({x:minX+cell%width,z:minZ+Math.floor(cell/width)},burst));
    }
  }
  if(waves.some(wave=>!validBombWaveShape(wave,w.schemaVersion)))throw new RangeError('Invalid ordnance wave');
  w.rng=random.rng;
  w.nextId+=count;
  (w.bombWaves??=[]).push(...waves);
}

/** Prepare both geometries and the thermal result before reserving any ID.
 * The caller commits its battery drain/report only after this returns true.
 * Emission owns no fire/combat draw; seed records the incident's private draw. */
export function startShortCircuitDischarge(w:World,conduit:Structure,flameRadius:number,bombRadius:number|undefined,seed:number):boolean {
  const count=bombRadius===undefined?1:2,core=isCorePhysicalSchema297(Number(w.schemaVersion))?effectiveCore297(w):w.tick*10;
  if(w.schemaVersion<201||conduit.kind!=='power-conduit'||!w.structures.includes(conduit)
    ||!Number.isSafeInteger(conduit.id)||conduit.id<1||conduit.id>=w.nextId
    ||!Number.isSafeInteger(conduit.x)||!Number.isSafeInteger(conduit.z)||conduit.x<0||conduit.z<0||conduit.x>=w.width||conduit.z>=w.height
    ||!Number.isFinite(flameRadius)||flameRadius<1.5||flameRadius>14.9
    ||(flameRadius>3.5?bombRadius!==flameRadius*.3:bombRadius!==undefined)
    ||!Number.isSafeInteger(seed)||seed<1||seed>0xffffffff||!Number.isSafeInteger(w.nextId+count)
    ||!Number.isSafeInteger(core)||core<0||!Number.isSafeInteger(core+22)
    ||(w.bombWaves?.length??0)+count>w.width*w.height)return false;
  const center={x:conduit.x,z:conduit.z};
  const prepare=(damage:'flame'|'bomb',radius:number,id:number):MiniTurretBombWave=>({id,sourceId:conduit.id,center:{...center},
    startedAtCore:core,advancedAtCore:core,cells:captureBombCells(w,center,radius,true),nextCell:0,damagedThingKeys:[],shortCircuit:{damage,radius,seed}});
  const waves=[prepare('flame',flameRadius,w.nextId)];
  if(bombRadius!==undefined)waves.push(prepare('bomb',bombRadius,w.nextId+1));
  if(waves.some(wave=>!validBombWaveShape(wave,w.schemaVersion)))return false;
  const draft={...w,...w.thermal?{thermal:structuredClone(w.thermal)}:{}},layout=reconcileTemperature(draft);
  const region=draft.thermal?.regions[layout.indices[center.z*w.width+center.x]!];
  if(region)for(const wave of waves){region.temperature=Math.min(1000,region.temperature+(wave.shortCircuit!.damage==='flame'?15:5)*wave.cells.length/region.cells.length);if(!Number.isFinite(region.temperature))return false;}
  w.nextId+=count;w.bombWaves=[...(w.bombWaves??[]),...waves].sort((a,b)=>a.id-b.id);
  if(draft.thermal)w.thermal=draft.thermal;else delete w.thermal;
  return true;
}

export function applyStructureExternalDamage(w:World,s:Structure,rawAmount:number,appliedAmount:number,cause:StructureDamageCause,rng=w.rng,core=isCorePhysicalSchema297(Number(w.schemaVersion))?effectiveCore297(w):w.tick*10,instigatorKey?:BombInstigatorKey):boolean {
  if(!Number.isFinite(rawAmount)||rawAmount<0||!Number.isSafeInteger(core)||(isCorePhysicalSchema297(Number(w.schemaVersion))?core!==effectiveCore297(w):core<Math.max(0,(w.tick-1)*10)||core>w.tick*10))return false;
  return damageStructure(w,s,appliedAmount,cause,rng,{core,rawAmount,...instigatorKey?{instigatorKey}:{}});
}
/** Called in the source's global-ID owner slot. No recursive wave draining. */
export function advanceBombWick(w:World,s:Structure,core:number):boolean {
  const wick=actualBombWick256(s)??(isIedTrapKind357(s.kind)?s.iedWick357:undefined);if(!wick||!w.structures.includes(s)||wick.endCore>core)return false;
  if(!damageStructure(w,s,structureMaxHp(s)-(s.damage??0),'bomb',w.rng,{core,rawAmount:0,detonate:true,...wick.instigatorKey?{instigatorKey:wick.instigatorKey}:{}}))throw new RangeError('Cannot commit Bomb detonation');
  return true;
}
export function advanceBombWicks(w:World,core:number):boolean {
  let changed=false;for(const s of [...w.structures].sort((a,b)=>a.id-b.id))if(advanceBombWick(w,s,core))changed=true;return changed;
}
const idOf=(key:string)=>Number(key.slice(key.indexOf(':')+1));
function layer(w:World,key:string,shortCircuit=false):number {
  if(key.startsWith('pawn:')||key.startsWith('animal:')||key.startsWith('mech:'))return SHOT_LAYER.pawn;
  if(key.startsWith('pile:')||key.startsWith('packed:')||key.startsWith('starting-pod:'))return SHOT_LAYER.item;
  // The id is parsed once, not once per element searched (an explosion asks for every Thing of every cell).
  if(key.startsWith('structure:')){const s=structureById(w,idOf(key));return shortCircuit&&s?.kind==='power-conduit'?5:s?structureShotLayer(s.kind):SHOT_LAYER.building;}
  if(key.startsWith('resource:')){const id=idOf(key);return w.resources.find(r=>r.id===id)?.kind==='tree'?SHOT_LAYER.building:SHOT_LAYER.lowPlant;}
  return SHOT_LAYER.building;
}
/** Definition passability stays impassable even while an ordinary door is open. */
export const bombBuildingFactor=(s:Structure)=>isRoomDoor(s.kind)||STRUCTURE_DEFINITIONS[s.kind].blocksMovement?4:2;
/** A wave borrows the common scene until the next mutation. Every cell captures
 * its Things before damage; new salvage is not a second target in that cell. */
export function advanceBombWave(w:World,wave:MiniTurretBombWave,core:number,afterImpact?:()=>void):boolean {
  if(wave.nextCell===wave.cells.length||wave.advancedAtCore>=core)return false;
  if(wave.advancedAtCore!==core-1)throw new Error('Stale Bomb wave clock');
  const ordnance=wave.ordnance402;
  const facts=ordnance&&ORDNANCE_402[ordnance.weapon];
  const detonation=bombDetonationCore(wave);
  if(facts?.fuse){
    if(core<detonation){wave.advancedAtCore=core;return false;}
    if(core===detonation)wave.cells=captureBombCells(w,wave.center,bombWaveRadius(wave),true);
  }
  const mortar=wave.mortarShell404&&MORTAR_SHELLS_404[wave.mortarShell404];
  const special=wave.ied357&&'special412'in wave.ied357?IED_SPECIAL_412[wave.ied357.special412]:undefined;
  const antigrain=wave.mortarShell404==='shell-antigrain'||special?.shell==='shell-antigrain';
  const damage=wave.crashedShip462||wave.inferno428||wave.scenarioDeath655?.damage==='flame'?'flame':ordnance?.fireBurst?'flame':facts?.damage??mortar?.damage??special?.damage;
  const profile=ordnance&&projectileProfile(ordnance.weapon,ordnance.quality);
  const thump=!!wave.thump612,soft=thump?'crush' as const:'shredded' as const,penetration=thump?0:profile?.armorPenetration;
  const baseAmount=wave.shipChunkDrop?SHIP_CHUNK_EXPLOSION_DAMAGE:thump?THUMP_EXPLOSION_612.damage:wave.crashedShip462||wave.inferno428?10:wave.rocketSwarm414?ROCKET_SWARM_414.damage:profile?.damage??mortar?.amount??special?.amount??BOMB_AMOUNT;
  // Each cell reads its own Things from the World after the previous cells' damage.
  const affected=new Set(wave.damagedThingKeys);let changed=false;
  // Schema 653, DamageWorker.ExplosionDamageThing: one BattleLogEntry_ExplosionImpact for each person hit.
  const author653=battleThing653(w,wave.instigatorKey),weapon653=ordnance?.weapon??(wave.emp?'emp-launcher':wave.inferno428?'inferno-gun':thump?'thump-cannon':wave.mortarShell404??(wave.rocketSwarm414?'rocket-swarm-turret-gun':special?.shell));
  const log653={k:'blast' as const,...author653?{a:author653}:{},...weapon653?{w:weapon653}:{}};
  const invalidate=()=>{changed=true;afterImpact?.();};
  while(wave.nextCell<wave.cells.length&&bombCellCore(w,wave,wave.cells[wave.nextCell]!)<=core){
    const index=wave.cells[wave.nextCell]!,cell={x:index%w.width,z:Math.floor(index/w.width)};
    const amount=antigrain?Math.round(baseAmount*(1-.8*Math.sqrt(Math.hypot(cell.x-wave.center.x,cell.z-wave.center.z)/14.9))):baseAmount;
    if(damage==='smoke'){
      for(const t of projectileThingsAt(w,cell))if(/^(?:pawn|animal|mech):/.test(t.key))noteBlast653(w,t.key,'smoke',wave.instigatorKey,weapon653);
      if(!projectileThingsAt(w,cell).some(target=>target.fill>=1)&&saturateBlindSmoke402(w,index))changed=true;
      wave.nextCell++;continue;
    }
    const snapshot=projectileThingsAt(w,cell);
    notifySiteAmbushExplosion263(w,cell,core);
    const altitude=(key:string)=>layer(w,key,!!wave.shortCircuit||!!wave.animalDeath||!!wave.casketExplosion);
    const full=snapshot.reduce((max,t)=>t.fill>.99?Math.max(max,altitude(t.key)):max,-Infinity);
    if(damage==='foam'){
      const exposed=new Set<LivingTargetKey>();
      for(const target of snapshot){
        const key=target.key as LivingTargetKey;
        if(altitude(key)>=full&&/^(pawn|animal|mech):/.test(key)&&firefoamExposedActor290(w,key)){
          exposed.add(key);
          if(!affected.has(key)&&applyFirefoamActor290(w,key)){affected.add(key);changed=true;}
        }
      }
      for(const fire of [...w.fires?.items??[]]){
        const onCell=fire.attachedPawnId!==undefined?exposed.has(`pawn:${fire.attachedPawnId}`):fire.attachedAnimalId!==undefined?
          exposed.has(`animal:${fire.attachedAnimalId}`):fire.x===cell.x&&fire.z===cell.z;
        if(onCell&&extinguishFire(w,fire.id,999999))changed=true;
      }
      if(full===-Infinity&&addFilth(w,cell,'firefoam',3))changed=true;
      wave.nextCell++;continue;
    }
    if(wave.emp||damage==='emp'){
      const empAmount=wave.emp?projectileProfile('emp-launcher',wave.emp.quality)!.damage:amount;
      for(const t of snapshot){
        if(affected.has(t.key)||altitude(t.key)<full)continue;
        const id=idOf(t.key);
        if(w.schemaVersion>=396&&t.key.startsWith('pawn:')){
          const pawn=w.pawns.find(p=>p.id===id);
          if(pawn&&receiveShieldHit396(w,pawn,empAmount,'emp',core)){affected.add(t.key);noteBlast653(w,t.key,'emp',wave.instigatorKey,weapon653);invalidate();}
          continue;
        }
        const target=t.key.startsWith('mech:')?w.mechanoids?.find(m=>m.id===id)
          :t.key.startsWith('structure:')?structureById(w,id):undefined;
        if(target&&applyEmpEffect(w,target,empAmount,core)){affected.add(t.key);if('mechKind'in target){noteBlast653(w,t.key,'emp',wave.instigatorKey,weapon653);noteStun653(w,target,wave.instigatorKey);}invalidate();}
      }
      wave.nextCell++;continue;
    }
    if(wave.shortCircuit?.damage==='flame'||wave.animalDeath||wave.casketExplosion||wave.ied357?.damage==='flame'||wave.fuelNode630||damage==='flame') {
      // Schema 630, preExplosionSpawnThingDef Filth_Fuel: a puddle on a quarter of the walkable cells, before the cell takes its damage.
      if(wave.fuelNode630&&fuelNodePuddleDraw630(wave.sourceId,wave.startedAtCore,index)<FUEL_NODE_PUDDLE_CHANCE_630&&filthWalkable(w,cell)&&addFilth(w,cell,'fuel-puddle'))invalidate();
      const ignored=new Set(wave.casketExplosion?.ignoredThingKeys??[]);
      const allowed=new Set(snapshot.filter(t=>altitude(t.key)>=full&&!ignored.has(t.key)).map(t=>t.key.startsWith('packed:')?`structure:${idOf(t.key)}`:t.key));
      if(applyFlameWaveCell(w,cell,core,affected,allowed,wave.inferno428||wave.casketExplosion||wave.ied357||wave.fuelNode630||ordnance?wave.instigatorKey:undefined,wave.inferno428||ordnance||mortar?amount:undefined,log653))invalidate();
      wave.nextCell++;continue;
    }
    const fireIds=(w.fires?.items??[]).filter(f=>{const p=firePosition(w,f);return p?.x===cell.x&&p.z===cell.z;}).map(f=>f.id);
    for(const t of snapshot){
      const key=t.key.startsWith('packed:')?`structure:${idOf(t.key)}`:t.key;
      if(affected.has(key)||altitude(t.key)<full)continue;
      const id=idOf(t.key);let attempted=false;
      if(t.key.startsWith('pawn:')){const p=w.pawns.find(p=>p.id===id);if(p&&p.state!=='dead'){loggedDamage653(w,{...log653,x:thump?'thump':'bomb',b:`pawn:${id}`},()=>damagePawnWithBomb(w,p,core,amount,wave.instigatorKey,penetration,soft));attempted=true;}}
      else if(t.key.startsWith('animal:')){const a=w.wildlife?.animals.find(a=>a.id===id);if(a&&a.state!=='dead'){loggedDamage653(w,{...log653,x:thump?'thump':'bomb',b:`animal:${id}`},()=>damageAnimalWithBomb(w,a,core,wave.center,amount,wave.instigatorKey,soft));attempted=true;}}
      else if(t.key.startsWith('mech:')){const m=w.mechanoids?.find(m=>m.id===id);if(m&&m.state!=='dead'){loggedDamage653(w,{...log653,x:thump?'thump':'bomb',b:`mech:${id}`},()=>damageMechanoidWithBomb(w,m,core,amount,penetration,m.temple?.sleepThenAssault446?wave.instigatorKey:undefined));attempted=true;}}
      else if(t.key.startsWith('structure:')||t.key.startsWith('packed:')){
        const packed=t.key.startsWith('packed:')?w.packed.find(p=>p.building.id===id&&p.owner.type==='ground'):undefined;
        const s=packed?.building??(t.key.startsWith('structure:')?structureById(w,id):undefined);
        if(s&&structureMaxHp(s)>0){if(!applyStructureExternalDamage(w,s,amount,amount*(packed?1:thump?thumpBuildingFactor612(s):bombBuildingFactor(s)),'bomb',w.rng,core,wave.instigatorKey))throw new RangeError('Cannot commit Bomb structure impact');attempted=true;}
      }else if(t.key.startsWith('starting-pod:')){
        const p=landedStartingPods256(w).find(p=>p.id===id);if(p){if(!damageStartingPod256(w,p,amount,core))throw new RangeError('Cannot commit Bomb active transporter impact');attempted=true;}
      }else if(t.key.startsWith('resource:')){
        const r=w.resources.find(r=>r.id===id);if(r&&r.kind!=='rock'&&resourceMaxHp(r)>0){if(!damageResource(w,r,amount*4,'bomb'))throw new RangeError('Cannot commit Bomb plant impact');attempted=true;}
      }else if(t.key.startsWith('pile:')){
        const p=w.piles.find(p=>p.id===id&&p.owner.type==='ground');if(p&&pileMaxHp(p,w.schemaVersion)>0){if(!damagePile(w,p,amount*(p.kind==='corpse'||p.kind==='mech-corpse'?.5:1),'bomb'))throw new RangeError('Cannot commit Bomb pile impact');attempted=true;}
      }else if(t.key.startsWith('rock:')){
        // Schema 635: natural rock takes the impassable building factor
        // (Bomb 4, Thump 15). A one-cell Mineable needs no damaged-key record.
        if(w.tiles[id]?.terrain==='rock'){strikeMineable(w,undefined,cell,undefined,undefined,Math.max(1,Math.round(amount*(thump?THUMP_EXPLOSION_612.buildingImpassable:4))));invalidate();}
        continue;
      }
      if(attempted){affected.add(key);invalidate();}
    }
    if(w.tiles[index]?.bridge&&amount>=35){if(!destroyBridge(w,cell,'bomb',amount))throw new RangeError('Cannot retire Bomb-hit bridge support');invalidate();}
    for(const id of fireIds)if(!affected.has(`fire:${id}`)&&destroyFireFromBomb(w,id)){affected.add(`fire:${id}`);invalidate();}
    if(ordnance?.weapon==='doomsday-rocket-launcher'||antigrain){
      const random={rng:w.rng},ignites=healthRandom(random)<(antigrain?.22:.4);
      w.rng=random.rng;
      if(ignites&&startFire(w,cell,.1,core))invalidate();
    }
    wave.nextCell++;
  }
  wave.advancedAtCore=core;wave.damagedThingKeys=[...affected].sort();return changed;
}
export { BOMB_RADIUS };
