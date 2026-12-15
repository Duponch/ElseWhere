/** Schema 588: the chemical addictions of Core's Slave (the captive who wants
 * to join, chemicalAddictionChance 0.05) and WildMan (0.03) kinds, with the
 * doses PawnInventoryGenerator.GiveDrugsIfAddicted puts in their pockets.
 *
 * Core order: GenerateInitialHediffs (tech hediffs, then
 * PawnAddictionHediffsGenerator.GenerateAddictionsAndTolerancesFor for an
 * adult) precedes GenerateGearFor (apparel, then inventory: fixed items,
 * food, GiveDrugsIfAddicted, GiveCombatEnhancingDrugs, then the weapon).
 * Each birth draws on the same private stream as its schema 580 gear or
 * implant, or on a new private stream of the birth, never on the incident's
 * or the quest's own stream: no older draw moves. They can now satisfy that
 * need (captive-chemical-need-588.ts), as JobGiver_SatisfyChemicalNeed does in
 * Core's prisoner and wild man think trees. */
import {generateStartingAddictions447,type StartingChemical447} from './starting-addictions-447.ts';
import {drawStartingInventory496} from './starting-inventory-496.ts';
import {biologicalYears} from './human-age.ts';
import {freshRot} from './food-preservation.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import type {StartingBirthRandom447} from './starting-bio-traits-447.ts';
import type {MaterialPile,Pawn} from './types.ts';

export const CAPTIVE_CHEMICAL_SCHEMA_588=588;
export const isCaptiveChemical588=(version:unknown):boolean=>Number(version)>=CAPTIVE_CHEMICAL_SCHEMA_588;

/** Verse Rand over a private xorshift draw: Value, Range(int, int) with an
 * exclusive maximum, Range(float, float). */
export function captiveBirthRandom588(draw:()=>number):StartingBirthRandom447 {
 const value=()=>Math.fround(draw());
 return {
  value,
  integer:(min,max)=>max<=min?min:min+Math.abs((Math.trunc(draw()*0x100000000)|0)%(max-min)),
  float:(min,max)=>{min=Math.fround(min);max=Math.fround(max);return max<=min?min:Math.fround(Math.fround(value()*Math.fround(max-min))+min);},
 };
}

/** GenerateAddictionsAndTolerancesFor of an adult (DevelopmentalStage.Adult:
 * thirteen years and more), then its accepted chemicals in hediff order.
 * `factionTechLevel` is that of the faction the person is generated for (the
 * captor, the wild person's former faction); null is a birth without any. */
export function drawCaptiveAddictions588(pawn:Pawn,kind:'Slave'|'WildMan'|'AncientSoldier'|'SpaceRefugee',random:StartingBirthRandom447,factionTechLevel:number|null,tick:number):StartingChemical447[] {
 const addictions:StartingChemical447[]=[];
 if(pawn.age&&biologicalYears(pawn.age)<13)return addictions;
 generateStartingAddictions447(pawn,'crashlanded',random,factionTechLevel,chemical=>addictions.push(chemical),kind,tick);
 return addictions;
}

/** GiveDrugsIfAddicted: per accepted addiction, a random drug of that
 * chemical no more advanced than the faction (any without faction), two to
 * five units, in the person's inventory. The trailing combat-drug Value of the
 * shared helper is a harmless last draw of this private stream. */
export function captiveAddictionDoses588(pawn:Pawn,random:StartingBirthRandom447,addictions:readonly StartingChemical447[],factionTechLevel:number|null,tick:number,allocate:()=>number):MaterialPile[] {
 if(!addictions.length)return [];
 return drawStartingInventory496(pawn,'crashlanded',random,addictions,factionTechLevel).map(({item,quantity})=>
  ({id:allocate(),item,quantity,kind:ITEM_DEFINITIONS[item].kind,owner:{type:'inventory' as const,pawnId:pawn.id},...freshRot(item,tick)}));
}
