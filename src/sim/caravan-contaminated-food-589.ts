import {SCHEMA_589 as CARAVAN_ANIMALS_EXIT_SCHEMA_589} from './schema-589.ts';
import {ticksUntilRot} from './food-preservation.ts';
import type {MaterialPile} from './types.ts';

/** Schema 589 (CaravanFormingUtility.AllReachableColonyItems): a caravan
 * loads any haulable Item and never reads CompFoodPoisonable. A meal cooked
 * with a food poison chance is offered, loaded, carried and eaten with that
 * chance (the caravan's eating already draws it). Before 589 Elsewhere kept
 * the V216 "healthy provision" rule and refused it everywhere in formation. */
export const caravanContaminatedFood589=(version:unknown):boolean=>Number(version)>=CARAVAN_ANIMALS_EXIT_SCHEMA_589;
/** The old refusal, kept below 589. */
export const caravanContaminationRefused589=(p:Pick<MaterialPile,'foodPoison'>,version:unknown):boolean=>!!p.foodPoison&&!caravanContaminatedFood589(version);
/** A caravan provision: a survival meal, or a pemmican that has not rotted;
 * never contaminated before 589 (the former freshGroupProvision), any from 589,
 * in the choices and in the food counts (DaysWorthOfFoodCalculator). */
export function groupProvisionFresh589(p:MaterialPile,tick:number,version:unknown):boolean {
 return (!p.foodPoison||caravanContaminatedFood589(version))&&(p.item==='survival-meal'||p.item==='pemmican'&&ticksUntilRot(p,tick)>0);
}
