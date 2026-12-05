import {applyCoreBackstoryBody370,backstoryFiltersFor370} from './core-backstory-draw-370.ts';
import {BACKGROUND_ADULT_MIN_TICKS} from './colonist-backgrounds.ts';
import {drawStartingShuffledBackground447,drawStartingTraits447} from './starting-bio-traits-447.ts';
import {drawStartingSolidBio487} from './starting-solid-bio-487.ts';
import {drawStartingHumanName490,type StartingNameState490} from './starting-solid-name-490.ts';
import {drawStartingShuffledName,type StartingNameContext,type StartingNameTriple} from './starting-name-bank.ts';
import {drawStartingSkinColor447} from './starting-skin-color-447.ts';
import {drawStartingHairColor447} from './starting-hair-color-447.ts';
import {drawStartingStyles448} from './starting-styles-448.ts';
import {selectStartingHead447} from './starting-head-447.ts';
import {generateStartingInitialHealth496} from './starting-initial-health-496.ts';
import {makeStartingRelativeGear54,STARTING_RELATIVE_GEAR_SCHEMA_500} from './starting-relative-gear-54.ts';
import type {StartingChemical447} from './starting-addictions-447.ts';
import {medicalStatus} from './injury-state.ts';
import {startingPawn} from './starting-pawns.ts';
import {createPawnAppearance} from './pawn-appearance.ts';
import {coreSkillRecords372} from './skill-generation-372.ts';
import {bornWimpRecord362} from './wimp-record-362.ts';
import {bindBornHumanFaction259} from './world-affiliation-259.ts';
import {nativeHumanNameLabel256} from './native-human-identity-256.ts';
import {WORLD_FACTION_TECH_LEVEL_259} from './world-faction-catalog.ts';
import {WorldGenerationRandom,combineWorldSeed} from './world-generation-random.ts';
import type {WorldFactionRegistry256} from './world-faction-state.ts';
import type {OriginPerson496} from './starting-origin-relations-496.ts';
import type {Pawn} from './types.ts';

export interface StartingRelativeRequest496 {
 id:number;sex:'male'|'female';biologicalYears:number;chronologicalYears:number;
 lastName?:string;kind:'Colonist'|'Tribesperson';factionId:number;
}
/** Fixed-age, fixed-gender NonPlayer request issued by Sibling. It owns its
 * actual counter stream and Thing identity, skips relations and scenario
 * modifiers, and has no Joy need. Its clinical producer admits dead/downed
 * results and performs the NonPlayer treatment. Clothes and inventory are
 * created with the birth's own allocator after clinical state and style. */
