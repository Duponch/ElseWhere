import {roundToInt} from './verse-rand.ts';
import type {RaidKind331} from './raid-factions-331.ts';
import type {WeaponItem} from './equipment-rules.ts';

export const ASSIST_TRIBAL_WEAPONS_SCHEMA_491=491;

type ClosedKind491=Exclude<Extract<RaidKind331,`tribal-${string}`>,'tribal-penitent'>;
interface Pair491 {readonly family:'ikwa'|'spear'|'longsword'|'breach-axe'|'short-bow'|'recurve-bow'|'greatbow'|'pila';readonly item:WeaponItem;readonly price:number;readonly commonality:number}
const f=Math.fround;
const roundFive=(value:number)=>Math.abs(value)>200?f(roundToInt(f(value/5))*5):value;
// Core database order of the six applicable Metallic/Woody resources. Their
// volume, work factors and commonality are scalar definition facts. Every
// admitted variant already belongs to the resident weapon catalogue.
const stuff=[
 {id:'silver',volume:.1,value:1,work:1,commonality:.05,sharp:.85},
 {id:'gold',volume:.1,value:10,work:.9,commonality:.02,sharp:.75},
 {id:'steel',volume:1,value:1.9,work:1,commonality:1,sharp:1},
 {id:'plasteel',volume:1,value:9,work:2.2,commonality:.05,sharp:1.1},
 {id:'wood',volume:1,value:1.2,work:.7,commonality:1,sharp:.4},
 {id:'uranium',volume:1,value:6,work:1.9,commonality:.05,sharp:1.1},
] as const;
function makeStuffPairs491(family:'ikwa'|'spear'|'longsword'|'breach-axe',units:number,work:number,metallic=false):Pair491[] {
 // ThingStuffPair.AllWith computes its single-precision multiplier from the
 // double-accumulated LINQ Average. IsDerpWeapon gives weak sharp stuff .01.
 const stuffs=metallic?stuff.filter(row=>row.id!=='wood'):stuff;
 const average=f(stuffs.reduce((sum,row)=>sum+f(row.commonality),0)/stuffs.length),multiplier=f(f(1/stuffs.length)/average);
 const initial=stuffs.map(row=>{
  const effort=f(roundToInt(f(f(work*f(row.work))/5))*5);
  const cost=f(f(f(units/f(row.volume))*f(row.value))+f(effort*f(.0036)));
  const commonality=f(f(multiplier*f(row.commonality))*f(row.sharp<.7?.01:1));
  return {family,item:`${row.id}-${family}` as WeaponItem,price:roundFive(cost),commonality,stuff:row};
 }).sort((a,b)=>b.price-a.price);
 const sum=f(initial.reduce((total,row)=>total+row.commonality,0)),adjustment=f(1/sum);
 // Reset normalizes the entire definition, before the pawn's money filter.
 const nextMultiplier=Math.abs(adjustment-1)<Math.max(.000001*Math.max(Math.abs(adjustment),1),1.1210387714598537e-44)?multiplier:f(multiplier*adjustment);
 return initial.map(row=>({family:row.family,item:row.item,price:row.price,commonality:f(f(nextMultiplier*f(row.stuff.commonality))*f(row.stuff.sharp<.7?.01:1))}));
}
const fixed=(family:'short-bow'|'recurve-bow'|'greatbow'|'pila',wood:number,work:number):Pair491=>({family,item:family,price:f(f(wood*f(1.2))+f(work*f(.0036))),commonality:1});
const pairs:readonly Pair491[]=[
 ...makeStuffPairs491('ikwa',50,5000),...makeStuffPairs491('spear',75,12000),...makeStuffPairs491('longsword',100,18000),
 // Schema 622: MeleeWeapon_BreachAxe (Metallic only, 50 units, 5000 work).
 ...makeStuffPairs491('breach-axe',50,5000,true),
 fixed('short-bow',30,2400),fixed('pila',70,7000),fixed('recurve-bow',40,5000),fixed('greatbow',60,9000),
].sort((a,b)=>b.price-a.price);
const requests:Readonly<Record<ClosedKind491,{readonly min:number;readonly max:number;readonly families:readonly Pair491['family'][]}>>={
 'tribal-warrior':{min:150,max:150,families:['ikwa']},
 'tribal-archer':{min:80,max:80,families:['short-bow']},
 'tribal-hunter':{min:100,max:100,families:['recurve-bow']},
 'tribal-heavy-archer':{min:250,max:250,families:['pila','greatbow']},
 'tribal-berserker':{min:300,max:300,families:['spear']},
 'tribal-chief-ranged':{min:500,max:1000,families:['greatbow']},
 'tribal-chief-melee':{min:500,max:1000,families:['spear','longsword']},
 // Schema 622: Tribal_Breacher, weaponMoney 150~150 and the NeolithicMeleeDestructive tag.
 'tribal-breacher':{min:150,max:150,families:['breach-axe']},
};
export const hasClosedTribalWeaponSet491=(kind:RaidKind331):kind is ClosedKind491=>Object.hasOwn(requests,kind);

/** Conditional Core weapon generation for the seven closed tribal sets.
 * Money is drawn before filtering and the List picker consumes no Value for
 * a positive singleton. These definitions have generateAllowChance=1 and no
 * stuff override or biocoding chance. The caller still consumes the final
 * zero-chance biocoding Value AFTER quality/HP postprocessing, as Core does.
 * The penitent's basic tag also selects unsupported metal knives and cannot
 * enter this path. Apparel, original birth health and the global birth stream
 * retain the surrounding producer's explicit adaptations.
 */
export function drawClosedTribalWeapon491(kind:ClosedKind491,draw:()=>number,canUseRanged=true):WeaponItem|undefined {
 const next=()=>{const value=f(draw());if(!Number.isFinite(value)||value<0||value>1)throw Error('Invalid newborn weapon draw');return value;};
 const request=requests[kind],min=f(request.min),max=f(request.max),money=max<=min?min:f(f(next()*f(max-min))+min);
 const options=pairs.filter(row=>row.price<=money&&request.families.includes(row.family)&&(canUseRanged||!['short-bow','recurve-bow','greatbow','pila'].includes(row.family)));
 if(!options.length)return;
 if(options.length===1)return options[0]!.item;
 let total=0;
 for(const row of options)total=f(total+f(row.commonality*row.price));
 let remaining=f(total*next());
 for(const row of options){remaining=f(remaining-f(row.commonality*row.price));if(remaining<=0)return row.item;}
 // The List overload continues into the enumerable fallback when inclusive
 // Value/float accumulation leaves a positive rounding residue.
 let result=options[0]!,running=f(result.commonality*result.price);
 for(const row of options.slice(1)){
  const weight=f(row.commonality*row.price),combined=f(running+weight);
  if(f(next()*combined)>=running)result=row;
  running=combined;
 }
 return result.item;
}
