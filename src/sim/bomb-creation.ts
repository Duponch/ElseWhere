import {spawnAntigrainCrater439} from './crater-439.ts';
import {ROCKET_SWARM_414} from './rocket-swarm-content-414.ts';
import { IED_TRAPS_357,isIedSchema357,isIedTrapKind357 } from './ied-traps-357.ts';
import {IED_SPECIAL_412,isIedSpecial412} from './ied-special-412.ts';
import { BOMB_WICK_CORE,type MiniTurretBombWave } from './bomb-state.ts';
import { captureBombCells } from './bomb-cells.ts';
import { reconcileTemperature } from './temperature.ts';
import type { BombInstigatorKey } from './mini-turret-state.ts';
import type { Structure,World } from './types.ts';
import { miniTurretExplosive } from './bomb-eligibility.ts';
import { addBombDangerSource,removeBombDangerSource } from './bomb-danger-sources.ts';
import { FUEL_NODE_RADIUS_630,FUEL_NODE_HEAT_PER_CELL_630 } from './ancient-decor-data-628.ts';
const ANCIENT_FUEL_NODE_KIND_630='ancient-fuel-node';
export { miniTurretExplosive } from './bomb-eligibility.ts';

export function startTurretWick(w:World,s:Structure,core:number,instigatorKey?:BombInstigatorKey):void {
  if(w.schemaVersion<193||s.kind!=='mini-turret'&&s.kind!=='autocannon-turret'&&s.kind!=='uranium-slug-turret'||!s.turret||s.turret.wick||!miniTurretExplosive(s.id)||!w.structures.includes(s))return;
  if(!Number.isSafeInteger(core+BOMB_WICK_CORE))throw new RangeError('Bomb wick clock exhausted');
  s.turret.wick={startedAtCore:core,endCore:core+BOMB_WICK_CORE,...instigatorKey?{instigatorKey}:{}};
  addBombDangerSource(w,s);
}
/** ID was reserved with the source destruction and its salvage before mutation.
 * Source has already left the map. No new loss, fuel or RNG is fabricated here. */
export function registerBombWave(w:World,source:Structure,id:number,core:number,instigatorKey?:BombInstigatorKey):MiniTurretBombWave {
  if(w.structures.includes(source))throw new Error('Bomb source must be retired before capture');
  removeBombDangerSource(w,source);
  const special=w.schemaVersion>=412&&isIedSpecial412(source.kind)?source.kind:undefined;
  const center={x:source.x,z:source.z},heavy=source.kind==='autocannon-turret'||source.kind==='uranium-slug-turret';
  const rocketTurret=source.kind==='rocket-swarm-turret';
  // Schema 630: the ancient fuel node, Flame over radius 6.9.
  const fuelNode=w.schemaVersion>=630&&source.kind===ANCIENT_FUEL_NODE_KIND_630;
  const cells=captureBombCells(w,center,fuelNode?FUEL_NODE_RADIUS_630:rocketTurret?ROCKET_SWARM_414.turretRadius:special?IED_SPECIAL_412[special].radius:heavy?5.9:undefined,rocketTurret||!!special||fuelNode);
  // Schema 357: TrapIED_* CompExplosive, Bomb or Flame; Flame pushes 15 heat per cell.
  const ied=isIedSchema357(w.schemaVersion)&&isIedTrapKind357(source.kind)?IED_TRAPS_357[source.kind].damage:undefined;
  const wave:MiniTurretBombWave={id,sourceId:source.id,...instigatorKey?{instigatorKey}:{},center,startedAtCore:core,advancedAtCore:core,cells,nextCell:0,damagedThingKeys:[],...rocketTurret?{rocketTurret414:true as const}:{},...fuelNode?{fuelNode630:true as const}:{},...heavy?{autocannon406:true as const}:{},
   ...special?{ied357:{damage:IED_SPECIAL_412[special].damage,special412:special}}:ied==='bomb'||ied==='flame'?{ied357:{damage:ied}}:{}};
  (w.bombWaves??=[]).push(wave);w.bombWaves.sort((a,b)=>a.id-b.id);
  for(const p of w.pawns)if(p.bombRefuge?.sourceId===source.id)p.bombRefuge.endCore=Math.min(p.bombRefuge.endCore,core);
  if(!special||special==='ied-antigrain'){
   const layout=reconcileTemperature(w),region=w.thermal?.regions[layout.indices[center.z*w.width+center.x]!];
   if(region)region.temperature=Math.min(1000,region.temperature+(fuelNode?FUEL_NODE_HEAT_PER_CELL_630:ied==='flame'?15:5)*cells.length/region.cells.length);
  }
  if(special==='ied-antigrain')spawnAntigrainCrater439(w,center);
  return wave;
}
