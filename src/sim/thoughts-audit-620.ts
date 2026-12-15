/** Schema 620: the Core 1.6 thoughts that an audit of ThoughtDefs against
 * Elsewhere found missing, with Core's conditions and values.
 *
 * Situational thoughts (computed, never saved; behaviour only, so they apply
 * to every save as a Core update would):
 * - AnestheticHigh (ThoughtWorker_Hediff on the Anesthetic hediff, valid
 *   while despawned): +10 at the woozy stage (severity 0.6 to 0.8) only.
 * - MissingTongue (ThoughtWorker_MissingTongue): -8 while the tongue is
 *   missing and no added part stands on it or on an ancestor.
 * - SharedBed (ThoughtWorker_SharedBed, Thought_SharedBed): the person owns
 *   a bed that another owner who is no lover, fiance or spouse shares; the
 *   offset is min(0.05 x opinion of the most disliked such owner - 5, 0).
 * - PyromaniacHappy (ThoughtWorker_IsCarryingIncendiaryWeapon, valid while
 *   despawned): +2 for a pyromaniac whose primary weapon is incendiary
 *   (molotovs, incendiary launcher).
 * - TravelAnticipation (ThoughtWorker_TravelAnticipation): a colonist whose
 *   caravan has been forming for 8 hours (+5) or 16 hours (+10).
 * - Drunk (-10) and TeetotalerVsAddict (-25), opinions of a teetotaler about
 *   a person who is visibly drunk or has an addiction (trait-opinions-361).
 *
 * The PyroUsed memory is in pyro-used-620.ts. */
import {isColonist} from './affiliation.ts';
import {isDoubleBedKind} from './bed-kinds.ts';
import {pawnBedSlot} from './bed-slots.ts';
import {ordnance402} from './ordnance-402.ts';
import {anestheticStage} from './anesthetic.ts';
import {isWithinPart} from './injury-rules.ts';
import {relationshipIndex} from './relationship-runtime.ts';
import {opinionOf} from './social-state.ts';
import {pawnWorldGroup} from './world-map-context.ts';
import type {MoodThought} from './mood.ts';
import type {ItemId} from './items.ts';
import type {Pawn,World} from './types.ts';

export const SCHEMA_AUDIT_THOUGHTS_620=620;
export const isAuditThoughts620=(version:unknown):boolean=>Number(version)>=SCHEMA_AUDIT_THOUGHTS_620;

/** The values of Core's ThoughtDefs read by the rules page. */
export const THOUGHTS_620=Object.freeze({
  anestheticHigh:10,missingTongue:-8,pyromaniacHappy:2,
  sharedBedPerOpinion:.05,sharedBedBase:-5,
  travelEarlyHours:8,travelEarly:5,travelLateHours:16,travelLate:10,
});

const thought=(id:string,label:string,offset:number,description:string):MoodThought=>Object.freeze({id,label,offset,kind:'situation',description});

/** AnestheticHigh: stage 1 of the thought is the woozy stage of the hediff
 * (the thought's first and last stages are invisible). */
export function anestheticHighThought620(pawn:Pawn):MoodThought|undefined {
  const anesthetic=pawn.health?.anesthetic;
  if(!anesthetic||anestheticStage(anesthetic.severity)!=='woozy')return;
  return thought('anesthetic-high','Ivresse de l’anesthésique',THOUGHTS_620.anestheticHigh,'Je me sens si lourd... et si détendu...');
}

/** MissingTongue: the tongue is a part of the jaw; an added part on it, on the
 * jaw, the head or the neck (PartOrAnyAncestorHasDirectlyAddedParts) hides the loss. */
export function missingTongueThought620(pawn:Pawn):MoodThought|undefined {
  const record=pawn.health;if(!record?.missing.length)return;
  if(!record.missing.some(m=>m.part==='tongue'))return;
  if(record.artificialParts?.some(a=>isWithinPart('tongue',a.part)))return;
  return thought('missing-tongue','Langue manquante',THOUGHTS_620.missingTongue,'Il me manque la langue, et chaque repas comme chaque mot me le rappelle.');
}

