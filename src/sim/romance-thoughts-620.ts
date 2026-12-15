/** Schema 620: the marriage, divorce and refused-proposal memories of Core.
 *
 * - MarriageCeremonyUtility.Married: both people gain GotMarried (already
 *   'newlywed') and HoneymoonPhase (+40 opinion, 30 days) about the other, and
 *   lose their DivorcedMe memories of the other.
 * - SpouseRelationUtility.RemoveGotMarriedThoughts, on a divorce (here a
 *   breakup of spouses): both lose every GotMarried memory and the pair's
 *   HoneymoonPhase; the one left gains DivorcedMe (-70, 180 days) and its
 *   mood DivorcedMeMood (-20, 30 days, stack 2) about the one who left.
 * - Pawn_RelationsTracker.RemoveMySpouseMarriageRelatedThoughts, on a death:
 *   each living spouse loses every GotMarried and HoneymoonPhase memory.
 * - InteractionWorker_MarriageProposal: a refusal gives the one refused
 *   RejectedMyProposal (-30, 60 days) with RejectedMyProposalMood (-18, 25
 *   days, stack 5), and the one who refused IRejectedTheirProposal (-15, 60
 *   days); an acceptance removes the three for the pair. */
import {campaignLivingObservers} from './campaign-people.ts';
import {addRomanceMemory,type RomanceMemoryKind} from './romance-memories.ts';
import {relationshipIndex} from './relationship-runtime.ts';
import {isAuditThoughts620} from './thoughts-audit-620.ts';
import type {Pawn,World} from './types.ts';

function remove(pawn:Pawn,test:(kind:RomanceMemoryKind,otherId:number)=>boolean):void {
  if(!pawn.romanceMemories)return;
  pawn.romanceMemories=pawn.romanceMemories.filter(m=>!test(m.kind,m.otherId));
  if(!pawn.romanceMemories.length)delete pawn.romanceMemories;
}

/** Called once the wedding is complete (the 'newlywed' memories are given by the caller). */
export function marriedThoughts620(world:World,first:Pawn,second:Pawn):void {
  remove(first,(kind,other)=>kind==='divorced-opinion'&&other===second.id);
  remove(second,(kind,other)=>kind==='divorced-opinion'&&other===first.id);
  if(!isAuditThoughts620(world.schemaVersion))return;
  addRomanceMemory(first,second.id,'honeymoon-opinion',world.tick);
  addRomanceMemory(second,first.id,'honeymoon-opinion',world.tick);
}

/** A breakup of spouses: `initiator` leaves, `recipient` is left. */
export function divorceThoughts620(world:World,initiator:Pawn,recipient:Pawn):void {
  remove(initiator,(kind,other)=>kind==='newlywed'||kind==='honeymoon-opinion'&&other===recipient.id);
  remove(recipient,(kind,other)=>kind==='newlywed'||kind==='honeymoon-opinion'&&other===initiator.id);
  if(!isAuditThoughts620(world.schemaVersion))return;
  addRomanceMemory(recipient,initiator.id,'divorced-opinion',world.tick);
  addRomanceMemory(recipient,initiator.id,'divorced-mood',world.tick);
}

/** The living spouses of a person who just died (or was kidnapped or sold). */
export function spouseDeathThoughts620(world:World,deceased:Pawn):void {
  if(!world.relationships?.links.length)return;
  const index=relationshipIndex(world);
  for(const {pawn:p} of campaignLivingObservers(world)){
    if(p===deceased||p.state==='dead'||!p.romanceMemories||!index.kinds(p.id,deceased.id).includes('spouse'))continue;
    remove(p,kind=>kind==='newlywed'||kind==='honeymoon-opinion');
  }
}

/** `initiator` proposed, `recipient` refused. */
export function proposalRefusedThoughts620(world:World,initiator:Pawn,recipient:Pawn):void {
  if(!isAuditThoughts620(world.schemaVersion))return;
  addRomanceMemory(initiator,recipient.id,'rejected-proposal-opinion',world.tick);
  addRomanceMemory(initiator,recipient.id,'rejected-proposal-mood',world.tick);
  addRomanceMemory(recipient,initiator.id,'refused-proposal-opinion',world.tick);
}
/** The proposal was accepted: the refusals of the pair are forgotten. */
export function proposalAcceptedThoughts620(initiator:Pawn,recipient:Pawn):void {
  const forget=(kind:RomanceMemoryKind)=>kind==='rejected-proposal-opinion'||kind==='rejected-proposal-mood'||kind==='refused-proposal-opinion';
  remove(initiator,(kind,other)=>forget(kind)&&other===recipient.id);
  remove(recipient,(kind,other)=>forget(kind)&&other===initiator.id);
}
