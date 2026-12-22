import {bindBornHumanFaction259} from './world-affiliation-259.ts';
import {isSchema256Or257} from './schema-compatibility-257.ts';
import type {SchemaAtLeast} from './schema-range.ts';
import {materializeStartingCandidate,STARTING_CANDIDATE_NAMES,type StartingCandidateDescriptor} from './starting-candidates.ts';
import {drawStartingCandidate447} from './starting-candidate-birth-447.ts';
import {WorldGenerationRandom} from './world-generation-random.ts';
import {originalStartingGear496,originalStartingPawn496,originalStartingRelations496,originalStartingBookNames518,originalStartingLandingPeople519,type CapturedStartingBirths496} from './starting-draft-pawns-496.ts';
import {validStartingGear496} from './starting-owned-apparel-496.ts';
import {STARTING_RELATIVE_GEAR_SCHEMA_500} from './starting-relative-gear-54.ts';
import {validStartingOriginalRequest256,type StartingOriginalRequest256} from './starting-original-request-256.ts';
import {generateStartingCandidateRelationships} from './relationship-generation.ts';
import {relationshipLinkCompare,type RelationshipState,type RelationshipPerson} from './relationship-state.ts';
import {validateRelationships} from './relationship-save.ts';
import {initialWorldPawns256,type WorldPawnsState256,type WorldPawnOwner256} from './world-pawn-state-256.ts';
import {preparePassedToWorld256} from './world-pawn-transition-256.ts';
import {suspendWorldPawnGoods259} from './world-pawn-held-259.ts';
import {plainWorldPawnData256} from './world-pawn-save-256.ts';
import {validateDetachedPawnRecordShape} from './pawn-record-save.ts';
import {validatePawnHealthRecord} from './health-save.ts';
import {constructHumanConditionMind256} from './human-condition-mind-256.ts';
import type {WorldFactionRegistry256} from './world-faction-state.ts';
import type {WorldGroupRecord} from './world-map-state.ts';
import type {PackedFurniture} from './furniture-rules.ts';
import type {Pawn,MaterialPile,World} from './types.ts';
import {startPlan655,type StartSelection655} from './scenario-start-655.ts';
import {STARTING_BOOK_REDRESS_SCHEMA_521,type FreeBookHuman521} from './starting-book-redress-521.ts';
import {STARTING_BOOK_RELATIONS_SCHEMA_522,type BookOriginEffects522} from './starting-book-relations-522.ts';
import {validNativeBirthSurname506} from './native-human-identity-256.ts';
import {marriageNameChoice506} from './marriage-name-506.ts';
import type {StartingBookOwnerChanges522} from './starting-book-birth-518.ts';
export interface StartingOriginal256 {readonly serial:number;readonly descriptor:StartingCandidateDescriptor;readonly pawn:Pawn;readonly items:MaterialPile[];readonly packed:PackedFurniture[]}
export interface StartingOriginalRoster256 {
 readonly birthModel:'delivered-starting-candidate-birth-v1';readonly seed:number;readonly nextId:number;readonly selected:readonly StartingOriginal256[];readonly reserves:readonly StartingOriginal256[];readonly all:readonly StartingOriginal256[];
 readonly factions:WorldFactionRegistry256;readonly relationships:RelationshipState;readonly worldPawns:WorldPawnsState256;
 readonly relatives:readonly WorldPawnOwner256[];
 readonly bookNameState518?:import('./starting-solid-name-490.ts').StartingNameState490;
 readonly landingPeople519?:readonly import('./starting-origin-relations-496.ts').OriginPerson496[];
 /** Absent for the default Crashlanded start (schema 655: or a player's own scenario). */
 readonly classic?:StartSelection655;
}
interface RosterOwner256 {stage:'prepared'|'consumed';source:readonly string[];relativeSource:readonly string[];context:WorldGroupRecord['context'];absoluteCore:number;request:string;bookDepartures?:Set<FreeBookHuman521>;bookParents?:FreeBookHuman521[]}
const attachedWorlds=new WeakMap<World,StartingOriginalRoster256>();
const owners=new WeakMap<StartingOriginalRoster256,RosterOwner256>();
/** These are ACTUAL pre-map headers/owners from the world draft, not a local
 * World with fabricated cells. Caller owns the unpublished creation operation. */
