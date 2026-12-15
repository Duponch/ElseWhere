/** Schema 630: the ancient fuel node (AncientFuelNode, Buildings_Ancient_Active.xml).
 *
 * Original code from the Core 1.6.4871 Def: a 1x1 BuildingBase of 50 hit points
 * (fill 0.30, Flammability 1.5, WorkToBuild 3000, PassThroughOnly, path cost 50)
 * with a CompExplosive: Flame over radius 6.9, wick of 480 ticks, explodeOnKilled,
 * startWickHitPointsPercent 0.99 (RoundToInt(0.99 x 50) = 50, so the first hit of
 * external violence that leaves it standing lights the wick) and a chemfuel puddle
 * on a quarter of the cells before the blast.
 *
 * Elsewhere reuses its explosive buildings: the wick is the same persisted
 * {startedAtCore,endCore,instigatorKey} record as a turret or a casket, the same
 * ordered wick pass detonates it (advanceBombWick), and the blast is a persisted
 * Flame wave (bomb-state.ts, variant fuelNode630). */
import {isCorePhysicalSchema297} from './physical-schema-297.ts';
import {effectiveCore297,validationCore297} from './core-phase-297.ts';
import {addBombDangerSource} from './bomb-danger-sources.ts';
import {FUEL_NODE_WICK_CORE_630} from './ancient-decor-data-628.ts';
import type {BombInstigatorKey,TurretWick} from './mini-turret-state.ts';
import type {Structure,World} from './types.ts';

export const ANCIENT_FUEL_NODE_KIND_630='ancient-fuel-node' as const;
export {FUEL_NODE_WICK_CORE_630,FUEL_NODE_RADIUS_630,FUEL_NODE_HEAT_PER_CELL_630,FUEL_NODE_PUDDLE_CHANCE_630} from './ancient-decor-data-628.ts';
export interface FuelNodeWick630 extends TurretWick {}
export const isFuelNode630=(s:unknown):s is Structure&{kind:typeof ANCIENT_FUEL_NODE_KIND_630}=>!!s&&typeof s==='object'&&Object.getOwnPropertyDescriptor(s,'kind')?.value===ANCIENT_FUEL_NODE_KIND_630;

const integer=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
const instigator=(v:unknown):v is BombInstigatorKey=>typeof v==='string'&&/^(pawn|animal|mech|structure):[1-9]\d*$/.test(v)&&integer(Number(v.slice(v.indexOf(':')+1)),1);

/** The world clock the wick runs on: the physical Core clock from 297, the tick clock before. */
export const fuelNodeClock630=(w:Pick<World,'tick'|'schemaVersion'|'phaseCore297'>):number=>isCorePhysicalSchema297(Number(w.schemaVersion))?effectiveCore297(w):w.tick*10;

/** Core CompExplosive.StartWick: nothing happens when the wick already burns. The
 * building must be standing on the map; the danger index learns of it at once. */
export function startFuelNodeWick630(w:World,s:Structure,core:number,instigatorKey?:BombInstigatorKey):boolean {
  if(w.schemaVersion<630||s.kind!==ANCIENT_FUEL_NODE_KIND_630||s.fuelWick630||!w.structures.includes(s))return false;
  if(!Number.isSafeInteger(core+FUEL_NODE_WICK_CORE_630))throw new RangeError('Fuel node wick clock exhausted');
  s.fuelWick630={startedAtCore:core,endCore:core+FUEL_NODE_WICK_CORE_630,...instigatorKey?{instigatorKey}:{}};
  addBombDangerSource(w,s);return true;
}

/** Strict persisted wick: exactly Core's 480 ticks, started no later than now and still burning.
 * It exists only on a node that has been hit (the first hit that lights the wick is non-fatal). */
export function validFuelNodeWick630(raw:unknown,version:number,core:number,owner:{damage?:number}):boolean {
  if(version<630||!raw||typeof raw!=='object'||Array.isArray(raw)||Object.getPrototypeOf(raw)!==Object.prototype)return false;
  const keys=Reflect.ownKeys(raw);
  if(keys.some(k=>typeof k!=='string'||!['startedAtCore','endCore','instigatorKey'].includes(k))||keys.some(k=>{const d=Object.getOwnPropertyDescriptor(raw,k as string)!;return !('value'in d)||!d.enumerable;}))return false;
  const w=raw as Record<string,unknown>;
  if(!integer(w.startedAtCore)||w.endCore!==(w.startedAtCore as number)+FUEL_NODE_WICK_CORE_630||(w.startedAtCore as number)>core||(w.endCore as number)<=core)return false;
  if(Object.hasOwn(w,'instigatorKey')&&!instigator(w.instigatorKey))return false;
  return integer(owner.damage,1);
}
/** Validation clock for a save: the physical clock when the schema has one. */
export const fuelNodeValidationCore630=(version:number,tick:number,coreNow297?:number):number=>isCorePhysicalSchema297(version)?validationCore297(version,tick,coreNow297):tick*10;

/** The one generated shape of a node: neutral, no material, no wick. */
export function createAncientFuelNode630(id:number,x:number,z:number):Structure {
  if(!Number.isSafeInteger(id)||id<1||!Number.isSafeInteger(x)||!Number.isSafeInteger(z)||x<0||z<0)throw Error('Invalid ancient fuel node');
  return {id,kind:ANCIENT_FUEL_NODE_KIND_630,x,z,orientation:0,footprint:'standard',factionId:null};
}
