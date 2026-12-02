import type { VomitState } from './food-poisoning.ts';

/** Schema 309 adds sleeping sickness (Core SleepingSickness). */
export const HUMAN_IMMUNE_DISEASE_KINDS=['malaria','plague','sleeping-sickness'] as const;
export type HumanImmuneDiseaseKind=typeof HUMAN_IMMUNE_DISEASE_KINDS[number];
export const ANIMAL_IMMUNE_DISEASE_KINDS_420=['animal-flu','animal-plague'] as const;
export type AnimalImmuneDiseaseKind420=typeof ANIMAL_IMMUNE_DISEASE_KINDS_420[number];
export const isAnimalImmuneDisease420=(kind:unknown):kind is AnimalImmuneDiseaseKind420=>kind==='animal-flu'||kind==='animal-plague';
export const IMMUNE_DISEASE_KINDS=[...HUMAN_IMMUNE_DISEASE_KINDS,...ANIMAL_IMMUNE_DISEASE_KINDS_420,'scaria-infection'] as const;
export type ImmuneDiseaseKind=typeof IMMUNE_DISEASE_KINDS[number];
/** V207 human systemic episode; severity and immunity are billionths. */
export interface ImmuneDiseaseState {
  /** ScariaInfection is a local Hediff; all cases share the definition's immunity. */
  part425?:import('./body-definition.ts').BodyPartId|null;
  additional425?:ImmuneDiseaseState[];
  bornAt:number;
  severity:number;
  immunity:number;
  /** Stable per-episode immunity speed, in millionths. */
  luck:number;
  tend?:{quality:number;expiresAtCore:number};
  /** Malaria only; an admitted physical episode may outlive the disease. */
  vomit?:VomitState;
}
export const immuneDiseaseEpisodes425=(state:ImmuneDiseaseState):ImmuneDiseaseState[]=>state.additional425?[state,...state.additional425]:[state];