export interface StartingRosterBirthContext256 {version?:SchemaAtLeast<256>;nextId:number;factions:WorldFactionRegistry256;relationships?:RelationshipState;knownPeople:ReadonlyMap<number,RelationshipPerson>;knownThingIds:ReadonlySet<number>;context:WorldGroupRecord['context'];absoluteCore:number;born496?:CapturedStartingBirths496}
/** Prepare the originals before terrain, taking the real people from the
 * chooser. Programmatic and provisional imports still construct on demand. */
export function constructDeliveredStartingOriginalRoster256(request:StartingOriginalRequest256,input:StartingRosterBirthContext256):StartingOriginalRoster256 {
 if(!validStartingOriginalRequest256(request)||!Number.isSafeInteger(input.nextId)||input.nextId<1||!Number.isSafeInteger(input.nextId+(input.born496?0:request.roster.length))||!Number.isSafeInteger(input.absoluteCore)||input.absoluteCore<0||!plainWorldPawnData256(input.context))throw Error('Invalid actual initial roster frontier');
 const version=input.version??256;
 if(!input.born496&&request.roster.some(row=>row.birthId496!==undefined))throw Error('Prepared birth identities require their actual world owner');
 const classic='scenario436'in request?request.scenario436:undefined;
 if(!input.born496&&version>=447&&request.roster.some(d=>d.birthCounter447!==undefined)){
  const intervals=request.roster.map(descriptor=>{
   const counter=descriptor.birthCounter447!,random=WorldGenerationRandom.fromState({seed:request.seed,counter});
   drawStartingCandidate447(random,descriptor.serial,classic??'crashlanded',STARTING_CANDIDATE_NAMES,version,descriptor.nameContext);
   return {start:counter,end:random.state.counter};
  }).sort((a,b)=>a.start-b.start);
  if(intervals.some((interval,index)=>interval.end<=interval.start||index>0&&interval.start<intervals[index-1]!.end))throw Error('Starting candidate random boundaries overlap');
 }
 const player=input.factions.factions.find(f=>f.id===input.factions.playerFactionId);
 if(!player||player.def!==startPlan655(classic??'crashlanded').faction)throw Error('Actual starting faction does not match the scenario');
 const bySerial=new Map<number,StartingOriginal256>(),ids=new Set(input.knownThingIds);let nextId=input.nextId;
 // UI reordering changes which originals enter the map, never their identities.
 for(const d of request.roster.slice().sort((a,b)=>a.serial-b.serial)){
  const pawn=input.born496?originalStartingPawn496(input.born496,d):materializeStartingCandidate(request.seed,d,nextId++,0,0,version,classic);
  if(ids.has(pawn.id)||input.born496&&(d.birthId496!==pawn.id||pawn.id>=nextId))throw Error('Initial roster allocator collides with a true existing Thing');
  ids.add(pawn.id);
  const items=input.born496?originalStartingGear496(input.born496,d):[];
  if(!validStartingGear496(items,pawn.id,version,classic??'crashlanded'))throw Error('Initial candidate lost its born gear');
  for(const item of items){if(item.id>=nextId||ids.has(item.id))throw Error('Initial apparel identity already belongs to a Thing');ids.add(item.id);}
  const factionBound=input.born496?pawn.worldAffiliation259?.factionId===player.id&&pawn.worldAffiliation259.hostFactionId===null&&pawn.worldAffiliation259.guestStatus==='Guest':bindBornHumanFaction259({schemaVersion:version,worldFactions:input.factions},pawn,player.id);
  if(!factionBound)throw Error('Actual starting faction binding failed');const entry:StartingOriginal256=Object.freeze({serial:d.serial,descriptor:Object.freeze({...d}),pawn,items,packed:[]});
  const c={...input.context,tick:0,nextId};const errors=[...validateDetachedPawnRecordShape(pawn as unknown as Record<string,unknown>,c,version,0),...validatePawnHealthRecord(pawn,{...c,schemaVersion:version})];if(errors.length)throw Error('Adapted original constructor refused: '+errors[0]);bySerial.set(d.serial,entry);
 }
 const ordered=request.roster.map(d=>bySerial.get(d.serial)!),selected=ordered.slice(0,request.selected.length),reserves=ordered.slice(request.selected.length),allocated=new Map(ordered.map(e=>[e.serial,e.pawn.id]));
 const origin=input.born496?originalStartingRelations496(input.born496,version):undefined;
 const additions=origin?.relationships.links??generateStartingCandidateRelationships(request.seed,selected.map(e=>({id:e.serial,age:e.pawn.age,...e.pawn.traits?{traits:e.pawn.traits}:{},...e.pawn.appearance?{appearance:e.pawn.appearance}:{}})),version).links.map(link=>{
  const a=allocated.get(link.aId)!,b=allocated.get(link.bId)!;return {...link,aId:Math.min(a,b),bId:Math.max(a,b)};
 });
 const relationships:RelationshipState={links:[...(input.relationships?.links??[]),...additions].sort(relationshipLinkCompare)},people=new Map(input.knownPeople);
 for(const e of ordered){if(people.has(e.pawn.id))throw Error('Original starter also has an existing human owner');people.set(e.pawn.id,{id:e.pawn.id,name:e.pawn.name,status:'away'});}
 const worldPawns=initialWorldPawns256(),relatives:WorldPawnOwner256[]=[];
 // This is a newly-created PRIVATE owner, not the active campaign. On any
 // failure ROOT discards this whole roster/candidate; no old save was touched.
 for(const e of reserves){const row:WorldPawnOwner256={kind:'human',actor:e.pawn,items:e.items,packed:e.packed,factionId:player.id,originMapId:null,context:structuredClone(input.context),clockCore:0,enteredAtAbsCore:input.absoluteCore,mode:'active',keepForever:true,startingPawnLeftBehind:true};
  suspendWorldPawnGoods259(row,0,version);
  const plan=preparePassedToWorld256(worldPawns,row,input.factions,{float:()=>{throw Error('StartingPawnLeftBehind must not consume faction RNG');}});if(!plan.ok)throw Error(plan.reason);plan.commit();
 }
 for(const {pawn,factionId,items500} of origin?.relatives??[]){
  if(pawn.id>=nextId||ids.has(pawn.id)||people.has(pawn.id))throw Error('A born relative already has a human owner');
  ids.add(pawn.id);
  const dead=pawn.state==='dead'||!!pawn.health?.death;
  people.set(pawn.id,{id:pawn.id,name:pawn.name,status:dead?'dead':'away'});
  constructHumanConditionMind256(pawn,version);
  if(items500&&version<STARTING_RELATIVE_GEAR_SCHEMA_500)throw Error('Les affaires du proche sont postérieures à la naissance de ce monde.');
  for(const item of items500??[]){if(item.id>=nextId||ids.has(item.id))throw Error('Une affaire du proche a déjà un propriétaire.');ids.add(item.id);}
  const row:WorldPawnOwner256={kind:'human',actor:pawn,items:items500??[],packed:[],factionId,originMapId:null,originUnrecorded391:true,
   context:structuredClone(input.context),clockCore:0,enteredAtAbsCore:input.absoluteCore,mode:dead?'dead':'active'};
  suspendWorldPawnGoods259(row,0,version);
  const plan=preparePassedToWorld256(worldPawns,row,input.factions,{float:()=>{throw Error('Le proche devait déjà être soigné à la naissance.');}},{situation:'Free',extraHomeFactionId:factionId,version});
  if(!plan.ok)throw Error(plan.reason);plan.commit();relatives.push(plan.row);
 }
 const graphErrors:string[]=[];if(!validateRelationships(relationships,{tick:0,nextId,people},origin?version:256,graphErrors))throw Error('Actual initial relationship graph refused: '+graphErrors[0]);
 const bookNameState518=version>=518&&input.born496?originalStartingBookNames518(input.born496):undefined;
 const landingPeople519=version>=519&&input.born496?originalStartingLandingPeople519(input.born496):undefined;
 const roster:StartingOriginalRoster256=Object.freeze({birthModel:'delivered-starting-candidate-birth-v1',seed:request.seed,nextId,selected:Object.freeze(selected),reserves:Object.freeze(reserves),all:Object.freeze(ordered),factions:input.factions,relationships,worldPawns,relatives:Object.freeze(relatives),...classic?{classic}:{},...bookNameState518?{bookNameState518}:{},...landingPeople519?{landingPeople519}:{}});
 owners.set(roster,{stage:'prepared',source:ordered.map(e=>JSON.stringify({pawn:e.pawn,items:e.items,packed:e.packed})),relativeSource:relatives.map(row=>JSON.stringify(row)),context:structuredClone(input.context),absoluteCore:input.absoluteCore,request:JSON.stringify(request)});return roster;
}
function intactOriginalWorldPawns256(roster:StartingOriginalRoster256,owner: RosterOwner256):boolean {
 const rows=roster.worldPawns.owners;
 const originals=owner.bookParents?[...roster.relatives,...owner.bookParents]:roster.relatives;
 const relatives=owner.bookDepartures?originals.filter(relative=>relative.kind!=='human'||!owner.bookDepartures!.has(relative)):originals;
 return rows.length===roster.reserves.length+relatives.length
  &&roster.reserves.every((entry,index)=>rows[index]?.actor===entry.pawn&&rows[index]?.items===entry.items&&rows[index]?.keepForever&&rows[index]?.startingPawnLeftBehind)
  &&relatives.every((relative,index)=>rows[roster.reserves.length+index]===relative);
}

