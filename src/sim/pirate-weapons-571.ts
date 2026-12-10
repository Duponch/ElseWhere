/** Schema 571: Core PawnWeaponGenerator pools of the pirate faction's kinds
 * (weapon tags and money of PawnKinds_Pirate/_Mercenary). The scavenger and
 * the pirate keep their Gun draw (guns-342.ts), the mercenary gunner its
 * schema 495 draw, the drifter its schema 529 producer. A pair is weighted by
 * commonality times price; the money range is drawn first. */
import {roundToInt,tryRandomElementByWeight} from './verse-rand.ts';
import {CLUB_GENERATION_PAIRS_502,METAL_KNIFE_GENERATION_PAIRS_502} from './assist-basic-weapons-502.ts';
import type {WeaponItem} from './equipment-rules.ts';

export const PIRATE_WEAPONS_SCHEMA_571=571;
export type PirateWeaponKind571='thrasher'|'grenadier-destructive'|'grenadier-emp'|'grenadier-smoke'|'mercenary-heavy'|'mercenary-slasher'|'mercenary-sniper'|'mercenary-elite'|'pirate-boss';
interface Pair571 {readonly item:WeaponItem;readonly price:number;readonly commonality:number;readonly ranged:boolean}
const f=Math.fround;
const roundFive=(value:number)=>value>200?f(roundToInt(f(value/5))*5):value;
const value=(costs:readonly (readonly [number,number])[],work:number)=>{let cost=0;for(const [units,unit] of costs)cost=f(cost+f(units*f(unit)));return f(cost+f(f(work)*f(.0036)));};
const fixed=(item:WeaponItem,price:number,commonality=1):Pair571=>({item,price:roundFive(price),commonality:f(commonality),ranged:true});
// Core database order of the six Metallic/Woody resources (sharp and blunt
// damage multipliers decide IsDerpWeapon: a weapon whose primary damage is
// sharp made of wood, 0.4 < 0.7, keeps 1 % of its commonality).
const stuff=[
 {id:'silver',volume:.1,value:1,work:1,commonality:.05,sharp:.85},
 {id:'gold',volume:.1,value:10,work:.9,commonality:.02,sharp:.75},
 {id:'steel',volume:1,value:1.9,work:1,commonality:1,sharp:1},
 {id:'plasteel',volume:1,value:9,work:2.2,commonality:.05,sharp:1.1},
 {id:'wood',volume:1,value:1.2,work:.7,commonality:1,sharp:.4},
 {id:'uranium',volume:1,value:6,work:1.9,commonality:.05,sharp:1.1},
] as const;
function stuffPairs(family:'mace'|'gladius'|'longsword'|'spear',units:number,work:number,sharp:boolean):Pair571[] {
 const derp=(row:typeof stuff[number])=>sharp&&row.sharp<.7?.01:1;
 const average=f(stuff.reduce((sum,row)=>sum+f(row.commonality),0)/stuff.length),multiplier=f(f(1/stuff.length)/average);
 const initial=stuff.map(row=>{
  const effort=f(roundToInt(f(f(work*f(row.work))/5))*5);
  const price=roundFive(f(f(f(units/f(row.volume))*f(row.value))+f(effort*f(.0036))));
  return {row,price,commonality:f(f(multiplier*f(row.commonality))*f(derp(row)))};
 });
 const sum=f(initial.reduce((total,row)=>total+row.commonality,0)),adjustment=f(1/sum);
 const close=Math.abs(adjustment-1)<Math.max(.000001*Math.max(Math.abs(adjustment),1),1.1210387714598537e-44);
 const next=close?multiplier:f(multiplier*adjustment);
 return initial.map(({row,price})=>({item:`${row.id}-${family}` as WeaponItem,price,commonality:f(f(next*f(row.commonality))*f(derp(row))),ranged:false}));
}
const melee=(pairs:readonly {item:WeaponItem;price:number;commonality:number}[])=>pairs.map(pair=>({...pair,ranged:false}));
// Database order (MeleeMedieval.xml before MeleeNeolithic.xml), then a
// stable sort by descending price, as the other closed pools.
const sorted=(pairs:readonly Pair571[])=>[...pairs].sort((a,b)=>b.price-a.price);
const mace=stuffPairs('mace',50,6000,false),gladius=stuffPairs('gladius',50,12000,true),longsword=stuffPairs('longsword',100,18000,true),spear=stuffPairs('spear',75,12000,true);
const pools:Readonly<Record<PirateWeaponKind571,{money:readonly [number,number];pairs:readonly Pair571[]}>>={
 // NeolithicMeleeBasic, MedievalMeleeBasic, MedievalMeleeDecent.
 thrasher:{money:[100,160],pairs:sorted([...mace,...gladius,...melee(CLUB_GENERATION_PAIRS_502),...melee(METAL_KNIFE_GENERATION_PAIRS_502)])},
 // GrenadeDestructive: frag grenades and molotov cocktails.
 'grenadier-destructive':{money:[500,500],pairs:sorted([fixed('frag-grenades',value([[20,1.9],[80,2.3]],12000)),fixed('molotovs',value([[25,1.5],[80,2.3]],6000))])},
 // GrenadeEMP: the EMP launcher (505) stays above the 500 budget.
 'grenadier-emp':{money:[500,500],pairs:sorted([fixed('emp-launcher',value([[75,1.9],[8,32]],30000),.3),fixed('emp-grenades',value([[20,1.9],[6,32]],24000))])},
 // GrenadeSmoke: the smoke launcher alone.
 'grenadier-smoke':{money:[400,400],pairs:[fixed('smoke-launcher',value([[75,1.9],[4,32]],30000),.3)]},
 // GunHeavy (minigun), GunSingleUse (both rocket launchers); Core has no
 // Flamethrower-tagged weapon.
 'mercenary-heavy':{money:[1200,1200],pairs:sorted([fixed('minigun',value([[160,1.9],[20,32]],60000)),fixed('triple-rocket-launcher',1000),fixed('doomsday-rocket-launcher',1000)])},
 // MedievalMeleeDecent and MedievalMeleeAdvanced.
 'mercenary-slasher':{money:[200,500],pairs:sorted([...mace,...gladius,...longsword,...spear])},
 'mercenary-sniper':{money:[600,600],pairs:[fixed('sniper-rifle',value([[60,1.9],[8,32]],45000))]},
 // IndustrialGunAdvanced.
 'mercenary-elite':{money:[500,1400],pairs:sorted([fixed('chain-shotgun',value([[70,1.9],[5,32]],31000)),fixed('heavy-smg',value([[75,1.9],[4,32]],24000)),
  fixed('lmg',value([[75,1.9],[5,32]],34000)),fixed('assault-rifle',value([[60,1.9],[7,32]],40000))])},
 'pirate-boss':{money:[500,1400],pairs:[]},
};
const poolOf=(kind:PirateWeaponKind571)=>kind==='pirate-boss'?pools['mercenary-elite']:pools[kind];
export const hasPirateWeaponSet571=(kind:unknown):kind is PirateWeaponKind571=>typeof kind==='string'&&Object.hasOwn(pools,kind);
/** Core biocodeWeaponChance of each pirate-faction kind. */
export const PIRATE_BIOCODE_CHANCE_571:Readonly<Record<string,number>>={
 thrasher:.1,scavenger:.1,pirate:.2,'grenadier-destructive':.1,'grenadier-emp':.1,'grenadier-smoke':.1,
 'mercenary-gunner':.2,'mercenary-heavy':.2,'mercenary-slasher':.2,'mercenary-sniper':.2,'mercenary-elite':.3,'pirate-boss':.3,
};
export function drawPirateWeapon571(kind:PirateWeaponKind571,draw:()=>number,canUseRanged=true):WeaponItem|undefined {
 const next=()=>{const v=f(draw());if(!Number.isFinite(v)||v<0||v>1)throw Error('Invalid newborn weapon draw');return v;};
 const random={get value(){return next();},rangeFloat:(lower:number,upper:number)=>f(f(next()*f(upper-lower))+lower)};
 const {money:[min,max],pairs}=poolOf(kind);
 const money=min===max?min:random.rangeFloat(min,max);
 const options=pairs.filter(pair=>pair.price<=money&&(canUseRanged||!pair.ranged));
 const picked=tryRandomElementByWeight(random,options,pair=>pair.commonality*pair.price);
 return picked.found?picked.value.item:undefined;
}
