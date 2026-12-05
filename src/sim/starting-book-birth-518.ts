import {calendarTick} from './calendar.ts';
import {initialSnowTwelfthMean256} from './initial-snow-256.ts';
import {siteClimateDefinition,TICKS_PER_YEAR} from './site-climate.ts';
import {WORLD_FACTION_TECH_LEVEL_259} from './world-faction-catalog.ts';
import {captureStartingWorldNames491} from './starting-world-names-491.ts';
import {selectStartingBookAuthor521,type FreeBookHuman521} from './starting-book-redress-521.ts';
import type {BookAuthorContext518} from './book-author-context-518.ts';
import type {OriginPerson496} from './starting-origin-relations-496.ts';
import type {StartingOriginalRoster256} from './starting-original-roster-256.ts';
import type {StartingNameContext} from './starting-name-bank.ts';
import type {Pawn,World} from './types.ts';

type BookBirthWorld=Partial<Pick<World,'tick'|'gameProfile'|'climate'>>&{nextId:number};
export type BookBirthRoster518=Pick<StartingOriginalRoster256,'reserves'|'relatives'|'worldPawns'|'relationships'|'factions'|'bookNameState518'|'landingPeople519'>
 &{selected:readonly Pick<StartingOriginalRoster256['selected'][number],'pawn'|'descriptor'>[]};

/** GameInitData has passed the reserves to WorldPawns by the map step.
 * The chosen colonists are still temporary, and the home map already exists. */
export function startingBookBirth518(world:BookBirthWorld,roster:BookBirthRoster518,depart?: (row:FreeBookHuman521)=>void){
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
 const people=roster.landingPeople519?[...roster.landingPeople519]:[...worldPeople.filter(alive),...roster.selected.map(({pawn})=>person(pawn,playerId)),...worldPeople.filter(row=>!alive(row))];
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
 const context:BookAuthorContext518={
  factions,freeWorldPawnCount:free.length,freeHumanFactions:new Set(free.flatMap(row=>row.kind==='human'?[row.factionId]:[])),
  twelfthTemperatures,onNameState:state=>{nameState=state;},
  discovery:{people,get links(){return roster.relationships.links;}},
  hostile:(id,authorFaction)=>factionRegistry.relations.some(row=>row.kind==='hostile'&&(row.aId===id&&row.bId===authorFaction||row.bId===id&&row.aId===authorFaction)),
  allocate(){
   if(!Number.isSafeInteger(world.nextId+1)||world.nextId>=2147483647)throw Error('Le départ a épuisé les identités disponibles pour le livre.');
   return world.nextId++;
  },
  ...depart?{redress521:{
   select(factionId,random){
    const ordinal=new Map(people.map(({pawn},index)=>[pawn.id,index]));
    const rows=[...roster.worldPawns.owners].sort((a,b)=>(ordinal.get(a.actor.id)??Infinity)-(ordinal.get(b.actor.id)??Infinity));
    return selectStartingBookAuthor521(rows,roster.relationships.links,factionId,random);
   },
   depart(row){
    depart(row);
    const index=people.findIndex(person=>person.pawn===row.actor);
    if(index>=0)people.splice(index,1);
    worldNames=undefined;
   },
  }}:{},
 };
 return {context,names(input:StartingNameContext|undefined){
  if(!input)return;
  worldNames??=captureStartingWorldNames491(people.map(row=>row.pawn));
  // The actual owners supersede a candidate's own earlier discovery snapshot.
  return {...input,usedWords:[],usedNicknames:[],usedFullNames487:[],usedSingleNames490:[],nameState490:nameState??input.nameState490,worldNames491:worldNames};
 }};
}