function requireStartingBookWorld(world:World,roster:StartingOriginalRoster256,schema:number):RosterOwner256 {
 const owner=owners.get(roster),state=roster.worldPawns;
 if(!owner||owner.stage!=='prepared'||attachedWorlds.get(world)!==roster||world.schemaVersion<schema
   ||world.tick!==0||world.worldPawns!==state||world.relationships!==roster.relationships||state.nativeOrder!==undefined
   ||!intactOriginalWorldPawns256(roster,owner))throw Error('Le livre ne peut pas reprendre une personne de ce registre.');
 return owner;
}

/** Book.GenerateBook borrows the actual person through RedressPawn. Core
 * then removes it from WorldPawns and the book stores prose. An unowned pawn
 * reference is dropped by Pawn_RelationsTracker on load. */
export function retireStartingBookAuthor521(world:World,roster:StartingOriginalRoster256,row:FreeBookHuman521):void {
 const owner=requireStartingBookWorld(world,roster,STARTING_BOOK_REDRESS_SCHEMA_521),state=roster.worldPawns;
 if(row.free!==true||row.mode!=='active'||!state.owners.includes(row)||
   !(roster.relatives.includes(row)||owner.bookParents?.includes(row)))throw Error('Le livre ne peut reprendre qu’une personne libre de ce départ.');
 (owner.bookDepartures??=new Set()).add(row);
 state.owners=state.owners.filter(candidate=>candidate!==row);
 const id=row.actor.id;
 roster.relationships.links=roster.relationships.links.filter(link=>link.aId!==id&&link.bId!==id);
}

