import {CORE_DRUGS_395,isCoreDrug395} from './core-drugs-395.ts';
import type {ItemId} from './items.ts';
import type {Pawn} from './types.ts';

/** Core DrugCategory of every DrugBase item we have (Drugs/*.xml): beer and
 * ambrosia are social, penoxycyline and luciferium medical. */
export function drugCategory657(item:ItemId):'social'|'hard'|'medical'|undefined {
 return item==='beer'||item==='ambrosia'?'social':item==='penoxycyline'?'medical':isCoreDrug395(item)?CORE_DRUGS_395[item].category:undefined;
}
/** Core PawnUtility.CanTakeDrug: a teetotaler refuses every non-medical drug. */
export const refusesDrug657=(pawn:Pick<Pawn,'traits'>,item:ItemId):boolean=>{const category=drugCategory657(item);return !!category&&category!=='medical'&&!!pawn.traits?.includes('teetotaler');};
