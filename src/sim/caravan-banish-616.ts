/** Schema 616: banishing a person or an animal from a caravan, read from
 * RimWorld 1.6 Core.
 *
 * - CaravanAbandonOrBanishUtility.TryAbandonOrBanishViaInterface: a colonist,
 *   a prisoner of the colony or a tame animal of a caravan on the world map
 *   can be banished; the last owner of the caravan cannot
 *   (MessageCantBanishLastColonist); a confirmation lists the risk of death
 *   (GetBanishPawnDialogText).
 * - PawnBanishUtility.Banish(pawn, tile): WouldBeLeftToDie at the caravan's
 *   tile (downed, bleeding over 0.4 a day, the tile's average seasonal
 *   temperature for the pawn's current twelfth outside its safe range, or a
 *   life-threatening stage), then PawnDiedOrDownedThoughtsUtility.TryGiveThoughts
 *   with Banished or BanishedToDie:
 *   · a colonist: ColonistBanished (-3) or ColonistBanishedToDie (-6) to every
 *     colonist; to die, the relations' grief as for a death;
 *   · a prisoner banished to die: PrisonerBanishedToDie (-4, 6 days, stack 5,
 *     Psychopath) to every colonist, and the relations' grief;
 *   · nothing of the above about a guilty person (Pawn_GuiltTracker);
 *   · an animal: BondedAnimalBanished (-6, 6 days, stack 5, Psychopath) to
 *     its bonded master, or, banished to die, BondedAnimalDied.
 *   CaravanInventoryUtility.MoveAllInventoryToSomeoneElse gives its inventory
 *   to the others (clothes and equipment stay on it), Caravan.RemovePawn
 *   takes it out; left to die, Rand.Value < 0.8 (DeathChanceForCaravanPawnBanishedToDie)
 *   kills it (Kill(null): a death without a recorded cause, then the death
 *   thoughts: KnowColonistDied, InnocentPrisonerDied), else HealIfPossible
 *   (non-permanent injuries removed, immunity 1 for its diseases). The guest
 *   status is cleared; a member of the colony then joins a random non-colony
 *   humanlike faction (TryGetRandomNonColonyHumanlikeFaction, medieval or
 *   better weighted 1 against 0.1 when the colony is medieval or better).
 * The banished pawn stays a world pawn, as in Core. An animal becomes a world
 *   animal without faction (Core gives it to that random faction: no world
 *   animal of another faction exists here; it is never seen again in both). */