/** Only newly generated parents passed to WorldPawns can survive outside
 * the book. Validate the persistent graph over actual human owners, never
 * over the temporary author referenced by TaleData. */
export function adoptStartingBookRelations522(world:World,roster:StartingOriginalRoster256,effects:BookOriginEffects522):void {
 const owner=requireStartingBookWorld(world,roster,STARTING_BOOK_RELATIONS_SCHEMA_522);
 const known=new Map<number,Pawn>();
 for(const {pawn} of [...roster.all,...roster.factions.leaders])known.set(pawn.id,pawn);
 for(const row of roster.worldPawns.owners)if(row.kind==='human')known.set(row.actor.id,row.actor);
 for(const {pawn,items500} of effects.parents){
  if(pawn.id>=world.nextId||known.has(pawn.id)||!items500||items500.some(item=>item.id<=pawn.id||item.id>=world.nextId))throw Error('Le parent du livre a perdu son identité de naissance.');
  known.set(pawn.id,pawn);
 }
 const people=new Map([...known].map(([id,pawn])=>[id,{id,name:pawn.name,status:pawn.state==='dead'||pawn.health?.death?'dead' as const:'away' as const}]));
 const graph={links:effects.links.filter(link=>known.has(link.aId)&&known.has(link.bId)).sort(relationshipLinkCompare)};
 if(!validateRelationships(graph,{tick:0,nextId:world.nextId,people},world.schemaVersion))throw Error('Les relations nées pendant le livre sont contradictoires.');
 for(const {pawn,factionId,items500} of effects.parents){
  const dead=pawn.state==='dead'||!!pawn.health?.death;
  constructHumanConditionMind256(pawn,world.schemaVersion);
  const row:FreeBookHuman521={kind:'human',actor:pawn,items:items500!,packed:[],factionId,originMapId:null,originUnrecorded391:true,
   context:structuredClone(owner.context),clockCore:0,enteredAtAbsCore:owner.absoluteCore,mode:dead?'dead':'active'};
  suspendWorldPawnGoods259(row,0,world.schemaVersion);
  const plan=preparePassedToWorld256(roster.worldPawns,row,roster.factions,{float:()=>{throw Error('Le parent du livre était déjà soigné à la naissance.');}},{situation:'Free',extraHomeFactionId:factionId,version:world.schemaVersion});
  if(!plan.ok||plan.row.kind!=='human')throw Error(plan.ok?'Le parent a perdu sa race.':plan.reason);
  plan.commit();(owner.bookParents??=[]).push(plan.row);
 }
 for(const {pawn,birthLastName} of effects.people)if(known.get(pawn.id)===pawn&&pawn.nativeHuman&&validNativeBirthSurname506(birthLastName)&&pawn.nativeHuman.birthLastName506!==birthLastName){
  pawn.nativeHuman={...pawn.nativeHuman,birthLastName506:birthLastName};
 }
 for(const [key,roll] of effects.marriageNames){
  const [a,b]=key.split(':').map(Number);
  if(!graph.links.some(link=>link.kind==='fiance'&&link.aId===a&&link.bId===b))continue;
  const first=known.get(a!),second=known.get(b!);
  if(first&&second)first.marriageName506=second.marriageName506=marriageNameChoice506(roll);
 }
 roster.relationships.links=graph.links;
}

