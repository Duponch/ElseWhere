import {notices659} from './notices-659.ts';
import {nearRoutes659} from './near-route-659.ts';
import {equipGroundWeapon659} from './equipment.ts';
import {equippedWeapon,isRangedWeaponItem,isWeaponItem} from './equipment-rules.ts';
import {weaponMeleeTools} from './melee-statistics.ts';
import {weaponBiocodeRefusal495} from './weapon-biocoding-495.ts';
import {violentWorkRefusal} from './colonist-backgrounds.ts';
import {pawnBody} from './health-rules.ts';
import {reservedSource} from './materials.ts';
import {groundFire} from './fire-rules.ts';
import {canStep} from './pathfinding.ts';
import {startTravel} from './movement.ts';
import {shiftActorPath297} from './actor-path-source-297.ts';
import type {LightReader} from './light-environment.ts';
import type {NavigationGrid} from './work-planner.ts';
import type {Cell,MaterialPile,Pawn,World} from './types.ts';

/* JobGiver_PickUpOpportunisticWeapon (schema 659): an assailant or an escaping
 * prisoner with no weapon, or a poor one, takes a better one lying close by. */

/** ClosestThingReachable: eight cells. */
export const WEAPON_REACH_659=8;
/** The fist (8.2 damage every 2 seconds) and two more points a second. */
export const MELEE_WEAPON_DPS_659=8.2/2+2;
const EMPTY:ReadonlySet<number>=new Set();
const DAMAGELESS:ReadonlySet<string>=new Set(['emp-launcher','smoke-launcher']);
/** PawnWeaponGenerator.IsDerpWeapon: a blade of wood or stone (sharp 0.7). */
const SOFT_BLADE=/(^|-)(wood|granite|limestone|marble|sandstone|slate)(-|$)/;

function averageDps(world:World,pile:MaterialPile):number {
  let weight=0,damage=0,cooldown=0;
  for(const tool of weaponMeleeTools(world.schemaVersion,pile.item,pile.weapon!.quality)){
    const w=tool.damage*tool.damage;weight+=w;damage+=tool.damage*w;cooldown+=tool.cooldownCore/60*w;
  }
  return weight&&cooldown?damage/cooldown:0;
}
/** SlaveRebellionUtility.WeaponUsableInRebellion. */
export function usableWeapon659(world:World,pile:MaterialPile):boolean {
  if(!isWeaponItem(pile.item)||!pile.weapon||DAMAGELESS.has(pile.item))return false;
  return isRangedWeaponItem(pile.item)||!SOFT_BLADE.test(pile.item)||!weaponMeleeTools(world.schemaVersion,pile.item,pile.weapon.quality).some(t=>t.kind==='cut'||t.kind==='stab');
}
/** GetWeaponScore: none 0, weak in melee 0, melee 1, ranged 2. */
export function weaponScore659(world:World,pile:MaterialPile|undefined):number {
  if(!pile?.weapon)return 0;
  if(isRangedWeaponItem(pile.item))return 2;
  return averageDps(world,pile)<MELEE_WEAPON_DPS_659?0:1;
}

/** The weapons on the ground, listed once a tick and only if someone looks. */
const lying=new WeakMap<World,{tick:number;piles:World['piles'];weapons:MaterialPile[]}>();
function weaponsLying(world:World):MaterialPile[] {
  const kept=lying.get(world);
  if(kept?.tick===world.tick&&kept.piles===world.piles)return kept.weapons;
  const weapons=world.piles.filter(p=>p.kind==='weapon'&&p.owner.type==='ground'&&!!p.weapon);
  lying.set(world,{tick:world.tick,piles:world.piles,weapons});return weapons;
}

/** One decision between two steps. `true`: the person walks to the weapon or
 * has just taken it, and `clear` has ended what they were doing. */
export function pickUpWeapon659(world:World,p:Pawn,getBlocked:NavigationGrid,getLight:LightReader,clear:(target:Cell)=>void,accepts:(pile:MaterialPile)=>boolean=()=>true):boolean {
  if(!notices659(world))return false;
  const held=equippedWeapon(world,p);
  if(held&&isRangedWeaponItem(held.item)&&usableWeapon659(world,held))return false;
  const near=weaponsLying(world).filter(w=>w.owner.type==='ground'&&(w.owner.x-p.x)**2+(w.owner.z-p.z)**2<=WEAPON_REACH_659**2);
  if(!near.length||violentWorkRefusal(p)||pawnBody(p).capacities.manipulation<=0)return false;
  const score=weaponScore659(world,held),usable=near.filter(w=>accepts(w)&&weaponScore659(world,w)>score&&usableWeapon659(world,w)&&!weaponBiocodeRefusal495(w,p.id)
    &&!reservedSource(world,w.id,p.id)&&!world.fires?.items.some(f=>groundFire(f)&&f.x===(w.owner as Cell).x&&f.z===(w.owner as Cell).z));
  if(!usable.length)return false;
  const routes=nearRoutes659(world,p,getBlocked(),WEAPON_REACH_659+4);
  let best:{pile:MaterialPile;path:Cell[]}|undefined;
  for(const pile of usable){
    const path=routes.to(pile.owner as Cell);
    if(path&&(!best||path.length<best.path.length))best={pile,path};
  }
  if(!best)return false;
  const target={x:(best.pile.owner as Cell).x,z:(best.pile.owner as Cell).z};
  clear(target);
  if(!best.path.length){p.path=[];p.state='idle';equipGroundWeapon659(world,p,best.pile);return true;}
  const step=best.path[0]!;p.path=best.path;
  if(!canStep(world,p,step,getBlocked(),EMPTY)){p.path=[];return false;}
  p.state='moving';if(startTravel(world,p,step,getLight))shiftActorPath297(p.path);
  return true;
}
