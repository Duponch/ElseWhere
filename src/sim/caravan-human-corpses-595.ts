/** Schema 595: human corpses in caravans, as in Core 1.6.4871.
 * - Formation (CaravanFormingUtility.AllReachableColonyItems): a human corpse
 *   is offered and loaded like any haulable item, with its Mass stat (body,
 *   gear and inventory of the dead person, added parts).
 * - Departure: the corpse leaves the map with its dead person and what that
 *   person wears, holds and carries (Corpse.InnerPawn). Off the map they live
 *   inside the corpse's record (`humanCorpse.carried595`); on a map, the
 *   person is back among the map's people and its things among its piles.
 * - Death of a member on the road (Pawn.Kill, Caravan.Notify_MemberDied):
 *   while another owner remains, the dead member is stripped (existing 256
 *   transfer), then its naked corpse is given to a member chosen as
 *   CaravanInventoryUtility.FindPawnToMoveInventoryTo does.
 * - Entry on a map: the person and its things return to the map; the corpse
 *   is then unloaded like any carried thing. */
import {caravanHumanCorpses595} from './schema-595.ts';
import {GEAR_OWNERS_595,humanCorpseInnerPawn595,mapHumanCorpseGear595,type CarriedHumanCorpse595} from './caravan-human-corpse-mass-595.ts';
import {groupCaravanPileMass256} from './group-caravan-mass-256.ts';
import {groupPackedMassGrams258} from './group-freight-mass-258.ts';
import {caravanPawnCapacityGrams256} from './group-animal-capacity-256.ts';
import {groupPhysicalPawns256} from './group-mixed-pawns-256.ts';
import {groupPlayerOwner256} from './group-route-interval-256.ts';
import {recordCaravanInventoryEffect256} from './group-animal-food-256.ts';
import {toxicCorpseRot256} from './toxic-victim-256.ts';
import {scariaCorpseRot261} from './animal-scaria-261.ts';
import {healthRandom} from './health.ts';
import {expireMealMemoriesAt} from './mood.ts';
import {expireSocialMemories} from './social-state.ts';
import {expireMentalCatharsisAt} from './mental-state.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {appendPileEntries,filterPileEntries} from './pile-identity-directory.ts';
import {assignPileOwner} from './pile-index.ts';
import type {AwayGroup} from './group-capture.ts';
import type {MaterialPile,Pawn,World} from './types.ts';
export {caravanHumanCorpses595} from './schema-595.ts';
export type {CarriedHumanCorpse595} from './caravan-human-corpse-mass-595.ts';

/** The persons carried inside corpses among these possessions. */
export const carriedHumanCorpses595=(items:readonly MaterialPile[]):CarriedHumanCorpse595[]=>
 items.flatMap(p=>p.humanCorpse?.carried595?[p.humanCorpse.carried595]:[]);

/** Why a human corpse on the formation map cannot be loaded (Core lists only
 * an unreserved haulable thing; a corpse whose person still holds cargo or
 * furniture has no complete Core counterpart here). */
export function humanCorpseSourceReason595(world:World,pile:MaterialPile):string|undefined {
 if(!caravanHumanCorpses595(world.schemaVersion)||pile.item!=='human-corpse')return;
 if(pile.humanCorpse?.carried595)return 'Cette dépouille est déjà emportée.';
 const person=humanCorpseInnerPawn595(pile,world);if(!person)return 'Cette dépouille n’a plus de défunt identifiable.';
 if(world.piles.some(p=>p.owner.type==='pawn'&&p.owner.pawnId===person.id)||world.packed.some(p=>'pawnId'in p.owner&&p.owner.pawnId===person.id))return 'Cette dépouille porte encore un chargement.';
 if(world.pawns.some(a=>a.burial?.bodyPawnId===person.id))return 'Cette dépouille est réservée pour une inhumation.';
 if(groupCaravanPileMass256(pile,true,world.schemaVersion,world)===undefined)return 'La masse de cette dépouille est inconnue.';
}
/** Departure preflight over the captured possessions, before any write. */
export function departingHumanCorpsesReason595(world:World,items:readonly MaterialPile[]):string|undefined {
 if(!caravanHumanCorpses595(world.schemaVersion))return;
 for(const pile of items)if(pile.item==='human-corpse'){
  if(pile.owner.type!=='inventory')return 'Une dépouille doit être chargée dans un inventaire.';
  const reason=humanCorpseSourceReason595(world,pile);if(reason)return reason;
 }
}
/** A caravan leaves the map: each loaded human corpse takes its dead person
 * and that person's things off the map with it. Preflighted by the caller. */
export function embedHumanCorpses595(world:World,items:readonly MaterialPile[]):void {
 if(!caravanHumanCorpses595(world.schemaVersion))return;
 for(const pile of items){
  if(pile.item!=='human-corpse'||!pile.humanCorpse||pile.humanCorpse.carried595)continue;
  const person=humanCorpseInnerPawn595(pile,world);if(!person)throw Error('A loaded human corpse lost its person');
  const gear=mapHumanCorpseGear595(world,person.id),moved=new Set(gear);
  // A dead person keeps no allowed area of a map it leaves (alias and return).
  delete person.allowedAreaId;delete person.allowedAreaReturn;
  world.pawns=world.pawns.filter(p=>p!==person);world.piles=filterPileEntries(world.piles,p=>!moved.has(p));
  // A grave keeps no assignment to a person that is no longer on its map.
  for(const s of world.structures)if(s.grave?.assignedPawnId===person.id)delete s.grave.assignedPawnId;
  person.path=[];person.motion=null;person.moveCooldown=0;
  markPileContentWrite379(pile.humanCorpse).carried595={pawn:person,items:gear};
 }
}
/** A caravan enters a map: each carried person comes back beside its
 * carrier, with its things, already placed on the map by the caller. */
