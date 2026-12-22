import {FACTION_BACKSTORY_FILTERS_370,applyCoreBackstoryBody370} from './core-backstory-draw-370.ts';
import {HUMAN_YEAR_TICKS,initialHumanAilments} from './human-age.ts';
import {createMedicalRecord} from './injury-state.ts';
import {scenarioAfterGear655,scenarioBeforeGear655,scenarioTouchesBirth655} from './scenario-birth-655.ts';
import {startPlan655,tribalStart655} from './scenario-start-655.ts';
import {createPawnAppearance} from './pawn-appearance.ts';
import {initialRecreation} from './recreation-rules.ts';
import {coreSkillRecords372} from './skill-generation-372.ts';
import {drawStartingHumanBasics446,startingPawnKind446} from './starting-candidate-age-446.ts';
import {drawStartingShuffledBackground447,drawStartingTraits447} from './starting-bio-traits-447.ts';
import {selectStartingHead447} from './starting-head-447.ts';
import {generateStartingAddictions447,type StartingChemical447} from './starting-addictions-447.ts';
import {drawStartingSkinColor447} from './starting-skin-color-447.ts';
import {drawStartingHairColor447} from './starting-hair-color-447.ts';
import {drawStartingStyles448} from './starting-styles-448.ts';
import {startingPawn} from './starting-pawns.ts';
import {bornWimpRecord362} from './wimp-record-362.ts';
import {combineWorldSeed,WorldGenerationRandom} from './world-generation-random.ts';
import type {ClassicScenarioSelection436} from './classic-start-436.ts';
import {drawStartingShuffledName,startingNameLabel,type StartingNameContext,type StartingNameTriple} from './starting-name-bank.ts';
import {SCHEMA_VERSION,type MaterialPile,type Pawn} from './types.ts';
import {drawStartingHumanName490,STARTING_SOLID_NAMES_VERSION,type StartingNameState490} from './starting-solid-name-490.ts';
import {drawStartingSolidBio487} from './starting-solid-bio-487.ts';
import {BACKGROUND_ADULT_MIN_TICKS} from './colonist-backgrounds.ts';

interface StartingBirthOptions496 {
 native?:boolean;
 beforeHealth?:(pawn:Pawn,random:WorldGenerationRandom)=>void;
 resumeHealthAt?:number;
 deferPostGear?:boolean;
 resumePostGearAt?:number;
 onAddictions?:(chemicals:readonly StartingChemical447[])=>void;
}

/** ScenPart_PawnModifier's post-generation pass runs after GearFor: each part
 * rolls its chance again, then acts on traits, needs or worn apparel. */
export function finishStartingBirthScenario496(pawn:Pawn,scenario:ClassicScenarioSelection436,random:WorldGenerationRandom,gear?:MaterialPile[],version:number=SCHEMA_VERSION):void {
 scenarioAfterGear655(pawn,startPlan655(scenario).modifiers,random,version,gear);
}
import {NATIVE_STARTING_HUMAN_SCHEMA_496} from './native-human-identity-256.ts';
import {generateStartingInitialHealth496} from './starting-initial-health-496.ts';

/** New starts have an ACTUAL private roster counter, not a reconstruction of
 * the global Core world-generation frontier. The caller captures its boundary
 * before birth and replays it for previews and final materialization.
 *
 * Core order delivered here: component needs, gender, age, initial needs,
 * private identity-seeded head, shuffled childhood/adulthood, name, traits,
 * body, melanin/hair colours, skills, initial addictions, scenario modifiers. The head's nested stream does not advance
 * this birth stream. An installed catalogue enables the solid biography draw
 * before the shuffled branch. From 490 an installed name-only pool and explicit
 * preference input own immutable permutation snapshots. The world draft
 * supplies the names of its existing owners. Other portrait fields, age
 * ailments, relations, complete initial health and Core gear remain adapted. */
