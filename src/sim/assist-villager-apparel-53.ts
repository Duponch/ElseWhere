import {APPAREL,newApparelState,type ApparelItem,type ApparelState,type ApparelFamily,type ApparelMaterial} from './apparel-rules.ts';
import {APPAREL_FAMILY_DEFINITIONS} from './apparel-definitions.ts';
import {apparelCompatible} from './armor.ts';
import {drawManufacturedApparelColor383} from './apparel-active-color-383.ts';
import {drawAssistGearState490} from './assist-gear-490.ts';
import {partMissing} from './injury-state.ts';
import {roundToInt} from './verse-rand.ts';
import type {WorldGenerationRandom} from './world-generation-random.ts';
import type {Pawn} from './types.ts';

type ApparelRandom53=Pick<WorldGenerationRandom,'value'|'float'|'integerValue'>;
type Warmth53='any'|'warm'|'cool';
interface Stuff53 {material:ApparelMaterial;value:number;commonality:number;cold:number;heat:number;hp:number;fabric:boolean}
interface Pair53 {item:ApparelItem;price:number;commonality:number;cold:number;heat:number;maximum:number;torso:boolean;legs:boolean;shirt:boolean;coat:boolean;head:boolean;warmth:boolean}
export interface VillagerApparelEnvironment53 {
 /** The two actual world-tile twelfths, in current then next order. Absence
  * means that neither the request nor AnyPlayerHomeMap provided a tile. */
 twelfthTemperatures?:readonly [number,number];
}
export interface VillagerApparelBirth53 {item:ApparelItem;maximum:number;apparel:ApparelState;wearable:boolean}
const f=Math.fround;
const stuffRows:readonly (readonly [ApparelMaterial,number,number,number,number,number,boolean])[]=[
 ['cloth',1.5,1.4,18,18,1,true],['synthread',4,.15,22,22,1.3,true],['devilstrand',5.5,.2,20,20,1.3,true],['hyperweave',9,.1,26,26,2.4,true],
 ['sheep-wool',2.7,.24,26,10,1,true],['alpaca-wool',3.8,.12,30,16,1,true],['megasloth-wool',2.7,.12,34,12,1,true],['muffalo-wool',2.7,.12,28,12,1,true],['bison-wool',2.7,.12,26,12,1,true],
 ['plainleather',2.1,.2,16,16,1.3,false],['dog-leather',2,.075,14,16,1.3,false],['wolf-leather',3,.075,24,16,1.3,false],['panthera-fur',3,.075,16,24,1.3,false],['camelhide',2.3,.05,16,24,1.3,false],['bluefur',2.3,.025,20,16,1.3,false],['bear-leather',3.4,.05,20,20,1.3,false],['guinea-pig-fur',5,.025,38,18,.6,false],['humanleather',4.2,.0025,12,12,1.3,false],['pig-leather',1.9,.05,12,12,1.3,false],['light-leather',1.9,.25,12,12,1,false],['bird-leather',1.8,.1,10,10,1,false],['chinchilla-fur',6.5,.025,30,16,1,false],['foxfur',3.5,.075,20,16,1,false],['lizard-leather',2.1,.075,12,12,1,false],['elephant-leather',3,.025,14,12,1.5,false],['heavy-fur',3.3,.025,30,14,1.5,false],['rhinoceros-leather',4.2,.025,14,14,1.5,false],['thrumbofur',14,.0025,34,22,2,false],['patchleather',1.5,.075,9,9,1,false],
];
const stuff:readonly Stuff53[]=stuffRows.map(([material,value,commonality,cold,heat,hp,fabric])=>({material,value,commonality,cold,heat,hp,fabric}));
const roundFive=(value:number)=>value>200?f(roundToInt(f(value/5))*5):value;
interface Family53 {family:ApparelFamily;units:number;work:number;torso:boolean;legs:boolean;shirt:boolean;coat:boolean;head:boolean;fabricOnly?:true;commonality?:number}
// Core database order resolves equal-price ties before the global stable sort.
const families:readonly Family53[]=[
 {family:'cowboy-hat',units:25,work:1800,torso:false,legs:false,shirt:false,coat:false,head:true},
 {family:'bowler-hat',units:20,work:1800,torso:false,legs:false,shirt:false,coat:false,head:true},
 {family:'tuque',units:20,work:1200,torso:false,legs:false,shirt:false,coat:false,head:true,fabricOnly:true,commonality:.5},
 {family:'parka',units:80,work:8000,torso:true,legs:false,shirt:false,coat:true,head:false},
 {family:'pants',units:40,work:1600,torso:false,legs:true,shirt:false,coat:false,head:false},
 {family:'tshirt',units:40,work:1600,torso:true,legs:false,shirt:true,coat:false,head:false},
 {family:'shirt',units:45,work:2700,torso:true,legs:false,shirt:true,coat:false,head:false},
 {family:'duster',units:80,work:10000,torso:true,legs:true,shirt:false,coat:true,head:false},
 {family:'jacket',units:70,work:7000,torso:true,legs:false,shirt:false,coat:true,head:false},
];
function familyPairs(row:Family53):Pair53[] {
 const allowed=stuff.filter(s=>!row.fabricOnly||s.fabric),average=f(allowed.reduce((sum,s)=>sum+f(s.commonality),0)/allowed.length),multiplier=f(f(1/allowed.length)/average);
 const def=APPAREL_FAMILY_DEFINITIONS[row.family];
 return allowed.map(s=>({item:`${s.material}-${row.family}` as ApparelItem,
  price:roundFive(f(f(row.units*f(s.value))+f(row.work*f(.0036)))),
  commonality:f(f(multiplier*f(row.commonality??1))*f(s.commonality)),
  cold:f(f(def.coldFactor)*f(s.cold)),heat:f(f(def.heatFactor)*f(s.heat)),maximum:roundToInt(roundFive(f(def.hitPoints*f(s.hp)))),
  torso:row.torso,legs:row.legs,shirt:row.shirt,coat:row.coat,head:row.head,warmth:true}));
}
const catalogue=[...families.flatMap(familyPairs),{
 item:'flak-jacket',price:roundFive(f(f(f(50*f(1.5))+f(70*f(1.9))+32)+f(14000*f(.0036)))),commonality:1,cold:f(14.4),heat:3,maximum:200,
 torso:true,legs:false,shirt:false,coat:true,head:false,warmth:true,
} satisfies Pair53].sort((a,b)=>b.price-a.price);
function choose<T>(entries:readonly T[],weight:(entry:T)=>number,random:ApparelRandom53):T|undefined {
 let selected=entries[0];if(selected===undefined)return;
 let sum=f(weight(selected));
 for(const candidate of entries.slice(1)){
  const amount=f(weight(candidate)),combined=f(sum+amount);
  if(random.float(0,combined)>=sum)selected=candidate;
  sum=combined;
 }
 return selected;
}
const overlaps=(a:Pair53,b:Pair53)=>!apparelCompatible(APPAREL[a.item].coverage,APPAREL[b.item].coverage);
const sum=(entries:readonly Pair53[],read:(entry:Pair53)=>number)=>f(entries.reduce((total,row)=>total+read(row),0));
function safe(entries:readonly Pair53[],temperature:number):boolean {
 return temperature>=f(f(16-sum(entries,p=>p.cold))-10)&&temperature<=f(f(26+sum(entries,p=>p.heat))+10);
}
function satisfies(entries:readonly Pair53[],warmth:Warmth53,temperature:number,mustBeSafe:boolean):boolean {
 if(warmth==='any')return true;
 if(mustBeSafe&&!safe(entries,temperature))return false;
 return warmth==='cool'?sum(entries,p=>p.heat)>=-2:sum(entries,p=>p.cold)>=52;
}
function assemble(candidates:readonly Pair53[],money:number,nudist:boolean,random:ApparelRandom53):Pair53[] {
 const selected:Pair53[]=[];let available=[...candidates],remaining=money;
 while(!nudist&&random.value()>=f(.1)){
  const picked=choose(available,p=>p.commonality,random);if(!picked)break;
  selected.push(picked);remaining=f(remaining-picked.price);
  available=available.filter(candidate=>candidate.price<=remaining&&!selected.some(old=>overlaps(old,candidate)));
 }
 return selected;
}
function acceptable(selected:readonly Pair53[],money:number,female:boolean,warmth:Warmth53,temperature:number,attempt:number,random:ApparelRandom53):boolean {
 if(attempt<10&&random.value()<f(.85)&&sum(selected,p=>p.price)<f(money*random.float(.45,.8)))return false;
 if(attempt<20&&random.value()<f(.97)&&!selected.some(p=>p.torso))return false;
 if(attempt<30&&random.value()<f(.8)&&selected.some(p=>p.coat)&&!selected.some(p=>p.shirt))return false;
 if(attempt<50&&!satisfies(selected,warmth,temperature,attempt<17))return false;
 return attempt>=80||selected.some(p=>p.legs)&&(!female||selected.some(p=>p.torso));
}
function addFreeWarmth(selected:Pair53[],warmth:Warmth53,temperature:number,random:ApparelRandom53):void {
 if(warmth!=='warm')return;
 const replacementCold=(candidate:Pair53)=>sum(selected.filter(old=>overlaps(old,candidate)),p=>p.cold);
 const replace=(candidate:Pair53)=>{for(let i=selected.length-1;i>=0;i--)if(overlaps(selected[i]!,candidate))selected.splice(i,1);selected.push(candidate);};
 for(let attempt=0;attempt<3;attempt++){
  if(!satisfies(selected,warmth,temperature,true)){
   const candidates=catalogue.filter(p=>p.price<=193&&p.cold>0&&p.torso&&p.warmth&&replacementCold(p)<p.cold);
   const ordinary=choose(candidates.filter(p=>p.cold<40),p=>f(p.commonality/f(p.price*p.price)),random);
   let best=ordinary;
   if(!best)for(const candidate of candidates)if(!best||f(candidate.cold-replacementCold(candidate))>f(best.cold-replacementCold(best)))best=candidate;
   if(best)replace(best);
  }
  if(safe(selected,temperature))break;
 }
 if(!satisfies(selected,warmth,temperature,true)){
  const hat=choose(catalogue.filter(p=>p.price<=44&&p.warmth&&p.cold>=7&&p.head&&replacementCold(p)<p.cold),p=>f(p.commonality/f(p.price*p.price)),random);
  if(hat)replace(hat);
 }
}