import {animalThermalProfile466} from './animal-thermal-v466.ts';
import {createAnimalMedicalRecord256} from './animal-clinical-age-v256.ts';
import {unclaimDetachedActorBed256} from './actor-map-bed-256.ts';
import {markCorpseWornApparel284} from './apparel-provenance-284.ts';
import {apparelInsulation} from './apparel-rules.ts';
import {clinicallyLeftToDie378} from './banish-risk-378.ts';
import {notifyBillWorkerUnavailable283} from './bill-worker-owners-283.ts';
import {campaignLivingObservers} from './campaign-people.ts';
import {deathThoughtObserver,rememberDeathThought} from './death-thoughts.ts';
import {groupPhysicalPawns256} from './group-mixed-pawns-256.ts';
import {commitSplitInventory,draftSplitInventory} from './group-inventory-reorganization.ts';
import {openGroupReorganization} from './group-reorganization-balance.ts';
import {isGuilty613} from './guilt-613.ts';
import {notifyPrisonerDied613} from './guilt-thoughts-613.ts';
import {healthRandom} from './health.ts';
import {INFECTION_UNIT} from './infection-rules.ts';
import {createMedicalRecord,medicalStatus} from './injury-state.ts';
import {gainMoodPoolMemory350} from './mood-pool-memories-350.ts';
import {passNativeWorldPawnOrder256,removeNativeWorldPawnOrder256} from './native-world-pawn-order-256.ts';
import {animalLabel364} from './execute-release-364.ts';
import {giveBanishThoughts378} from './pawn-identity-378.ts';
import {planetTile} from './planet-geography-256.ts';
import {planetAbsoluteCore256,planetHomeCivilCore} from './planet-navigation.ts';
import {geographicLongitudeOffsetCore256} from './site-climate.ts';
import {actualPlayerOwner259,clearActualGuest259} from './world-affiliation-259.ts';
import {WORLD_FACTION_DEFINITIONS_256,WORLD_FACTION_TECH_LEVEL_259} from './world-faction-catalog.ts';
import {registeredCampaign,worldGroupContext} from './world-map-context.ts';
import {cancelWorldPawnGC256} from './world-pawn-gc-256.ts';
import {suspendWorldPawnGoods259} from './world-pawn-held-259.ts';
import {worldPawnActiveBoundary256} from './world-pawn-life-256.ts';
import {commitNativeWorldPawnOrder256,nativeWorldPawnOrderCurrent256} from './world-pawn-native-order-256.ts';
import {worldPawnsPhysicalCore297} from './world-pawn-physical-clock-297.ts';
import {worldSeasonalTemperature,worldSurfaceCoordinates} from './world-surface-movement.ts';
import type {AwayGroup} from './group-capture.ts';
import type {MedicalRecord} from './injury-types.ts';
import type {CommandResult,MaterialPile,Pawn,World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';
import type {CampaignState,WorldGroupRecord} from './world-map-state.ts';
import type {WorldPawnOwner256} from './world-pawn-state-256.ts';

export const SCHEMA_CARAVAN_BANISH_616=616;
/** PawnBanishUtility.DeathChanceForCaravanPawnBanishedToDie. */
export const DEATH_CHANCE_BANISHED_TO_DIE_616=.8;
const f=Math.fround;

export interface CaravanBanishCommand616 {type:'caravan-banish616';groupId:number;pawnId:number}
export function validCaravanBanishCommand616(v:unknown):v is CaravanBanishCommand616 {
 if(!v||typeof v!=='object'||Array.isArray(v)||Object.getPrototypeOf(v)!==Object.prototype)return false;
 const keys=Reflect.ownKeys(v);if(keys.length!==3||keys.some(k=>typeof k!=='string'||!Object.hasOwn(Object.getOwnPropertyDescriptor(v,k)!,'value')))return false;
 const c=v as Record<string,unknown>;
 return c.type==='caravan-banish616'&&Number.isSafeInteger(c.groupId)&&Number(c.groupId)>0&&Number.isSafeInteger(c.pawnId)&&Number(c.pawnId)>0;
}

export type CaravanBanishTarget616={kind:'colonist'|'prisoner';pawn:Pawn}|{kind:'animal';animal:WildAnimal};
type Campaign=Pick<World,'schemaVersion'|'tick'|'planet'|'worldFactions'>;

/** Caravan.IsOwner / IsPrisonerOfColony / a tame animal of the caravan. */
export function caravanBanishTarget616(w:Campaign,g:AwayGroup,id:number):CaravanBanishTarget616|undefined {
 const player=w.worldFactions?.playerFactionId;if(player===undefined)return;
 const p=g.members.find(q=>q.id===id);
 if(p){
  if(p.state==='dead'||p.health?.death)return;
  if(actualPlayerOwner259(p,player))return {kind:'colonist',pawn:p};
  const a=p.worldAffiliation259;
  return a?.guestStatus==='Prisoner'&&a.hostFactionId===player?{kind:'prisoner',pawn:p}:undefined;
 }
 const animal=g.animalOwners?.members.find(a=>a.id===id);
 return animal&&animal.domestic&&animal.state!=='dead'&&!animal.health?.death?{kind:'animal',animal}:undefined;
}

/** GenTemperature.AverageTemperatureAtTileForTwelfth for GenLocalDate.Twelfth
 * of a pawn on this tile: 120 season samples, 2 500 Core ticks apart, from
 * half a day into the twelfth, in float32 as Core sums them. */
export function banishTileTemperature616(w:Pick<World,'planet'>&Parameters<typeof planetHomeCivilCore>[0],tileId:number):number|undefined {
 const planet=w.planet;if(planet?.revision!==3)return;
 const tile=planetTile(planet,tileId);if(!tile||!('elevation'in tile))return;
 const absolute=planetAbsoluteCore256(planet,planetHomeCivilCore(w)),local=absolute+geographicLongitudeOffsetCore256(worldSurfaceCoordinates(tile).longitude);
 const twelfth=((Math.floor(local/300000)%12)+12)%12;
 let sum=f(0);
 for(let i=0;i<120;i++)sum=f(sum+worldSeasonalTemperature(tile,300000*twelfth+30000+i*2500));
 return f(sum/120);
}
/** Pawn.SafeTemperatureRange: the comfortable range widened by 10 C. A
 * caravan human wears the caravan's apparel piles. */
function safeRange(g:AwayGroup,target:CaravanBanishTarget616):{min:number;max:number}|undefined {
 if(target.kind==='animal'){const r=animalThermalProfile466(target.animal);return r?{min:r.min-10,max:r.max+10}:undefined;}
 let min=16,max=26;
 for(const pile of g.items)if(pile.owner.type==='apparel'&&pile.owner.pawnId===target.pawn.id){const n=apparelInsulation(pile);min-=n.cold;max+=n.heat;}
 return {min:min-10,max:max+10};
}
/** PawnBanishUtility.WouldBeLeftToDie on the caravan's tile. */
export function caravanBanishLeftToDie616(w:Pick<World,'planet'>&Parameters<typeof planetHomeCivilCore>[0],g:AwayGroup,target:CaravanBanishTarget616):boolean {
 const actor=target.kind==='animal'?target.animal:target.pawn;
 if(clinicallyLeftToDie378(actor.state,actor.health))return true;
 const temperature=banishTileTemperature616(w,g.tile),range=safeRange(g,target);
 return temperature!==undefined&&!!range&&(temperature<range.min||temperature>range.max);
}

/** The refusal, or the facts of the confirmation dialog. */
export function caravanBanishPreview616(w:Campaign&Parameters<typeof planetHomeCivilCore>[0],g:AwayGroup,id:number):{ok:false;reason:string}|{ok:true;target:CaravanBanishTarget616;leftToDie:boolean;guilty:boolean} {
 if(Number(w.schemaVersion)<SCHEMA_CARAVAN_BANISH_616)return {ok:false,reason:'Cette sauvegarde ne prend pas en charge le bannissement depuis une caravane.'};
 const target=caravanBanishTarget616(w,g,id);
 if(!target)return {ok:false,reason:'Seul un colon, un prisonnier ou un animal de la colonie peut être banni de la caravane.'};
 const player=w.worldFactions!.playerFactionId;
 if(target.kind==='colonist'&&g.members.filter(p=>actualPlayerOwner259(p,player)).length<2)return {ok:false,reason:'Impossible de bannir le dernier colon de la caravane.'};
 return {ok:true,target,leftToDie:caravanBanishLeftToDie616(w,g,target),guilty:target.kind!=='animal'&&isGuilty613(w as World,target.pawn)};
}

/** HealIfPossible: every injury that is not permanent goes; the immunity of
 * each current disease is full. */
function healIfPossible616(h:MedicalRecord|undefined):void {
 if(!h)return;
 h.injuries=h.injuries.filter(i=>i.scar?.pain!==undefined);
 if(h.infections?.cases.length)h.infections.immunity=INFECTION_UNIT;
 for(const state of Object.values(h.immuneDiseases??{}))if(state)state.immunity=1_000_000_000;
 if(h.flu)h.flu.immunity=1_000_000_000;
}
/** TryGetRandomNonColonyHumanlikeFaction(out f, techLevel >= Medieval). */
function randomNonColonyHumanlikeFaction616(root:CampaignState,random:{rng:number}):number|null {
 const factions=root.worldFactions!,player=factions.factions.find(x=>x.id===factions.playerFactionId);
 const medieval=!!player&&WORLD_FACTION_TECH_LEVEL_259[player.def]>=3;
 const pool=factions.factions.filter(x=>x.id!==factions.playerFactionId&&!x.hidden&&WORLD_FACTION_DEFINITIONS_256[x.def].humanlike&&!x.lifecycle259?.defeated&&!x.lifecycle259?.temporary);
 const weight=(x:typeof pool[number])=>medieval&&WORLD_FACTION_TECH_LEVEL_259[x.def]<3?f(.1):1;
 let total=f(0);for(const x of pool)total=f(total+weight(x));
 if(!(total>0))return null;
 const pick=f(healthRandom(random)*total);let sum=f(0);
 for(const x of pool){sum=f(sum+weight(x));if(sum>=pick)return x.id;}
 return pool.at(-1)!.id;
}

/** CaravanAbandonOrBanishUtility + PawnBanishUtility.Banish, atomically:
 * every refusal comes before the first write. */
export function applyCaravanBanish616(input:CampaignState,c:CaravanBanishCommand616):CommandResult {
 const fail=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});
 if(!validCaravanBanishCommand616(c))return fail('Ordre de bannissement invalide.');
 const root=registeredCampaign(input),state=root.worldPawns,factions=root.worldFactions;
 if(Number(root.schemaVersion)<SCHEMA_CARAVAN_BANISH_616||!state||!factions||!root.worldGroups)return fail('Cette sauvegarde ne prend pas en charge le bannissement depuis une caravane.');
 const record:WorldGroupRecord|undefined=root.worldGroups.groups.find(r=>r.state.id===c.groupId);
 if(!record)return fail('Cette caravane n’existe plus.');
 if(record.pending261)return fail('Cette rencontre attend sa décision.');
 const g=record.state;
 if(!('members'in g)||record.localMapId!==null)return fail('Seule une caravane sur la carte du monde peut bannir l’un des siens.');
 if(g.lastPersonalTick!==root.tick)return fail('La caravane doit d’abord terminer son pas en cours.');
 const w=worldGroupContext(root,g.id);if(!w)return fail('Le contexte de la caravane est indisponible.');
 const preview=caravanBanishPreview616(root as World,g,c.pawnId);if(!preview.ok)return fail(preview.reason);
 const {target,leftToDie,guilty}=preview,human=target.kind==='animal'?undefined:target.pawn,beast=target.kind==='animal'?target.animal:undefined,actor:Pawn|WildAnimal=human??beast!;
 if(human&&(human.mental?.crisis||human.need||human.melee||human.shooting||human.trade||human.interruptedCargo||human.burning||human.path.length||human.motion))return fail('Le dossier de cette personne doit d’abord terminer son action en cours.');
 if(!nativeWorldPawnOrderCurrent256(state,state.nativeOrder)||state.owners.some(r=>r.actor.id===actor.id))return fail('Le registre des personnes du monde est indisponible.');
 const origin=target.kind==='animal'?g.animalOwners?.origins.find(o=>o.pawnId===actor.id):g.reorganization?.memberOrigins.find(o=>o.pawnId===actor.id);
 if(!origin||!Number.isSafeInteger(origin.enteredAtAbsCore))return fail('La vraie date d’entrée mondiale de ce membre est absente.');
 // MoveAllInventoryToSomeoneElse: inventory and packed goods go to the others;
 // clothes and equipment stay on the banished one.
 const inventory=draftSplitInventory(groupPhysicalPawns256(g),g.items,new Set([actor.id]),[],root.nextId,root.rng,root.tick,g.packed??[],[],undefined,root.schemaVersion);
 if(!inventory||inventory.childPacked.length||inventory.child.some(p=>p.owner.type==='inventory'))return fail('L’inventaire de ce membre ne peut pas rejoindre les autres.');
 const random={rng:inventory.rng},dies=leftToDie&&healthRandom(random)<DEATH_CHANCE_BANISHED_TO_DIE_616;
 const now=root.tick,version=Number(root.schemaVersion),physical=worldPawnsPhysicalCore297(state,version);
 const history=g.reorganization??openGroupReorganization(g,root.worldGroups.losses,now,g.members.map(p=>({pawnId:p.id,originMapId:record.originMapId,context:record.context})));
 const shape=(a:Pawn|WildAnimal,items:MaterialPile[]):WorldPawnOwner256=>human
  ?{kind:'human',actor:a as Pawn,factionId:null,originMapId:origin.originMapId,context:origin.context,clockCore:now*10,enteredAtAbsCore:origin.enteredAtAbsCore!,entryKind259:'caravan-exit',mode:dies?'dead':'active',...dies?{}:{free:true as const},...target.kind==='colonist'?{everColonist:true as const}:{},items,packed:[],...physical!==now*10?{physicalClockCore297:physical}:{}}
  :{kind:'animal',actor:a as WildAnimal,factionId:null,originMapId:origin.originMapId,context:origin.context,clockCore:now*10,enteredAtAbsCore:origin.enteredAtAbsCore!,entryKind259:'caravan-exit',mode:dies?'dead':'active',...dies?{}:{free:true as const},items,packed:[],...physical!==now*10?{physicalClockCore297:physical}:{}};
 // worldPawnActiveBoundary256 on a private copy: a living banished pawn must
 // be admissible off the map before anything is written.
 if(!dies){
  const probe=shape(structuredClone(actor),structuredClone(inventory.child) as MaterialPile[]);
  suspendWorldPawnGoods259(probe,now*10,version,physical);
  const boundary=worldPawnActiveBoundary256(probe,version,physical);if(boundary)return fail(boundary);
 }

 // ---- first write: the thoughts given before Caravan.RemovePawn.
 if(target.kind==='colonist')giveBanishThoughts378(w,target.pawn,leftToDie);
 else if(target.kind==='prisoner'){
  if(leftToDie){
   if(!guilty)for(const {pawn:p} of campaignLivingObservers(w))if(p!==target.pawn&&deathThoughtObserver(p)&&!p.traits?.includes('psychopath'))rememberDeathThought(p,'prisoner-banished-to-die616',target.pawn.id,now);
   giveBanishThoughts378(w,target.pawn,true,false);
  }
 }else{
  const bond=beast!.startingPet?.bondedPawnId,master=bond===undefined?undefined:campaignLivingObservers(w).find(o=>o.pawn.id===bond)?.pawn;
  if(master&&master.state!=='dead'&&!master.health?.death&&!master.traits?.includes('psychopath')){
   if(leftToDie){if(!master.roomMemories?.some(m=>m.kind==='bonded-animal-died'&&m.otherId===beast!.id))gainMoodPoolMemory350(master,'bonded-animal-died',now,beast!.id);}
   else rememberDeathThought(master,'bonded-animal-banished616',beast!.id,now);
  }
 }
 // ---- Caravan.RemovePawn.
 commitSplitInventory(inventory);
 const owned=inventory.child.slice(),items=inventory.source;
 const next:AwayGroup={...g,members:g.members.filter(p=>p!==actor),items,reorganization:{...history,memberOrigins:history.memberOrigins.filter(o=>o.pawnId!==actor.id)}};
 if(inventory.sourcePacked.length)next.packed=inventory.sourcePacked;else delete next.packed;
 if(g.animalOwners){const members=g.animalOwners.members.filter(a=>a!==actor);if(members.length)next.animalOwners={...g.animalOwners,members,origins:g.animalOwners.origins.filter(o=>o.pawnId!==actor.id),order:g.animalOwners.order.filter(id=>id!==actor.id)};else delete next.animalOwners;}
 record.state=next;root.nextId=inventory.nextId;
 if(human){unclaimDetachedActorBed256(human);delete human.allowedAreaId;human.path=[];human.planCooldown=0;human.moveCooldown=0;}
 else{const a=beast!;delete a.animalThermalRefuge288;delete a.animalMapAreas287;delete a.animalAreaReturn287;delete a.taming;delete a.animalRest;delete a.haul;a.path=[];}
 // ---- Kill(null) or HealIfPossible.
 if(dies){
  actor.health??=target.kind==='animal'?createAnimalMedicalRecord256({tick:now,schemaVersion:version},beast!,now):createMedicalRecord(now);
  actor.health.death={tick:now,cause:'unrecorded'};actor.state='dead';
  if(target.kind==='colonist'){
   // KnowColonistDied (Psychopath, Bloodlust): the banished one is still of
   // the colony at its death, off any map, so no one witnesses it.
   for(const {pawn:p} of campaignLivingObservers(w))if(p!==target.pawn&&deathThoughtObserver(p)&&!p.traits?.includes('bloodlust')&&!p.traits?.includes('psychopath'))rememberDeathThought(p,'colonist-died',target.pawn.id,now);
  }else if(target.kind==='prisoner')notifyPrisonerDied613(w,target.pawn,undefined);
 }else if(leftToDie){healIfPossible616(actor.health);if(actor.state==='downed'&&(!actor.health||medicalStatus(actor.health)!=='downed'))actor.state='idle';}
 // ---- SetGuestStatus(null) and SetFaction.
 let factionId:number|null=null;
 if(human){
  clearActualGuest259(human);
  if(target.kind==='colonist'){
   factionId=randomNonColonyHumanlikeFaction616(root,random);
   const relation=factionId===null?undefined:factions.relations.find(r=>r.aId===Math.min(factionId!,factions.playerFactionId)&&r.bId===Math.max(factionId!,factions.playerFactionId));
   human.worldAffiliation259={...human.worldAffiliation259!,factionId};human.faction=relation?.kind==='hostile'?'outlaws':'outlanders';delete human.chemicalDesire392;
  }else factionId=human.worldAffiliation259!.factionId;
 }else delete beast!.domestic;
 root.rng=random.rng;
 const row=shape(actor,owned as MaterialPile[]);row.factionId=factionId;
 if(human&&dies)markCorpseWornApparel284(row.items,human,version);
 suspendWorldPawnGoods259(row,now*10,version,physical);
 const before=state.nativeOrder;let after=before;
 if(after)after=dies?passNativeWorldPawnOrder256(removeNativeWorldPawnOrder256(after,actor.id),actor.id,true):passNativeWorldPawnOrder256(after,actor.id,false);
 cancelWorldPawnGC256(state);state.owners.push(row);commitNativeWorldPawnOrder256(state,before,after);
 notifyBillWorkerUnavailable283(w,actor.id);
 const name=human?human.name:animalLabel364(beast!);
 root.worldGroups.events.push({tick:now,type:'command',message:`${name} a été banni de la caravane.`});
 if(root.worldGroups.events.length>80)root.worldGroups.events.splice(0,root.worldGroups.events.length-80);
 return {ok:true};
}
