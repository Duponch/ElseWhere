/** Core 1.6 opinion grudges (Thoughts_Memory_Social.xml,
 * Thought_MemorySocial): HarmedMe, gained in Pawn_HealthTracker.PreApplyDamage
 * by a person struck by a human who is not its enemy (or by a member of its
 * own faction in a mental state), and BotchedMySurgery, gained in
 * SurgeryOutcome_Failure by a patient who survives a failed operation. Both
 * remember the other person. Leaf module: data only, imported by social-state. */
import {TICKS_PER_DAY} from './types.ts';

export const SCHEMA_GRUDGES=601;
export const isGrudgesSchema=(version:unknown):boolean=>Number(version)>=SCHEMA_GRUDGES;

export const GRUDGE_KINDS=['harmed-me','botched-my-surgery','rescued-me-offering-help'] as const;
export type GrudgeKind=typeof GRUDGE_KINDS[number];
export const isGrudgeKind=(kind:unknown):kind is GrudgeKind=>kind==='harmed-me'||kind==='botched-my-surgery'||kind==='rescued-me-offering-help';
/** Schema 610 (prison-thoughts-610): RescuedMeByOfferingHelp, the same
 * Thought_MemorySocial machinery with a positive offset. */
export const grudgeKindInVersion=(kind:unknown,version:unknown):boolean=>isGrudgeKind(kind)&&(kind==='rescued-me-offering-help'?Number(version)>=610:isGrudgesSchema(version));
export const grudgeKindCount=(version:unknown):number=>!isGrudgesSchema(version)?0:Number(version)>=610?3:2;

/** durationDays, stages[0].baseOpinionOffset, stackLimitForSameOtherPawn,
 * stackLimit and stackedEffectMultiplier (0.75 when the def leaves it). */
export const GRUDGE_RULES:Readonly<Record<GrudgeKind,{days:number;offset:number;perOther:number;perKind:number;stack:number;label:string;description:string}>>=Object.freeze({
 'harmed-me':{days:10,offset:-15,perOther:1,perKind:300,stack:.75,label:'M’a blessé',
  description:'M’a frappé ou touché sans être mon ennemi ; dix jours, effet décroissant pendant les derniers 30 %, un seul souvenir par personne.'},
 'botched-my-surgery':{days:90,offset:-20,perOther:5,perKind:300,stack:.9,label:'A raté mon opération',
  description:'A raté une opération sur moi ; quatre-vingt-dix jours, effet décroissant pendant les derniers 30 %, cumul dégressif.'},
 'rescued-me-offering-help':{days:30,offset:25,perOther:1,perKind:300,stack:.75,label:'M’a secouru',
  description:'Est venu me chercher alors que j’étais perdu, et m’a offert une place dans la colonie ; trente jours, effet décroissant pendant les derniers 30 %, un seul souvenir par personne.'},
});
export const grudgeDuration=(kind:GrudgeKind):number=>GRUDGE_RULES[kind].days*TICKS_PER_DAY;
