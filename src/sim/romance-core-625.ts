/** Schema 625: the romance of Core 1.6 where Elsewhere differed.
 *
 * - Pawn_RelationsTracker.LovinAgeFactor: the age curve depends on the sex of
 *   the one who looks (a man finds 10 years older to 3 years younger as
 *   attractive as his own age and loses interest down to 30 years older, a
 *   woman the reverse), times a ramp from 16 to 18 years for both people, so a
 *   16 to 18 year old is no longer excluded outright.
 * - InteractionWorker_RomanceAttempt.RandomSelectionWeight: a woman who is not
 *   gay starts an attempt at 0.15 of the weight of a man, a pair of the same
 *   sex 0.15 unless both are gay, a pair of different sexes 0.15 if one is gay,
 *   and a person who is unwilling to take a second love relation (exactly one
 *   living partner, see love-relations-625.ts) scales with the opinion of that
 *   partner, InverseLerp(50, -50): nobody with a partner is shut out any more.
 * - InteractionWorker_RomanceAttempt.SuccessChance: the same unwillingness of
 *   the recipient (PartnerFactor) multiplies the chance by 0.6 for a lover, 0.1
 *   for a fiance, 0.3 for a spouse, by InverseLerp(100, 0, opinion of the
 *   partner) and by 1 minus its attraction to the partner.
 * - InteractionWorker_RomanceAttempt.Interacted on success: each of the two
 *   gives up, while unwilling, its least liked lover (then fiance) who becomes
 *   an ex-lover (never a spouse), the left partner gains CheatedOnMe with its
 *   CheatedOnMeMood about the one who cheated, the failed-romance memories of
 *   the pair are forgotten, and the letter tells of an Affair when someone is
 *   left with two love relations. */
import {appearanceOf} from './pawn-appearance.ts';
import {isTraitsSchema361} from './traits.ts';
import {romanceTraitFactor361} from './trait-opinions-361.ts';
import {captureHumanOwners} from './human-owners.ts';
import {sendLetter352} from './letters-352.ts';
import {HUMAN_YEAR_TICKS} from './human-age.ts';
import {livingLoveRelations625,willingAtLoveCount625,willingForOneMoreLove625,type LoveRelation625} from './love-relations-625.ts';
import {relationshipIndex,replaceRelationshipLinks} from './relationship-runtime.ts';
import {knownRomanceChanceFactor,type RelationshipLink,type RelationshipPeople} from './relationship-state.ts';
import {addRomanceMemory,removeSuccessfulRomanceMemories} from './romance-memories.ts';
import {opinionOf} from './social-state.ts';
import type {Pawn,World} from './types.ts';

const clamp01=(n:number)=>Math.max(0,Math.min(1,n));
/** Mathf.InverseLerp, also for a falling range (a > b). */
export const inverseLerp625=(a:number,b:number,n:number)=>clamp01((n-a)/(b-a));
export const yearsOf625=(p:Pawn)=>p.age?p.age.biologicalTicks/HUMAN_YEAR_TICKS:30;
export const sexOf625=(world:Pick<World,'seed'>,p:Pawn):'male'|'female'=>p.appearance?.sex??appearanceOf(p,world.seed).sex;

/** GenMath.FlatHill(minY, min, lower, upper, max, maxY, x). */
function flatHill(minY:number,min:number,lower:number,upper:number,max:number,maxY:number,x:number):number {
  if(x<min)return minY;
  if(x<lower)return minY+(1-minY)*(x-min)/(lower-min);
  if(x<upper)return 1;
  if(x<max)return 1+(maxY-1)*(x-upper)/(max-upper);
  return maxY;
}
/** Pawn_RelationsTracker.LovinAgeFactor of the one who looks (`sex`, `years`) at another. */
export function lovinAgeFactor625(sex:'male'|'female',years:number,otherYears:number):number {
  const hill=sex==='male'?flatHill(.2,years-30,years-10,years+3,years+10,.2,otherYears):flatHill(.2,years-10,years-3,years+10,years+30,.2,otherYears);
  return hill*inverseLerp625(16,18,years)*inverseLerp625(16,18,otherYears);
}
/** Pawn_RelationsTracker.SecondaryRomanceChanceFactor of `a` towards `b`: the
 * age curve, the relations (kin) and, from schema 361, sexuality and beauty. */
