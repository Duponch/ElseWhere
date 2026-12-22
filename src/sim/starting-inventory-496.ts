import {tribalStart655} from './scenario-start-655.ts';
import {FACTIONLESS_BIRTH_CHEMICALS_518,type StartingChemical447} from './starting-addictions-447.ts';
import type {StartingBirthRandom447} from './starting-bio-traits-447.ts';
import type {ClassicScenarioSelection436} from './classic-start-436.ts';
import type {Pawn} from './types.ts';

export type StartingInventoryDrug496='beer'|'ambrosia'|'go-juice'|'luciferium'|'flake'|'psychite-tea'|'yayo'|'smokeleaf-joint'|'wake-up';
export interface StartingInventoryStack496 {item:StartingInventoryDrug496;quantity:number}
interface DrugTicket496 {item:StartingInventoryDrug496;chemical:StartingChemical447;tech:number}
/** Core4871's installed Drugs directory and definition order. Psychite_Flake
 * precedes Psychite_Tea and Psychite_Yayo. These are mechanic identities only. */
const drugs:readonly DrugTicket496[]=[
 {item:'beer',chemical:'alcohol',tech:2},
 {item:'ambrosia',chemical:'ambrosia',tech:2},
 {item:'go-juice',chemical:'go-juice',tech:4},
 {item:'luciferium',chemical:'luciferium',tech:6},
 {item:'flake',chemical:'psychite',tech:4},
 {item:'psychite-tea',chemical:'psychite',tech:2},
 {item:'yayo',chemical:'psychite',tech:4},
 {item:'smokeleaf-joint',chemical:'smokeleaf',tech:2},
 {item:'wake-up',chemical:'wake-up',tech:4},
];
/** A born relative's original inventory preserves GiveDrugsIfAddicted order. */
export function startingInventoryAddictionOrder521(items:readonly import('./types.ts').MaterialPile[]):StartingChemical447[] {
 return items.flatMap(pile=>{
  const chemical=pile.owner.type==='inventory'?drugs.find(drug=>drug.item===pile.item)?.chemical:undefined;
  return chemical?[chemical]:[];
 });
}
function actualAddictions(pawn:Pick<Pawn,'health'>,chemicals:readonly StartingChemical447[]):StartingChemical447[] {
 const health=pawn.health;
 return chemicals.filter(chemical=>chemical==='alcohol'?!!health?.alcohol?.addiction:chemical==='ambrosia'?!!health?.ambrosia382?.addiction:!!health?.drugs395?.addictions?.[chemical]);
}
/** PawnInventoryGenerator for the real Colonist/Tribesperson requests, after
 * apparel and before any weapon request. Their fixed inventory is empty,
 * options absent, food nutrition zero, and combat-drug chance zero. Every
 * accepted addiction still selects a real drug and receives two to five units.
 * Order comes from the actual accepted initial hediff attempt, never a sorted
 * projection of the compact clinical state. Naked removes only apparel.
 * NoPossessions controls the later loose StartingPossessions pass separately. */
export function drawStartingInventory496(pawn:Pick<Pawn,'health'>,scenario:ClassicScenarioSelection436,random:StartingBirthRandom447,addictions:readonly StartingChemical447[],factionTechLevel:number|null=tribalStart655(scenario)?2:4):StartingInventoryStack496[] {
 if(factionTechLevel!==null&&(!Number.isInteger(factionTechLevel)||factionTechLevel<2||factionTechLevel>5))throw Error('Initial inventory faction technology is outside the represented Core factions');
 // A scenario may add any addiction to those the person was born with (655).
 const present=actualAddictions(pawn,FACTIONLESS_BIRTH_CHEMICALS_518);
 if(new Set(addictions).size!==addictions.length||present.length!==addictions.length||addictions.some(chemical=>!present.includes(chemical)))throw Error('Initial inventory lost its accepted addiction order');
 const stacks:StartingInventoryStack496[]=[];
 for(const chemical of addictions){
  const pool=drugs.filter(drug=>drug.chemical===chemical&&(factionTechLevel===null||drug.tech<=factionTechLevel));
  if(!pool.length)continue;
  // IEnumerable.TryRandomElement materializes and calls Rand.Range even when
  // its list has one element. RangeInclusive(2,5) follows before MakeThing.
  const selected=pool[random.integer(0,pool.length)]!;
  stacks.push({item:selected.item,quantity:random.integer(2,6)});
 }
 random.value(); // GiveCombatEnhancingDrugs tests Value before its zero chance.
 return stacks;
}
