import {finishMentalBreak,type MentalCrisis} from './mental-state.ts';
import type {Pawn,World} from './types.ts';

/* Slaughterer and Jailbreaker (MentalStates_Mood.xml), the two extreme mood
 * breaks Elsewhere lacked after the catatonic breakdown (malicious-breaks).
 * This leaf keeps the schema gate, the constants and the notifications the
 * slaughter job and the prison break read, without their modules' imports. */
export const SCHEMA_MALICIOUS=602;
export const isMaliciousSchema=(version:number|string):boolean=>Number(version)>=SCHEMA_MALICIOUS;
export type MaliciousKind='jailbreaker'|'slaughterer';
export const isMaliciousKind=(kind:string|undefined):kind is MaliciousKind=>kind==='jailbreaker'||kind==='slaughterer';
/** MentalState_SlaughterThing.MinTicksBetweenSlaughter and MaxThingsSlaughtered. */
export const SLAUGHTER_PAUSE_CORE=3750,SLAUGHTER_MAX=4;

export const slaughtererCrisis=(pawn:Pawn):Extract<MentalCrisis,{kind:'slaughterer'}>|undefined=>{
  const c=pawn.mental?.crisis;return c?.kind==='slaughterer'?c:undefined;
};
/** MentalState_SlaughterThing.SlaughteredRecently. */
export const slaughteredRecently=(world:World,c:Extract<MentalCrisis,{kind:'slaughterer'}>):boolean=>
  c.lastSlaughterCore!==null&&world.tick*10-c.lastSlaughterCore<SLAUGHTER_PAUSE_CORE;
/** Notify_SlaughteredTarget, after the execution cut (JobDriver_Slaughter):
 * the fourth animal ends the break, with its catharsis. */
export function slaughteredByCrisis(world:World,pawn:Pawn):void {
  const c=slaughtererCrisis(pawn);if(!c)return;
  c.lastSlaughterCore=world.tick*10;c.slaughtered++;
  if(c.slaughtered>=SLAUGHTER_MAX)finishMentalBreak(world,pawn);
}
/** MentalStateDef.escapingPrisonersIgnore (LordJob_PrisonBreak.
 * ValidateAttackTarget): escaping prisoners leave these people alone. */
// Schema 608 adds CorpseObsession and GiveUpExit (remaining-breaks-state).
const IGNORED_BY_ESCAPEES=new Set<string>(['jailbreaker','food-binge','sad-wander','wander-own-room','corpse-obsession','give-up-exit']);
export const escapingPrisonersIgnore=(world:World,target:Pawn):boolean=>
  isMaliciousSchema(world.schemaVersion)&&IGNORED_BY_ESCAPEES.has(target.mental?.crisis?.kind??'');
