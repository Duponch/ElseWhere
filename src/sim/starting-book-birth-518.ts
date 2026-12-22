import {tribalStart655} from './scenario-start-655.ts';
import {calendarTick} from './calendar.ts';
import {initialSnowTwelfthMean256} from './initial-snow-256.ts';
import {siteClimateDefinition,TICKS_PER_YEAR} from './site-climate.ts';
import {WORLD_FACTION_TECH_LEVEL_259} from './world-faction-catalog.ts';
import {captureStartingWorldNames491} from './starting-world-names-491.ts';
import {selectStartingBookAuthor521,type FreeBookHuman521} from './starting-book-redress-521.ts';
import {drawStartingBookRelations522,STARTING_BOOK_RELATIONS_SCHEMA_522,type BookOriginEffects522} from './starting-book-relations-522.ts';
import {startingRelativeFaction496} from './starting-draft-pawns-496.ts';
import {drawStartingRelative496} from './starting-relative-birth-496.ts';
import {STARTING_CANDIDATE_NAMES} from './starting-candidates.ts';
import {drawStartingHumanName490} from './starting-solid-name-490.ts';
import {drawStartingShuffledName} from './starting-name-bank.ts';
import type {BookAuthorContext518} from './book-author-context-518.ts';
import type {OriginPerson496} from './starting-origin-relations-496.ts';
import type {StartingOriginalRoster256} from './starting-original-roster-256.ts';
import type {StartingNameContext} from './starting-name-bank.ts';
import type {WorldGenerationRandom} from './world-generation-random.ts';
import type {Pawn,World} from './types.ts';

type BookBirthWorld=Partial<Pick<World,'tick'|'gameProfile'|'climate'>>&{nextId:number;schemaVersion:number};
export type BookBirthRoster518=Pick<StartingOriginalRoster256,'reserves'|'relatives'|'worldPawns'|'relationships'|'factions'|'bookNameState518'|'landingPeople519'|'classic'>
 &{selected:readonly Pick<StartingOriginalRoster256['selected'][number],'pawn'|'descriptor'>[]};
export interface StartingBookOwnerChanges522 {depart(row:FreeBookHuman521):void;adopt(effects:BookOriginEffects522):void}

/** GameInitData has passed the reserves to WorldPawns by the map step.
 * The chosen colonists are still temporary, and the home map already exists. */
