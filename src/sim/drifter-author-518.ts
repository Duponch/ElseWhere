import {applyCoreBackstoryBody370,backstoryFiltersFor370} from './core-backstory-draw-370.ts';
import {BACKGROUND_ADULT_MIN_TICKS} from './colonist-backgrounds.ts';
import {drawStartingBiologicalYears446} from './starting-candidate-age-446.ts';
import {drawStartingShuffledBackground447,drawStartingTraits447} from './starting-bio-traits-447.ts';
import {drawStartingSolidBio487} from './starting-solid-bio-487.ts';
import {drawStartingHumanName490} from './starting-solid-name-490.ts';
import {drawStartingShuffledName,startingNameLabel,type StartingNameContext} from './starting-name-bank.ts';
import {drawStartingSkinColor447} from './starting-skin-color-447.ts';
import {drawStartingHairColor447} from './starting-hair-color-447.ts';
import {drawStartingStyles448} from './starting-styles-448.ts';
import {selectStartingHead447} from './starting-head-447.ts';
import {generateStartingInitialHealth496} from './starting-initial-health-496.ts';
import {ORIGIN_BLOOD_RELATIONS_496,ORIGIN_PARTNER_RELATIONS_496,drawOriginRelation496,type OriginPerson496,type OriginRelations496} from './starting-origin-relations-496.ts';
import {coreSkillRecords372} from './skill-generation-372.ts';
import {startingPawn} from './starting-pawns.ts';
import {createPawnAppearance} from './pawn-appearance.ts';
import {drawDrifterGear518,type DrifterThing518} from './drifter-gear-518.ts';
import {isWorldFactionDef256,WORLD_FACTION_DEFINITIONS_256} from './world-faction-catalog.ts';
import {redressStartingBookAuthor521,STARTING_BOOK_REDRESS_SCHEMA_521} from './starting-book-redress-521.ts';
import {biologicalYears} from './human-age.ts';
import {STARTING_BOOK_RELATIONS_SCHEMA_522} from './starting-book-relations-522.ts';
import {medicalStatus} from './injury-state.ts';
import type {StartingNameState490} from './starting-solid-name-490.ts';
import type {StartingChemical447} from './starting-addictions-447.ts';
import type {BookAuthorContext518} from './book-author-context-518.ts';
import type {WorldGenerationRandom} from './world-generation-random.ts';
import type {GeneratedBookAuthor513} from './book-author-513.ts';
import type {Pawn} from './types.ts';

export const DRIFTER_BOOK_AUTHOR_SCHEMA_518=518;
export const DRIFTER_MOBILE_AUTHOR_SCHEMA_524=524;
const f=Math.fround;
const FIRST=['Ada','Noé','Mina','Iris','Sacha','Léonie','Tao','Émile','Alma','Nils','Salomé','Basile','Rose','Marin','Lou','Camille'] as const;
const LAST=['Aubier','Rivage','Deschamps','Clairbois','Vallon','Laforge','Dupré','Roche'] as const;
function biographyFaction518(factions:BookAuthorContext518['factions'],random:WorldGenerationRandom){
 // FactionManager enumerates a filtered sequence. Its equally weighted
 // choice is a reservoir, with one float range for each eligible successor.
 let selected:BookAuthorContext518['factions'][number]|undefined,count=0;
 for(const faction of factions){
  if(!isWorldFactionDef256(faction.def))continue;
  const definition=WORLD_FACTION_DEFINITIONS_256[faction.def];
  if(definition.player||definition.hidden||!definition.humanlike)continue;
  count++;
  if(count===1||random.float(0,count)>=count-1)selected=faction;
 }
 return selected;
}
export interface DrifterAuthor518 {
 readonly credit:GeneratedBookAuthor513;
 readonly pawn:Pawn;
 readonly factionId:number|null;
 readonly things:readonly DrifterThing518[];
 readonly notableApparel?:string;
 /** These boundaries have no retained general NPC owner yet. Keep them
  * explicit; consuming dummy draws would not implement the chosen branch. */
 readonly adaptations:readonly string[];
}

function depictAuthor(pawn:Pawn,factionId:number|null,things:readonly DrifterThing518[],adaptations:readonly string[],random:WorldGenerationRandom):DrifterAuthor518 {
 if(!pawn.age||!pawn.background)throw Error('L’auteur a perdu son âge ou son histoire.');
 random.value(); // SetupRecruitable always has 0<chance<1 on Core's curve.
 const worn=things.filter(thing=>thing.slot==='apparel'&&thing.worn);
 // TaleData_Pawn.GenerateFrom's TryRandomElement consumes Range for singleton.
 const notableApparel=worn.length?worn[random.integer(0,worn.length)]!.item:undefined;
 const {childhood,adulthood}=pawn.background;
 return {credit:{name:pawn.name,years:biologicalYears(pawn.age),childhood,...adulthood?{adulthood}:{}},pawn,factionId,things,...notableApparel?{notableApparel}:{},adaptations};
}

