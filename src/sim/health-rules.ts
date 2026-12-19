import {hasActiveCoreDrugs395} from './drug-clinical-395.ts';
import { HEALTHY_BODY,type BodyAssessment } from './body-capacities.ts';
import { assessMedical,medicalPain,medicalStatus } from './injury-state.ts';
import {painShockThreshold362} from './trait-links-362.ts';
import {isWarVeil402} from './apparel-definitions.ts';
import {wornPiles} from './pile-index.ts';
import type { Pawn,World } from './types.ts';

/** Read only at simulation actions/inspection, never from GPU pose updates. */
export const pawnBody=(pawn:Pawn):BodyAssessment=>pawn.health&&(pawn.health.resurrection417||pawn.health.psychicShockUntil416||pawn.health.catatonic600!==undefined||pawn.health.alcohol||hasActiveCoreDrugs395(pawn.health.drugs395)||pawn.health.artificialParts?.length||pawn.health.injuries.length||pawn.health.missing.length||pawn.health.bloodLoss||pawn.health.heatstroke||pawn.health.hypothermia||pawn.health.malnutrition||pawn.health.infections?.cases.length||pawn.health.flu?.severity||pawn.health.immuneDiseases?.malaria?.severity||pawn.health.immuneDiseases?.plague?.severity||pawn.health.immuneDiseases?.['sleeping-sickness']?.severity||pawn.health.parasites306||pawn.health.mechanites307||pawn.health.lungRot632||pawn.health.foodPoisoning?.severity||pawn.health.cryptosleepSickness?.remainingCore||pawn.health.toxicBuildup?.severity||pawn.health.organDecay457?.length||pawn.health.animalAgeConditions?.cases.length||pawn.health.ageAilments?.length||pawn.health.anesthetic)?assessMedical(pawn.health):HEALTHY_BODY;
export const medicallyStopped=(pawn:Pawn):boolean=>pawn.state==='downed'||pawn.state==='dead';
export function equippedMedicalStatus402(world:{schemaVersion:number;piles?:World['piles']},pawn:Pawn,body=pawnBody(pawn)) {
  const record=pawn.health!;
  const status=medicalStatus(record,body);
  if(status!=='downed'||world.schemaVersion<402||!body.painShock||!body.canBeAwake||!body.movingCapable)return status;
  const worn='tiles' in world?wornPiles(world as World,pawn.id):
    world.piles?.filter(pile=>pile?.owner?.type==='apparel'&&pile.owner.pawnId===pawn.id);
  let bonus=0;
  for(const pile of worn??[]){
    if(isWarVeil402(pile.item))bonus+=.05;
    if(world.schemaVersion>=403&&pile.item==='wood-war-mask')bonus+=.10;
  }
  return bonus&&medicalPain(record)<painShockThreshold362(record)+bonus?'mobile':status;
}
export function medicalWorkRefusal(pawn:Pawn):string|undefined {
  if(pawn.state==='dead')return 'Ce colon est décédé.';
  if(pawn.state==='downed')return 'Ce colon est à terre et ne peut pas travailler.';
  if((pawn.health?.foodPoisoning?.vomit||pawn.health?.cryptosleepSickness?.vomit||pawn.health?.toxicBuildup?.vomit||pawn.health?.toxicBuildup?.vomitRequestedAt!==undefined)||pawn.health?.alcohol?.vomit||pawn.health?.alcohol?.vomitRequestedAt!==undefined||pawn.health?.flu?.vomit||pawn.health?.immuneDiseases?.malaria?.vomit)return 'Ce colon vomit et ne peut pas interrompre cet épisode.';
  if(pawnBody(pawn).capacities.manipulation===0)return 'Ce colon ne peut pas manipuler les objets nécessaires au travail.';
  return undefined;
}
export function physicalWorkFactor(pawn:Pawn,kind:'build'|'plant'|'mine'|'craft'|'cook',body?:BodyAssessment):number {
  if(!pawn.health)return 1;
  const c=(body??pawnBody(pawn)).capacities,weight=kind==='build'?.2:kind==='plant'||kind==='cook'?.3:.5;
  return c.manipulation*(1-weight+weight*Math.min(1,c.sight));
}
export function physicalEatingFactor(pawn:Pawn):number {
  if(!pawn.health)return 1;
  const c=pawnBody(pawn).capacities;
  return Math.max(.15,(.05+.95*c.eating)*(.7+.3*c.manipulation));
}
