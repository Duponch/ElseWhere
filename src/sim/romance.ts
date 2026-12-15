import {appearanceOf} from './pawn-appearance.ts';
import {freeColonistPair443,prisonerSocialPeers443} from './prisoner-social-443.ts';
import {tutorialMode347} from './game-profile.ts';
import { captureRelationshipPeople } from './relationship-namespace.ts';
import { relationshipIndex,replaceRelationshipLinks,transitionDirectPartners499 } from './relationship-runtime.ts';
import { COMPLETE_DIRECT_RELATIONS_SCHEMA_499,type RelationshipPeople } from './relationship-state.ts';
import { livingLoveRelations625,willingForOneMoreSpouse625 } from './love-relations-625.ts';
import { addRomanceMemory } from './romance-memories.ts';
import { formLovers625,initiatorLoveFactor625,inverseLerp625,recipientPartnerFactor625,romanceChance625,selectionSexFactor625,yearsOf625 } from './romance-core-625.ts';
import { divorceThoughts620,proposalAcceptedThoughts620,proposalRefusedThoughts620 } from './romance-thoughts-620.ts';
import { opinionOf,socialRandom,socialSeed } from './social-state.ts';
import { MARRIAGE_NAME_SCHEMA_506,marriageNameChoice506,maybeRestoreBirthSurname506 } from './marriage-name-506.ts';
import type { Pawn,World } from './types.ts';

export type RomanticInteraction='romance-attempt'|'breakup'|'marriage-proposal';
const inverseLerp=inverseLerp625;
// Core SecondaryLovinChanceFactor is zero under 16 years and ramps up to 18 (schema 625: no longer 18 outright).
const adults=(w:World,a:Pawn,b:Pawn)=>w.schemaVersion>=195&&a!==b&&w.pawns.includes(a)&&w.pawns.includes(b)
  &&(freeColonistPair443(a,b)||prisonerSocialPeers443(a,b,w.schemaVersion))&&!a.visitor&&!b.visitor&&a.state!=='dead'&&b.state!=='dead'&&yearsOf625(a)>=16&&yearsOf625(b)>=16;
// Sexuality, beauty (schema 361) and the sex-dependent age curve (Core SecondaryRomanceChanceFactor).
const secondary=romanceChance625;

/** InteractionWorker_RomanceAttempt.RandomSelectionWeight. Selection happens
 * only after the existing social presence/LOS admission. Orientation, beauty
 * and the sex factors count from schema 361 (Core traits); before, neutral.
 * Schema 625: a person who already has a partner is no longer shut out; one
 * who is unwilling to take a second love relation weighs by the opinion of the
 * partner (num4), and a pair who already are lovers, fiances or spouses weigh 0. */
export function romanceSelectionWeight(world:World,a:Pawn,b:Pawn,people?:RelationshipPeople):number {
  // Schema 347: InteractionWorker_RomanceAttempt weighs 0 in the tutorial.
  if(tutorialMode347(world))return 0;
  if(!adults(world,a,b))return 0;
  if(relationshipIndex(world).kinds(a.id,b.id).some(kind=>kind==='lover'||kind==='fiance'||kind==='spouse'))return 0;
  const chance=secondary(world,a,b),opinion=opinionOf(a,b.id,world.tick,world);
  if(chance<.15||opinion<5||opinionOf(b,a.id,world.tick,world)<5)return 0;
  const known=people??(relationshipIndex(world).lovePartners(a.id).length?captureRelationshipPeople(world):undefined);
  return 1.15*selectionSexFactor625(world,a,b)*inverseLerp(.15,1,chance)*inverseLerp(5,100,opinion)*initiatorLoveFactor625(world,a,known);
}
/** InteractionWorker_RomanceAttempt.SuccessChance (0.6 times the recipient's
 * attraction, opinion and, schema 625, partner factors). */
export function romanceSuccessChance(world:World,a:Pawn,b:Pawn):number {
  return adults(world,a,b)?Math.max(0,Math.min(1,.6*secondary(world,b,a)*inverseLerp(5,100,opinionOf(b,a.id,world.tick,world))*recipientPartnerFactor625(world,b))):0;
}
export function marriageProposalWeight412(world:World,a:Pawn,b:Pawn):number {
  if(world.schemaVersion<412||!adults(world,a,b)||!relationshipIndex(world).kinds(a.id,b.id).includes('lover'))return 0;
  // Schema 625 (GetHistoryEventForSpouseAndFianceCountPlusOne): both must be willing to take one more fiance or spouse.
  const nonLovers=(p:Pawn)=>livingLoveRelations625(world,p.id).filter(r=>r.kind!=='lover').length;
  if(!willingForOneMoreSpouse625(nonLovers(a))||!willingForOneMoreSpouse625(nonLovers(b)))return 0;
  const link=world.relationships!.links.find(l=>l.kind==='lover'&&l.aId===Math.min(a.id,b.id)&&l.bId===Math.max(a.id,b.id))!;
  const sex=a.appearance?.sex??appearanceOf(a,world.seed).sex;
  return .4*inverseLerp(0,60,(world.tick-link.recordedAt)/6000)*inverseLerp(0,60,opinionOf(a,b.id,world.tick,world))
    *(opinionOf(b,a.id,world.tick,world)<0?.3:1)*(sex==='female'?.2:1);
}
export function breakupSelectionWeight(world:World,a:Pawn,b:Pawn):number {
  if(!adults(world,a,b))return 0;
  const kind=relationshipIndex(world).kinds(a.id,b.id).find(k=>k==='lover'||k==='fiance'||k==='spouse');
  return kind ? .02*inverseLerp(100,-100,opinionOf(a,b.id,world.tick,world))*(kind==='spouse'?.4:1):0;
}
/** Invoked by exchangeSocial after physical eligibility. Failed preflight or
 * graph admission commits no random draw, memory, relationship or last event. */