function relationLotteries(pawn:Pawn,factionId:number|null,tech:number,context:BookAuthorContext518|undefined,random:WorldGenerationRandom,adaptations:string[]):void {
 const discovery=context?.discovery;
 if(!discovery){adaptations.push('Relations : registre de découverte absent.');return;}
 if(!discovery.people.length)return;
 const state:OriginRelations496={people:[...discovery.people],links:[...discovery.links]},generated:OriginPerson496={pawn,factionId,player:false,tech};
 state.people.push(generated);
 const request={factionId,player:false,tech,colonistFactor:1,allowGay:true,generateNonFamily:true,version:DRIFTER_BOOK_AUTHOR_SCHEMA_518,hostile:(other:number|null)=>context?.hostile?.(other,factionId)??false};
 const blood=drawOriginRelation496(state,generated,discovery.people,ORIGIN_BLOOD_RELATIONS_496,request,random);
 if(blood){
  adaptations.push(`Relation de naissance différée : ${blood.kind}, personne ${blood.person.pawn.id}.`);
  // Creating that real relation may generate parents and change the name,
  // clinical state and second lottery. Do not invent its hidden participants.
  return;
 }
 const other=drawOriginRelation496(state,generated,discovery.people,ORIGIN_PARTNER_RELATIONS_496,request,random);
 if(other)adaptations.push(`Relation de naissance différée : ${other.kind}, personne ${other.person.pawn.id}.`);
}

/** Book's Core-only NonPlayer request. It does not impose PlayerStarter
 * scenario effects, Joy needs, violence, forced cryosleep or starter gear.
 * The stream is already inside the book's Rand.Block, after its date draw. */
export function generateDrifterAuthor518(bookIdentity:number,random:WorldGenerationRandom,nameContext?:StartingNameContext,context?:BookAuthorContext518,version:number=DRIFTER_BOOK_AUTHOR_SCHEMA_518):DrifterAuthor518 {
 const adaptations:string[]=[],factions=context?.factions??[{id:0,def:'Pirate',tech:4}],pirates=factions.filter(faction=>faction.def==='Pirate');
 if(!context)adaptations.push('Faction et identités temporaires : contexte de naissance absent.');
 const faction=pirates.length?pirates[random.integer(0,pirates.length)]!:undefined;
 const factionId=faction&&faction.id>0?faction.id:null;
 let next=bookIdentity+1;const allocate=context?.allocate??(()=>next++);
 const redress=version>=STARTING_BOOK_REDRESS_SCHEMA_521?context?.redress521:undefined;
 if(redress){
  const row=redress.select(factionId,random);
  if(row){
   const {things,rest}=redressStartingBookAuthor521(row,random,allocate,faction?.tech??null,context?.twelfthTemperatures);
   redress.depart(row);
   const pawn=row.actor;pawn.hunger=80;pawn.rest=rest;
   return depictAuthor(pawn,factionId,things,adaptations,random);
  }
 }else{
  const free=context?.freeWorldPawnCount??0;
  if(random.value()<f(Math.min(f(f(.02)+f(f(.01)*f(free/10))),f(.8)))&&context&&
     (context.freeHumanFactions?.has(factionId)??free>0))adaptations.push('Réutilisation : branche tirée, registre libre ou retrait indisponible.');
 }
 let nameState=nameContext?.nameState490;
 const tryCount=version>=DRIFTER_MOBILE_AUTHOR_SCHEMA_524?120:1;
 for(let attempt=0;attempt<tryCount;attempt++){
  const names=nameContext&&attempt>0?{...nameContext,nameState490:context?.currentNameState524?.()??nameState}:nameContext;
  const author=tryNewDrifterAuthor(allocate,random,faction,factionId,factions,names,context,version,adaptations,state=>{nameState=state;});
  if(author)return author;
 }
 throw Error('Aucun vagabond en état d’écrire n’a pu naître après les 120 essais.');
}

