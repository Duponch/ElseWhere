import {tribalStart655} from './scenario-start-655.ts';
import {APPAREL,newApparelState,type ApparelItem,type ApparelState} from './apparel-rules.ts';
import {drawManufacturedApparelColor383} from './apparel-active-color-383.ts';
import {apparelCompatible} from './armor.ts';
import {partMissing} from './injury-state.ts';
import {roundToInt} from './verse-rand.ts';
import type {WorldGenerationRandom} from './world-generation-random.ts';
import type {ClassicScenarioSelection436} from './classic-start-436.ts';
import type {Pawn} from './types.ts';

type ApparelBirthRandom53=Pick<WorldGenerationRandom,'value'|'float'|'integerValue'>;
interface StartingApparelPair53 {item:ApparelItem;price:number;commonality:number;torso:boolean;legs:boolean;shirt:boolean;coat:boolean}
export interface StartingApparelBirth53 {item:ApparelItem;apparel:ApparelState;wearable:boolean}
const f=Math.fround;
// ThingStuffPair computes its multiplier before applying a faction's filter.
// Core has 29 Fabric/Leathery stuffs, in the installed database's order.
const stuffCommonalities=[1.4,.15,.2,.1,.24,.12,.12,.12,.12,.2,.075,.075,.075,.05,.025,.05,.025,.0025,.05,.25,.1,.025,.075,.075,.025,.025,.025,.0025,.075];
const average=f(stuffCommonalities.reduce((total,value)=>total+f(value),0)/stuffCommonalities.length);
const pairMultiplier=f(f(1/stuffCommonalities.length)/average);
function pair(item:ApparelItem,units:number,work:number,materialValue:number,commonality:number,body:readonly [boolean,boolean,boolean,boolean]):StartingApparelPair53 {
 const calculated=f(f(units*f(materialValue))+f(work*f(.0036)));
 const price=calculated>200?f(roundToInt(f(calculated/5))*5):calculated;
 return {item,price,commonality:f(pairMultiplier*f(commonality)),torso:body[0],legs:body[1],shirt:body[2],coat:body[3]};
}
// Stable descending price order. Pants precede the T-shirt at equal price,
// following their relative ThingDef order in Apparel_Various.
const colonist:readonly StartingApparelPair53[]=[
 pair('synthread-parka',80,8000,4,.15,[true,false,false,true]),
 pair('synthread-shirt',45,2700,4,.15,[true,false,true,false]),
 pair('synthread-pants',40,1600,4,.15,[false,true,false,false]),
 pair('synthread-tshirt',40,1600,4,.15,[true,false,true,false]),
];
const tribal:readonly StartingApparelPair53[]=[
 pair('cloth-parka',80,8000,1.5,1.4,[true,false,false,true]),
 pair('cloth-tribalwear',60,1800,1.5,1.4,[true,true,true,false]),
];

/** The Where iterator uses GenCollection's enumerable reservoir branch.
 * Its positive first element consumes no random value. */
function choose(pairs:readonly StartingApparelPair53[],random:ApparelBirthRandom53):StartingApparelPair53|undefined {
 let selected=pairs[0];if(!selected)return;
 let sum=selected.commonality;
 for(const candidate of pairs.slice(1)){
  const combined=f(sum+candidate.commonality);
  if(random.float(0,combined)>=sum)selected=candidate;
  sum=combined;
 }
 return selected;
}
function assemble(candidates:readonly StartingApparelPair53[],money:number,random:ApparelBirthRandom53):StartingApparelPair53[] {
 const selected:StartingApparelPair53[]=[];
 let available=[...candidates],remaining=money;
 // Both player kinds are colonists. A Nudist trait does not suppress their
 // starter clothing, and Core's .1 early-stop roll precedes each selection.
 while(random.value()>=f(.1)){
  const next=choose(available,random);if(!next)break;
  selected.push(next);remaining=f(remaining-next.price);
  available=available.filter(candidate=>candidate.price<=remaining&&selected.every(previous=>apparelCompatible(APPAREL[previous.item].coverage,APPAREL[candidate.item].coverage)));
 }
 return selected;
}
function accepted(selected:readonly StartingApparelPair53[],money:number,female:boolean,attempt:number,random:ApparelBirthRandom53):boolean {
 if(attempt<10&&random.value()<f(.85)){
  const target=random.float(.45,.8),total=f(selected.reduce((sum,candidate)=>sum+candidate.price,0));
  if(total<f(money*target))return false;
 }
 if(attempt<20&&random.value()<f(.97)&&!selected.some(candidate=>candidate.torso))return false;
 if(attempt<30&&random.value()<f(.8)&&selected.some(candidate=>candidate.coat)&&!selected.some(candidate=>candidate.shirt))return false;
 // NeededWarmth.Any is unconditional for both player kinds, whose season
 // immunity is inherited from BasePlayerPawnKind.
 return attempt>=80||selected.some(candidate=>candidate.legs)&&(!female||selected.some(candidate=>candidate.torso));
}

/** Complete Core-only player-kind apparel branch. PlayerColony's faction
 * filter admits only Synthread; PlayerTribe's admits only Cloth. Their tags,
 * budgets and headgear gate leave these closed sets. No candidate has a
 * reduced generateAllowChance, specific requirement or biocode comp.
 *
 * Call after the actual relations, health and styles stages, before inventory
 * and weapons. MakeThing's pigment is drawn only after the set is accepted.
 * The caller allocates each returned Thing, including an unworn one, in order.
 * ScenPart_Naked clears the worn apparel after this generation stage;
 * ScenPart_NoPossessions separately suppresses the extra starting inventory.
 */
export function drawStartingApparel53(scenario:ClassicScenarioSelection436,pawn:Pick<Pawn,'appearance'|'health'>,random:ApparelBirthRandom53,version:number):StartingApparelBirth53[] {
 const tribe=tribalStart655(scenario),money=tribe?200:random.float(350,600);
 random.value(); // apparelAllowHeadgearChance, including its 0/1 endpoints.
 random.integerValue(); // Fixed seed for the per-definition availability gate.
 const candidates=(tribe?tribal:colonist).filter(candidate=>candidate.price<=money);
 let selected:StartingApparelPair53[]=[];
 for(let attempt=0;;attempt++){
  selected=assemble(candidates,money,random);
  if(accepted(selected,money,pawn.appearance?.sex==='female',attempt,random))break;
 }
 return selected.map(candidate=>{
  const color=drawManufacturedApparelColor383(candidate.item,()=>random.value());
  const apparel=newApparelState(candidate.item,undefined,version);
  if(color)apparel.activeColor383=color;
  const wearable=APPAREL[candidate.item].coverage.parts.some(part=>!pawn.health||!partMissing(pawn.health,part));
  return {item:candidate.item,apparel,wearable};
 });
}
