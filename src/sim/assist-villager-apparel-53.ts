import {APPAREL,newApparelState,type ApparelItem,type ApparelState,type ApparelFamily,type ApparelMaterial} from './apparel-rules.ts';
import {APPAREL_FAMILY_DEFINITIONS} from './apparel-definitions.ts';
import {apparelCompatible} from './armor.ts';
import {drawManufacturedApparelColor383} from './apparel-active-color-383.ts';
import {drawAssistGearState490} from './assist-gear-490.ts';
import {partMissing} from './injury-state.ts';
import {roundToInt,VerseRand} from './verse-rand.ts';
import {CORE_FLAK_HELMET_PAIRS_503,METAL_FLAK_HELMET_SCHEMA_503} from './metal-flak-helmet-503.ts';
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
 /** Schema 580: the person's HomeFaction is Neolithic, so the free warm
  * layer (AddFreeWarmthAsNeeded, CorrectFactionForApparel) refuses
  * Industrial clothes and admits tribalwear. Only the Slave reads it. */
 neolithicHome580?:true;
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
function addFreeWarmth(selected:Pair53[],warmth:Warmth53,temperature:number,random:ApparelRandom53,warmthCatalogue:readonly Pair53[]=catalogue):void {
 if(warmth!=='warm')return;
 const replacementCold=(candidate:Pair53)=>sum(selected.filter(old=>overlaps(old,candidate)),p=>p.cold);
 const replace=(candidate:Pair53)=>{for(let i=selected.length-1;i>=0;i--)if(overlaps(selected[i]!,candidate))selected.splice(i,1);selected.push(candidate);};
 for(let attempt=0;attempt<3;attempt++){
  if(!satisfies(selected,warmth,temperature,true)){
   const candidates=warmthCatalogue.filter(p=>p.price<=193&&p.cold>0&&p.torso&&p.warmth&&replacementCold(p)<p.cold);
   const ordinary=choose(candidates.filter(p=>p.cold<40),p=>f(p.commonality/f(p.price*p.price)),random);
   let best=ordinary;
   if(!best)for(const candidate of candidates)if(!best||f(candidate.cold-replacementCold(candidate))>f(best.cold-replacementCold(best)))best=candidate;
   if(best)replace(best);
  }
  if(safe(selected,temperature))break;
 }
 if(!satisfies(selected,warmth,temperature,true)){
  const hat=choose(warmthCatalogue.filter(p=>p.price<=44&&p.warmth&&p.cold>=7&&p.head&&replacementCold(p)<p.cold),p=>f(p.commonality/f(p.price*p.price)),random);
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

/** Book authors use Drifter's IndustrialBasic tags and small budget. Keep
 * the ordinary full catalogue for Core's separate free-warmth pass, which
 * does not restrict its additions to the kind's apparel tags. This returns
 * the selected plan; its caller owns Drifter's distinct quality/wear draws. */
export function drawDrifterApparelPlan518(pawn:Pick<Pawn,'appearance'|'health'|'traits'>,environment:VillagerApparelEnvironment53,random:ApparelRandom53):readonly Pair53[] {
 const money=random.float(90,280),headgear=random.value()<f(.2);random.integerValue();
 const temperatures=environment.twelfthTemperatures?.map(t=>f(t)),temperature=temperatures?.[0]??21;
 const warmth:Warmth53=temperatures?temperatures.map(t=>t<12?'warm' as const:t>20?'cool' as const:'any' as const).find(t=>t!=='any')??'any':'any';
 const candidates=catalogue.filter(pair=>pair.price<=money&&(headgear||!pair.head)
  &&!pair.item.endsWith('-duster')&&!pair.item.endsWith('-jacket')&&pair.item!=='flak-jacket');
 let selected:Pair53[]=[];
 for(let attempt=0;;attempt++){
  selected=assemble(candidates,money,!!pawn.traits?.includes('nudist'),random);
  if(acceptable(selected,money,pawn.appearance?.sex==='female',warmth,temperature,attempt,random))break;
 }
 if(!satisfies(selected,warmth,temperature,true))addFreeWarmth(selected,warmth,temperature,random);
 return selected;
}

/** Schema 576: SpaceRefugeeBase (PawnKinds_Spacer.xml). IndustrialBasic
 * tags (no duster, jacket or flak jacket), apparelMoney 0~1000,
 * apparelAllowHeadgearChance 0 (its Rand.Value is still drawn), and
 * apparelIgnoreSeasons: NeededWarmth.Any and no free warm layer. A budget
 * under 0.001 takes one set without the acceptance loop, as
 * GenerateStartingApparelFor. Quality is forced Normal (no draw); the
 * condition is drawn in gearHealthRange 0.4~1.4. */
export function drawSpaceRefugeeApparel576(pawn:Pick<Pawn,'appearance'|'health'|'traits'>,environment:VillagerApparelEnvironment53,random:ApparelRandom53,version:number):VillagerApparelBirth53[] {
 void environment;
 const money=random.float(0,1000),headgear=random.value()<0;random.integerValue();
 const candidates=catalogue.filter(pair=>pair.price<=money&&(headgear||!pair.head)
  &&!pair.item.endsWith('-duster')&&!pair.item.endsWith('-jacket')&&pair.item!=='flak-jacket');
 const nudist=!!pawn.traits?.includes('nudist');
 let selected:Pair53[]=[];
 if(money<f(.001))selected=assemble(candidates,money,nudist,random);
 else for(let attempt=0;;attempt++){
  selected=assemble(candidates,money,nudist,random);
  if(acceptable(selected,money,pawn.appearance?.sex==='female','any',21,attempt,random))break;
 }
 return selected.map(pair=>{
  const color=drawManufacturedApparelColor383(pair.item,()=>random.value());
  const apparel=newApparelState(pair.item,undefined,version);
  Object.assign(apparel,drawAssistGearState490('space-refugee',pair.maximum,()=>random.value()));
  if(color)apparel.activeColor383=color;
  return {item:pair.item,maximum:pair.maximum,apparel,wearable:APPAREL[pair.item].coverage.parts.some(part=>!pawn.health||!partMissing(pawn.health,part))};
 });
}

export const ASSIST_TOWN_APPAREL_SCHEMA_504=504;
/** Core-only fixed-seed availability. The two short hashes have no collision
 * in the installed Core ThingDef database. Each definition gate is isolated
 * from the ongoing generation counter, including repeated set attempts. */
export function councilmanPackAvailable54(item:'smokepop-belt'|'firefoam-pack',fixedSeed:number):boolean {
 const shortHash=item==='smokepop-belt'?58816:37333;
 return new VerseRand(fixedSeed^shortHash^0x3D28557).chance(f(.15));
}
const flakPrice54=roundFive(f(f(f(30*f(1.5))+f(60*f(1.9))+32)+f(9000*f(.0036))));
const councilmanAdditions54:readonly Pair53[]=[
 {item:'flak-vest',price:flakPrice54,commonality:1,cold:1,heat:0,maximum:200,torso:true,legs:false,shirt:false,coat:true,head:false,warmth:true},
 {item:'flak-pants',price:flakPrice54,commonality:1,cold:f(3.5),heat:1,maximum:200,torso:false,legs:true,shirt:false,coat:false,head:false,warmth:true},
 {item:'smokepop-belt',price:f(174.96),commonality:1,cold:0,heat:0,maximum:100,torso:false,legs:false,shirt:false,coat:false,head:false,warmth:true},
 {item:'firefoam-pack',price:f(151.96),commonality:1,cold:0,heat:0,maximum:100,torso:false,legs:false,shirt:false,coat:false,head:false,warmth:true},
];
const councilmanCatalogue54=[...catalogue,...councilmanAdditions54].sort((a,b)=>b.price-a.price);
const councilmanHats54=catalogue.filter(pair=>pair.item.endsWith('-bowler-hat'));
const helmetStuffs54:readonly (readonly ['silver'|'gold'|'steel'|'plasteel'|'uranium',number,number,number])[]=[
 ['silver',1,.05,1],['gold',10,.02,.9],['steel',1.9,1,1],['plasteel',9,.05,2.2],['uranium',6,.05,1.9],
];
const helmetAverage54=f(helmetStuffs54.reduce((total,row)=>total+f(row[2]),0)/helmetStuffs54.length);
const helmetMultiplier54=f(f(1/helmetStuffs54.length)/helmetAverage54);
const guardHelmets54:readonly Pair53[]=helmetStuffs54.map(([stuff,value,commonality,workFactor])=>{
 const item=`${stuff}-simple-helmet` as const,units=stuff==='silver'||stuff==='gold'?400:40;
 return {item,price:roundFive(f(f(units*f(value))+f(f(3200*f(workFactor))*f(.0036)))),commonality:f(helmetMultiplier54*f(commonality)),
  maximum:APPAREL[item].hitPoints,cold:f(f(3)*f(.15)),heat:0,torso:false,legs:false,shirt:false,coat:false,head:true,warmth:true};
});
const guardCatalogue54=[...councilmanCatalogue54,...guardHelmets54,{
 item:'psychic-foil-helmet',price:250,commonality:f(.1),maximum:80,cold:2,heat:1,torso:false,legs:false,shirt:false,coat:false,head:true,warmth:true,
} satisfies Pair53].sort((a,b)=>b.price-a.price);
const mercenaryCatalogue54=[...guardCatalogue54,...CORE_FLAK_HELMET_PAIRS_503.map(pair=>({
 item:pair.item,price:pair.price,commonality:pair.commonality,maximum:pair.hitPoints,cold:pair.coldInsulation,heat:pair.heatInsulation,
 torso:false,legs:false,shirt:false,coat:false,head:true,warmth:true,
} satisfies Pair53))].sort((a,b)=>b.price-a.price);
type ClosedTownMercenaryKind54='town-guard'|'town-councilman'|'mercenary-gunner'|'town-trader';

/** FirefoampopPack is the only no-quality Thing in these two closed sets.
 * Its represented normal marker is fixed and consumes no quality draw. */
export function drawTownApparelGearState54(kind:ClosedTownMercenaryKind54,item:ApparelItem,maximum:number,draw:()=>number):ReturnType<typeof drawAssistGearState490> {
 if(item!=='firefoam-pack')return drawAssistGearState490(kind,maximum,draw);
 if(maximum!==100)throw Error('Firefoam pack lost its actual Core maximum');
 if(kind==='town-councilman'||kind==='town-trader')return {quality:'normal',hitPoints:maximum};
 const minimum=f(kind==='town-guard'?.6:.7),maximumFraction=f(kind==='town-guard'?2:3.2);
 const fraction=f(f(draw())*(maximumFraction-minimum)+minimum);
 return {quality:'normal',hitPoints:fraction<1?Math.max(1,roundToInt(f(fraction*maximum))):maximum};
}
function townBirths54(selected:readonly Pair53[],kind:ClosedTownMercenaryKind54,pawn:Pick<Pawn,'health'>,random:ApparelRandom53,version:number):VillagerApparelBirth53[] {
 return selected.map(pair=>{
  const color=drawManufacturedApparelColor383(pair.item,()=>random.value()),apparel=newApparelState(pair.item,undefined,version);
  Object.assign(apparel,drawTownApparelGearState54(kind,pair.item,pair.maximum,()=>random.value()));
  if(color)apparel.activeColor383=color;
  return {item:pair.item,maximum:pair.maximum,apparel,wearable:APPAREL[pair.item].coverage.parts.some(part=>!pawn.health||!partMissing(pawn.health,part))};
 });
}
function assembleCouncilman54(candidates:readonly Pair53[],money:number,nudist:boolean,random:ApparelRandom53):Pair53[] {
 return assembleRequired54(candidates,money,nudist,[councilmanHats54],random);
}
function assembleRequired54(candidates:readonly Pair53[],money:number,nudist:boolean,requirements:readonly (readonly Pair53[])[],random:ApparelRandom53):Pair53[] {
 // Required apparel is selected anew on EVERY set attempt, outside the
 // optional apparel money limit and before the Nudist/early-stop gates.
 const selected:Pair53[]=[];let remaining=money;
 for(const requirement of requirements){
  const required=choose(requirement.filter(pair=>!selected.some(old=>overlaps(old,pair))),pair=>pair.commonality,random);
  if(required){selected.push(required);remaining=f(remaining-required.price);}
 }
 let available=candidates.filter(pair=>!selected.some(old=>overlaps(old,pair)));
 // Core does not filter the first optional pick by the remaining budget
 // after required apparel; it applies that filter after the first pick.
 while(!nudist&&random.value()>=f(.1)){
  const picked=choose(available,pair=>pair.commonality,random);if(!picked)break;
  selected.push(picked);remaining=f(remaining-picked.price);
  available=available.filter(pair=>pair.price<=remaining&&!selected.some(old=>overlaps(old,pair)));
 }
 return selected;
}

/** Closed Town_Councilman selection in a Core faction without a stuff filter.
 * OutlanderBase's IndustrialBasic/IndustrialAdvanced tags are inherited;
 * this kind adds IndustrialMilitaryBasic and BeltDefensePop. Its required
 * BowlerHat occupies UpperHead before optional selection, excluding all
 * simple/foil helmets. No unrepresented helmet is removed by a money hack.
 * Apparel_PlateArmor and advanced military armor are outside these tags.
 * Required hats survive Nudist; warmth may replace them only afterward.
 * Pigments precede per-Thing quality. FirefoampopPack has no CompQuality and
 * its full-condition range consumes no draw, unlike the quality-bearing pack.
 * As with Villager, true maxima are returned for explicit caller projection. */
export function drawCouncilmanApparel54(pawn:Pick<Pawn,'appearance'|'health'|'traits'>,environment:VillagerApparelEnvironment53,random:ApparelRandom53,version:number):VillagerApparelBirth53[] {
 const money=random.float(700,1200);
 random.value(); // Direct headgear comparison at chance one still reads Value.
 const fixedSeed=random.integerValue();
 const temperatures=environment.twelfthTemperatures?.map(t=>f(t));
 const temperature=temperatures?.[0]??21;
 const warmth:Warmth53=temperatures?temperatures.map(t=>t<12?'warm' as const:t>20?'cool' as const:'any' as const).find(t=>t!=='any')??'any':'any';
 const candidates=councilmanCatalogue54.filter(pair=>pair.price<=money
  &&(pair.item!=='smokepop-belt'&&pair.item!=='firefoam-pack'||councilmanPackAvailable54(pair.item,fixedSeed)));
 let selected:Pair53[]=[];
 for(let attempt=0;;attempt++){
  selected=assembleCouncilman54(candidates,money,!!pawn.traits?.includes('nudist'),random);
  if(acceptable(selected,money,pawn.appearance?.sex==='female',warmth,temperature,attempt,random))break;
 }
 if(!satisfies(selected,warmth,temperature,true))addFreeWarmth(selected,warmth,temperature,random);
 return townBirths54(selected,'town-councilman',pawn,random,version);
}

/** Town_Guard adds only IndustrialMilitaryBasic and BeltDefensePop to the
 * two inherited Outlander tags. Its five simple-helmet stuffs and foil helm
 * are all present; AdvancedHelmet is IndustrialMilitaryAdvanced, absent here.
 * A gold simple helmet remains in the normalization despite its price being
 * above every $400–600 guard budget. There are no required apparel pieces. */
export function drawTownGuardApparel54(pawn:Pick<Pawn,'appearance'|'health'|'traits'>,environment:VillagerApparelEnvironment53,random:ApparelRandom53,version:number):VillagerApparelBirth53[] {
 const money=random.float(400,600),headgear=random.value()<f(.4),fixedSeed=random.integerValue();
 const temperatures=environment.twelfthTemperatures?.map(t=>f(t));
 const temperature=temperatures?.[0]??21;
 const warmth:Warmth53=temperatures?temperatures.map(t=>t<12?'warm' as const:t>20?'cool' as const:'any' as const).find(t=>t!=='any')??'any':'any';
 const candidates=guardCatalogue54.filter(pair=>pair.price<=money&&(headgear||!pair.head)
  &&(pair.item!=='smokepop-belt'&&pair.item!=='firefoam-pack'||councilmanPackAvailable54(pair.item,fixedSeed)));
 let selected:Pair53[]=[];
 for(let attempt=0;;attempt++){
  selected=assemble(candidates,money,!!pawn.traits?.includes('nudist'),random);
  if(acceptable(selected,money,pawn.appearance?.sex==='female',warmth,temperature,attempt,random))break;
 }
 if(!satisfies(selected,warmth,temperature,true))addFreeWarmth(selected,warmth,temperature,random);
 return townBirths54(selected,'town-guard',pawn,random,version);
}

/** Mercenary_Gunner's five tags are the guard's complete set plus
 * IndustrialMilitaryAdvanced, adding only Apparel_AdvancedHelmet's five
 * metal pairs. Marine/recon armor and helmets require SpacerMilitary and
 * are outside this kind's tags. Gold remains in commonality normalization
 * although its price exceeds the whole $1000–1500 range. Inventory options,
 * combat drugs and weapon biocoding belong to the subsequent birth stages. */
export function drawMercenaryGunnerApparel54(pawn:Pick<Pawn,'appearance'|'health'|'traits'>,environment:VillagerApparelEnvironment53,random:ApparelRandom53,version:number):VillagerApparelBirth53[] {
 if(version<METAL_FLAK_HELMET_SCHEMA_503)throw Error('Closed mercenary apparel requires the complete Core metal flak-helmet catalogue');
 const money=random.float(1000,1500),headgear=random.value()<f(.5),fixedSeed=random.integerValue();
 const temperatures=environment.twelfthTemperatures?.map(t=>f(t));
 const temperature=temperatures?.[0]??21;
 const warmth:Warmth53=temperatures?temperatures.map(t=>t<12?'warm' as const:t>20?'cool' as const:'any' as const).find(t=>t!=='any')??'any':'any';
 const candidates=mercenaryCatalogue54.filter(pair=>pair.price<=money&&(headgear||!pair.head)
  &&(pair.item!=='smokepop-belt'&&pair.item!=='firefoam-pack'||councilmanPackAvailable54(pair.item,fixedSeed)));
 let selected:Pair53[]=[];
 for(let attempt=0;;attempt++){
  selected=assemble(candidates,money,!!pawn.traits?.includes('nudist'),random);
  if(acceptable(selected,money,pawn.appearance?.sex==='female',warmth,temperature,attempt,random))break;
 }
 if(!satisfies(selected,warmth,temperature,true))addFreeWarmth(selected,warmth,temperature,random);
 return townBirths54(selected,'mercenary-gunner',pawn,random,version);
}

/** Schema 575: Town_Trader inherits OutlanderBase's IndustrialBasic and
 * IndustrialAdvanced tags and adds IndustrialMilitaryBasic,
 * IndustrialMilitaryAdvanced and BeltDefensePop (the mercenary gunner's five
 * tags), with $400–600 and a required BowlerHat that occupies UpperHead
 * before the optional selection, as for the councilman. Its headgear chance
 * is the default one (still read), its gear always full and Normal. */
export function drawTownTraderApparel575(pawn:Pick<Pawn,'appearance'|'health'|'traits'>,environment:VillagerApparelEnvironment53,random:ApparelRandom53,version:number):VillagerApparelBirth53[] {
 const money=random.float(400,600);
 random.value(); // Direct headgear comparison at chance one still reads Value.
 const fixedSeed=random.integerValue();
 const temperatures=environment.twelfthTemperatures?.map(t=>f(t));
 const temperature=temperatures?.[0]??21;
 const warmth:Warmth53=temperatures?temperatures.map(t=>t<12?'warm' as const:t>20?'cool' as const:'any' as const).find(t=>t!=='any')??'any':'any';
 const candidates=mercenaryCatalogue54.filter(pair=>pair.price<=money
  &&(pair.item!=='smokepop-belt'&&pair.item!=='firefoam-pack'||councilmanPackAvailable54(pair.item,fixedSeed)));
 let selected:Pair53[]=[];
 for(let attempt=0;;attempt++){
  selected=assembleCouncilman54(candidates,money,!!pawn.traits?.includes('nudist'),random);
  if(acceptable(selected,money,pawn.appearance?.sex==='female',warmth,temperature,attempt,random))break;
 }
 if(!satisfies(selected,warmth,temperature,true))addFreeWarmth(selected,warmth,temperature,random);
 return townBirths54(selected,'town-trader',pawn,random,version);
}

export const ASSIST_TRIBAL_APPAREL_SCHEMA_505=505;
export type ClosedTribalApparelKind55='tribal-breacher'|'tribal-penitent'|'tribal-archer'|'tribal-warrior'|'tribal-hunter'|'tribal-heavy-archer'|'tribal-berserker'|'tribal-chief-ranged'|'tribal-chief-melee'|'tribal-trader';
export const hasClosedTribalApparel55=(kind:string):kind is ClosedTribalApparelKind55=>Object.hasOwn(tribalProfiles55,kind);
const tribalwearFamily55:Family53={family:'tribalwear',units:60,work:1800,torso:true,legs:true,shirt:true,coat:false,head:false};
const tribalwearPairs55=familyPairs(tribalwearFamily55);
const tribalCatalogue55=[...tribalwearPairs55,...catalogue.filter(pair=>pair.item.endsWith('-parka'))].sort((a,b)=>b.price-a.price);
// For Neolithic home factions, free warmth can use the basic Medieval
// clothes too; the faction check rejects Industrial FlakJacket. Tribalwear
// precedes Parka in the real ThingDef order and also participates in warmth.
const tribalWarmthCatalogue55=[...families.slice(0,3).flatMap(familyPairs),...tribalwearPairs55,...families.slice(3).flatMap(familyPairs)].sort((a,b)=>b.price-a.price);
const warVeilPairs55=familyPairs({family:'war-veil',units:20,work:1400,torso:false,legs:false,shirt:false,coat:false,head:true,fabricOnly:true})
 .map(pair=>({...pair,warmth:false})).sort((a,b)=>b.price-a.price);
const headdressPairs55=familyPairs({family:'tribal-headdress',units:50,work:6000,torso:false,legs:false,shirt:false,coat:false,head:true,fabricOnly:true}).sort((a,b)=>b.price-a.price);
const warMaskPairs55:readonly Pair53[]=[{
 item:'wood-war-mask',price:f(f(25*f(1.2))+f(f(3000*f(.7))*f(.0036))),commonality:1,maximum:52,
 cold:f(f(8)*f(.05)),heat:f(f(4)*f(.05)),torso:false,legs:false,shirt:false,coat:false,head:true,warmth:true,
}];
const plateStuffs55:readonly (readonly ['silver'|'gold'|'steel'|'plasteel'|'wood'|'uranium',number,number,number,number,number])[]=[
 ['silver',1,.05,1,.7,3],['gold',10,.02,.9,.6,3],['steel',1.9,1,1,1,3],['plasteel',9,.05,2.2,2.8,3],['wood',1.2,1,.7,.65,8],['uranium',6,.05,1.9,2.5,3],
];
const plateAverage55=f(plateStuffs55.reduce((sum,row)=>sum+f(row[2]),0)/plateStuffs55.length),plateMultiplier55=f(f(1/plateStuffs55.length)/plateAverage55);
const platePairs55:readonly Pair53[]=plateStuffs55.map(([stuff,value,commonality,workFactor,hpFactor,cold])=>{
 const units=stuff==='silver'||stuff==='gold'?1700:170,weight=f(plateMultiplier55*f(commonality));
 return {item:`${stuff}-plate-armor` as const,price:roundFive(f(f(units*f(value))+f(f(38000*f(workFactor))*f(.0036)))),
  commonality:stuff==='wood'?f(weight*f(.01)):weight,maximum:roundToInt(roundFive(f(f(290)*f(hpFactor)))),cold,heat:0,
  torso:true,legs:true,shirt:false,coat:true,head:false,warmth:true};
}).sort((a,b)=>b.price-a.price);
const tribalProfiles55:Readonly<Record<ClosedTribalApparelKind55,{money:readonly [number,number];required:readonly (readonly Pair53[])[]}>>={
 // Schema 622: Tribal_Breacher, 200~300 and a required war veil as the warrior.
 'tribal-breacher':{money:[200,300],required:[warVeilPairs55]},
 'tribal-penitent':{money:[50,100],required:[]},
 'tribal-archer':{money:[180,350],required:[]},
 'tribal-warrior':{money:[200,300],required:[warVeilPairs55]},
 'tribal-hunter':{money:[200,300],required:[warVeilPairs55]},
 'tribal-heavy-archer':{money:[200,550],required:[warMaskPairs55]},
 'tribal-berserker':{money:[200,550],required:[warMaskPairs55]},
 'tribal-chief-ranged':{money:[450,750],required:[headdressPairs55,platePairs55]},
 'tribal-chief-melee':{money:[450,750],required:[headdressPairs55,platePairs55]},
 // Schema 575: Tribal_Hunter's money, its required list replaced (Inherit="False") by the headdress.
 'tribal-trader':{money:[200,300],required:[headdressPairs55]},
};

/** Closed adult Core tribal branch: only the Neolithic optional tag, all
 * 29 Fabric/Leathery stuffs, plus the kind's ordered required definitions.
 * Required pieces do not use the budget/optional tags/headgear gate. Their
 * full-pool reservoir runs again on each attempt, even for a Nudist. Chiefs
 * select Headdress then PlateArmor; wood plate's derp weight is applied only
 * AFTER normalization over all six allowed stuffs. No bill filter applies.
 * Headgear's inherited chance one still reads Value even though neither
 * optional tagged definition is headgear. Poverty may leave no affordable pair; Core
 * keeps all 81 attempts and may accept a naked set before free warmth.
 * Wood WarMask's true heat insulation is .2 in set acceptance, while the
 * historical catalogue projects it to zero. Historical textile maxima also
 * remain explicit caller projections. Veil/headdress have no color generator,
 * so none is invented for Cloth; existing authored material palettes remain. */
export function drawClosedTribalApparel55(kind:ClosedTribalApparelKind55,pawn:Pick<Pawn,'appearance'|'health'|'traits'>,environment:VillagerApparelEnvironment53,random:ApparelRandom53,version:number):VillagerApparelBirth53[] {
 if(!hasClosedTribalApparel55(kind))throw Error('Tribal apparel requires its complete original PawnKind set');
 const profile=tribalProfiles55[kind],money=random.float(...profile.money);
 random.value();random.integerValue();
 const temperatures=environment.twelfthTemperatures?.map(t=>f(t));
 const temperature=temperatures?.[0]??21;
 const warmth:Warmth53=temperatures?temperatures.map(t=>t<12?'warm' as const:t>20?'cool' as const:'any' as const).find(t=>t!=='any')??'any':'any';
 const candidates=tribalCatalogue55.filter(pair=>pair.price<=money);
 let selected:Pair53[]=[];
 for(let attempt=0;;attempt++){
  selected=assembleRequired54(candidates,money,!!pawn.traits?.includes('nudist'),profile.required,random);
  if(acceptable(selected,money,pawn.appearance?.sex==='female',warmth,temperature,attempt,random))break;
 }
 if(!satisfies(selected,warmth,temperature,true))addFreeWarmth(selected,warmth,temperature,random,tribalWarmthCatalogue55);
 return selected.map(pair=>{
  const color=drawManufacturedApparelColor383(pair.item,()=>random.value()),apparel=newApparelState(pair.item,undefined,version);
  Object.assign(apparel,drawAssistGearState490(kind,pair.maximum,()=>random.value()));
  if(color)apparel.activeColor383=color;
  return {item:pair.item,maximum:pair.maximum,apparel,wearable:APPAREL[pair.item].coverage.parts.some(part=>!pawn.health||!partMissing(pawn.health,part))};
 });
}

/** Schema 571: the Core pirate faction's kinds (PawnKinds_Pirate/_Mercenary),
 * each selected from the apparel its tags admit, with its money, headgear
 * chance and required apparel. Thrasher's extra Outlander tag matches no
 * Core apparel. Free warmth keeps Core's untagged pass. */
export const PIRATE_APPAREL_SCHEMA_571=571;
export type PirateApparelKind571='thrasher'|'scavenger'|'pirate'|'grenadier-destructive'|'grenadier-emp'|'grenadier-smoke'|'mercenary-heavy'|'mercenary-slasher'|'mercenary-sniper'|'mercenary-elite'|'pirate-boss';
const valueFromCost571=(workCore:number,costs:readonly (readonly [number,number])[]):number=>{
 let cost=0;for(const [units,value] of costs)cost=f(cost+f(units*f(value)));
 return f(cost+f(f(workCore)*f(.0036)));
};
// SpacerMilitary: marine and recon armor and helmets (generateCommonality 2).
const spacerPairs571:readonly Pair53[]=([
 ['marine-armor',valueFromCost571(60000,[[4,200],[100,9],[20,6]])],['recon-armor',valueFromCost571(45000,[[3,200],[80,9],[10,6]])],
 ['marine-helmet',valueFromCost571(21000,[[1,200],[40,9]])],['recon-helmet',valueFromCost571(15750,[[1,200],[30,9]])],
] as const).map(([item,value])=>{
 const def=APPAREL[item],head=item.endsWith('-helmet');
 return {item,price:roundFive(value),commonality:2,cold:f(def.coldInsulation),heat:f(def.heatInsulation),maximum:def.hitPoints,
  torso:!head,legs:!head,shirt:false,coat:!head,head,warmth:true};
});
const shieldBelt571:Pair53={item:'shield-belt',price:roundFive(valueFromCost571(14000,[[2,32],[50,1.9],[20,9]])),commonality:1,cold:0,heat:0,
 maximum:APPAREL['shield-belt'].hitPoints,torso:false,legs:false,shirt:false,coat:false,head:false,warmth:true};
const withoutPops571=(pairs:readonly Pair53[])=>pairs.filter(pair=>pair.item!=='smokepop-belt'&&pair.item!=='firefoam-pack');
const pirateSets571={
 // IndustrialBasic + IndustrialAdvanced.
 scav:catalogue,
 // + IndustrialMilitaryBasic + IndustrialMilitaryAdvanced.
 pirate:withoutPops571(mercenaryCatalogue54),
 // + IndustrialMilitaryBasic + BeltDefensePop (the guard's tags).
 grenadier:guardCatalogue54,
 // + both military tags + BeltDefensePop (the mercenary gunner's tags).
 merc:mercenaryCatalogue54,
 plain:withoutPops571(mercenaryCatalogue54),
 // + SpacerMilitary.
 elite:[...mercenaryCatalogue54,...spacerPairs571].sort((a,b)=>b.price-a.price),
} as const;
const pirateApparel571:Readonly<Record<PirateApparelKind571,{set:keyof typeof pirateSets571;money:readonly [number,number];headgear:number;belt?:true}>>={
 thrasher:{set:'scav',money:[300,800],headgear:.4},
 scavenger:{set:'scav',money:[300,500],headgear:.4},
 pirate:{set:'pirate',money:[400,1000],headgear:.7},
 'grenadier-destructive':{set:'grenadier',money:[400,700],headgear:.5},
 'grenadier-emp':{set:'grenadier',money:[400,700],headgear:.5},
 'grenadier-smoke':{set:'grenadier',money:[400,700],headgear:.5},
 'mercenary-heavy':{set:'merc',money:[200,350],headgear:.5},
 'mercenary-slasher':{set:'plain',money:[300,1400],headgear:0,belt:true},
 'mercenary-sniper':{set:'plain',money:[1000,1500],headgear:.5},
 'mercenary-elite':{set:'elite',money:[2500,3500],headgear:.9},
 'pirate-boss':{set:'elite',money:[2500,3500],headgear:.9},
};
export const hasPirateApparel571=(kind:unknown):kind is PirateApparelKind571=>typeof kind==='string'&&Object.hasOwn(pirateApparel571,kind);
export function drawPirateApparel571(kind:PirateApparelKind571,pawn:Pick<Pawn,'appearance'|'health'|'traits'>,environment:VillagerApparelEnvironment53,random:ApparelRandom53,version:number):VillagerApparelBirth53[] {
 const spec=pirateApparel571[kind];
 const money=random.float(spec.money[0],spec.money[1]);
 const headgear=random.value()<f(spec.headgear),fixedSeed=random.integerValue();
 const temperatures=environment.twelfthTemperatures?.map(t=>f(t));
 const temperature=temperatures?.[0]??21;
 const warmth:Warmth53=temperatures?temperatures.map(t=>t<12?'warm' as const:t>20?'cool' as const:'any' as const).find(t=>t!=='any')??'any':'any';
 const candidates=pirateSets571[spec.set].filter(pair=>pair.price<=money&&(headgear||!pair.head)
  &&(pair.item!=='smokepop-belt'&&pair.item!=='firefoam-pack'||councilmanPackAvailable54(pair.item,fixedSeed)));
 const nudist=!!pawn.traits?.includes('nudist');
 let selected:Pair53[]=[];
 for(let attempt=0;;attempt++){
  selected=spec.belt?assembleRequired54(candidates,money,nudist,[[shieldBelt571]],random):assemble(candidates,money,nudist,random);
  if(acceptable(selected,money,pawn.appearance?.sex==='female',warmth,temperature,attempt,random))break;
 }
 if(!satisfies(selected,warmth,temperature,true))addFreeWarmth(selected,warmth,temperature,random);
 return selected.map(pair=>{
  const color=drawManufacturedApparelColor383(pair.item,()=>random.value()),apparel=newApparelState(pair.item,undefined,version);
  // FirefoampopPack has no CompQuality: its condition alone is drawn.
  Object.assign(apparel,drawAssistGearState490(kind,pair.maximum,()=>random.value(),pair.item!=='firefoam-pack'));
  if(color)apparel.activeColor383=color;
  return {item:pair.item,maximum:pair.maximum,apparel,wearable:APPAREL[pair.item].coverage.parts.some(part=>!pawn.health||!partMissing(pawn.health,part))};
 });
}
/** Schema 580: Core Slave (PawnKinds_Special.xml), the captive who wants to
 * join (PrisonerWillingToJoinQuestUtility.GeneratePrisoner): IndustrialBasic
 * only, apparelMoney 0~350, apparelAllowHeadgearChance 0 (its Value is still
 * read), apparelIgnoreSeasons with ForceAddFreeWarmLayerIfNeeded: of the site
 * tile's needed warmth only Warm survives (ApparelWarmthNeededNow), and the
 * free warm layer then follows when the set leaves it unsatisfied, among the
 * clothes of the captor HomeFaction's tech level. Same candidate set and
 * sequence as the space refugee (schema 576), quality Poor, wear 0.2~0.8. */
export function drawSlaveApparel580(pawn:Pick<Pawn,'appearance'|'health'|'traits'>,environment:VillagerApparelEnvironment53,random:ApparelRandom53,version:number):VillagerApparelBirth53[] {
 const money=random.float(0,350),headgear=random.value()<0;random.integerValue();
 const sourceTemperatures=environment.twelfthTemperatures;
 const temperatures=sourceTemperatures?[f(sourceTemperatures[0]),f(sourceTemperatures[1])] as const:undefined;
 const temperature=temperatures?f(temperatures[0]):21;
 const seasonal:Warmth53=temperatures?temperatures.map(t=>t<12?'warm' as const:t>20?'cool' as const:'any' as const).find(t=>t!=='any')??'any':'any';
 const warmth:Warmth53=seasonal==='warm'?'warm':'any';
 const candidates=catalogue.filter(pair=>pair.price<=money&&(headgear||!pair.head)
  &&!pair.item.endsWith('-duster')&&!pair.item.endsWith('-jacket')&&pair.item!=='flak-jacket');
 const nudist=!!pawn.traits?.includes('nudist');
 let selected:Pair53[]=[];
 if(money<f(.001))selected=assemble(candidates,money,nudist,random);
 else for(let attempt=0;;attempt++){
  selected=assemble(candidates,money,nudist,random);
  if(acceptable(selected,money,pawn.appearance?.sex==='female',warmth,temperature,attempt,random))break;
 }
 if(!satisfies(selected,warmth,temperature,true))addFreeWarmth(selected,warmth,temperature,random,environment.neolithicHome580?tribalWarmthCatalogue55:catalogue);
 return selected.map(pair=>{
  const color=drawManufacturedApparelColor383(pair.item,()=>random.value());
  const apparel=newApparelState(pair.item,undefined,version);
  Object.assign(apparel,drawAssistGearState490('slave',pair.maximum,()=>random.value()));
  if(color)apparel.activeColor383=color;
  return {item:pair.item,maximum:pair.maximum,apparel,wearable:APPAREL[pair.item].coverage.parts.some(part=>!pawn.health||!partMissing(pawn.health,part))};
 });
}
/** Schema 591: Core AncientSoldier (PawnKinds_Spacer.xml), the occupant of an
 * ancient cryptosleep casket. Its six tags (IndustrialBasic,
 * IndustrialAdvanced, IndustrialMilitaryBasic, IndustrialMilitaryAdvanced,
 * SpacerMilitary, BeltDefensePop) are the elite set's; apparelMoney 0~3800;
 * apparelAllowHeadgearChance 0 (its Value is still read); apparelIgnoreSeasons
 * and a casket request that does not force a free warm layer: NeededWarmth.Any.
 * A budget under 0.001 takes one set without the acceptance loop. Quality and
 * condition: default itemQuality Normal and gearHealthRange 1~1, the facts of
 * the elite mercenary. */
export function drawAncientSoldierApparel591(pawn:Pick<Pawn,'appearance'|'health'|'traits'>,random:ApparelRandom53,version:number):VillagerApparelBirth53[] {
 const money=random.float(0,3800),headgear=random.value()<0,fixedSeed=random.integerValue();
 const candidates=pirateSets571.elite.filter(pair=>pair.price<=money&&(headgear||!pair.head)
  &&(pair.item!=='smokepop-belt'&&pair.item!=='firefoam-pack'||councilmanPackAvailable54(pair.item,fixedSeed)));
 const nudist=!!pawn.traits?.includes('nudist');
 let selected:Pair53[]=[];
 if(money<f(.001))selected=assemble(candidates,money,nudist,random);
 else for(let attempt=0;;attempt++){
  selected=assemble(candidates,money,nudist,random);
  if(acceptable(selected,money,pawn.appearance?.sex==='female','any',21,attempt,random))break;
 }
 return selected.map(pair=>{
  const color=drawManufacturedApparelColor383(pair.item,()=>random.value()),apparel=newApparelState(pair.item,undefined,version);
  Object.assign(apparel,drawAssistGearState490('mercenary-elite',pair.maximum,()=>random.value(),pair.item!=='firefoam-pack'));
  if(color)apparel.activeColor383=color;
  return {item:pair.item,maximum:pair.maximum,apparel,wearable:APPAREL[pair.item].coverage.parts.some(part=>!pawn.health||!partMissing(pawn.health,part))};
 });
}

/** Schema 598: StrangerInBlack (PawnKinds_Special.xml). The OutlanderBase
 * tags IndustrialBasic and IndustrialAdvanced with apparelMoney 0~0 (no draw,
 * and no optional piece is affordable), and five required pieces drawn by
 * stuff commonality on every set attempt, in the def's order: CollarShirt,
 * Pants, Duster, FlakVest, CowboyHat. Free warmth as for every kind that does
 * not ignore seasons. Per piece, the MakeThing pigment, then
 * PostProcessGeneratedGear (itemQuality Good within Awful..Excellent; gear
 * health 1~1 consumes nothing), then PostProcessApparel's apparelColor
 * (0.2, 0.2, 0.2) over the pigment. */
const strangerRequired598:readonly (readonly Pair53[])[]=[
 catalogue.filter(pair=>pair.item.endsWith('-shirt')&&!pair.item.endsWith('-tshirt')),
 catalogue.filter(pair=>pair.item.endsWith('-pants')),
 catalogue.filter(pair=>pair.item.endsWith('-duster')),
 [councilmanAdditions54[0]!],
 catalogue.filter(pair=>pair.item.endsWith('-cowboy-hat')),
];
const STRANGER_COLOR_598=Object.freeze({r:f(.2),g:f(.2),b:f(.2),a:1});
export function drawStrangerInBlackApparel598(pawn:Pick<Pawn,'appearance'|'health'|'traits'>,environment:VillagerApparelEnvironment53,random:ApparelRandom53,version:number):VillagerApparelBirth53[] {
 const money=random.float(0,0);
 random.value(); // Direct headgear comparison at chance one still reads Value.
 random.integerValue(); // The generateAllowChance seed, unused by these tags.
 const temperatures=environment.twelfthTemperatures?.map(t=>f(t));
 const temperature=temperatures?.[0]??21;
 const warmth:Warmth53=temperatures?temperatures.map(t=>t<12?'warm' as const:t>20?'cool' as const:'any' as const).find(t=>t!=='any')??'any':'any';
 let selected:Pair53[]=[];
 for(let attempt=0;;attempt++){
  selected=assembleRequired54([],money,!!pawn.traits?.includes('nudist'),strangerRequired598,random);
  if(acceptable(selected,money,pawn.appearance?.sex==='female',warmth,temperature,attempt,random))break;
 }
 if(!satisfies(selected,warmth,temperature,true))addFreeWarmth(selected,warmth,temperature,random);
 return selected.map(pair=>{
  drawManufacturedApparelColor383(pair.item,()=>random.value());
  const apparel=newApparelState(pair.item,undefined,version),value=random.value();
  apparel.quality=value<f(.1)?'normal':value<f(.2)?'excellent':'good';
  apparel.activeColor383={...STRANGER_COLOR_598};
  return {item:pair.item,maximum:pair.maximum,apparel,wearable:APPAREL[pair.item].coverage.parts.some(part=>!pawn.health||!partMissing(pawn.health,part))};
 });
}
