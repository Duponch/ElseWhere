import {isColonist} from './affiliation.ts';
import {campaignLivingObservers} from './campaign-people.ts';
import {blockedCells} from './pathfinding.ts';
import {captureStandability} from './furniture-travel.ts';
import {campaignLetters352,removeStackedLetter352,sendLetter352} from './letters-352.ts';
import {registeredCampaign} from './world-map-context.ts';
import {bindBornHumanFaction259} from './world-affiliation-259.ts';
import {addMaterial} from './materials.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import {civilianAdmissionFits} from './civilian-away.ts';
import {notePopulationGain320} from './population-intent-320.ts';
import {enableAndInitializeWork,initializesWorkLikeCore302} from './work-initialization.ts';
import {createStartingCandidateRoster,materializeStartingCandidate,startingPartyFromRoster} from './starting-candidates.ts';
import {startingPossessions370} from './starting-possessions-370.ts';
import {tempMapModern261} from './temp-map-incidents-261.ts';
import {isSecondaryContext} from './secondary-site-context.ts';
import {drawArrivalRelation637,isArrivalRelatives637,REFUGEE_COLONIST_FACTOR_637} from './arrival-relatives-637.ts';
import {arrivalRandom} from './arrival-state.ts';
import {coreRandom574} from './combat-gear-570.ts';
import {drawCoreImplant574} from './raider-gear-574.ts';
import {offeredRelationshipLink} from './relationship-generation.ts';
import {tryAddRelationship} from './relationship-runtime.ts';
import type {Cell,CommandResult,Pawn,World} from './types.ts';

/* Core 1.6.4871: GameEnder (CheckOrUpdateGameOver, GameEndTick,
 * newWanderersCreatedTick), ChoiceLetter_GameEnded, Dialog_ChooseNewWanderers,
 * IncidentWorker_GameEndedWanderersJoin and IncidentWorker.CanFireNow.
 * - After 300 Core ticks, the game is "ending" as soon as no free colonist
 *   (downed ones count) stands anywhere: on a map, carried, in a caravan or in
 *   transporters. A free colonist again cancels the ending and its letter.
 * - 400 Core ticks after the fall the "game over" letter arrives; 20 000 Core
 *   ticks later, if no living humanlike of the player remains, it becomes a
 *   choice: create new wanderers, or keep watching the ruins.
 * - While the game ends no big or small threat can fire; for five days after
 *   new wanderers were created, no big threat either.
 * - New wanderers: the starting party (three persons, like the Crashlanded
 *   default) walks in at the edge of the home map with their possessions, the
 *   ending is over and the five-day respite begins.
 *
 * Elsewhere reads the fall every 10 ticks (one Core second of notification
 * lag at most) instead of on each pawn event, and the state is born with the
 * first ending: a colony that never fell has no field at all. */
import {
  GAME_ENDER_CHECK_TICKS,GAME_ENDER_COUNTDOWN_TICKS,GAME_ENDER_COUNT_LIMIT,GAME_ENDER_MIN_TICK,NEW_WANDERERS_COUNT,NEW_WANDERERS_DELAY_TICKS,
  isGameEnderSchema627,type GameEnder627,type GameEnderCommand627,
} from './game-ender-state-627.ts';
export * from './game-ender-state-627.ts';

const homeTarget=(w:World):boolean=>!tempMapModern261(w)&&!isSecondaryContext(w);
const counted=(p:Pawn):boolean=>isColonist(p)&&p.state!=='dead'&&!p.health?.death&&!p.prisoner;
const event=(w:World,message:string)=>{w.events.push({tick:w.tick,type:'command',message});if(w.events.length>80)w.events.splice(0,w.events.length-80);};

/** A free colonist stands somewhere: this map first, then the campaign (every
 * map, caravan and transporter) only when nobody is left here. */
function anyColonistLeft(world:World):boolean {
  for(const p of world.pawns)if(counted(p))return true;
  for(const {pawn} of campaignLivingObservers(world))if(counted(pawn))return true;
  return false;
}
/** ShipCountdown.CountingDown: a departure whose credits are not yet closed. */
function shipDeparting(world:World):boolean {
  const ships=(registeredCampaign(world) as {escapedShips298?:{credits:number|null}}).escapedShips298;
  return !!ships&&ships.credits!==null;
}
function ensureState(world:World):GameEnder627 {
  return world.gameEnder627??=({revision:1,created:0}) as GameEnder627;
}

