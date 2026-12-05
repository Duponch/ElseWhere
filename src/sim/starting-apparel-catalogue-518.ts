import type {ApparelFamily,ApparelItem,ApparelMaterial} from './apparel-rules.ts';
import {roundToInt} from './verse-rand.ts';

export type StartingApparelStuff518=readonly [material:ApparelMaterial,value:number,commonality:number,hpFactor:number];
export interface StartingApparelPair518 {item:ApparelItem;price:number;commonality:number;maximum:number;torso:boolean;legs:boolean;shirt:boolean;coat:boolean;material:ApparelMaterial}
export type StartingApparelFamily518=readonly [family:ApparelFamily,units:number,work:number,hp:number,torso:boolean,legs:boolean,shirt:boolean,coat:boolean,commonality?:number];
const f=Math.fround;
/** Mechanical facts in installed Core definition order. The first nine are
 * Fabric; the others are Leathery. Normalize before faction stuff filters. */
export const CORE_STARTING_APPAREL_STUFFS_518:readonly StartingApparelStuff518[]=[
 ['cloth',1.5,1.4,1],['synthread',4,.15,1.3],['devilstrand',5.5,.2,1.3],['hyperweave',9,.1,2.4],
 ['sheep-wool',2.7,.24,1],['alpaca-wool',3.8,.12,1],['megasloth-wool',2.7,.12,1],['muffalo-wool',2.7,.12,1],['bison-wool',2.7,.12,1],
 ['plainleather',2.1,.2,1.3],['dog-leather',2,.075,1.3],['wolf-leather',3,.075,1.3],['panthera-fur',3,.075,1.3],['camelhide',2.3,.05,1.3],['bluefur',2.3,.025,1.3],['bear-leather',3.4,.05,1.3],['guinea-pig-fur',5,.025,.6],['humanleather',4.2,.0025,1.3],['pig-leather',1.9,.05,1.3],['light-leather',1.9,.25,1],['bird-leather',1.8,.1,1],['chinchilla-fur',6.5,.025,1],['foxfur',3.5,.075,1],['lizard-leather',2.1,.075,1],['elephant-leather',3,.025,1.5],['heavy-fur',3.3,.025,1.5],['rhinoceros-leather',4.2,.025,1.5],['thrumbofur',14,.0025,2],['patchleather',1.5,.075,1],
];
const roundedStat=(value:number)=>roundToInt(value>200?f(roundToInt(f(value/5))*5):value);

/** ThingStuffPair's native price/commonality/max-HP facts. Supply each
 * definition's complete stuff categories, then apply faction gates afterward.
 * Stable descending price order retains input definition order on ties. */
export function makeStartingApparelCatalogue518(families:readonly StartingApparelFamily518[],stuffs:readonly StartingApparelStuff518[]=CORE_STARTING_APPAREL_STUFFS_518):StartingApparelPair518[] {
 const average=f(stuffs.reduce((sum,row)=>sum+f(row[2]),0)/stuffs.length),multiplier=f(f(1/stuffs.length)/average);
 return families.flatMap(([family,units,work,hp,torso,legs,shirt,coat,commonality=1])=>stuffs.map(([material,value,stuffCommonality,hpFactor])=>{
  const price=f(f(units*f(value))+f(work*f(.0036)));
  return {item:`${material}-${family}` as ApparelItem,material,price:price>200?f(roundToInt(f(price/5))*5):price,
   commonality:f(f(multiplier*f(commonality))*f(stuffCommonality)),maximum:roundedStat(f(hp*f(hpFactor))),torso,legs,shirt,coat};
 })).sort((a,b)=>b.price-a.price);
}
