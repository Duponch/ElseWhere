import {roundToInt,tryRandomElementByWeight} from './verse-rand.ts';
import type {WeaponItem} from './equipment-rules.ts';

export const ASSIST_BASIC_WEAPONS_SCHEMA_502=502;
export type ClosedBasicWeaponKind502='villager'|'tribal-penitent';
export const hasClosedBasicWeaponSet502=(kind:unknown):kind is ClosedBasicWeaponKind502=>kind==='villager'||kind==='tribal-penitent';
const f=Math.fround;
interface Pair {readonly item:WeaponItem;readonly price:number;readonly commonality:number;readonly ranged?:true}
const metals=[
 {id:'silver',volume:.1,value:1,work:1,commonality:.05},
 {id:'gold',volume:.1,value:10,work:.9,commonality:.02},
 {id:'steel',volume:1,value:1.9,work:1,commonality:1},
 {id:'plasteel',volume:1,value:9,work:2.2,commonality:.05},
 {id:'uranium',volume:1,value:6,work:1.9,commonality:.05},
] as const;
const clubStuff=[...metals.slice(0,4),{id:'wood',volume:1,value:1.2,work:.7,commonality:1},metals[4],
 {id:'jade',volume:1,value:5,work:1.4,commonality:.05},
 {id:'sandstone-blocks',volume:1,value:.9,work:1.1,commonality:.2},
 {id:'granite-blocks',volume:1,value:.9,work:1.3,commonality:.2},
 {id:'limestone-blocks',volume:1,value:.9,work:1.3,commonality:.2},
 {id:'slate-blocks',volume:1,value:.9,work:1.3,commonality:.2},
 {id:'marble-blocks',volume:1,value:.9,work:1.15,commonality:.2},
];
const roundValue=(value:number)=>value>200?f(roundToInt(f(value/5))*5):value;
function stuffPairs(family:'knife'|'club',units:number,work:number,stuff:readonly {id:string;volume:number;value:number;work:number;commonality:number}[]):Pair[] {
 const average=f(stuff.reduce((sum,row)=>sum+f(row.commonality),0)/stuff.length),initialMultiplier=f(f(1/stuff.length)/average);
 const initial=stuff.map(row=>{
  const effort=f(roundToInt(f(f(work*f(row.work))/5))*5);
  const price=roundValue(f(f(f(units/f(row.volume))*f(row.value))+f(effort*f(.0036))));
  return {row,price,commonality:f(initialMultiplier*f(row.commonality))};
 }).sort((a,b)=>b.price-a.price);
 const sum=f(initial.reduce((total,row)=>total+row.commonality,0)),adjustment=f(1/sum);
 const close=Math.abs(adjustment-1)<Math.max(.000001*Math.max(Math.abs(adjustment),1),1.1210387714598537e-44);
 const multiplier=close?initialMultiplier:f(initialMultiplier*adjustment);
 return initial.map(({row,price})=>({item:`${row.id}-${family}` as WeaponItem,price,commonality:f(multiplier*f(row.commonality))}));
}
/** Normalize the complete five-metal definition before either pawn's money filter. */
export const METAL_KNIFE_GENERATION_PAIRS_502:readonly Readonly<Pair>[]=Object.freeze(stuffPairs('knife',30,1800,metals).map(pair=>Object.freeze(pair)));
const clubs=stuffPairs('club',40,1200,clubStuff);
/** Every Core club pair (Metallic, Woody, Stony), normalized per definition. */
export const CLUB_GENERATION_PAIRS_502:readonly Readonly<Pair>[]=Object.freeze(clubs.map(pair=>Object.freeze(pair)));
// Every Gun-tagged weapon below Villager's maximum. More expensive guns
// cannot enter even though the generated item's later quality is Poor.
const guns:Pair[]=[['revolver',30,2,4000],['autopistol',30,2,5000],['machine-pistol',45,3,11000]].map(([item,steel,components,work]):Pair=>({
 item:item as WeaponItem,ranged:true,commonality:1,price:roundValue(f(f(f(Number(steel)*f(1.9))+f(Number(components)*32))+f(Number(work)*f(.0036)))),
}));
const village=[...METAL_KNIFE_GENERATION_PAIRS_502,...guns].sort((a,b)=>b.price-a.price);
const penitent=[...METAL_KNIFE_GENERATION_PAIRS_502,...clubs].sort((a,b)=>b.price-a.price);
/** Manipulation/Violent admission belongs to the caller. Gear condition and
 * the final biocoding Value follow selection in the actual birth owner. */
export function drawClosedBasicWeapon502(kind:ClosedBasicWeaponKind502,draw:()=>number,canUseRanged=true):WeaponItem|undefined {
 const next=()=>{const value=f(draw());if(!Number.isFinite(value)||value<0||value>1)throw Error('Invalid newborn weapon draw');return value;};
 const random={get value(){return next();},rangeFloat:(min:number,max:number)=>f(f(next()*f(max-min))+min)};
 const money=kind==='villager'?random.rangeFloat(65,250):random.rangeFloat(90,150);
 const options=(kind==='villager'?village:penitent).filter(pair=>pair.price<=money&&(!pair.ranged||canUseRanged));
 const picked=tryRandomElementByWeight(random,options,pair=>pair.commonality*pair.price);
 return picked.found?picked.value.item:undefined;
}