/** CheckOrUpdateGameOver and GameEndTick, every ten ticks on the home map of a
 * storyteller game whose colony once had colonists. */
export function noticeGameEnder627(world:World):void {
  if(world.tick%GAME_ENDER_CHECK_TICKS!==0||world.tick<GAME_ENDER_MIN_TICK||!isGameEnderSchema627(world.schemaVersion))return;
  const state=world.gameEnder627;
  if(!state&&(!world.gameProfile||!(world.strangerInBlack&&world.strangerInBlack.greatestPopulation>0)||!homeTarget(world)))return;
  if(state?.endingSince===undefined){
    if(anyColonistLeft(world)||shipDeparting(world))return;
    const fresh=ensureState(world);fresh.endingSince=world.tick;
    return;
  }
  if(anyColonistLeft(world)||shipDeparting(world)){
    // A free colonist again: the ending and its letter are over.
    if(state.letterId!==undefined)removeStackedLetter352(world,state.letterId);
    delete state.endingSince;delete state.letterId;delete state.choice;
    return;
  }
  const elapsed=world.tick-state.endingSince;
  if(state.letterId===undefined&&elapsed>=GAME_ENDER_COUNTDOWN_TICKS){
    event(world,'Tous vos colons ont disparu : la colonie est perdue.');
    const id=sendLetter352(world,{cls:'negative',title:'Fin de partie',
      text:'Plus aucun colon ne tient debout, aucun ne voyage et aucun ne reste en cage de transport : la colonie est perdue. Vous pouvez continuer à observer ce qu’il en reste.',
      targets:[centerTarget(world)],offer:{kind:'game-ended',id:state.created+1}});
    if(id!==undefined)state.letterId=id;
  }else if(state.letterId!==undefined&&!state.choice&&elapsed>=GAME_ENDER_COUNTDOWN_TICKS+NEW_WANDERERS_DELAY_TICKS){
    // The game over letter is replaced by the choice, which keeps its place.
    removeStackedLetter352(world,state.letterId);
    const id=sendLetter352(world,{cls:'negative',title:'De nouveaux vagabonds ?',
      text:'Les ruines de la colonie sont restées vides. Des vagabonds pourraient s’y installer et reprendre la partie. Vous pouvez aussi continuer à regarder la carte telle qu’elle est.',
      targets:[centerTarget(world)],offer:{kind:'game-ended',id:state.created+1,choice:true}});
    if(id!==undefined){state.letterId=id;state.choice=true;}
  }
}
const centerTarget=(w:World)=>({kind:'cell' as const,x:Math.floor(w.width/2),z:Math.floor(w.height/2)});

/** TryFindRandomEdgeCellWith(Standable): the edge cells in border order, from
 * a start drawn on the incident's stream, one per wanderer. With nobody left
 * to start a reachability search from, only the cell itself is tested. */
function edgeCells627(world:World,salt:number,count:number):Cell[]|null {
  const blocked=blockedCells(world),stands=captureStandability(world),width=world.width,height=world.height,occupied=new Set(world.pawns.map(p=>p.z*width+p.x));
  const ring:Cell[]=[];
  for(let x=0;x<width;x++)ring.push({x,z:0});
  for(let z=1;z<height;z++)ring.push({x:width-1,z});
  for(let x=width-2;x>=0;x--)ring.push({x,z:height-1});
  for(let z=height-2;z>=1;z--)ring.push({x:0,z});
  const free=ring.filter(c=>!blocked[c.z*width+c.x]&&!occupied.has(c.z*width+c.x)&&stands(c));
  if(free.length<count)return null;
  const start=(salt>>>0)%free.length;
  return Array.from({length:count},(_,i)=>free[(start+i)%free.length]!);
}

const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
export function validGameEnderCommand627(value:unknown):value is GameEnderCommand627 {
  if(!plain(value))return false;
  const keys=Reflect.ownKeys(value);
  return keys.length===2&&keys.every(k=>typeof k==='string'&&Object.hasOwn(Object.getOwnPropertyDescriptor(value,k)!,'value'))
    &&value.type==='game-ended-wanderers'&&typeof value.letterId==='number'&&Number.isSafeInteger(value.letterId)&&value.letterId>=1;
}
const refuse=(reason:string,code:'invalid-command'|'missing-target'='invalid-command'):CommandResult=>({ok:false,code,reason});

/** IncidentWorker_GameEndedWanderersJoin, forced on the home map from the
 * choice letter: the starting party walks in with its possessions. */