export function performRomanceExchange(world:World,a:Pawn,b:Pawn,kind:RomanticInteraction):'formed'|'rebuffed'|'broken-up'|'engaged'|'declined'|undefined {
  const links=world.relationships?.links??[],low=Math.min(a.id,b.id),high=Math.max(a.id,b.id);
  const complete=world.schemaVersion>=COMPLETE_DIRECT_RELATIONS_SCHEMA_499;
  if(kind==='breakup'){
    if(breakupSelectionWeight(world,a,b)<=0)return;
    const pair=links.filter(link=>link.aId===low&&link.bId===high);
    const current=(complete?pair.find(link=>link.kind==='spouse'):undefined)??pair.find(link=>link.kind==='lover'||link.kind==='fiance'||link.kind==='spouse');
    if(!current)return;
    const spouse=current.kind==='spouse',former=spouse?'ex-spouse':'ex-lover';
    if(complete){
      if(!transitionDirectPartners499(world,low,high,spouse?['spouse']:['lover','fiance'],former))return;
    }else{
      const next=links.filter(link=>link!==current&&!(link.kind===former&&link.aId===low&&link.bId===high));
      if(!replaceRelationshipLinks(world,[...next,{kind:former,aId:low,bId:high,recordedAt:world.tick}]))return;
    }
    if(!spouse){addRomanceMemory(b,a.id,'breakup-opinion',world.tick);addRomanceMemory(b,a.id,'breakup-mood',world.tick);}
    else divorceThoughts620(world,a,b);
    if(spouse&&world.schemaVersion>=MARRIAGE_NAME_SCHEMA_506){
      const start=a.social?.rng??socialSeed(world.seed,a.id),stream={rng:start};
      const draw=()=>socialRandom(stream);
      maybeRestoreBirthSurname506(a,draw);maybeRestoreBirthSurname506(b,draw);
      if(stream.rng!==start)(a.social??={rng:start,memories:[]}).rng=stream.rng;
    }
    return 'broken-up';
  }
  if(kind==='marriage-proposal'){
    if(marriageProposalWeight412(world,a,b)<=0)return;
    const stream={rng:a.social?.rng??socialSeed(world.seed,a.id)};
    const accepted=socialRandom(stream)<.9*inverseLerp(-20,60,opinionOf(b,a.id,world.tick,world));
    if(accepted){
      if(complete){
        if(!transitionDirectPartners499(world,low,high,['lover'],'fiance'))return;
      }else{
        const next=links.map(link=>link.kind==='lover'&&link.aId===low&&link.bId===high
          ?{...link,kind:'fiance' as const,recordedAt:world.tick}:link);
        if(!replaceRelationshipLinks(world,next))return;
      }
      proposalAcceptedThoughts620(a,b);
      if(world.schemaVersion>=MARRIAGE_NAME_SCHEMA_506){
        socialRandom(stream);
        a.marriageName506=b.marriageName506=marriageNameChoice506(Math.abs((stream.rng|0)%3));
      }
    }else{
      if(socialRandom(stream)<.4){
        if(complete){
          if(!transitionDirectPartners499(world,low,high,['lover'],'ex-lover'))return;
        }else performRomanceExchange(world,a,b,'breakup');
      }
      // InteractionWorker_MarriageProposal gains the refusal memories before the breakup roll; the state is the same.
      proposalRefusedThoughts620(world,a,b);
    }
    (a.social??={rng:socialSeed(world.seed,a.id),memories:[]}).rng=stream.rng;
    return accepted?'engaged':'declined';
  }
  if(romanceSelectionWeight(world,a,b)<=0)return;
  const draft={rng:a.social?.rng??socialSeed(world.seed,a.id)},success=socialRandom(draft)<romanceSuccessChance(world,a,b);
  if(success){
    if(!formLovers625(world,a,b))return;
  }else{
    addRomanceMemory(a,b.id,'rebuffed-opinion',world.tick);addRomanceMemory(a,b.id,'rebuffed-mood',world.tick);
    addRomanceMemory(b,a.id,'failed-opinion',world.tick);
    if(opinionOf(b,a.id,world.tick,world)<=0)addRomanceMemory(b,a.id,'failed-low-opinion-mood',world.tick);
  }
  (a.social??={rng:socialSeed(world.seed,a.id),memories:[]}).rng=draft.rng;
  return success?'formed':'rebuffed';
}