export function romanceChance625(world:World,a:Pawn,b:Pawn):number {
  const base=lovinAgeFactor625(sexOf625(world,a),yearsOf625(a),yearsOf625(b))*knownRomanceChanceFactor(relationshipIndex(world),a.id,b.id);
  return isTraitsSchema361(world.schemaVersion)?base*romanceTraitFactor361(world,a,b):base;
}

/** The sex factors of RandomSelectionWeight (num5 and num8): schema 361 and
 * after, as before it the games have no sexuality at all. */
export function selectionSexFactor625(world:World,a:Pawn,b:Pawn):number {
  if(!isTraitsSchema361(world.schemaVersion))return 1;
  const gayA=!!a.traits?.includes('gay'),gayB=!!b.traits?.includes('gay'),sexA=sexOf625(world,a);
  const initiator=gayA?1:sexA==='female'?.15:1;
  const pair=sexA===sexOf625(world,b)?(gayA&&gayB?1:.15):(gayA||gayB?.15:1);
  return initiator*pair;
}

/** num4 of RandomSelectionWeight: 1 for a person willing to take one more love
 * relation, else InverseLerp(50, -50) of the opinion of the most liked partner. */
export function initiatorLoveFactor625(world:World,initiator:Pawn,people?:RelationshipPeople):number {
  const living=livingLoveRelations625(world,initiator.id,people);
  if(willingForOneMoreLove625(living.length))return 1;
  let best:LoveRelation625|undefined,bestOpinion=-Infinity;
  for(const relation of living){const value=opinionOf(initiator,relation.otherId,world.tick,world);if(value>bestOpinion){best=relation;bestOpinion=value;}}
  return best?inverseLerp625(50,-50,bestOpinion):1;
}
/** The pawn behind a person id, on this map or kept by another owner. */
export function personPawn625(world:World,id:number):Pawn|undefined {
  return world.pawns.find(p=>p.id===id)??captureHumanOwners(world).byId.get(id)?.pawn;
}
/** InteractionWorker_RomanceAttempt.PartnerFactor of the recipient. */
export function recipientPartnerFactor625(world:World,recipient:Pawn,people?:RelationshipPeople):number {
  const living=livingLoveRelations625(world,recipient.id,people);
  if(willingForOneMoreLove625(living.length))return 1;
  const lover=living.find(r=>r.kind==='lover'),fiance=living.find(r=>r.kind==='fiance'),partner=lover??fiance??living.find(r=>r.kind==='spouse');
  if(!partner)return 1;
  const partnerPawn=personPawn625(world,partner.otherId);
  return (lover?.otherId===partner.otherId?.6:fiance?.otherId===partner.otherId?.1:.3)
    *inverseLerp625(100,0,opinionOf(recipient,partner.otherId,world.tick,world))
    *clamp01(1-(partnerPawn?romanceChance625(world,recipient,partnerPawn):1));
}

/** Gives up the least liked lover, then fiance, of `pawn` while it is
 * unwilling to take one more love relation (BreakLoverAndFianceRelations, at
 * most 200 turns). Works on a copy of the links; returns the people left. */
function breakLoverAndFiance(world:World,pawn:Pawn,links:RelationshipLink[],people:RelationshipPeople):number[] {
  const left:number[]=[];
  const otherOf=(l:RelationshipLink)=>l.aId===pawn.id?l.bId:l.bId===pawn.id?l.aId:undefined;
  const leastLiked=(kind:RelationshipLink['kind'])=>{
    let best:RelationshipLink|undefined,bestOpinion=Infinity;
    for(const link of links){
      const other=link.kind===kind?otherOf(link):undefined;if(other===undefined)continue;
      const value=opinionOf(pawn,other,world.tick,world);if(value<bestOpinion){best=link;bestOpinion=value;}
    }
    return best;
  };
  for(let turns=200;turns>0;turns--){
    let living=0;
    for(const link of links){const other=link.kind==='lover'||link.kind==='fiance'||link.kind==='spouse'?otherOf(link):undefined;if(other!==undefined&&people.get(other)?.status!=='dead'&&people.has(other))living++;}
    if(willingForOneMoreLove625(living))break;
    const link=leastLiked('lover')??leastLiked('fiance');if(!link)break;
    const other=otherOf(link)!,at=links.indexOf(link);links.splice(at,1);
    const low=Math.min(pawn.id,other),high=Math.max(pawn.id,other);
    if(!links.some(l=>l.kind==='ex-lover'&&l.aId===low&&l.bId===high))links.push({kind:'ex-lover',aId:low,bId:high,recordedAt:world.tick});
    left.push(other);
  }
  return left;
}