export function startingBookBirth518(world:BookBirthWorld,roster:BookBirthRoster518,owners?:StartingBookOwnerChanges522){
 const factionRegistry=roster.factions,playerId=factionRegistry.playerFactionId;
 const factions=factionRegistry.factions.map(({id,def})=>({id,def,tech:WORLD_FACTION_TECH_LEVEL_259[def]}));
 const tech=new Map(factions.map(row=>[row.id,row.tech]));
 const person=(pawn:Pawn,factionId:number|null):OriginPerson496=>({
  pawn,factionId,player:factionId===playerId,tech:factionId===null?0:tech.get(factionId)??0,
  ...(pawn.nativeHuman?{name:pawn.nativeHuman.name,birthLastName:pawn.nativeHuman.birthLastName506??pawn.nativeHuman.name.last}:{}),
 });
 const worldPeople=[
  ...factionRegistry.leaders.map(({pawn,factionId})=>person(pawn,factionId)),
  ...roster.relatives.flatMap(row=>row.kind==='human'?[person(row.actor,row.factionId)]:[]),
  ...roster.reserves.map(({pawn})=>person(pawn,playerId)),
 ];
 const alive=(row:OriginPerson496)=>row.pawn.state!=='dead'&&!row.pawn.health?.death;
 const people=roster.landingPeople519?.map(slot=>({...slot}))??[...worldPeople.filter(alive),...roster.selected.map(({pawn})=>person(pawn,playerId)),...worldPeople.filter(row=>!alive(row))];
 let twelfthTemperatures:readonly [number,number]|undefined;
 if(world.climate?.revision===4){
  const definition=siteClimateDefinition(world);
  const civil=calendarTick({tick:world.tick??0,climate:world.climate,gameProfile:world.gameProfile});
  const year=((civil%TICKS_PER_YEAR)+TICKS_PER_YEAR)%TICKS_PER_YEAR;
  const twelfth=Math.floor(year/(TICKS_PER_YEAR/12));
  twelfthTemperatures=[initialSnowTwelfthMean256(definition,twelfth),initialSnowTwelfthMean256(definition,(twelfth+1)%12)];
 }
 let nameState=roster.bookNameState518;
 const free=roster.worldPawns.owners.filter(row=>row.free===true);
 let worldNames:ReturnType<typeof captureStartingWorldNames491>|undefined;
 const detached:OriginPerson496[]=[];
 let links=roster.relationships.links;
 const related=owners&&world.schemaVersion>=STARTING_BOOK_RELATIONS_SCHEMA_522;
 const hostile:NonNullable<BookAuthorContext518['hostile']>=(id,authorFaction)=>factionRegistry.relations.some(row=>row.kind==='hostile'&&(row.aId===id&&row.bId===authorFaction||row.bId===id&&row.aId===authorFaction));
 const allocate=()=>{
  if(!Number.isSafeInteger(world.nextId+1)||world.nextId>=2147483647)throw Error('Le départ a épuisé les identités disponibles pour le livre.');
  return world.nextId++;
 };
 const context:BookAuthorContext518={
  factions,freeWorldPawnCount:free.length,freeHumanFactions:new Set(free.flatMap(row=>row.kind==='human'?[row.factionId]:[])),
  twelfthTemperatures,onNameState:state=>{nameState=state;},currentNameState524:()=>nameState,
  discovery:{people,get links(){return links;}},hostile,allocate,
  ...owners?{redress521:{
   select(factionId,random){
    const ordinal=new Map(people.map(({pawn},index)=>[pawn.id,index]));
    const rows=[...roster.worldPawns.owners].sort((a,b)=>(ordinal.get(a.actor.id)??Infinity)-(ordinal.get(b.actor.id)??Infinity));
    return selectStartingBookAuthor521(rows,links,factionId,random);
   },
   depart(row){
    owners.depart(row);
    const index=people.findIndex(person=>person.pawn===row.actor);
    if(index>=0){const [removed]=people.splice(index,1);if(related)detached.push(removed!);}
    if(!related)links=roster.relationships.links;
    worldNames=undefined;
   },
  }}:{},
  ...related?{relate522(author:OriginPerson496,random:WorldGenerationRandom,source?:StartingNameContext){
   const born:OriginPerson496[]=[];
   const names=()=>source?{...source,nameState490:nameState??source.nameState490,
    worldNames491:captureStartingWorldNames491([...people,...born].map(slot=>slot.pawn))}:undefined;
   const request={factionId:author.factionId,player:false,tech:author.tech,colonistFactor:1,allowGay:true,generateNonFamily:true,
    version:world.schemaVersion,hostile:(other:number|null)=>hostile(other,author.factionId)};
   const effects=drawStartingBookRelations522(author,people,detached,links,request,random,{
    generateParent(parent){
     const factionId=startingRelativeFaction496(factionRegistry,parent.existingChild,random),id=allocate();
     const result=drawStartingRelative496(random,{id,sex:parent.sex,biologicalYears:parent.biologicalYears,chronologicalYears:parent.chronologicalYears,
      ...parent.lastName!==undefined?{lastName:parent.lastName}:{},kind:tribalStart655(roster.classic)?'Tribesperson':'Colonist',factionId},
      {factions:factionRegistry,version:world.schemaVersion,names:STARTING_CANDIDATE_NAMES,nameContext:names(),allocate});
     if(result.nameState)nameState=result.nameState;
     born.push(result.person);return result.person;
    },
    birthName(slot){
     const current=names();if(!current)return;
     const gender=slot.pawn.appearance?.sex==='female'?'female':'male';
     if(current.bank.solidNames490&&current.nameState490){const name=drawStartingHumanName490(random,gender,current);nameState=name.state;return name.name.last;}
     return drawStartingShuffledName(random,gender,current).last;
    },
   },child=>!factionRegistry.leaders.some(leader=>leader.pawn===child.pawn));
   return {adaptations:effects.adaptations,commit(){
    owners.adopt(effects);
    links=[...effects.links];
    const temporary=new Set(roster.selected.map(entry=>entry.pawn.id));
    const dead=people.findIndex(slot=>!alive(slot)),firstTemporary=people.findIndex(slot=>temporary.has(slot.pawn.id));
    const livingParents=effects.parents.filter(alive);
    people.splice(firstTemporary>=0?firstTemporary:dead>=0?dead:people.length,0,...livingParents);
    people.push(...effects.parents.filter(slot=>!alive(slot)));
    detached.push(author);
    for(const slot of [...people,...detached]){
     const current=effects.people.find(person=>person.pawn===slot.pawn);
     if(current)slot.birthLastName=current.birthLastName;
    }
    worldNames=undefined;
   }};
  }}:{},
 };
 return {context,names(input:StartingNameContext|undefined){
  if(!input)return;
  worldNames??=captureStartingWorldNames491(people.map(row=>row.pawn));
  // The actual owners supersede a candidate's own earlier discovery snapshot.
  return {...input,usedWords:[],usedNicknames:[],usedFullNames487:[],usedSingleNames490:[],nameState490:nameState??input.nameState490,worldNames491:worldNames};
 }};
}