export function drawStartingRelative496(random:WorldGenerationRandom,request:StartingRelativeRequest496,input:{factions:WorldFactionRegistry256;version:number;names:readonly string[];nameContext?:StartingNameContext;allocate?:()=>number}):{person:OriginPerson496;nameState?:StartingNameState490} {
 const faction=input.factions.factions.find(faction=>faction.id===request.factionId);
 if(!faction||faction.id===input.factions.playerFactionId||!Number.isInteger(request.id)||request.id<1||![request.biologicalYears,request.chronologicalYears].every(age=>Number.isFinite(age)&&age>=0))throw Error('La naissance du proche ne correspond pas à sa requête.');
 if(input.version>=STARTING_RELATIVE_GEAR_SCHEMA_500&&!input.allocate)throw Error('La naissance du proche doit posséder ses affaires.');
 const start=random.state,f=Math.fround;
 random.float(.9,1);random.float(.9,1);
 const biologicalCore=Math.trunc(f(f(request.biologicalYears)*3600000));
 const chronologicalCore=Math.max(biologicalCore,Math.trunc(f(f(request.chronologicalYears)*3600000)));
 random.integer(20,41);
 const rest=random.float(.9,1)*100,head=selectStartingHead447(request.id,request.sex);
 const age={biologicalTicks:Math.floor(biologicalCore/10),chronologicalTicks:Math.floor(chronologicalCore/10)};
 const scenario=request.kind==='Tribesperson'?'lost-tribe':'crashlanded';
 const filters=backstoryFiltersFor370(request.kind,faction.def),context=input.nameContext;
 const solid=context?drawStartingSolidBio487(random,scenario,request.sex,context,request.lastName,filters):undefined;
 const background=solid?{childhood:solid.childhood,...age.biologicalTicks>=BACKGROUND_ADULT_MIN_TICKS?{adulthood:solid.adulthood}:{}}:
  drawStartingShuffledBackground447(random,age.biologicalTicks,filters);
 const drawn=!solid&&context?.bank.solidNames490&&context.nameState490?drawStartingHumanName490(random,request.sex,context,request.lastName):undefined;
 let name:StartingNameTriple;
 if(solid)name=solid.name;
 else if(drawn)name=drawn.name;
 else if(context)name=drawStartingShuffledName(random,request.sex,context,request.lastName);
 else {const first=input.names[random.integer(0,input.names.length)]!;name={first,nick:first,last:request.lastName??''};}
 const birthSeed=combineWorldSeed(start.seed,start.counter)>>>0;
 const pawn:Pawn=startingPawn(request.id,name.nick,0,0,0,50,birthSeed);
 pawn.age=age;pawn.background=background;pawn.appearance=createPawnAppearance(birthSeed,request.id,name.nick,request.sex);pawn.appearance.headType=head;
 pawn.nativeHuman={revision:1,gender:request.sex==='male'?'Male':'Female',name:{first:name.first,nick:name.nick,last:name.last,nickSet:input.version>=515?(name.nickSet515??true):true},biologicalCoreRemainder:biologicalCore%10,startingName496:true};
 pawn.name=nativeHumanNameLabel256(pawn.nativeHuman);
 delete pawn.health;pawn.hunger=80;pawn.rest=rest;pawn.mood=50;pawn.comfort=50;pawn.beauty=50;
 const traits=drawStartingTraits447(random,request.sex,Math.floor(biologicalCore/3600000),background);if(traits.length)pawn.traits=traits;
 if(background.adulthood)applyCoreBackstoryBody370(pawn);
 else pawn.appearance.bodyType=random.value()<.5?'Thin':request.sex==='female'?'Female':'Male';
 pawn.appearance.skinColor=drawStartingSkinColor447(random);
 pawn.appearance.hairColor=drawStartingHairColor447(random,pawn.appearance.skinColor,Math.floor(biologicalCore/3600000));
 pawn.skills=coreSkillRecords372({draw:()=>random.value(),integer:(min,max)=>random.integer(min,max),ageYears:Math.floor(biologicalCore/3600000),background,traits,kind:request.kind},-1);
 bornWimpRecord362(pawn,0);
 let addictions:readonly StartingChemical447[]=[];
 const health=generateStartingInitialHealth496(pawn,scenario,random,{version:input.version,allowDeadAndDowned:true,nonPlayer:true,factionTechLevel:WORLD_FACTION_TECH_LEVEL_259[faction.def],onAddictions:order=>{addictions=order;}});
 const clinical=(pawn as Pawn).health;
 if(clinical?.death)pawn.state='dead';
 else if(clinical&&medicalStatus(clinical)==='downed')pawn.state='downed';
 Object.assign(pawn.appearance,drawStartingStyles448(random,request.sex,WORLD_FACTION_TECH_LEVEL_259[faction.def]<=2));
 pawn.faction=input.factions.relations.some(relation=>relation.kind==='hostile'&&(relation.aId===request.factionId&&relation.bId===input.factions.playerFactionId||relation.bId===request.factionId&&relation.aId===input.factions.playerFactionId))?'outlaws':'outlanders';
 if(!bindBornHumanFaction259({schemaVersion:input.version,worldFactions:input.factions},pawn,request.factionId))throw Error('Le proche ne peut pas rejoindre sa faction.');
 const gear=input.version>=STARTING_RELATIVE_GEAR_SCHEMA_500?makeStartingRelativeGear54(pawn,request.kind,faction.def,random,addictions,input.version,input.allocate!):undefined;
 return {person:{pawn,factionId:request.factionId,player:false,tech:WORLD_FACTION_TECH_LEVEL_259[faction.def],name,birthLastName:name.last,chronologicalCore,...health.treatments?{initialTreatments496:health.treatments}:{},...gear?{items500:gear.items}:{}},...drawn?.state?{nameState:drawn.state}:{}};
}