/** Pawn_Ownership: the other owners of one's own bed are the owners of the
 * other sleeping place of a double bed. A lover, fiance or spouse is no
 * problem; the thought follows the most disliked of the others. */
export function sharedBedThought620(world:World,pawn:Pawn):MoodThought|undefined {
  if(pawn.bedSlot===undefined||pawn.bedId===null||pawn.state==='dead')return;
  const bed=world.structures.find(s=>s.id===pawn.bedId);
  if(!bed||!isDoubleBedKind(bed.kind)||pawnBedSlot(pawn,bed)===undefined)return;
  const index=world.relationships?.links.length?relationshipIndex(world):undefined;
  let worst:Pawn|undefined,opinion=0;
  for(const other of world.pawns){
    if(other===pawn||other.state==='dead'||other.bedId!==bed.id||pawnBedSlot(other,bed)===undefined)continue;
    if(index?.kinds(pawn.id,other.id).some(kind=>kind==='lover'||kind==='fiance'||kind==='spouse'))continue;
    const value=opinionOf(pawn,other.id,world.tick,world);
    if(!worst||value<opinion){worst=other;opinion=value;}
  }
  if(!worst)return;
  const offset=Math.min(THOUGHTS_620.sharedBedPerOpinion*opinion+THOUGHTS_620.sharedBedBase,0);
  if(offset===0)return;
  return thought('shared-bed',`Partage son lit avec ${worst.name}`,offset,'Ce lit double est partagé avec quelqu’un qui n’est pas mon partenaire ; moins je l’apprécie, plus cela pèse.');
}

/** One hour is 2 500 Core ticks, 250 local ticks. The formation (a group that
 * gathers, loads or leaves, with the travel preparation flag) starts at the
 * same tick for every member; a drafted member leaves it (Core clears the
 * tick on drafting). */
const HOUR_LOCAL_TICKS=250;
export function travelAnticipationThought620(world:World,pawn:Pawn):MoodThought|undefined {
  if(pawn.draft||pawn.state==='dead'||!isColonist(pawn))return;
  const group=pawnWorldGroup(world,pawn.id)?.state??world.group;
  if(!group||!('manifest' in group)||group.travelPreparation!==true||!group.memberIds.includes(pawn.id))return;
  const hours=Math.floor((world.tick-group.startedAt)/HOUR_LOCAL_TICKS);
  if(hours<THOUGHTS_620.travelEarlyHours)return;
  return hours<THOUGHTS_620.travelLateHours
    ?thought('travel-anticipation-0','Impatient de voyager',THOUGHTS_620.travelEarly,'La caravane se prépare depuis une bonne partie de la journée ; le départ approche.')
    :thought('travel-anticipation-1','Très excité à l’idée du voyage',THOUGHTS_620.travelLate,'La caravane se prépare depuis plus d’une demi-journée ; il me tarde de partir.');
}

/** The thoughts that need the map (valid on the map only, like Core's). */
export function situationThoughts620(world:World,pawn:Pawn):readonly MoodThought[] {
  const out:MoodThought[]=[];
  const shared=sharedBedThought620(world,pawn);if(shared)out.push(shared);
  const travel=travelAnticipationThought620(world,pawn);if(travel)out.push(travel);
  return out;
}

/** The primary weapon is an incendiary one: an incendiary projectile verb
 * (ai_IsIncendiary) is a molotov or an incendiary launcher here. */
export const incendiaryWeapon620=(item:unknown):boolean=>ordnance402(item as ItemId)?.damage==='flame';
export const pyromaniacHappyThought620=():MoodThought=>thought('pyromaniac-happy','Pyromane armé de feu',THOUGHTS_620.pyromaniacHappy,'Cette arme incendiaire met ce pyromane en joie.');

/** HediffDef.IsAddiction: any chemical dependence of the person. */
export function hasAddiction620(pawn:Pawn):boolean {
  const h=pawn.health;if(!h)return false;
  return !!h.alcohol?.addiction||!!h.ambrosia382?.addiction||Object.keys(h.drugs395?.addictions??{}).length>0;
}
/** The Drunk thought needs a visible AlcoholHigh hediff: any high above zero. */
export const visiblyDrunk620=(pawn:Pawn):boolean=>(pawn.health?.alcohol?.high??0)>0;
