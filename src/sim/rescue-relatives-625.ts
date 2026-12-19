/** Schema 625: the relative of the refugee of a rescue quest, as Core 1.6.
 *
 * - SitePartWorker_DownedRefugee: the refugee is generated with
 *   canGeneratePawnRelations and relationWithColonistWeight 20, so that a
 *   colonist is likely to be a relative of the person to rescue; the colonist
 *   with the most important relation of positive opinion offset becomes
 *   `relativeInvolvedInRescueQuest`, announced in the quest text.
 * - PawnGenerator.GeneratePawnRelations: one blood relation is drawn among 40
 *   samples, with a default weight of 45 + 2.7 per pawn of the player's faction
 *   (the "nobody" outcome); here the whole local population is weighed at
 *   once, which has the same expectation.
 * - Pawn_RelationsTracker.CheckRescued (exit of the map, change to the player's
 *   faction): the relative gains RescuedRelative (+18, 30 days, stack 5) about
 *   the refugee. Notify_FailedRescueQuest (death of the refugee, site removed
 *   without a visit): FailedToRescueRelative (-18, 30 days, stack 5). Both end
 *   the involvement. Pawn.Kill removes the RescuedRelative memories about the
 *   dead.
 * Elsewhere draws the relatives among the parent, child and sibling offers it
 * already makes to every arrival (`relationshipOfferCandidates`), restricted
 * to living colonists; the other Core relation kinds stay absent. The relative
 * is kept in `rescue447.relative625`, a table of its own: it never touches the
 * people records of the registry nor the campaign snapshots. */
import {isColonist} from './affiliation.ts';
import {arrivalRandom} from './arrival-state.ts';
import {campaignLivingObservers} from './campaign-people.ts';
import {sendLetter352} from './letters-352.ts';
import {offeredRelationshipLink,relationshipOfferCandidates} from './relationship-generation.ts';
import {tryAddRelationship} from './relationship-runtime.ts';
import {addRomanceMemory} from './romance-memories.ts';
import {arrivalRelationPlans637,chooseArrivalRelation637,isArrivalRelatives637,REFUGEE_COLONIST_FACTOR_637} from './arrival-relatives-637.ts';
import type {Pawn,World} from './types.ts';
import {registeredCampaign} from './world-map-context.ts';
import type {ItemStash263} from './world-sites-state-263.ts';

export const SCHEMA_RESCUE_RELATIVES_625=625;
export const isRescueRelatives625=(version:unknown):boolean=>Number(version)>=SCHEMA_RESCUE_RELATIVES_625;
/** SitePartWorker_DownedRefugee: relationWithColonistWeight. */
export const RESCUE_COLONIST_WEIGHT_625=20;
/** The weight of "no relation": 45 plus 2.7 per pawn of the player's faction. */
export const rescueNobodyWeight625=(colonists:number):number=>45+2.7*colonists;

const livingColonist=(p:Pawn):boolean=>isColonist(p)&&!p.prisoner&&!p.visitor&&p.state!=='dead'&&!p.health?.death;

/** Draws the relative of a refugee that has just been born at a Site. Nothing
 * is drawn on another stream: the draw has its own seed, from the campaign and
 * the identity of the refugee. Returns the relative, if any. */