export function applyGameEnderWanderers627(world:World,command:unknown):CommandResult {
  if(!validGameEnderCommand627(command))return refuse('Commande invalide.');
  const state=world.gameEnder627;
  if(!isGameEnderSchema627(world.schemaVersion)||!state||state.endingSince===undefined||!state.choice||state.letterId!==command.letterId
    ||!campaignLetters352(world)?.stack.includes(command.letterId))return refuse('Cette proposition n’est plus disponible.','missing-target');
  if(anyColonistLeft(world))return refuse('La colonie compte encore des colons.');
  if(!world.foodPolicies[0]||!civilianAdmissionFits(world,NEW_WANDERERS_COUNT,NEW_WANDERERS_COUNT*4)||!Number.isSafeInteger(world.nextId+NEW_WANDERERS_COUNT*8))return refuse('La carte ne peut pas accueillir les vagabonds.');
  const factions=registeredCampaign(world).worldFactions??world.worldFactions;
  const seed=(((world.seed^0x627a11d)>>>0)^Math.imul(state.created+1,0x9e3779b1))>>>0;
  const cells=edgeCells627(world,seed,NEW_WANDERERS_COUNT);
  if(!cells)return refuse('Aucune case du bord ne peut accueillir les vagabonds.');
  const party=startingPartyFromRoster(seed,createStartingCandidateRoster(seed,{},world.schemaVersion));
  const pawns:Pawn[]=[];let nextId=world.nextId;
  for(const [index,descriptor] of party.selected.entries()){
    const pawn=materializeStartingCandidate(seed,descriptor,nextId++,cells[index]!.x,cells[index]!.z,world.schemaVersion);
    pawn.faction='colony';pawn.state='idle';pawn.path=[];
    if(factions&&!bindBornHumanFaction259({schemaVersion:world.schemaVersion,worldFactions:factions},pawn,factions.playerFactionId))return refuse('Les vagabonds ne peuvent pas rejoindre la faction du joueur.');
    if(!world.foodPolicies.some(p=>p.id===pawn.foodPolicyId))pawn.foodPolicyId=world.foodPolicies[0].id;
    // Schema 637: a Colonist kind's tech hediffs (GenerateInitialHediffs).
    if(isArrivalRelatives637(world.schemaVersion))drawCoreImplant574(world,pawn,'Colonist',coreRandom574((r=>()=>arrivalRandom(r))({rng:(seed^Math.imul(index+1,0x637e11d))>>>0||1})));
    pawns.push(pawn);
  }
  // Committed together: the people, their clothes and their possessions.
  world.nextId=nextId;
  for(const [index,descriptor] of party.selected.entries()){
    const pawn=pawns[index]!;
    if(initializesWorkLikeCore302(world.schemaVersion))enableAndInitializeWork(pawn);
    // Schema 637: StartingPawnUtility's GeneratePawnRelations (the player's
    // faction, ColonistRelationChanceFactor 20) with every person known
    // here, the dead colonists and the wanderers already made included.
    const relation=pawn.age?drawArrivalRelation637(world,pawn.age,{faction:'player',colonistFactor:REFUGEE_COLONIST_FACTOR_637},(seed^Math.imul(index+1,0x637f00d))>>>0,factions):undefined;
    world.pawns.push(pawn);
    if(relation)tryAddRelationship(world,offeredRelationshipLink(pawn.id,relation,world.tick));
    addMaterial(world,'apparel',1,{type:'apparel',pawnId:pawn.id},'cloth-shirt');
    for(const {item,quantity} of startingPossessions370(seed,descriptor,pawn,world.schemaVersion))
      addMaterial(world,ITEM_DEFINITIONS[item].kind,quantity,{type:'inventory',pawnId:pawn.id},item);
  }
  removeStackedLetter352(world,command.letterId);
  delete state.endingSince;delete state.letterId;delete state.choice;
  state.created=Math.min(GAME_ENDER_COUNT_LIMIT,state.created+1);state.newWanderersTick=world.tick;
  notePopulationGain320(world);
  const names=pawns.map(p=>p.name);
  event(world,`De nouveaux vagabonds arrivent : ${names.join(', ')}.`);
  sendLetter352(world,{cls:'positive',title:'Nouveaux vagabonds',
    text:`${names.join(', ')} arrivent au bord de la carte avec leurs affaires et s’installent dans les ruines de la colonie.`,
    targets:pawns.map(p=>({kind:'actor' as const,id:p.id}))});
  return {ok:true};
}