function tryNewDrifterAuthor(allocate:()=>number,random:WorldGenerationRandom,faction:BookAuthorContext518['factions'][number]|undefined,factionId:number|null,
 factions:BookAuthorContext518['factions'],nameContext:StartingNameContext|undefined,context:BookAuthorContext518|undefined,version:number,
 originAdaptations:readonly string[],onNameState:(state:StartingNameState490)=>void):DrifterAuthor518|undefined {
 const identity=allocate(),adaptations=[...originAdaptations];
 random.float(.9,1);random.float(.9,1);
 const sex=random.value()<.5?'male':'female',yearsFloat=drawStartingBiologicalYears446(random),biologicalCore=Math.trunc(f(yearsFloat*3600000));
 let extraYears=0;
 if(random.value()<f(.05)){
  const branch=random.value();extraYears=branch<f(.7)?random.integer(0,100):branch<f(.95)?random.integer(100,1000):random.integer(1000,(context?.currentYear??5500)-2026-Math.floor(biologicalCore/3600000));
 }
 const age={biologicalTicks:Math.floor(biologicalCore/10),chronologicalTicks:Math.floor((biologicalCore+extraYears*3600000)/10)};
 random.integer(20,41);const rest=random.float(.9,1)*100;
 // A factionless kind still needs the actual random human faction for bio.
 const bioFaction=faction??biographyFaction518(factions,random);
 const filters=backstoryFiltersFor370('Drifter',bioFaction?.def??'Ancients');
 const solid=nameContext?drawStartingSolidBio487(random,'crashlanded',sex,nameContext,undefined,filters):undefined;
 if(!nameContext?.bank.solidBios487?.length)random.value();
 const background=solid?{childhood:solid.childhood,...age.biologicalTicks>=BACKGROUND_ADULT_MIN_TICKS?{adulthood:solid.adulthood}:{}}:
  drawStartingShuffledBackground447(random,age.biologicalTicks,filters);
 const drawn=!solid&&nameContext?.bank.solidNames490&&nameContext.nameState490?drawStartingHumanName490(random,sex,nameContext):undefined;
 if(drawn){onNameState(drawn.state);context?.onNameState?.(drawn.state);}
 const triple=solid?.name??drawn?.name??(nameContext?drawStartingShuffledName(random,sex,nameContext):undefined);
 const name=triple?startingNameLabel(triple):`${FIRST[random.integer(0,FIRST.length)]} ${LAST[random.integer(0,LAST.length)]}`;
 const years=Math.floor(age.biologicalTicks/360000),pawn=startingPawn(identity,name,0,0,0,50,identity);
 pawn.age=age;pawn.background=background;pawn.hunger=80;pawn.rest=rest;delete pawn.health;
 pawn.nativeHuman={revision:1,gender:sex==='male'?'Male':'Female',biologicalCoreRemainder:biologicalCore%10,
  name:{first:triple?.first??name,nick:triple?.nick??name,last:triple?.last??'',nickSet:triple?.nickSet515??true}};
 pawn.appearance=createPawnAppearance(identity,identity,name,sex);pawn.appearance.headType=selectStartingHead447(identity,sex);
 const traits=drawStartingTraits447(random,sex,years,background);if(traits.length)pawn.traits=traits;
 if(background.adulthood)applyCoreBackstoryBody370(pawn);
 else pawn.appearance.bodyType=random.value()<.5?'Thin':sex==='female'?'Female':'Male';
 pawn.appearance.skinColor=drawStartingSkinColor447(random);
 pawn.appearance.hairColor=drawStartingHairColor447(random,pawn.appearance.skinColor,years);
 pawn.skills=coreSkillRecords372({draw:()=>random.value(),integer:(min,max)=>random.integer(min,max),ageYears:years,background,traits,kind:'Drifter'},-1);
 const origin:OriginPerson496={pawn,factionId,player:false,tech:faction?.tech??4,...triple?{name:triple,birthLastName:triple.last}:{}};
 const relation=version>=STARTING_BOOK_RELATIONS_SCHEMA_522?context?.relate522?.(origin,random,drawn&&nameContext?{...nameContext,nameState490:drawn.state}:nameContext):undefined;
 if(relation)adaptations.push(...relation.adaptations);
 else relationLotteries(pawn,factionId,faction?.tech??4,context,random,adaptations);
 let addictions:readonly StartingChemical447[]=[];
 generateStartingInitialHealth496(pawn,'crashlanded',random,{version,pawnKind:'Drifter',factionTechLevel:faction?.tech??null,nonPlayer:true,onAddictions:value=>{addictions=value;}});
 Object.assign(pawn.appearance,drawStartingStyles448(random,sex,false));
 // The health and style of a rejected Pawn have already consumed their
 // draws. PawnGenerator discards that birth before gear and recruitability.
 if(version>=DRIFTER_MOBILE_AUTHOR_SCHEMA_524&&pawn.health&&medicalStatus(pawn.health)!=='mobile')return;
 const things=drawDrifterGear518(pawn,random,addictions,allocate,faction?.tech??null,{twelfthTemperatures:context?.twelfthTemperatures});
 relation?.commit();
 return depictAuthor(pawn,factionId,things,adaptations,random);
}
