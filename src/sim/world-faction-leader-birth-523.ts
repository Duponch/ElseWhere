import {apparelMaximum525} from './apparel-durability-525.ts';
import {drawCouncilmanApparel54} from './assist-villager-apparel-53.ts';
import {drawClosedOutlanderWeapon492} from './assist-outlander-weapons-492.ts';
import {drawAssistGearState490} from './assist-gear-490.ts';
import {makeAssistRation490} from './assist-rations-490.ts';
import {backgroundSkillRefusal,violentWorkRefusal} from './colonist-backgrounds.ts';
import {applyCoreBackstoryBody370,backstoryFiltersFor370} from './core-backstory-draw-370.ts';
import {newWeaponState} from './equipment-rules.ts';
import {freshRot} from './food-preservation.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import {assessMedical,createMedicalRecord,medicalStatus,reconcileMedicalDeath} from './injury-state.ts';
import {nativeHumanHealthScaleForCore256} from './native-human-clinical-scale-256.ts';
import {nativeHumanNameLabel256} from './native-human-identity-256.ts';
import {createPawnAppearance} from './pawn-appearance.ts';
import {generateStartingAddictions447,type StartingChemical447} from './starting-addictions-447.ts';
import {drawStartingBiologicalYears446} from './starting-candidate-age-446.ts';
import {drawStartingShuffledBackground447,drawStartingTraits447} from './starting-bio-traits-447.ts';
import {drawStartingHairColor447} from './starting-hair-color-447.ts';
import {selectStartingHead447} from './starting-head-447.ts';
import {generateStartingOldAge496,tendBornNonPlayer496} from './starting-initial-health-496.ts';
import {drawStartingInventory496} from './starting-inventory-496.ts';
import {drawStartingShuffledName,startingNameLabel,type StartingNameContext} from './starting-name-bank.ts';
import {drawStartingSkinColor447} from './starting-skin-color-447.ts';
import {drawStartingSolidBio487} from './starting-solid-bio-487.ts';
import {drawStartingHumanName490,type StartingNameState490} from './starting-solid-name-490.ts';
import {drawStartingStyles448} from './starting-styles-448.ts';
import {startingPawn} from './starting-pawns.ts';
import {ORIGIN_BLOOD_RELATIONS_496,ORIGIN_PARTNER_RELATIONS_496,drawOriginRelation496,type OriginPerson496} from './starting-origin-relations-496.ts';
import {coreSkillRecords372} from './skill-generation-372.ts';
import {roundToInt} from './verse-rand.ts';
import {WORLD_FACTION_DEFINITIONS_256,WORLD_FACTION_TECH_LEVEL_259} from './world-faction-catalog.ts';
import type {WorldGenerationRandom} from './world-generation-random.ts';
import type {WorldFactionInstance256,WorldFactionLeader256} from './world-faction-state.ts';
import type {MaterialPile,Pawn} from './types.ts';

export const WORLD_COUNCILMAN_BIRTH_SCHEMA_523=523;
const f=Math.fround;
export interface CouncilmanBirth523 {
 readonly owner:WorldFactionLeader256;
 readonly nextId:number;
 readonly nameState?:StartingNameState490;
 readonly adaptations:readonly string[];
}

/** GenerateRandomAge owns rejection trials before chronology. Town_Councilman
 * requires thirty biological years and has no upper age override. */
export function drawCouncilmanAge523(random:Pick<WorldGenerationRandom,'value'|'float'|'integer'>):{biologicalCore:number;chronologicalCore:number} {
 let biologicalYears=0;
 for(let attempt=0;attempt<=300;attempt++){
  biologicalYears=drawStartingBiologicalYears446(random);
  if(biologicalYears>=30||attempt===300)break;
 }
 const biologicalCore=Math.trunc(f(biologicalYears*3600000));
 let extraYears=0;
 if(random.value()<f(.05)){
  const choice=random.value();
  extraYears=choice<f(.7)?random.integer(0,100):choice<f(.95)?random.integer(100,1000):random.integer(1000,5500-2026-Math.floor(biologicalCore/3600000));
 }
 return {biologicalCore,chronologicalCore:biologicalCore+extraYears*3600000};
}

