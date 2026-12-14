import { TICKS_PER_DAY } from './types.ts';
import type { DeathThoughtKind } from './death-thoughts-state.ts';

export const DEATH_THOUGHT_RULES:Readonly<Record<DeathThoughtKind,{duration:number;limit:number;offset:number;stackMultiplier:number;label:string;description:string}>>=Object.freeze({
  'witnessed-ally-death':{duration:2*TICKS_PER_DAY,limit:5,offset:-5,stackMultiplier:.75,label:'Mort d’un allié sous mes yeux',description:'Décès d’un membre de la même faction vu à proximité.'},
  'witnessed-outsider-death':{duration:TICKS_PER_DAY,limit:1,offset:-3,stackMultiplier:.75,label:'Mort sous mes yeux',description:'Décès vu d’une personne extérieure non hostile.'},
  'witnessed-family-death':{duration:6*TICKS_PER_DAY,limit:1,offset:-6,stackMultiplier:.75,label:'Mort d’un parent sous mes yeux',description:'Décès vu d’un parent de sang ; s’ajoute au deuil familial.'},
  'witnessed-bloodlust-death':{duration:4*TICKS_PER_DAY,limit:5,offset:8,stackMultiplier:.75,label:'Mort savourée',description:'La soif de sang transforme un décès humain vu en souvenir agréable.'},
  'colonist-died':{duration:6*TICKS_PER_DAY,limit:5,offset:-3,stackMultiplier:.75,label:'Mort d’un colon',description:'Décès appris d’un membre de la colonie, sans avoir assisté à sa mort.'},
  'observed-corpse':{duration:TICKS_PER_DAY/2,limit:3,offset:-4,stackMultiplier:.5,label:'Cadavre aperçu',description:'Cadavre humain frais vu à proximité ; le revoir renouvelle ce souvenir.'},
  'observed-rotting-corpse':{duration:TICKS_PER_DAY/2,limit:5,offset:-6,stackMultiplier:.5,label:'Cadavre décomposé aperçu',description:'Cadavre humain non frais vu à proximité ; le revoir renouvelle ce souvenir.'},
  // Schema 364: KnowGuestExecuted stage 2 (generic brutal) and KilledHumanlikeBloodlust.
  'colonist-euthanized458':{duration:6*TICKS_PER_DAY,limit:5,offset:-3,stackMultiplier:.75,label:'Colon euthanasié',description:'Un colon a été euthanasié. Le geste était sans cruauté, mais sa mort reste triste.'},
  'guest-euthanized458':{duration:6*TICKS_PER_DAY,limit:5,offset:-3,stackMultiplier:.75,label:'Personne euthanasiée',description:'Une personne détenue a été euthanasiée. Le geste était sans cruauté, mais sa mort reste triste.'},
  'guest-executed':{duration:6*TICKS_PER_DAY,limit:5,offset:-5,stackMultiplier:.75,label:'Prisonnier exécuté',description:'Un prisonnier a été tué de sang-froid par la colonie. Cela semblait un peu cruel. Six jours.'},
  'killed-humanlike-bloodlust':{duration:4*TICKS_PER_DAY,limit:5,offset:12,stackMultiplier:.75,label:'A tué quelqu’un',description:'La soif de sang fait de cette mise à mort un plaisir. Quatre jours.'},
  // Schema 613 (guilt-613): stage 0 of KnowGuestExecuted and KnowColonistExecuted
  // (a guilty victim), and KnowPrisonerDiedInnocent (Thoughts_Memory_Death).
  'guest-executed-justified613':{duration:6*TICKS_PER_DAY,limit:5,offset:-2,stackMultiplier:.75,label:'Exécution justifiée',description:'Un prisonnier ou un invité coupable a été exécuté. C’était justifié, mais cela reste triste. Six jours.'},
  'colonist-executed-justified613':{duration:6*TICKS_PER_DAY,limit:5,offset:-2,stackMultiplier:.75,label:'Exécution justifiée d’un colon',description:'Un colon coupable a été exécuté. C’était justifié, mais cela reste triste. Six jours.'},
  'prisoner-died-innocent613':{duration:6*TICKS_PER_DAY,limit:5,offset:-5,stackMultiplier:.75,label:'Mort d’un prisonnier innocent',description:'Un de nos prisonniers est mort alors qu’il ne menaçait personne. Nous devrions savoir prendre soin de nos prisonniers ; si nous voulions sa mort, une exécution en bonne et due forme aurait été moins barbare. Six jours.'},
  // Schema 616 (caravan-banish-616): PrisonerBanishedToDie (-4, 6 days, stack
  // 5, Psychopath) and BondedAnimalBanished (-6, 6 days, stack 5, Psychopath).
  'prisoner-banished-to-die616':{duration:6*TICKS_PER_DAY,limit:5,offset:-4,stackMultiplier:.75,label:'Prisonnier banni vers une mort certaine',description:'Nous avons banni un prisonnier d’une façon qui ne lui laisse presque aucune chance de survivre. Six jours.'},
  'bonded-animal-banished616':{duration:6*TICKS_PER_DAY,limit:5,offset:-6,stackMultiplier:.75,label:'Compagnon lié banni',description:'Mon animal lié a été banni ! Six jours.'},
});
/** Schema 616 kinds, refused in an older save. */
export const DEATH_THOUGHT_KINDS_616:readonly DeathThoughtKind[]=Object.freeze(['prisoner-banished-to-die616','bonded-animal-banished616']);
/** Schema 613 kinds, refused in an older save. */
export const DEATH_THOUGHT_KINDS_613:readonly DeathThoughtKind[]=Object.freeze(['guest-executed-justified613','colonist-executed-justified613','prisoner-died-innocent613']);
/** Schema 364 kinds, refused in an older save. */
export const DEATH_THOUGHT_KINDS_364:readonly DeathThoughtKind[]=Object.freeze(['guest-executed','killed-humanlike-bloodlust']);
export const deathThoughtDuration=(kind:DeathThoughtKind):number=>DEATH_THOUGHT_RULES[kind].duration;
/** Core samples every 3–5 mood intervals (150 Core ticks each). The local
 * observer uses the mean 600 Core ticks, phased by identity, without new RNG. */
export const DEATH_OBSERVATION_INTERVAL=60;
export const UNBURIED_COLONIST_AFTER=9000;