export function generateRescueRelative625(home:World,site:ItemStash263,refugee:Pawn,campaignSeed:number):Pawn|undefined {
  if(!isRescueRelatives625(home.schemaVersion)||!site.rescue447||!refugee.age)return;
  // Schema 637: Core's BaseGenerationChanceFactor (×0.65 ×0.5 ×20 towards a
  // colonist) over every known person; only a living colonist is involved.
  if(isArrivalRelatives637(home.schemaVersion)){
    const registry=registeredCampaign(home).worldFactions??home.worldFactions;
    const {plans,nobody}=arrivalRelationPlans637(home,refugee.age,{faction:refugee.worldAffiliation259?.factionId??null,colonistFactor:REFUGEE_COLONIST_FACTOR_637},registry);
    const relationship=chooseArrivalRelation637(plans,nobody,{rng:((campaignSeed^Math.imul(refugee.id,0x9e3779b1)^0x6250ee1)>>>0)||1});
    if(!relationship||!tryAddRelationship(home,offeredRelationshipLink(refugee.id,relationship,home.tick)))return;
    const other=home.pawns.find(p=>p.id===relationship.otherId);
    if(!other||!livingColonist(other))return;
    site.rescue447.relative625=other.id;
    return other;
  }
  const colonists=home.pawns.filter(livingColonist),byId=new Map(colonists.map(p=>[p.id,p]));
  const plans=relationshipOfferCandidates(home,refugee.age).filter(plan=>byId.has(plan.relationship.otherId));
  if(!plans.length)return;
  const random={rng:((campaignSeed^Math.imul(refugee.id,0x9e3779b1)^0x6250ee1)>>>0)||1};
  const weights=plans.map(plan=>plan.weight*RESCUE_COLONIST_WEIGHT_625),total=weights.reduce((n,w)=>n+w,0);
  let remaining=arrivalRandom(random)*(total+rescueNobodyWeight625(colonists.length)),index=-1;
  for(let i=0;i<plans.length;i++){remaining-=weights[i]!;if(remaining<0){index=i;break;}}
  if(index<0)return;
  const relationship=plans[index]!.relationship,relative=byId.get(relationship.otherId)!;
  if(!tryAddRelationship(home,offeredRelationshipLink(refugee.id,relationship,home.tick)))return;
  site.rescue447.relative625=relative.id;
  return relative;
}

/** The living relative of a refugee, wherever the colonist is. */
function relativeOf(w:World,site:ItemStash263):{pawn:Pawn;world:World}|undefined {
  const id=site.rescue447?.relative625;if(id===undefined)return;
  return campaignLivingObservers(w).find(o=>o.pawn.id===id&&livingColonist(o.pawn));
}
const siteOfRefugee=(w:World,refugeeId:number):ItemStash263|undefined=>
  registeredCampaign(w).worldSites263?.entries.find((s):s is ItemStash263=>s.kind==='item-stash'&&s.rescue447?.pawnId===refugeeId&&s.rescue447.relative625!==undefined&&s.rescue447.helpedAtCore===undefined&&s.rescue447.passedAtCore===undefined);

/** CheckRescued: the refugee joins the colony. The involvement ends. */
export function rescuedRelative625(w:World,site:ItemStash263,refugee:Pawn):void {
  if(!isRescueRelatives625(w.schemaVersion)||site.rescue447?.relative625===undefined)return;
  const relative=relativeOf(w,site);
  delete site.rescue447!.relative625;
  if(!relative)return;
  addRomanceMemory(relative.pawn,refugee.id,'rescued-relative-mood',w.tick);
  sendLetter352(w,{cls:'positive',title:`${refugee.name} est secouru`,text:`${refugee.name} a été secouru, ce qui soulage ${relative.pawn.name}, qui est de sa famille.`,targets:[{kind:'actor',id:relative.pawn.id}]});
}
/** Notify_FailedRescueQuest: the refugee died, or the Site is removed without a visit. */
export function failedRescueRelative625(w:World,site:ItemStash263,refugee:{id:number;name:string}):void {
  if(!isRescueRelatives625(w.schemaVersion)||site.rescue447?.relative625===undefined)return;
  const relative=relativeOf(w,site);
  delete site.rescue447!.relative625;
  if(!relative)return;
  addRomanceMemory(relative.pawn,refugee.id,'failed-rescue-relative-mood',w.tick);
  sendLetter352(w,{cls:'negative',title:`${refugee.name} n’a pas été secouru`,text:`${relative.pawn.name} n’a pas pu secourir ${refugee.name}, qui est de sa famille.`,targets:[{kind:'actor',id:relative.pawn.id}]});
}
/** Pawn.Kill: RemoveResuedRelativeThought, then Notify_PawnKilled's failed quest. */
export function refugeeDied625(w:World,deceased:Pawn):void {
  if(!isRescueRelatives625(w.schemaVersion))return;
  for(const {pawn} of campaignLivingObservers(w)){
    if(pawn===deceased||!pawn.romanceMemories)continue;
    const kept=pawn.romanceMemories.filter(m=>m.kind!=='rescued-relative-mood'||m.otherId!==deceased.id);
    if(kept.length!==pawn.romanceMemories.length){if(kept.length)pawn.romanceMemories=kept;else delete pawn.romanceMemories;}
  }
  const site=siteOfRefugee(w,deceased.id);
  if(site)failedRescueRelative625(w,site,deceased);
}