function relationTrials(pawn:Pawn,faction:WorldFactionInstance256,people:readonly OriginPerson496[],random:WorldGenerationRandom,adaptations:string[],hostile:(id:number|null)=>boolean):void {
 if(!people.length)return;
 const generated:OriginPerson496={pawn,factionId:faction.id,player:false,tech:WORLD_FACTION_TECH_LEVEL_259[faction.def]};
 const state={people:[...people,generated],links:[]};
 const request={factionId:faction.id,player:false,tech:generated.tech,colonistFactor:1,allowGay:true,generateNonFamily:true,hostile,version:WORLD_COUNCILMAN_BIRTH_SCHEMA_523};
 const blood=drawOriginRelation496(state,generated,people,ORIGIN_BLOOD_RELATIONS_496,request,random);
 if(blood)adaptations.push(`Le chef a tiré une relation ${blood.kind} avec la personne ${blood.person.pawn.id}. Le graphe mondial des chefs reste à représenter.`);
 const partner=drawOriginRelation496(state,generated,people,ORIGIN_PARTNER_RELATIONS_496,request,random);
 if(partner)adaptations.push(`Le chef a tiré une relation ${partner.kind} avec la personne ${partner.person.pawn.id}. Le graphe mondial des chefs reste à représenter.`);
}

/** Old wounds and the five-percent addiction request use the shared native
 * producers. The chosen Simple/Advanced implant branch remains explicit.
 * It must not be replaced with a Colonist's different budget and tag pool. */
function clinicalBirth(pawn:Pawn,biologicalCore:number,random:WorldGenerationRandom,adaptations:string[],tick:number){
 for(let attempt=0;attempt<=80;attempt++){
  const record=pawn.health=Object.assign(createMedicalRecord(tick),{humanHealthScale:nativeHumanHealthScaleForCore256(biologicalCore)},pawn.traits?.includes('wimp')?{wimp362:true as const}:{});
  generateStartingOldAge496(record,biologicalCore,random,true,WORLD_COUNCILMAN_BIRTH_SCHEMA_523);
  const money=random.float(600,1500);
  if(random.value()<=f(.15))adaptations.push(`Le chef a tiré une prothèse Simple/Advanced avec un budget de ${money}. Cette collection clinique reste à générer.`);
  const addictions:StartingChemical447[]=[];
  // Both kinds use .05. The faction technology, not that chance selector,
  // controls the installed chemical pool. No tribal scenario pass runs here.
  generateStartingAddictions447(pawn,'lost-tribe',random,4,chemical=>addictions.push(chemical));
  reconcileMedicalDeath(record);
  if(!record.death&&medicalStatus(record)==='downed')continue;
  if(!record.death)tendBornNonPlayer496(record,random);
  return {record,addictions};
 }
 const record=pawn.health=Object.assign(createMedicalRecord(tick),{humanHealthScale:nativeHumanHealthScaleForCore256(biologicalCore)});
 return {record,addictions:[]};
}

/** First native world-leader kind. The incoming stream is the real step500
 * state after faction/settlement/role selection. No private birth seed resets
 * that counter. Remaining chosen relations/Advanced implants are reported. */
