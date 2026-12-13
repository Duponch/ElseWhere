import {roundToInt,tryRandomElementByWeight} from './verse-rand.ts';
import type {WeaponItem} from './equipment-rules.ts';
import type {RaidKind331} from './raid-factions-331.ts';

export const ASSIST_OUTLANDER_WEAPONS_SCHEMA_492=492;
export type ClosedOutlanderWeaponKind492='town-guard'|'town-councilman';
const f=Math.fround;
interface GunPair492 {readonly item:WeaponItem;readonly price:number;readonly commonality:number}
function gun(item:WeaponItem,steel:number,components:number,work:number,commonality=1):GunPair492 {
 const materials=f(f(steel*f(1.9))+f(components*32));
 const value=f(materials+f(work*f(.0036)));
 return {item,price:value>200?f(roundToInt(f(value/5))*5):value,commonality:f(commonality)};
}
// Every Gun-tagged Core definition affordable at either request's maximum.
// Stable descending price order retains BoltActionRifle before PumpShotgun.
// Smoke and sniper rifles replace their inherited Gun tag. The EMP launcher
// is above the guard budget and joins the 495 mercenary's larger pool.
const pairs:readonly GunPair492[]=[
 gun('revolver',30,2,4000),gun('autopistol',30,2,5000),gun('machine-pistol',45,3,11000),
 gun('incendiary-launcher',75,4,20000,.3),gun('emp-launcher',75,8,30000,.3),gun('bolt-action-rifle',60,3,12000),
 gun('pump-shotgun',60,3,12000),gun('chain-shotgun',70,5,31000),gun('heavy-smg',75,4,24000),
 gun('lmg',75,5,34000),gun('assault-rifle',60,7,40000),
].sort((a,b)=>b.price-a.price);
export const hasClosedOutlanderWeaponSet492=(kind:RaidKind331):kind is ClosedOutlanderWeaponKind492=>kind==='town-guard'||kind==='town-councilman';

/** Conditional PawnWeaponGenerator branch. Both kinds have no stuff override,
 * generateAllowChance=1 and biocodeWeaponChance=0. Postprocessing and the final
 * zero-chance biocoding Value belong to the caller, after this selection.
 * The surrounding birth/apparel generator still owns its adapted stream. */
export function drawClosedOutlanderWeapon492(kind:ClosedOutlanderWeaponKind492,draw:()=>number,canUseRanged=true):WeaponItem|undefined {
 return drawAffordableGun(draw,kind==='town-guard'?250:200,kind==='town-guard'?400:200,canUseRanged);
}

/** Core Mercenary_Gunner's Gun-only request. Its value/condition and final
 * 20% biocoding draw follow the selected Thing in the producer. */
export function drawClosedMercenaryWeapon495(draw:()=>number,canUseRanged=true):WeaponItem|undefined {
 return drawAffordableGun(draw,330,650,canUseRanged);
}

/** Schema 591: Core AncientSoldier's Gun-only request (weaponMoney 300~900):
 * the same Gun pool, every pair of it affordable at 900. Value, condition and
 * the 20 % biocoding follow the selected Thing in the caller. */
export function drawAncientSoldierWeapon591(draw:()=>number,canUseRanged=true):WeaponItem|undefined {
 return drawAffordableGun(draw,300,900,canUseRanged);
}

function drawAffordableGun(draw:()=>number,min:number,max:number,canUseRanged:boolean):WeaponItem|undefined {
 const next=()=>{const value=f(draw());if(!Number.isFinite(value)||value<0||value>1)throw Error('Invalid newborn weapon draw');return value;};
 const random={get value(){return next();},rangeFloat:(lower:number,upper:number)=>f(f(next()*f(upper-lower))+lower)};
 const money=min===max?min:random.rangeFloat(min,max),options=canUseRanged?pairs.filter(pair=>pair.price<=money):[];
 const result=tryRandomElementByWeight(random,options,pair=>pair.commonality*pair.price);
 return result.found?result.value.item:undefined;
}
