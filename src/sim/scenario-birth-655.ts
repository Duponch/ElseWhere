import {acquireImmuneDisease} from './immune-diseases-state.ts';
import {IMMUNE_DISEASE_UNIT} from './immune-diseases-rules.ts';
import {addCryptosleepSickness256} from './cryptosleep-sickness-256.ts';
import {coreBackstoryForcedTraits370} from './core-backstory-traits-370.ts';
import {FOOD_POISON_UNIT} from './food-poisoning.ts';
import {assessMedical,createMedicalRecord,medicalStatus} from './injury-state.ts';
import {HUMAN_YEAR_TICKS} from './human-age.ts';
import {MALNUTRITION_UNIT} from './malnutrition.ts';
import type {StartingChemical447} from './starting-addictions-447.ts';
import {TRAITS,traitDefsConflict,type TraitId} from './traits.ts';
import {bornWimpRecord362} from './wimp-record-362.ts';
import {startPlan655,type StartModifier655,type StartSelection655} from './scenario-start-655.ts';
import type {ScenarioHediff655} from './scenario-catalog-655.ts';
import type {MedicalRecord} from './injury-types.ts';
import type {WorldGenerationRandom} from './world-generation-random.ts';
import type {MaterialPile,Pawn} from './types.ts';

/** Schema 655: ScenPart_PawnModifier and its children, at the four moments of
 * Core: a new person before its gear (Notify_NewPawnGenerating), the same
 * after its gear (Notify_PawnGenerated), the acceptance of a starter
 * (AllowPlayerStartingPawn) and the first map (PostMapGenerate, "hide off
 * map"). Every part of a pass rolls its own chance, in the order of the
 * scenario, whether or not that pass changes anything. */
type Random=Pick<WorldGenerationRandom,'value'|'float'|'integer'|'integerValue'>;
type Context='PlayerStarter'|'NonPlayer';
const f=Math.fround,unit=(value:number)=>Math.max(0,Math.min(1,f(value)));
/** Rand.Chance: a certain or an impossible chance draws nothing. */
const chance=(random:Random,value:number):boolean=>value<=0?false:value>=1?true:random.value()<f(value);
const concerned=(part:StartModifier655,context:Context):boolean=>(part.context==='All'||part.context===context)&&!(part.hideOffMap&&context==='PlayerStarter');

type Dose={drug:'go-juice'|'flake'|'psychite-tea'|'yayo'|'smokeleaf-joint'|'wake-up'};
type Chemical='go-juice'|'psychite'|'smokeleaf'|'wake-up'|'luciferium';
const HIGHS:Readonly<Partial<Record<ScenarioHediff655,Dose['drug']>>>={GoJuiceHigh:'go-juice',FlakeHigh:'flake',PsychiteTeaHigh:'psychite-tea',YayoHigh:'yayo',SmokeleafHigh:'smokeleaf-joint',WakeUpHigh:'wake-up'};
const TOLERANCES:Readonly<Partial<Record<ScenarioHediff655,Chemical>>>={GoJuiceTolerance:'go-juice',PsychiteTolerance:'psychite',SmokeleafTolerance:'smokeleaf',WakeUpTolerance:'wake-up'};
const ADDICTIONS:Readonly<Partial<Record<ScenarioHediff655,Chemical>>>={GoJuiceAddiction:'go-juice',PsychiteAddiction:'psychite',SmokeleafAddiction:'smokeleaf',WakeUpAddiction:'wake-up',LuciferiumAddiction:'luciferium'};
/** HediffMaker.MakeHediff, its severity, then AddHediff: a health state the
 * person already has absorbs the new one (TryMergeWith adds the severities). */