export function generateCouncilmanLeader523(input:{faction:WorldFactionInstance256;nextId:number;tick:number;random:WorldGenerationRandom;names:StartingNameContext;people:readonly OriginPerson496[];hostile:(id:number|null)=>boolean;version?:number}):CouncilmanBirth523 {
 const {faction,random}=input,adaptations:string[]=[];
 let names=input.names;
 let nextId=input.nextId;
 const allocate=()=>{
  if(!Number.isSafeInteger(nextId+1)||nextId>=2147483647)throw Error('La naissance du chef a épuisé ses identités disponibles.');
  return nextId++;
 };
 random.value(); // No Free/FactionLeader owner of this newly-created faction.
 for(let attempt=0;attempt<120;attempt++){
 const id=allocate();random.float(.9,1);random.float(.9,1);
 const sex=random.value()<.5?'male':'female',age=drawCouncilmanAge523(random);
 random.integer(20,41);const rest=random.float(.9,1)*100;
 const filters=backstoryFiltersFor370('Town_Councilman',faction.def);
 const solid=drawStartingSolidBio487(random,'crashlanded',sex,names,undefined,filters,{factionLeader:true});
 const localAge={biologicalTicks:Math.floor(age.biologicalCore/10),chronologicalTicks:Math.floor(age.chronologicalCore/10)};
 const background=solid?{childhood:solid.childhood,adulthood:solid.adulthood}:drawStartingShuffledBackground447(random,localAge.biologicalTicks,filters);
 const drawn=!solid&&names.bank.solidNames490&&names.nameState490?drawStartingHumanName490(random,sex,names):undefined;
 if(drawn)names={...names,nameState490:drawn.state};
 const triple=solid?.name??drawn?.name??drawStartingShuffledName(random,sex,names),name=startingNameLabel(triple);
 const pawn=startingPawn(id,name,0,0,0,50,id,input.tick,WORLD_COUNCILMAN_BIRTH_SCHEMA_523);
 pawn.age=localAge;pawn.background=background;pawn.hunger=80;pawn.rest=rest;pawn.mood=50;pawn.comfort=50;pawn.beauty=50;delete pawn.health;
 pawn.nativeHuman={revision:1,startingName496:true,gender:sex==='male'?'Male':'Female',biologicalCoreRemainder:age.biologicalCore%10,
  name:{first:triple.first,nick:triple.nick,last:triple.last,nickSet:triple.nickSet515??true}};
 pawn.name=nativeHumanNameLabel256(pawn.nativeHuman);
 pawn.appearance=createPawnAppearance(id,id,name,sex);pawn.appearance.headType=selectStartingHead447(id,sex);
 const years=Math.floor(age.biologicalCore/3600000),traits=drawStartingTraits447(random,sex,years,background);
 if(traits.length)pawn.traits=traits;
 applyCoreBackstoryBody370(pawn);pawn.appearance.skinColor=drawStartingSkinColor447(random);
 pawn.appearance.hairColor=drawStartingHairColor447(random,pawn.appearance.skinColor,years);
 pawn.skills=coreSkillRecords372({draw:()=>random.value(),integer:(min,max)=>random.integer(min,max),ageYears:years,background,traits,kind:'Town_Councilman'},-1);
 relationTrials(pawn,faction,input.people,random,adaptations,input.hostile);
 const {record,addictions}=clinicalBirth(pawn,age.biologicalCore,random,adaptations,input.tick);
 Object.assign(pawn.appearance,drawStartingStyles448(random,sex,false));
 // Core rejects the entire original after styles and before gear. Councilman
 // has no requiredWorkTags, skill ranges, minBestSkillLevel or minTotalSkills.
 if(medicalStatus(record)!=='mobile')continue;
 const items:MaterialPile[]=[];
 for(const {item,maximum,apparel,wearable} of drawCouncilmanApparel54(pawn,{},random,input.version??WORLD_COUNCILMAN_BIRTH_SCHEMA_523)){
  const itemId=allocate(),localMaximum=apparelMaximum525(item,apparel);
  if(maximum!==localMaximum){
   adaptations.push(`Le chef porte ${item} avec un maximum Core de ${maximum}, projeté sur ${localMaximum}.`);
   apparel.hitPoints=Math.max(1,Math.min(localMaximum,roundToInt(f(f(apparel.hitPoints/maximum)*localMaximum))));
  }
  if(wearable)items.push({id:itemId,item,kind:'apparel',quantity:1,owner:{type:'apparel',pawnId:id},apparel});
 }
 const ration=makeAssistRation490('town-councilman',id,nextId,input.tick,()=>random.value());
 if(ration){allocate();if(ration.rot)ration.rot.rate=0;items.push(ration);}
 for(const {item,quantity} of drawStartingInventory496(pawn,'crashlanded',random,addictions,4))items.push({id:allocate(),item,quantity,kind:ITEM_DEFINITIONS[item].kind,owner:{type:'inventory',pawnId:id},...freshRot(item,input.tick)});
 if(violentWorkRefusal(pawn)===undefined&&assessMedical(record).capacities.manipulation>0){
  const selected=drawClosedOutlanderWeapon492('town-councilman',()=>random.value(),backgroundSkillRefusal(pawn,'shooting')===undefined);
  if(selected){
   const weapon=newWeaponState(selected);Object.assign(weapon,drawAssistGearState490('town-councilman',weapon.hitPoints,()=>random.value()));
   items.push({id:allocate(),item:selected,kind:'weapon',quantity:1,owner:{type:'equipment',pawnId:id},weapon});
   random.value(); // BiocodeWeaponChance zero still compares a direct Value.
  }
 }
 random.value(); // Pawn_GuestTracker.SetupRecruitable.
 for(const pile of items)if(pile.rot)pile.rot.rate=0;
 const def=WORLD_FACTION_DEFINITIONS_256[faction.def];pawn.faction=def.permanentEnemy||def.naturalEnemy?'outlaws':'outlanders';
 pawn.worldAffiliation259={revision:1,factionId:faction.id,hostFactionId:null,guestStatus:'Guest'};
 return {owner:{factionId:faction.id,clock:input.tick,pawn,items,packed:[]},nextId,...names.nameState490?{nameState:names.nameState490}:{},adaptations};
 }
 throw Error('La naissance du chef a été refusée après les cent vingt essais Core.');
}