export function startingBookOwnerChanges522(world:World,roster:StartingOriginalRoster256):StartingBookOwnerChanges522 {
 return {depart:row=>retireStartingBookAuthor521(world,roster,row),adopt:effects=>adoptStartingBookRelations522(world,roster,effects)};
}
/** Validate actual reference binding before the first875 write. Never accepts
 * a UI-provided token, a same-looking owner copy, or an old World replacement. */
export function requireOriginalStartingRoster256(world:World,roster:StartingOriginalRoster256):void {
 const owner=owners.get(roster);if(!owner||owner.stage!=='prepared'||world.tick!==0||!isSchema256Or257(world.schemaVersion)||world.worldFactions!==roster.factions||world.worldPawns!==roster.worldPawns||world.relationships!==roster.relationships||world.nextId<roster.nextId)throw Error('Actual pre-map original roster binding is missing or consumed');
 if(world.seed!==owner.context.seed||world.width!==owner.context.width||world.height!==owner.context.height)throw Error('Roster birth header does not match the actual generated map');
 for(let i=0;i<roster.all.length;i++){const e=roster.all[i]!;if(JSON.stringify({pawn:e.pawn,items:e.items,packed:e.packed})!==owner.source[i])throw Error('A starting original changed during map generation');}
 if(!intactOriginalWorldPawns256(roster,owner)||roster.relatives.some((row,index)=>JSON.stringify(row)!==owner.relativeSource[index]))throw Error('Initial originals have contradictory owners');
 if(roster.selected.some(e=>e.packed.length||!validStartingGear496(e.items,e.pawn.id,world.schemaVersion,roster.classic??'crashlanded')))throw Error('Actual starting possessions need their complete capsule owner representation');
}
/** Called only after true Pawn/item transfer into actual starting capsules. */
function actualStartingPawns256(world:World,roster:StartingOriginalRoster256):boolean {
 const arrival=world.startingArrival;
 if(startPlan655(roster.classic??'crashlanded').standing)return !arrival&&roster.selected.every(e=>world.pawns.includes(e.pawn));
 return !!arrival&&arrival.phase!=='opened'&&arrival.pods.length===roster.selected.length&&roster.selected.every((e,i)=>arrival.pods[i]?.pawn===e.pawn);
}
export function consumeOriginalStartingRoster256(world:World,roster:StartingOriginalRoster256):void {
 const owner=owners.get(roster);
 if(!owner||owner.stage!=='prepared'||!actualStartingPawns256(world,roster))throw Error('Starting arrival did not conserve the chosen originals');
 owner.stage='consumed';
}