export function addScenarioHediff655(record:MedicalRecord,hediff:ScenarioHediff655,severity:number,random:Random):void {
 if(severity<=0)return;
 const sum=(old:number|undefined)=>unit((old??0)+severity);
 const alcohol=()=>record.alcohol??={bornAt:record.tick,high:0,tolerance:0,hangover:0,lastDoseTick:null,dosesToday:0};
 // Need_Chemical starts between 80 and 100 %; AddNeed initializes it twice.
 const need=()=>{random.float(.8,1);return random.float(.8,1);};
 const core=(old?:{severity:number})=>({bornAtCore:record.tick*10,ageCore:0,...old,severity:sum(old?.severity)});
 const high=HIGHS[hediff],tolerance=TOLERANCES[hediff],addiction=ADDICTIONS[hediff];
 if(high){const highs=(record.drugs395??={}).highs??={};highs[high]=sum(highs[high]);return;}
 if(tolerance){const table=(record.drugs395??={}).tolerance??={};table[tolerance]=sum(table[tolerance]);return;}
 if(addiction){const table=(record.drugs395??={}).addictions??={},old=table[addiction];if(old)old.severity=sum(old.severity);else table[addiction]={severity:unit(severity),need:need()};return;}
 switch(hediff){
  case 'AlcoholHigh':{const state=alcohol();state.high=f(state.high+severity);return;}
  case 'Hangover':{const state=alcohol();state.hangover=sum(state.hangover);return;}
  case 'AlcoholTolerance':{const state=alcohol();state.tolerance=sum(state.tolerance);return;}
  case 'AlcoholAddiction':{const state=alcohol();if(state.addiction)state.addiction.severity=sum(state.addiction.severity);else state.addiction={severity:unit(severity),need:need()};return;}
  case 'AmbrosiaHigh':{const state=record.ambrosia382??={};state.high=core(state.high);return;}
  case 'AmbrosiaTolerance':{const state=record.ambrosia382??={};state.tolerance=core(state.tolerance);return;}
  case 'AmbrosiaAddiction':{const state=record.ambrosia382??={},old=state.addiction;state.addiction={...core(old),need:old?.need??need()};return;}
  // The serum works at full strength whatever its severity (one stage, no fall).
  case 'LuciferiumHigh':{const state=record.drugs395??={};(state.highs??={}).luciferium=1;state.luciferiumHealLeft397??=random.integer(15,30)*60000;return;}
  case 'CryptosleepSickness':addCryptosleepSickness256(record,random,256);return;
  case 'FoodPoisoning':record.foodPoisoning={...record.foodPoisoning??{bornAt:record.tick,cause:'unknown' as const,item:'simple-meal' as const},severity:Math.min(FOOD_POISON_UNIT,(record.foodPoisoning?.severity??0)+Math.max(1,Math.round(severity*FOOD_POISON_UNIT)))};return;
  case 'ToxicBuildup':record.toxicBuildup={...record.toxicBuildup??{bornAt:record.tick},severity:sum(record.toxicBuildup?.severity)};return;
  case 'Malnutrition':record.malnutrition=Math.min(MALNUTRITION_UNIT-1,(record.malnutrition??0)+Math.round(severity*MALNUTRITION_UNIT));return;
  case 'Malaria':{const luck=random.integer(800_000,1_200_001);if(acquireImmuneDisease(record,'malaria',luck))record.immuneDiseases!.malaria!.severity=Math.max(1,Math.round(severity*IMMUNE_DISEASE_UNIT));return;}
  default:throw Error('Unknown scenario health state: '+hediff);
 }
}
const addicted=(pawn:Pick<Pawn,'health'>,chemical:StartingChemical447):boolean=>
 !!(chemical==='alcohol'?pawn.health?.alcohol?.addiction:chemical==='ambrosia'?pawn.health?.ambrosia382?.addiction:pawn.health?.drugs395?.addictions?.[chemical]);
/** Hediff order of the accepted birth: the scenario's addictions come after
 * those of the person, in the order of the parts. */
export function scenarioAddictions655(pawn:Pick<Pawn,'health'>,born:readonly StartingChemical447[],selection:StartSelection655):readonly StartingChemical447[] {
 const all=[...born];
 for(const part of startPlan655(selection).modifiers){
  if(part.def!=='ForcedHediff')continue;
  const chemical=part.hediff==='AlcoholAddiction'?'alcohol':part.hediff==='AmbrosiaAddiction'?'ambrosia':ADDICTIONS[part.hediff];
  if(chemical&&!all.includes(chemical)&&addicted(pawn,chemical))all.push(chemical);
 }
 return all.length===born.length?born:all;
}
function forceHediff(pawn:Pawn,part:Extract<StartModifier655,{def:'ForcedHediff'}>,random:Random):void {
 addScenarioHediff655(pawn.health??=createMedicalRecord(0),part.hediff,random.float(part.min,part.max),random);
}
function setNeed(pawn:Pawn,part:Extract<StartModifier655,{def:'SetNeedLevel'}>,random:Random):void {
 const level=random.float(part.min,part.max)*100;
 if(part.need==='Food')pawn.hunger=level;
 else if(part.need==='Rest')pawn.rest=level;
 else if(part.need==='Joy')pawn.recreation.level=level;
 else pawn.mood=level;
}
/** ScenPart_ForcedTrait: the same trait at another degree is replaced; else a
 * trait that neither a backstory nor the scenario forces leaves its place,
 * the first conflicting one or one at random. No skill point comes with it. */
