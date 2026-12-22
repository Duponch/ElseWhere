import {scenarioStat655} from './scenario-stats-655.ts';
import {coreDrugModifiers395} from './drug-clinical-395.ts';
import {hungerRateFactor361,restRateFactor361} from './traits.ts';
import {pawnBody} from './health-rules.ts';
import type { BodyAssessment } from './body-capacities.ts';
/** Shared numerical rates; local needs/rest retain their original wrappers. */
import { adultHungerFactor } from './items.ts';
import { malnutritionModifiers } from './malnutrition.ts';
import { parasiteHungerFactor306,parasiteRestFactor306 } from './parasites-306.ts';
import { TICKS_PER_DAY,type Pawn } from './types.ts';
export const HUNGER_PER_TICK=160/TICKS_PER_DAY;
export const REST_PER_TICK=95/TICKS_PER_DAY,LEGACY_REST_PER_TICK=.008;
export const BED_REST_PER_TICK=100/(TICKS_PER_DAY*10.5/24);
export const GROUND_REST_PER_TICK=BED_REST_PER_TICK*.8;
export const CLINICAL_REST_RATE_SCHEMA_527=527;
export const CLINICAL_REST_FALL_SCHEMA_528=528;
export const restFallFactor=(rest:number):number=>rest>=28?1:rest>=14?.7:rest>=1?.3:.6;
export function depletedHumanHunger(p:Pawn,legacy:boolean,elapsedLocal=1):number {
  const fall=(legacy?.015:HUNGER_PER_TICK*adultHungerFactor(p.hunger))*malnutritionModifiers(p.health?.malnutrition).hungerFactor*parasiteHungerFactor306(p.health)*hungerRateFactor361(p)*(p.health?.drugs395?coreDrugModifiers395(p.health.drugs395).hunger:1);
  return Math.max(0,p.hunger-fall*elapsedLocal);
}
/** factor: muscle parasites double the fall (schema 306). */
export function depletedHumanRest(rest:number,legacy:boolean,factor=1,elapsedLocal=1):number {
  return Math.max(0,rest-(legacy?LEGACY_REST_PER_TICK:REST_PER_TICK*restFallFactor(rest))*factor*elapsedLocal);
}
/** One application: never fall and gain in the same interval. Stationary/no
 * delivered bed uses the existing local ground .8 adaptation, not an old bedId. */
export const humanRestFall395=(p:Pawn):number=>clinicalRestFall(p.health,395);

/** StatWorker adds the condition and withdrawal offsets to the same base
 * before multiplying by the active stimulant factors. */
export function clinicalRestFall(health:Pawn['health'],schemaVersion:number):number {
  const base=parasiteRestFactor306(health);
  if(!health?.drugs395)return base;
  if(schemaVersion<CLINICAL_REST_FALL_SCHEMA_528)return base*coreDrugModifiers395(health.drugs395).rest;
  return Math.max(.0001,coreDrugModifiers395(health.drugs395,base).rest);
}
export function humanRestGain398(p:Pawn):number {
  const innate=restRateFactor361(p)*scenarioStat655('RestRateMultiplier');
  if(!p.health?.drugs395?.highs?.luciferium)return innate;
  // Core RestRateMultiplier weighs each capacity by .30. Other patients
  // retain their established rates until their capacity factors are composed.
  const {bloodPumping,breathing,digestion}=pawnBody(p).capacities;
  return Math.max(.05,innate*(.7+.3*bloodPumping)*(.7+.3*digestion)*(.7+.3*breathing));
}

/** Core RestRateMultiplier applies a 30% weight to each capacity in def order.
 * The existing digestion capacity is Core's Metabolism. */
export function clinicalRestRate527(capacities:BodyAssessment['capacities'],base=1):number {
  return Math.max(.05,base*(.7+.3*capacities.bloodPumping)*(.7+.3*capacities.digestion)*(.7+.3*capacities.breathing));
}

export function humanRestGain(p:Pawn,schemaVersion:number,body?:BodyAssessment):number {
  if(schemaVersion<CLINICAL_REST_RATE_SCHEMA_527)return humanRestGain398(p);
  return clinicalRestRate527((body??pawnBody(p)).capacities,restRateFactor361(p)*scenarioStat655('RestRateMultiplier'));
}

export function groupRestAfterInterval(p:Pawn,resting:boolean,legacy:boolean,schemaVersion:number):number {
  return resting?Math.min(100,p.rest+GROUND_REST_PER_TICK*humanRestGain(p,schemaVersion)):depletedHumanRest(p.rest,legacy,clinicalRestFall(p.health,schemaVersion));
}