/** Final factory/worker guard: no same-looking replacement of any original. */
export function requireConsumedStartingOriginalRoster256(world:World,roster:StartingOriginalRoster256):void {
 const owner=owners.get(roster);
 if(!owner||owner.stage!=='consumed'||world.worldFactions!==roster.factions||world.worldPawns!==roster.worldPawns||world.relationships!==roster.relationships||!actualStartingPawns256(world,roster)||world.nextId<roster.nextId||!intactOriginalWorldPawns256(roster,owner))throw Error('Initial creation replaced an original or its true owner');
}

/** Factory insertion immediately AFTER physical terrain has allocated its own
 * true IDs. Do not copy draft.nextThingId over that frontier. Only neutral,
 * unpublished, owner-free creation state can accept this prepared roster. */
export function attachStartingOriginalRoster256(world:World,roster:StartingOriginalRoster256):void {
 const owner=owners.get(roster);
 if(!owner||owner.stage!=='prepared'||!isSchema256Or257(world.schemaVersion)||world.tick!==0||world.site?.revision!==3||world.planet?.revision!==3||world.worldFactions!==roster.factions||world.nextId<roster.nextId||world.seed!==owner.context.seed||world.width!==owner.context.width||world.height!==owner.context.height||Object.hasOwn(world,'worldPawns')||Object.hasOwn(world,'relationships')||Object.hasOwn(world,'startingArrival')||world.pawns.some(p=>roster.all.some(e=>e.pawn.id===p.id)))throw Error('Cannot attach initial originals to an existing owner or mismatched generated map');
 for(let i=0;i<roster.all.length;i++){const e=roster.all[i]!;if(JSON.stringify({pawn:e.pawn,items:e.items,packed:e.packed})!==owner.source[i])throw Error('Starting original changed before actual map adoption');}
 if(!intactOriginalWorldPawns256(roster,owner)||roster.selected.some(e=>e.packed.length||!validStartingGear496(e.items,e.pawn.id,world.schemaVersion,roster.classic??'crashlanded')))throw Error('Original roster owners changed before adoption');
 world.worldPawns=roster.worldPawns;world.relationships=roster.relationships;
 requireOriginalStartingRoster256(world,roster);attachedWorlds.set(world,roster);
}

/** Actual worker consumer after factory completion. A World copied from an old
 * campaign, an unconsumed roster, or a different selection cannot pass. */
export function requireOriginalStartingWorld256(world:World,request:StartingOriginalRequest256):void {
 const roster=attachedWorlds.get(world),owner=roster&&owners.get(roster);
 if(!validStartingOriginalRequest256(request)||!roster||!owner||owner.request!==JSON.stringify(request))throw Error('Factory did not use the actual starting request');
 requireConsumedStartingOriginalRoster256(world,roster);
}
