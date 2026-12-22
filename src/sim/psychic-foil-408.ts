import {scenarioStat655} from './scenario-stats-655.ts';
import {psychicSensitivity361} from './traits.ts';
import type {MaterialPile,Pawn} from './types.ts';

/** Apparel_PsychicFoilHelmet adds -0.90 to PsychicSensitivity while worn. */
export function psychicSensitivityWithFoil408(pawn:Pawn,version:number,worn:readonly MaterialPile[]):number {
  const sensitivity=psychicSensitivity361(pawn),scenario=scenarioStat655('PsychicSensitivity');
  if(version<408||sensitivity===0||!worn.some(p=>p.item==='psychic-foil-helmet'&&p.owner.type==='apparel'&&p.owner.pawnId===pawn.id))return sensitivity*scenario;
  return Math.max(0,sensitivity-.9)*scenario;
}
