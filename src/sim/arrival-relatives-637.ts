/** Schema 637: the blood relations a person is born with, as Core 1.6.
 *
 * PawnGenerator.GeneratePawnRelations (canGeneratePawnRelations, adult):
 * forty samples of (pawn, relation) among every humanlike pawn alive or dead
 * and the three generatable blood relations (Parent, Child, Sibling, the only
 * ones with a generationChanceFactor), weighed by
 * generationChanceFactor × Worker.GenerationChance, against a default weight
 * of (45 + 2.7 per pawn of the player's faction) × 40 / (pawns × relations).
 * Elsewhere weighs the whole known population at once, which has the same
 * expectation (lot 625): P(nobody) = nobody / (nobody + Σ weights).
 *
 * PawnRelationWorker.BaseGenerationChanceFactor, for the generated person G
 * and the other O: ×0.65 when their factions differ, ×0.7 when G is hostile
 * to O, ×0.5 when O is of the player's faction and G is not, then
 * × ColonistRelationChanceFactor when O is of the player's faction.
 *
 * ColonistRelationChanceFactor of the producers: ThingSetMaker_RefugeePod and
 * DownedRefugeeQuestUtility 20, StartingPawnUtility (new wanderers) 20,
 * QuestNode_GeneratePawn (Util_JoinerWalkIn) and Reward_Pawn 1.
 *
 * The non-blood relations (lover, spouse, fiancé, exes) Core draws next when
 * the kind generates initial non-family relations are not drawn here. */
import {arrivalRandom} from './arrival-state.ts';
import {isColonist} from './affiliation.ts';
import {relationshipOfferCandidates,type WeightedOfferedRelationship} from './relationship-generation.ts';
import type {HumanAge} from './human-age.ts';
import type {OfferedRelationship} from './relationship-state.ts';
import type {Pawn,World} from './types.ts';
import type {WorldFactionRegistry256} from './world-faction-state.ts';

export const ARRIVAL_RELATIVES_SCHEMA_637=637;
export const isArrivalRelatives637=(version:unknown):boolean=>Number(version)>=ARRIVAL_RELATIVES_SCHEMA_637;
/** ColonistRelationChanceFactor of ThingSetMaker_RefugeePod, DownedRefugeeQuestUtility and StartingPawnUtility. */
export const REFUGEE_COLONIST_FACTOR_637=20;
/** The default of PawnGenerationRequest (QuestNode_GeneratePawn, Reward_Pawn). */
export const JOINER_COLONIST_FACTOR_637=1;
/** GeneratePawnRelations: the weight of "no relation". */
export const relationNobodyWeight637=(playerPawns:number):number=>45+2.7*playerPawns;

/** The generated person: its world faction (null when it has none, 'player'
 * for the player's faction) and its request's colonist factor. */
export interface ArrivalRelationRequest637 {faction:number|'player'|null;colonistFactor:number}

const relationKind=(registry:WorldFactionRegistry256|undefined,a:number,b:number)=>
  registry?.relations.find(r=>r.aId===Math.min(a,b)&&r.bId===Math.max(a,b))?.kind;
/** The faction of an existing person: 'player', a world faction id, null when
 * it has none, or its local family when it was born before world factions. */
function factionOfPerson(p:Pawn):number|'player'|null|string {
  if(isColonist(p))return 'player';
  const affiliation=p.worldAffiliation259;
  if(affiliation)return affiliation.factionId;
  return p.faction??null;
}
/** PawnRelationWorker.BaseGenerationChanceFactor. Technology levels are the
 * same for every faction a refugee can have here (Industrial outlanders). */
export function coreBaseGenerationFactor637(registry:WorldFactionRegistry256|undefined,request:ArrivalRelationRequest637,other:Pawn):number {
  const mine=request.faction,theirs=factionOfPerson(other);
  let factor=1;
  if(mine!==theirs)factor*=.65;
  // HostileTo: a person without a faction is hostile to nobody.
  const playerId=registry?.playerFactionId;
  if(typeof mine==='number'&&playerId!==undefined){
    const otherId=theirs==='player'?playerId:typeof theirs==='number'?theirs:undefined;
    if(otherId!==undefined&&otherId!==mine&&relationKind(registry,mine,otherId)==='hostile')factor*=.7;
  }else if(mine==='player'&&typeof theirs==='number'&&playerId!==undefined&&relationKind(registry,playerId,theirs)==='hostile')factor*=.7;
  else if(mine==='player'&&theirs==='outlaws')factor*=.7;
  if(theirs==='player'&&mine!=='player')factor*=.5;
  if(theirs==='player')factor*=request.colonistFactor;
  return factor;
}
/** The candidates of GeneratePawnRelations, Core weighted, and the weight of
 * nobody (the pawns of the player's faction, alive or dead, are counted). */
export function arrivalRelationPlans637(w:World,age:HumanAge,request:ArrivalRelationRequest637,registry=w.worldFactions):{plans:WeightedOfferedRelationship[];nobody:number} {
  const plans=relationshipOfferCandidates(w,age,other=>coreBaseGenerationFactor637(registry,request,other)).filter(p=>p.weight>0);
  return {plans,nobody:relationNobodyWeight637(w.pawns.filter(isColonist).length)};
}
/** RandomElementByWeightWithDefault over the whole population: one draw. */
export function chooseArrivalRelation637(plans:readonly WeightedOfferedRelationship[],nobody:number,random:{rng:number}):OfferedRelationship|undefined {
  if(!plans.length)return;
  const total=plans.reduce((n,p)=>n+p.weight,0);
  let remaining=arrivalRandom(random)*(total+nobody);
  for(const plan of plans){remaining-=plan.weight;if(remaining<0)return {...plan.relationship};}
  return;
}
/** Both steps on a private stream: the relation of a newborn person, if any. */
export function drawArrivalRelation637(w:World,age:HumanAge,request:ArrivalRelationRequest637,seed:number,registry=w.worldFactions):OfferedRelationship|undefined {
  if(!isArrivalRelatives637(w.schemaVersion))return;
  const {plans,nobody}=arrivalRelationPlans637(w,age,request,registry);
  return chooseArrivalRelation637(plans,nobody,{rng:mix637(seed)||1});
}
/** A finalizer: neighbouring seeds (capsule seeds, wanderer indices) give
 * unrelated first draws of the xorshift stream. */
function mix637(seed:number):number {
  let n=seed>>>0;
  n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);
  return (n^(n>>>16))>>>0;
}
