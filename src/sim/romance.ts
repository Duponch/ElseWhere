import {appearanceOf} from './pawn-appearance.ts';
import {isTraitsSchema361} from './traits.ts';
import {romanceTraitFactor361} from './trait-opinions-361.ts';
import {freeColonistPair443,prisonerSocialPeers443} from './prisoner-social-443.ts';
import {tutorialMode347} from './game-profile.ts';
import { HUMAN_YEAR_TICKS } from './human-age.ts';
import { captureRelationshipPeople } from './relationship-namespace.ts';
import { relationshipIndex,replaceRelationshipLinks,transitionDirectPartners499 } from './relationship-runtime.ts';
import { COMPLETE_DIRECT_RELATIONS_SCHEMA_499,knownRomanceChanceFactor,livingPartnerId,romanceAgeFactor,type RelationshipPeople } from './relationship-state.ts';
import { addRomanceMemory,removeSuccessfulRomanceMemories } from './romance-memories.ts';
import { divorceThoughts620,proposalAcceptedThoughts620,proposalRefusedThoughts620 } from './romance-thoughts-620.ts';
import { opinionOf,socialRandom,socialSeed } from './social-state.ts';
import { MARRIAGE_NAME_SCHEMA_506,marriageNameChoice506,maybeRestoreBirthSurname506 } from './marriage-name-506.ts';
import type { Pawn,World } from './types.ts';

export type RomanticInteraction='romance-attempt'|'breakup'|'marriage-proposal';
const inverseLerp=(a:number,b:number,n:number)=>Math.max(0,Math.min(1,(n-a)/(b-a)));
const years=(p:Pawn)=>p.age?p.age.biologicalTicks/HUMAN_YEAR_TICKS:30;
const adults=(w:World,a:Pawn,b:Pawn)=>w.schemaVersion>=195&&a!==b&&w.pawns.includes(a)&&w.pawns.includes(b)
  &&(freeColonistPair443(a,b)||prisonerSocialPeers443(a,b,w.schemaVersion))&&!a.visitor&&!b.visitor&&a.state!=='dead'&&b.state!=='dead'&&years(a)>=18&&years(b)>=18;
// Schema 361: sexuality and the other's beauty (Core SecondaryLovinChanceFactor).
const secondary=(w:World,a:Pawn,b:Pawn)=>{const base=romanceAgeFactor(years(a),years(b))*knownRomanceChanceFactor(relationshipIndex(w),a.id,b.id);return isTraitsSchema361(w.schemaVersion)?base*romanceTraitFactor361(w,a,b):base;};

/** Selection happens only after the existing social presence/LOS admission.
 * Orientation and beauty count from schema 361 (Core traits); before, neutral. */
export function romanceSelectionWeight(world:World,a:Pawn,b:Pawn,people?:RelationshipPeople):number {
  // Schema 347: InteractionWorker_RomanceAttempt weighs 0 in the tutorial.
  if(tutorialMode347(world))return 0;
  if(!adults(world,a,b))return 0;
  const index=relationshipIndex(world),known=people??captureRelationshipPeople(world);
  if(livingPartnerId(index,known,a.id)!==undefined||livingPartnerId(index,known,b.id)!==undefined)return 0;
  const chance=secondary(world,a,b),opinion=opinionOf(a,b.id,world.tick,world);
  if(chance<.15||opinion<5||opinionOf(b,a.id,world.tick,world)<5)return 0;
  return 1.15*inverseLerp(.15,1,chance)*inverseLerp(5,100,opinion);
}
export function romanceSuccessChance(world:World,a:Pawn,b:Pawn):number {
  return adults(world,a,b)?Math.max(0,Math.min(1,.6*secondary(world,b,a)*inverseLerp(5,100,opinionOf(b,a.id,world.tick,world)))):0;
}
export function marriageProposalWeight412(world:World,a:Pawn,b:Pawn):number {
  if(world.schemaVersion<412||!adults(world,a,b)||!relationshipIndex(world).kinds(a.id,b.id).includes('lover'))return 0;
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
    const next=links.filter(link=>!(link.kind==='ex-lover'&&link.aId===low&&link.bId===high));
    if(!replaceRelationshipLinks(world,[...next,{kind:'lover',aId:low,bId:high,recordedAt:world.tick}]))return;
    removeSuccessfulRomanceMemories(a,b.id);removeSuccessfulRomanceMemories(b,a.id);
  }else{
    addRomanceMemory(a,b.id,'rebuffed-opinion',world.tick);addRomanceMemory(a,b.id,'rebuffed-mood',world.tick);
    addRomanceMemory(b,a.id,'failed-opinion',world.tick);
    if(opinionOf(b,a.id,world.tick,world)<=0)addRomanceMemory(b,a.id,'failed-low-opinion-mood',world.tick);
  }
  (a.social??={rng:socialSeed(world.seed,a.id),memories:[]}).rng=draft.rng;
  return success?'formed':'rebuffed';
}
