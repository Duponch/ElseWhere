import {bindBornHumanFaction259} from './world-affiliation-259.ts';
import {isSchema256Or257} from './schema-compatibility-257.ts';
import {materializeStartingCandidate,STARTING_CANDIDATE_NAMES,type StartingCandidateDescriptor} from './starting-candidates.ts';
import {drawStartingCandidate447} from './starting-candidate-birth-447.ts';
import {WorldGenerationRandom} from './world-generation-random.ts';
import {originalStartingGear496,originalStartingPawn496,originalStartingRelations496,type CapturedStartingBirths496} from './starting-draft-pawns-496.ts';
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
import {CLASSIC_STARTS_436,type ClassicScenario436} from './classic-start-436.ts';
export interface StartingOriginal256 {readonly serial:number;readonly descriptor:StartingCandidateDescriptor;readonly pawn:Pawn;readonly items:MaterialPile[];readonly packed:PackedFurniture[]}
export interface StartingOriginalRoster256 {
 readonly birthModel:'delivered-starting-candidate-birth-v1';readonly seed:number;readonly nextId:number;readonly selected:readonly StartingOriginal256[];readonly reserves:readonly StartingOriginal256[];readonly all:readonly StartingOriginal256[];
 readonly factions:WorldFactionRegistry256;readonly relationships:RelationshipState;readonly worldPawns:WorldPawnsState256;
 readonly relatives:readonly WorldPawnOwner256[];
 readonly classic?:ClassicScenario436;
}
interface RosterOwner256 {stage:'prepared'|'consumed';source:readonly string[];relativeSource:readonly string[];context:WorldGroupRecord['context'];request:string}
const attachedWorlds=new WeakMap<World,StartingOriginalRoster256>();
const owners=new WeakMap<StartingOriginalRoster256,RosterOwner256>();
/** These are ACTUAL pre-map headers/owners from the world draft, not a local
 * World with fabricated cells. Caller owns the unpublished creation operation. */
export interface StartingRosterBirthContext256 {version?:256|257|258|259|260|261|262|263|264|265|266|267|268|269|270|271|272|273|274|275|276|277|278|279|280|281|282|283|284|285|286|287|288|289|290|291|292|293|294|295|296|297|298|299|300|301|302|303|304|305|306|307|308|309|310|311|312|313|314|315|316|317|318|319|320|321|322|323|324|325|326|327|328|329|330|331|332|333|334|335|336|337|338|339|340|341|342|343|344|345|346|347|348|349|350|351|352|353|354|355|356|357|358|359|360|361|362|363|364|365|366|367|368|369|370|371|372|373|374|375|376|377|378|379|380|381|382|383|384|385|386|387|388|389|390|391|392|393|394|395|396|397|398|399|400|401|402|403|404|405|406|407|408|409|410|411|412|413|414|415|416|417|418|419|420|421|422|423|424|425|426|427|428|429 | 430 | 431 | 432 | 433 | 434 | 435 | 436 | 437 | 438 | 439 | 440 | 441 | 442 | 443 | 444 | 445 | 446 | 447 | 448 | 449 | 450 | 451 | 452 | 453 | 454 | 455 | 456 | 457 | 458 | 459 | 460 | 461 | 462 | 463 | 464 | 465 | 466 | 467 | 468 | 469 | 470 | 471 | 472 | 473 | 474 | 475 | 476 | 477 | 478 | 479 | 480 | 481 | 482 | 483 | 484 | 485 | 486 | 487 | 488 | 489 | 490 | 491 | 492 | 493 | 494 | 495 | 496 | 497 | 498 | 499 | 500 | 501 | 502 | 503 | 504 | 505;nextId:number;factions:WorldFactionRegistry256;relationships?:RelationshipState;knownPeople:ReadonlyMap<number,RelationshipPerson>;knownThingIds:ReadonlySet<number>;context:WorldGroupRecord['context'];absoluteCore:number;born496?:CapturedStartingBirths496}
/** Prepare the originals before terrain, taking the real people from the
 * chooser. Programmatic and provisional imports still construct on demand. */
export function constructDeliveredStartingOriginalRoster256(request:StartingOriginalRequest256,input:StartingRosterBirthContext256):StartingOriginalRoster256 {
 if(!validStartingOriginalRequest256(request)||!Number.isSafeInteger(input.nextId)||input.nextId<1||!Number.isSafeInteger(input.nextId+(input.born496?0:8))||!Number.isSafeInteger(input.absoluteCore)||input.absoluteCore<0||!plainWorldPawnData256(input.context))throw Error('Invalid actual initial roster frontier');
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
 if(!player||player.def!==(classic?CLASSIC_STARTS_436[classic].faction:'PlayerColony'))throw Error('Actual starting faction does not match the scenario');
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
 const roster:StartingOriginalRoster256=Object.freeze({birthModel:'delivered-starting-candidate-birth-v1',seed:request.seed,nextId,selected:Object.freeze(selected),reserves:Object.freeze(reserves),all:Object.freeze(ordered),factions:input.factions,relationships,worldPawns,relatives:Object.freeze(relatives),...classic?{classic}:{}});
 owners.set(roster,{stage:'prepared',source:ordered.map(e=>JSON.stringify({pawn:e.pawn,items:e.items,packed:e.packed})),relativeSource:relatives.map(row=>JSON.stringify(row)),context:structuredClone(input.context),request:JSON.stringify(request)});return roster;
}
function intactOriginalWorldPawns256(roster:StartingOriginalRoster256):boolean {
 const rows=roster.worldPawns.owners;
 return rows.length===roster.reserves.length+roster.relatives.length
  &&roster.reserves.every((entry,index)=>rows[index]?.actor===entry.pawn&&rows[index]?.items===entry.items&&rows[index]?.keepForever&&rows[index]?.startingPawnLeftBehind)
  &&roster.relatives.every((relative,index)=>rows[roster.reserves.length+index]===relative);
}
/** Validate actual reference binding before the first875 write. Never accepts
 * a UI-provided token, a same-looking owner copy, or an old World replacement. */
