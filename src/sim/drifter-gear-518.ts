import {APPAREL} from './apparel-rules.ts';
import {drawDrifterApparelPlan518,type VillagerApparelEnvironment53} from './assist-villager-apparel-53.ts';
import {drawManufacturedApparelColor383,type ActiveApparelColor383} from './apparel-active-color-383.ts';
import {backgroundTagRefusal} from './colonist-backgrounds.ts';
import {assessMedical,partMissing} from './injury-state.ts';
import {drawStartingInventory496} from './starting-inventory-496.ts';
import type {StartingChemical447} from './starting-addictions-447.ts';
import {WEAPON_QUALITIES,type WeaponQuality} from './equipment-rules.ts';
import {roundToInt} from './verse-rand.ts';
import type {WorldGenerationRandom} from './world-generation-random.ts';
import type {Pawn} from './types.ts';

const f=Math.fround;
type Random518=Pick<WorldGenerationRandom,'value'|'float'|'integer'|'integerValue'>;
/** These are transient generated Things, not piles admitted to a World. The
 * tale observes the same worn list and primary equipment before discarding it. */
export interface DrifterThing518 {id:number;item:string;quantity:number;slot:'apparel'|'inventory'|'equipment';quality?:WeaponQuality;maximum?:number;hitPoints?:number;color?:ActiveApparelColor383;worn?:boolean}
/** QualityUtility.GenerateQualityGeneratingPawn around Drifter's Poor center.
 * These definitions cannot become Excellent, so generate no art/tale draws. */
export function drawDrifterGearQuality518(random:Pick<Random518,'value'>):WeaponQuality {
 const roll=random.value();return WEAPON_QUALITIES[roll<f(.1)?0:roll<f(.2)?2:1]!;
}
export function drawDrifterApparel518(pawn:Pawn,random:Random518,allocate:()=>number,environment:VillagerApparelEnvironment53={}):DrifterThing518[] {
 const selected=drawDrifterApparelPlan518(pawn,environment,random);
 return selected.map(pair=>{
  const id=allocate(),color=drawManufacturedApparelColor383(pair.item,()=>random.value()),quality=drawDrifterGearQuality518(random);
  const hitPoints=Math.max(1,roundToInt(f(random.float(.2,.6)*pair.maximum)));
  const worn=APPAREL[pair.item].coverage.parts.some(part=>!pawn.health||!partMissing(pawn.health,part));
  return {id,item:pair.item,quantity:1,slot:'apparel' as const,quality,maximum:pair.maximum,hitPoints,worn,...color?{color}:{}};
 });
}

