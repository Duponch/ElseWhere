/** Core 1.6 opinion grudges (Thoughts_Memory_Social.xml,
 * Thought_MemorySocial): HarmedMe, gained in Pawn_HealthTracker.PreApplyDamage
 * by a person struck by a human who is not its enemy (or by a member of its
 * own faction in a mental state), and BotchedMySurgery, gained in
 * SurgeryOutcome_Failure by a patient who survives a failed operation. Both
 * remember the other person. Leaf module: data only, imported by social-state. */
import {TICKS_PER_DAY} from './types.ts';

export const SCHEMA_GRUDGES=601;
export const isGrudgesSchema=(version:unknown):boolean=>Number(version)>=SCHEMA_GRUDGES;

export const GRUDGE_KINDS=['harmed-me','botched-my-surgery','rescued-me-offering-help','sold-my-loved-one','sold-my-bonded-animal','forced-me-drugs','forced-me-luciferium'] as const;
export type GrudgeKind=typeof GRUDGE_KINDS[number];
export const isGrudgeKind=(kind:unknown):kind is GrudgeKind=>(GRUDGE_KINDS as readonly unknown[]).includes(kind);
/** Schema 610 (prison-thoughts-610): RescuedMeByOfferingHelp, the same
 * Thought_MemorySocial machinery with a positive offset. */
export const grudgeKindInVersion=(kind:unknown,version:unknown):boolean=>isGrudgeKind(kind)&&(kind==='forced-me-drugs'||kind==='forced-me-luciferium'?Number(version)>=640:kind==='sold-my-loved-one'||kind==='sold-my-bonded-animal'?Number(version)>=615:kind==='rescued-me-offering-help'?Number(version)>=610:isGrudgesSchema(version));
/** Schema 615 (pawn-trade-615): SoldMyLovedOne and SoldMyBondedAnimal, the
 * opinion of the negotiator who sold a loved one or a bonded animal. */
/** Schema 640 (administer-drug-640): ForcedMeToTakeDrugs and ForcedMeToTakeLuciferium,
 * the patient's opinion of the doctor who made it take a drug. */
export const grudgeKindCount=(version:unknown):number=>!isGrudgesSchema(version)?0:Number(version)>=640?7:Number(version)>=615?5:Number(version)>=610?3:2;

/** durationDays, stages[0].baseOpinionOffset, stackLimitForSameOtherPawn,
 * stackLimit and stackedEffectMultiplier (0.75 when the def leaves it). */
export const GRUDGE_RULES:Readonly<Record<GrudgeKind,{days:number;offset:number;perOther:number;perKind:number;stack:number;label:string;description:string}>>=Object.freeze({
 'harmed-me':{days:10,offset:-15,perOther:1,perKind:300,stack:.75,label:'M’a blessé',
  description:'M’a frappé ou touché sans être mon ennemi ; dix jours, effet décroissant pendant les derniers 30 %, un seul souvenir par personne.'},
 'botched-my-surgery':{days:90,offset:-20,perOther:5,perKind:300,stack:.9,label:'A raté mon opération',
  description:'A raté une opération sur moi ; quatre-vingt-dix jours, effet décroissant pendant les derniers 30 %, cumul dégressif.'},
 'rescued-me-offering-help':{days:30,offset:25,perOther:1,perKind:300,stack:.75,label:'M’a secouru',
  description:'Est venu me chercher alors que j’étais perdu, et m’a offert une place dans la colonie ; trente jours, effet décroissant pendant les derniers 30 %, un seul souvenir par personne.'},
 'sold-my-loved-one':{days:120,offset:-10,perOther:2,perKind:10,stack:.75,label:'A vendu un être cher',
  description:'A vendu à un marchand quelqu’un que j’aime ; cent vingt jours, effet décroissant pendant les derniers 30 %, deux souvenirs au plus par personne.'},
 'sold-my-bonded-animal':{days:60,offset:-10,perOther:2,perKind:10,stack:.75,label:'A cédé mon compagnon lié',
  description:'A cédé à un marchand l’animal qui m’était lié ; soixante jours, effet décroissant pendant les derniers 30 %, deux souvenirs au plus par personne.'},
 'forced-me-drugs':{days:60,offset:-30,perOther:1,perKind:10,stack:.75,label:'M’a forcé à prendre de la drogue',
  description:'M’a fait avaler une drogue alors que je n’en veux pas ; soixante jours, effet décroissant pendant les derniers 30 %, un seul souvenir par personne.'},
 'forced-me-luciferium':{days:120,offset:-30,perOther:1,perKind:10,stack:.75,label:'M’a forcé à prendre du luciférium',
  description:'M’a fait prendre du luciférium malgré mon refus de toute chimie dans mon corps ; cent vingt jours, effet décroissant pendant les derniers 30 %, un seul souvenir par personne.'},
});
export const grudgeDuration=(kind:GrudgeKind):number=>GRUDGE_RULES[kind].days*TICKS_PER_DAY;