export function requireOriginalStartingRoster256(world:World,roster:StartingOriginalRoster256):void {
 const owner=owners.get(roster);if(!owner||owner.stage!=='prepared'||world.tick!==0||!isSchema256Or257(world.schemaVersion)||world.worldFactions!==roster.factions||world.worldPawns!==roster.worldPawns||world.relationships!==roster.relationships||world.nextId<roster.nextId)throw Error('Actual pre-map original roster binding is missing or consumed');
 if(world.seed!==owner.context.seed||world.width!==owner.context.width||world.height!==owner.context.height)throw Error('Roster birth header does not match the actual generated map');
 for(let i=0;i<roster.all.length;i++){const e=roster.all[i]!;if(JSON.stringify({pawn:e.pawn,items:e.items,packed:e.packed})!==owner.source[i])throw Error('A starting original changed during map generation');}
 if(!intactOriginalWorldPawns256(roster)||roster.relatives.some((row,index)=>JSON.stringify(row)!==owner.relativeSource[index]))throw Error('Initial originals have contradictory owners');
 if(roster.selected.some(e=>e.packed.length||!validStartingGear496(e.items,e.pawn.id,world.schemaVersion,roster.classic??'crashlanded')))throw Error('Actual starting possessions need their complete capsule owner representation');
}
/** Called only after true Pawn/item transfer into actual starting capsules. */
function actualStartingPawns256(world:World,roster:StartingOriginalRoster256):boolean {
 const arrival=world.startingArrival;
 if(roster.classic==='lost-tribe')return !arrival&&roster.selected.every(e=>world.pawns.includes(e.pawn));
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
 if(!owner||owner.stage!=='consumed'||world.worldFactions!==roster.factions||world.worldPawns!==roster.worldPawns||world.relationships!==roster.relationships||!actualStartingPawns256(world,roster)||world.nextId<roster.nextId||!intactOriginalWorldPawns256(roster))throw Error('Initial creation replaced an original or its true owner');
}

/** Factory insertion immediately AFTER physical terrain has allocated its own
 * true IDs. Do not copy draft.nextThingId over that frontier. Only neutral,
 * unpublished, owner-free creation state can accept this prepared roster. */
export function attachStartingOriginalRoster256(world:World,roster:StartingOriginalRoster256):void {
 const owner=owners.get(roster);
 if(!owner||owner.stage!=='prepared'||!isSchema256Or257(world.schemaVersion)||world.tick!==0||world.site?.revision!==3||world.planet?.revision!==3||world.worldFactions!==roster.factions||world.nextId<roster.nextId||world.seed!==owner.context.seed||world.width!==owner.context.width||world.height!==owner.context.height||Object.hasOwn(world,'worldPawns')||Object.hasOwn(world,'relationships')||Object.hasOwn(world,'startingArrival')||world.pawns.some(p=>roster.all.some(e=>e.pawn.id===p.id)))throw Error('Cannot attach initial originals to an existing owner or mismatched generated map');
 for(let i=0;i<roster.all.length;i++){const e=roster.all[i]!;if(JSON.stringify({pawn:e.pawn,items:e.items,packed:e.packed})!==owner.source[i])throw Error('Starting original changed before actual map adoption');}
 if(!intactOriginalWorldPawns256(roster)||roster.selected.some(e=>e.packed.length||!validStartingGear496(e.items,e.pawn.id,world.schemaVersion,roster.classic??'crashlanded')))throw Error('Original roster owners changed before adoption');
 world.worldPawns=roster.worldPawns;world.relationships=roster.relationships;
 requireOriginalStartingRoster256(world,roster);attachedWorlds.set(world,roster);
}

/** Actual worker consumer after factory completion. A World copied from an old
 * campaign, an unconsumed roster, or a different selection cannot pass. */
export function requireOriginalStartingWorld256(world:World,request:StartingOriginalRequest256):void {
 const roster=attachedWorlds.get(world),owner=roster&&owners.get(roster);
 if(!validStartingOriginalRequest256(request)||!roster||!owner||owner.request!==JSON.stringify(request))throw Error('Factory did not use the actual eight-entry starting request');
 requireConsumedStartingOriginalRoster256(world,roster);
}