/** The success of a romance attempt (Interacted): the two give up the partners
 * they are unwilling to keep, the pair becomes lovers, the left partners are
 * cheated on, the failed-romance memories go and the letter is sent. The links
 * are replaced once, so a refused graph changes nothing. */
export function formLovers625(world:World,initiator:Pawn,recipient:Pawn):boolean {
  const owners=captureHumanOwners(world),people=owners.people;
  const links=(world.relationships?.links??[]).map(l=>({...l}));
  const leftInitiator=breakLoverAndFiance(world,initiator,links,people),leftRecipient=breakLoverAndFiance(world,recipient,links,people);
  const low=Math.min(initiator.id,recipient.id),high=Math.max(initiator.id,recipient.id);
  const next=links.filter(l=>!(l.kind==='ex-lover'&&l.aId===low&&l.bId===high));
  next.push({kind:'lover',aId:low,bId:high,recordedAt:world.tick});
  if(!replaceRelationshipLinks(world,next))return false;
  removeSuccessfulRomanceMemories(initiator,recipient.id);removeSuccessfulRomanceMemories(recipient,initiator.id);
  for(const [cheater,leftOnes] of [[initiator,leftInitiator],[recipient,leftRecipient]] as const)for(const id of leftOnes){
    const slot=owners.byId.get(id),pawn=slot?.pawn;
    if(!pawn||pawn.state==='dead'||pawn.health?.death||people.get(id)?.status==='dead')continue;
    addRomanceMemory(pawn,cheater.id,'cheated-opinion',world.tick);addRomanceMemory(pawn,cheater.id,'cheated-mood',world.tick);
  }
  affairLetter625(world,initiator,recipient,leftInitiator,leftRecipient,people);
  return true;
}
function affairLetter625(world:World,a:Pawn,b:Pawn,leftA:readonly number[],leftB:readonly number[],people:RelationshipPeople):void {
  const name=(id:number)=>people.get(id)?.name??'une personne';
  const spouseOf=(p:Pawn)=>{const relations=livingLoveRelations625(world,p.id,people);return {unwilling:!willingAtLoveCount625(relations.length),spouse:relations.find(r=>r.kind==='spouse')};};
  const sa=spouseOf(a),sb=spouseOf(b);
  if(!sa.unwilling&&!sb.unwilling&&!leftA.length&&!leftB.length)return;
  const lines=[`${a.name} et ${b.name} sont maintenant amants.`];
  if(sa.unwilling&&sa.spouse)lines.push(`${a.name} est marié(e) à ${name(sa.spouse.otherId)} et a désormais une liaison avec ${b.name}.`);
  if(sb.unwilling&&sb.spouse)lines.push(`${b.name} est marié(e) à ${name(sb.spouse.otherId)} et a désormais une liaison avec ${a.name}.`);
  for(const id of leftA)lines.push(`${a.name} et ${name(id)} ne sont plus amants.`);
  for(const id of leftB)lines.push(`${b.name} et ${name(id)} ne sont plus amants.`);
  const affair=sa.unwilling||sb.unwilling;
  sendLetter352(world,{cls:affair?'negative':'positive',title:affair?`Liaison : ${a.name} et ${b.name}`:`Nouveaux amants : ${a.name} et ${b.name}`,text:lines.join('\n'),
    targets:[{kind:'actor',id:a.id},{kind:'actor',id:b.id}]});
}