/** Complete adult Villager clothing selection in a Core-only faction without
 * a stuff filter. All ten tagged definitions have generation chance one.
 * This plan exposes each true Core maximum separately. Before committing it,
 * the caller must admit that maximum wherever historical catalogue maxima
 * still differ, including rounded 1.3-stuff jackets/parkas and humanleather.
 * Pigments, quality and condition follow each accepted MakeThing in order. */
export function drawVillagerApparel53(pawn:Pick<Pawn,'appearance'|'health'|'traits'>,environment:VillagerApparelEnvironment53,random:ApparelRandom53,version:number):VillagerApparelBirth53[] {
 const money=random.float(200,400),headgear=random.value()<f(.4);
 random.integerValue();
 const sourceTemperatures=environment.twelfthTemperatures;
 const temperatures=sourceTemperatures?[f(sourceTemperatures[0]),f(sourceTemperatures[1])] as const:undefined;
 const temperature=temperatures?f(temperatures[0]):21;
 const warmth:Warmth53=temperatures?temperatures.map(t=>t<12?'warm' as const:t>20?'cool' as const:'any' as const).find(t=>t!=='any')??'any':'any';
 const candidates=catalogue.filter(p=>p.price<=money&&(headgear||!p.head));
 let selected:Pair53[]=[];
 for(let attempt=0;;attempt++){
  selected=assemble(candidates,money,!!pawn.traits?.includes('nudist'),random);
  if(acceptable(selected,money,pawn.appearance?.sex==='female',warmth,temperature,attempt,random))break;
 }
 if(!satisfies(selected,warmth,temperature,true))addFreeWarmth(selected,warmth,temperature,random);
 return selected.map(pair=>{
  const color=drawManufacturedApparelColor383(pair.item,()=>random.value());
  const apparel=newApparelState(pair.item,undefined,version);
  Object.assign(apparel,drawAssistGearState490('villager',pair.maximum,()=>random.value()));
  if(color)apparel.activeColor383=color;
  return {item:pair.item,maximum:pair.maximum,apparel,wearable:APPAREL[pair.item].coverage.parts.some(part=>!pawn.health||!partMissing(pawn.health,part))};
 });
}
export const ASSIST_VILLAGER_APPAREL_SCHEMA_498=498;