export function releaseHumanCorpses595(map:Pick<World,'pawns'|'piles'>&Partial<Pick<World,'wildlife'>>,items:readonly MaterialPile[],tick:number):void {
 for(const pile of items){
  const carried=pile.humanCorpse?.carried595;if(!carried)continue;
  // An entry that drops the caravan's things puts the corpse on the ground.
  const o=pile.owner,id='pawnId'in o?o.pawnId:undefined,carrier=o.type==='ground'?o:map.pawns.find(p=>p.id===id)??map.wildlife?.animals.find(a=>a.id===id);
  if(!carrier)throw Error('A carried human corpse has no carrier on the map');
  // Off-map the dead person's records stay as they were at death (Core
  // never ticks a corpse's inner Pawn); a map expires them every tick.
  const person=carried.pawn;expireMealMemoriesAt(person,tick);expireSocialMemories(person,tick);expireMentalCatharsisAt(person,tick);
  // A corpse is never restricted to an area: no alias nor per-map memory.
  delete (person as {mapAreas?:unknown}).mapAreas;delete person.allowedAreaId;delete person.allowedAreaReturn;
  person.x=carrier.x;person.z=carrier.z;map.pawns.push(person);appendPileEntries(map.piles,...carried.items);
  delete markPileContentWrite379(pile.humanCorpse!).carried595;
 }
}
/** Core Caravan.Notify_MemberDied then Pawn.Kill: the stripped member's
 * corpse goes to CaravanInventoryUtility.FindPawnToMoveInventoryTo, a random
 * carrier able to carry and not over-encumbered, else able to carry, else
 * anyone. Its rot starts as on a map (toxic buildup, scaria). */
export function addCaravanHumanCorpse595(w:World,g:AwayGroup,person:Pawn):MaterialPile {
 const death=person.health?.death?.tick;
 if(death===undefined||person.state!=='dead'||g.members.includes(person)||!Number.isSafeInteger(w.nextId+1)||g.items.some(p=>'pawnId'in p.owner&&p.owner.pawnId===person.id))throw Error('Caravan corpse needs a stripped dead member');
 const candidates=groupPhysicalPawns256(g).filter(p=>p.state!=='dead'&&!p.health?.death);
 const mass=(id:number):number=>{let grams=0;for(const p of g.items)if('pawnId'in p.owner&&p.owner.pawnId===id){const unit=groupCaravanPileMass256(p,true,w.schemaVersion);if(unit===undefined)throw Error('Unknown caravan mass');grams+=unit*p.quantity;}
  for(const pack of g.packed??[])if(pack.owner.type==='inventory'&&pack.owner.pawnId===id){const unit=groupPackedMassGrams258(pack,w.schemaVersion);if(unit===undefined)throw Error('Unknown caravan mass');grams+=unit;}return grams;};
 const capable=candidates.filter(p=>caravanPawnCapacityGrams256(p)>0),light=capable.filter(p=>mass(p.id)<=caravanPawnCapacityGrams256(p)),pool=light.length?light:capable.length?capable:candidates;
 if(!pool.length)throw Error('Caravan corpse has no carrier');
 const carrier=pool[Math.floor(healthRandom(w)*pool.length)]!,id=w.nextId++;
 const pile:MaterialPile={id,kind:'corpse',item:'human-corpse',quantity:1,owner:{type:'inventory',pawnId:carrier.id},
  humanCorpse:{pawnId:person.id,carried595:{pawn:person,items:[]}},rot:scariaCorpseRot261(person.health,toxicCorpseRot256(person.health,{progress:0,atTick:death}))};
 person.body={observedAt:death,pileId:id};person.path=[];person.motion=null;person.moveCooldown=0;
 g.items=[...g.items,pile];recordCaravanInventoryEffect256(g,'human-corpse',1);
 return pile;
}
/** When no owner survives, Core abandons the caravan's things on its tile.
 * Here the dead owners' records keep them: corpses held by survivors that
 * are not owners (animals, guests) join the first dead owner's possessions,
 * so a carried person is never handed to a world pawn record. */
export function keepOwnerlessHumanCorpses595(w:World,g:AwayGroup,dead:ReadonlySet<number>):void {
 if(!caravanHumanCorpses595(w.schemaVersion)||g.members.some(p=>!dead.has(p.id)&&(g.admission?.revision!==2||groupPlayerOwner256(p))))return;
 const keeper=[...dead].sort((a,b)=>a-b)[0];if(keeper===undefined)return;
 for(const pile of g.items)if(pile.humanCorpse?.carried595&&'pawnId'in pile.owner&&!dead.has(pile.owner.pawnId))assignPileOwner(pile,{type:'inventory',pawnId:keeper});
}
/** The owner kinds of the things a carried person holds. */
export const carriedGearOwner595=(type:string):boolean=>GEAR_OWNERS_595.includes(type);