export function drawStartingCandidate447(random:WorldGenerationRandom,identity:number,scenario:ClassicScenarioSelection436,names:readonly string[],version:number=SCHEMA_VERSION,nameContext?:StartingNameContext,onName?:(name:StartingNameTriple)=>void,onNameState490?:(state:StartingNameState490)=>void,options:StartingBirthOptions496={}):Pawn {
 const boundary=random.state;
 // The Need constructor and AddNeed each initialize the same need before
 // moving to the next definition. Player starters have both Rest and Joy.
 random.float(.9,1);random.float(.9,1);random.float(.5,.6);random.float(.5,.6);
 const birth=drawStartingHumanBasics446(random,scenario);
 // GenerateRandomAge ends with the initial age-reversal interval draw even
 // in Core. Demand storage and treatment are outside a Core-only colony.
 random.integer(20,41);
 const rest=random.float(.9,1)*100,joy=random.float(.5,.6)*100;
 // Core chooses the head here, before biography and name. Its seeded nested
 // state is independent of every draw before or after this exact call site.
 const headType=selectStartingHead447(identity,birth.sex);
 // Before 490, extra transient inputs cannot change an older birth's draws.
 const generationNames=version<STARTING_SOLID_NAMES_VERSION&&nameContext?{...nameContext,nameState490:undefined,usedSingleNames490:undefined,worldNames491:undefined}:nameContext;
 const solid=version>=487&&generationNames?drawStartingSolidBio487(random,scenario,birth.sex,generationNames):undefined;
 const background=solid?{childhood:solid.childhood,...birth.age.biologicalTicks>=BACKGROUND_ADULT_MIN_TICKS?{adulthood:solid.adulthood}:{}}:
  drawStartingShuffledBackground447(random,birth.age.biologicalTicks,FACTION_BACKSTORY_FILTERS_370[startPlan655(scenario).faction]!);
 const nameDraw=!solid&&version>=STARTING_SOLID_NAMES_VERSION&&nameContext?.bank.solidNames490&&nameContext.nameState490?drawStartingHumanName490(random,birth.sex,nameContext):undefined;
 const triple=solid?.name??nameDraw?.name??(generationNames?drawStartingShuffledName(random,birth.sex,generationNames):undefined);
 if(triple)onName?.(triple);
 const nameState=nameDraw?.state??nameContext?.nameState490;
 if(version>=STARTING_SOLID_NAMES_VERSION&&nameState)onNameState490?.(nameState);
 const name=triple?startingNameLabel(triple):names[random.integer(0,names.length)]!;
 const birthSeed=combineWorldSeed(boundary.seed,boundary.counter)>>>0;
 const pawn=startingPawn(identity,name,0,0,0,joy,birthSeed);
 pawn.age=birth.age;pawn.background=background;
 if(options.native&&version>=NATIVE_STARTING_HUMAN_SCHEMA_496)pawn.nativeHuman={revision:1,startingName496:true,
  gender:birth.sex==='female'?'Female':'Male',name:{first:triple?.first??name,nick:triple?.nick??name,last:triple?.last??'',nickSet:version>=515?(triple?.nickSet515??true):true},biologicalCoreRemainder:birth.biologicalCore%10};
 pawn.appearance=createPawnAppearance(birthSeed,identity,name,birth.sex);
 pawn.appearance.headType=headType;
 delete pawn.health;
 pawn.hunger=80;pawn.rest=rest;pawn.recreation=initialRecreation(joy);
 pawn.mood=50;pawn.comfort=50;pawn.beauty=50;
 const traits=drawStartingTraits447(random,birth.sex,Math.floor(birth.age.biologicalTicks/HUMAN_YEAR_TICKS),background);
 if(traits.length)pawn.traits=traits;
 // An adulthood's BodyTypeFor is authoritative and consumes no random value.
 // Only the no-adulthood branch draws Thin versus the sexed body type.
 if(background.adulthood)applyCoreBackstoryBody370(pawn);
 else pawn.appearance.bodyType=random.value()<.5?'Thin':birth.sex==='female'?'Female':'Male';
 // GenerateGenes is between body type and skills. With no DLC installed or forced
 // genes, melanin precedes the hair gene, brightness and age-based greying.
 // Both float colours use the existing persisted RGB24 projection.
 pawn.appearance.skinColor=drawStartingSkinColor447(random);
 pawn.appearance.hairColor=drawStartingHairColor447(random,pawn.appearance.skinColor,Math.floor(birth.age.biologicalTicks/HUMAN_YEAR_TICKS));
 pawn.skills=coreSkillRecords372({draw:()=>random.value(),integer:(min,max)=>random.integer(min,max),ageYears:Math.floor(birth.age.biologicalTicks/HUMAN_YEAR_TICKS),background,traits,kind:startingPawnKind446(scenario)},-1);
 bornWimpRecord362(pawn,0);
 // GenerateInitialHediffs follows skills and relations and precedes styles.
 // Programmatic and historical constructors keep their historical health.
 if(pawn.nativeHuman){
  options.beforeHealth?.(pawn,random);
  if(options.resumeHealthAt!==undefined){
   const state=random.state;
   if(options.resumeHealthAt<state.counter)throw Error('Le flux des relations précède les compétences du candidat.');
   random=WorldGenerationRandom.fromState({seed:state.seed,counter:options.resumeHealthAt});
  }
  generateStartingInitialHealth496(pawn,scenario,random,{version,onAddictions:options.onAddictions});
 }
 else {
  const ailments=initialHumanAilments(birthSeed,identity,birth.age);
  if(ailments.length)(pawn.health??=createMedicalRecord(0)).ageAilments=ailments;
  generateStartingAddictions447(pawn,scenario,random);
 }
 if(version>=448)Object.assign(pawn.appearance,drawStartingStyles448(random,birth.sex,tribalStart655(scenario)));
 if(scenarioTouchesBirth655(scenario)){
  scenarioBeforeGear655(pawn,startPlan655(scenario).modifiers,random);
  if(!options.deferPostGear){
   const state=random.state;
   if(options.resumePostGearAt!==undefined&&options.resumePostGearAt<state.counter)throw Error('Le flux des possessions précède les affections du candidat.');
   finishStartingBirthScenario496(pawn,scenario,options.resumePostGearAt===undefined?random:WorldGenerationRandom.fromState({seed:state.seed,counter:options.resumePostGearAt}),undefined,version);
  }
 }
 return pawn;
}