interface WeaponStuff518 {id:string;value:number;commonality:number;work:number;hp:number;volume:number;stone?:true}
// Core database stuff order, including stone blocks from Various_Stone.
const stuffs:readonly WeaponStuff518[]=[
 {id:'silver',value:1,commonality:.05,work:1,hp:.7,volume:.1},{id:'gold',value:10,commonality:.02,work:.9,hp:.6,volume:.1},
 {id:'steel',value:1.9,commonality:1,work:1,hp:1,volume:1},{id:'plasteel',value:9,commonality:.05,work:2.2,hp:2.8,volume:1},
 {id:'wood',value:1.2,commonality:1,work:.7,hp:.65,volume:1},{id:'uranium',value:6,commonality:.05,work:1.9,hp:2.5,volume:1},
 {id:'jade',value:5,commonality:.05,work:1.4,hp:.5,volume:1,stone:true},
 {id:'sandstone-blocks',value:.9,commonality:.2,work:1.1,hp:1.4,volume:1,stone:true},
 {id:'granite-blocks',value:.9,commonality:.2,work:1.3,hp:1.7,volume:1,stone:true},
 {id:'limestone-blocks',value:.9,commonality:.2,work:1.3,hp:1.55,volume:1,stone:true},
 {id:'slate-blocks',value:.9,commonality:.2,work:1.3,hp:1.3,volume:1,stone:true},
 {id:'marble-blocks',value:.9,commonality:.2,work:1.15,hp:1.2,volume:1,stone:true},
];
interface WeaponPair518 {item:string;price:number;commonality:number;maximum:number;quality:boolean}
const weapons:readonly WeaponPair518[]=(()=>{
 const pairs=(['club','knife'] as const).flatMap(family=>{
  const usable=stuffs.filter(stuff=>family==='club'||!stuff.stone&&stuff.id!=='wood');
  const average=f(usable.reduce((sum,stuff)=>sum+f(stuff.commonality),0)/usable.length),multiplier=f(f(1/usable.length)/average);
  return usable.map(stuff=>{
   const raw=f(f(f((family==='club'?40:30)/f(stuff.volume))*f(stuff.value))+f(f((family==='club'?1200:1800)*f(stuff.work))*f(.0036)));
   return {item:`${stuff.id}-${family}`,price:raw>200?f(roundToInt(f(raw/5))*5):raw,commonality:f(multiplier*f(stuff.commonality)),maximum:roundToInt(f(100*f(stuff.hp))),quality:family==='knife'};
  });
 }).sort((a,b)=>b.price-a.price);
 // PawnWeaponGenerator.Reset normalizes the actual already-sorted family.
 for(const family of ['club','knife']){
  const group=pairs.filter(pair=>pair.item.endsWith(`-${family}`));let total=0;
  for(const pair of group)total=f(total+pair.commonality);
  const correction=f(1/total);
  if(Math.abs(correction-1)>=Math.max(f(.000001)*Math.max(Math.abs(correction),1),1.1210387714598537e-44))for(const pair of group)pair.commonality=f(pair.commonality*correction);
 }
 return pairs;
})();
export const coreDrifterWeaponCatalogue518=()=>weapons;

export function drawDrifterWeapon518(pawn:Pawn,random:Random518,allocate:()=>number):DrifterThing518|undefined {
 if(backgroundTagRefusal(pawn,'violent')||pawn.health&&assessMedical(pawn.health).capacities.manipulation<=0)return;
 const money=random.float(60,200),pool=weapons.filter(pair=>pair.price<=money);
 if(!pool.length)return;
 // workingWeapons is a LIST, so its weighted choice uses one threshold draw.
 let total=0;for(const pair of pool)total=f(total+f(pair.commonality*pair.price));
 const roll=f(random.value()*total);let cumulative=0,selected=pool[pool.length-1]!;
 for(const pair of pool){cumulative=f(cumulative+f(pair.commonality*pair.price));if(cumulative>=roll){selected=pair;break;}}
 const id=allocate(),quality=selected.quality?drawDrifterGearQuality518(random):undefined;
 const hitPoints=Math.max(1,roundToInt(f(random.float(.2,.6)*selected.maximum)));
 random.value(); // Direct .1 biocoding comparison, even though neither has a comp.
 return {id,item:selected.item,slot:'equipment',quantity:1,maximum:selected.maximum,hitPoints,...quality?{quality}:{}};
}

export function drawDrifterGear518(pawn:Pawn,random:Random518,addictions:readonly StartingChemical447[],allocate:()=>number,tech:number|null=4,environment:VillagerApparelEnvironment53={}):DrifterThing518[] {
 const result=drawDrifterApparel518(pawn,random,allocate,environment);
 if(random.value()>=f(.9)){
  // Singleton weighted sub-option skips Rand; its own zero skipChance reads
  // Value. The fixed IntRange(1,1) consumes no range draw.
  random.value();result.push({id:allocate(),item:'herbal-medicine',quantity:1,slot:'inventory'});
 }
 for(const stack of drawStartingInventory496(pawn,'crashlanded',random,addictions,tech))result.push({id:allocate(),...stack,slot:'inventory'});
 const weapon=drawDrifterWeapon518(pawn,random,allocate);if(weapon)result.push(weapon);
 return result;
}
