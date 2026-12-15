import {captiveAddictionDoses588,captiveBirthRandom588,drawCaptiveAddictions588} from './captive-addictions-588.ts';
import {visitorRandom} from './visitor-state.ts';
import type {MaterialPile,Pawn} from './types.ts';

/* Schema 621: the chemical dependencies of Core's SpaceRefugee kind
 * (chemicalAddictionChance 0.08, allowAddictions true in Reward_Pawn,
 * Util_JoinerWalkIn and the downed refugee), as the 588 captives have them.
 * GenerateInitialHediffs precedes GenerateGearFor: the addictions come
 * first, then GiveDrugsIfAddicted puts two to five doses of an accepted drug
 * in the pocket after the apparel. The person has no faction when generated,
 * so every chemical is possible (luciferium included), as for a wild man.
 * Each birth draws on a private stream (the pawn's salt), never on the
 * quest's or the incident's own stream: no existing draw moves. Facts of
 * Core only, no code copied. */
export const SPACE_REFUGEE_CHEMICAL_SCHEMA_621=621;

/** The doses of a refugee's addictions after its gear; the addictions are
 * written on the person's health record. Below 621 the gear is unchanged. */
export function withSpaceRefugeeChemicals621(world:{schemaVersion:number;tick:number},pawn:Pawn,salt:number,gear:{piles:MaterialPile[];nextId:number}):{piles:MaterialPile[];nextId:number} {
 if(Number(world.schemaVersion)<SPACE_REFUGEE_CHEMICAL_SCHEMA_621)return gear;
 const state={rng:(salt^0x0621ad1c)>>>0||1},random=captiveBirthRandom588(()=>visitorRandom(state));
 const addictions=drawCaptiveAddictions588(pawn,'SpaceRefugee',random,null,world.tick);
 if(!addictions.length)return gear;
 let next=gear.nextId;
 const doses=captiveAddictionDoses588(pawn,random,addictions,null,world.tick,()=>next++);
 return {piles:[...gear.piles,...doses],nextId:next};
}