function forceTrait(pawn:Pawn,trait:TraitId,forced:Set<TraitId>,random:Random,schema:number):void {
 const def=TRAITS[trait].def;let traits=[...pawn.traits??[]];
 if(traits.includes(trait))return;
 if(traits.some(id=>TRAITS[id].def===def))traits=traits.filter(id=>TRAITS[id].def!==def);
 else {
  const story=new Set(coreBackstoryForcedTraits370(pawn.background,schema).map(id=>TRAITS[id].def)),free=traits.filter(id=>!forced.has(id)&&!story.has(TRAITS[id].def));
  if(free.length){const gone=free.find(id=>traitDefsConflict(def,TRAITS[id].def))??free[random.integer(0,free.length)]!;traits=traits.filter(id=>id!==gone);}
 }
 pawn.traits=[...traits,trait];forced.add(trait);
 if(pawn.health?.wimp362&&!pawn.traits.includes('wimp'))delete pawn.health.wimp362;
 bornWimpRecord362(pawn,pawn.health?.tick??0);
}
/** Notify_NewPawnGenerating. */
export function scenarioBeforeGear655(pawn:Pawn,modifiers:readonly StartModifier655[],random:Random,context:Context='PlayerStarter'):void {
 for(const part of modifiers)if(concerned(part,context)&&chance(random,part.chance)&&part.def==='ForcedHediff')forceHediff(pawn,part,random);
}
/** Notify_PawnGenerated. `gear` loses the worn apparel of a naked person. */
export function scenarioAfterGear655(pawn:Pawn,modifiers:readonly StartModifier655[],random:Random,schema:number,gear?:MaterialPile[],context:Context='PlayerStarter'):void {
 const forced=new Set<TraitId>();
 for(const part of modifiers){
  if(!concerned(part,context)||!chance(random,part.chance))continue;
  if(part.def==='ForcedTrait')forceTrait(pawn,part.trait,forced,random,schema);
  else if(part.def==='SetNeedLevel')setNeed(pawn,part,random);
  else if(part.def==='Naked'&&gear)for(let index=gear.length-1;index>=0;index--)if(gear[index]!.owner.type==='apparel')gear.splice(index,1);
 }
}
/** True when some part draws or acts while the person is still off the map. */
export const scenarioTouchesBirth655=(selection:StartSelection655,context:Context='PlayerStarter'):boolean=>startPlan655(selection).modifiers.some(part=>concerned(part,context));
/** AllowPlayerStartingPawn: the age filter, then each "hide off map" health
 * state, tried twice at its worst severity (would it kill, would it put the
 * person on the ground). */
export function scenarioAccepts655(pawn:Pawn,selection:StartSelection655,random:Random):boolean {
 const plan=startPlan655(selection);
 if(plan.ages){const years=Math.floor((pawn.age?.biologicalTicks??0)/HUMAN_YEAR_TICKS);if(years<plan.ages.min||years>plan.ages.max)return false;}
 for(const part of plan.modifiers){
  if(part.def!=='ForcedHediff'||!part.hideOffMap)continue;
  const tried=()=>{const record=structuredClone(pawn.health??createMedicalRecord(0));addScenarioHediff655(record,part.hediff,part.max,random);return record;};
  if(assessMedical(tried()).vitalFailure||medicalStatus(tried())!=='mobile')return false;
 }
 return true;
}
/** ScenPart_PawnModifier.PostMapGenerate for the people who arrive, on the
 * outer stream of the map: part after part, person after person. */
export function scenarioPostMap655(people:readonly {readonly pawn:Pawn;readonly items:MaterialPile[]}[],selection:StartSelection655,random:Random):void {
 for(const part of startPlan655(selection).modifiers){
  if(!part.hideOffMap||part.context==='NonPlayer')continue;
  for(const {pawn} of people){
   if(!chance(random,part.chance)||part.def!=='ForcedHediff')continue;
   forceHediff(pawn,part,random);
   // Pawn_HealthTracker.CheckForStateChange: such a colonist lands downed.
   if(pawn.health&&medicalStatus(pawn.health)==='downed')pawn.state='downed';
  }
 }
}
