/** Schema 613: Core 1.6 guilt (Pawn_GuiltTracker) and what reads it.
 *
 * Pawn_GuiltTracker.IsGuilty: guiltyTicksLeft > 0, or an aggressive mental
 * state (MentalStateDef.allowGuilty is true for every Core state).
 * Notify_Guilty(60 000 Core ticks, one day) is called by:
 * - Pawn_HealthTracker.PreApplyDamage: the human instigator of a harmful
 *   blow on a pawn of the player's home faction (colonist, arrested colonist,
 *   colony animal) who is not in an aggressive mental state, when the
 *   DamageInfo says InstigatorGuilty (Bullet and Verb_MeleeAttackDamage: the
 *   launcher is not drafted; explosions: always);
 * - Pawn_HealthTracker.MakeDowned: a member of a Lord whose LordJob is
 *   GuiltyOnDowned (AssaultColony, Siege, StageThenAttack, SleepThenAssault,
 *   Kidnap, Steal), so a raider of an assault, never a trader's guard
 *   (LordJob_DefendAttackedTraderCaravan);
 * - LordToil_PrisonerEscape.LordToilTick: every prisoner of a prison break,
 *   each tick, so one day after the last tick of the escape.
 * GuiltTrackerTickInterval counts the time down. Local ticks are 10 Core
 * ticks: one day is 6 000. The player's execution mark (awaitingExecution,
 * ExecuteGuiltyColonist) is delivered by schema 616 (guilty-execution-616.ts)
 * and lives here: it goes with the record once the pawn is innocent again.
 *
 * Effects (each in its owner module): ThoughtUtility.GiveThoughtsForPawnExecuted
 * gives stage 0 (justified execution, -2) of KnowGuestExecuted or
 * KnowColonistExecuted when the victim is guilty; PawnDiedOrDownedThoughtsUtility
 * records InnocentPrisonerDied (KnowPrisonerDiedInnocent, -5) only for an
 * innocent prisoner and gives no banished/lost thought about a guilty person;
 * Pawn.GetAcceptArrestChance is 1 for a guilty colonist. */
import {isColonist} from './affiliation.ts';
import {isAggressiveMentalCrisis} from './mental-state.ts';
import type {WildAnimal} from './wildlife-state.ts';
import type {Pawn,World} from './types.ts';

export const SCHEMA_GUILT_613=613;
export const isGuilt613=(version:unknown):boolean=>Number(version)>=SCHEMA_GUILT_613;
/** Pawn_GuiltTracker.DefaultGuiltyDuration: 60 000 Core ticks. */
export const GUILTY_DURATION_613=6000;
/** Pawn_GuiltTracker: the end of guiltyTicksLeft, in local ticks, and
 * (schema 616, guilty-execution-616.ts) the player's awaitingExecution mark. */
export interface Guilt613 {until:number;awaitingExecution616?:true}
declare module './types.ts' {
 /** Schema 613: Core Pawn_GuiltTracker, declared here so that the shared
  * person type stays untouched by this lot. */
 interface Pawn {guilt613?:Guilt613}
}

/** Pawn.InAggroMentalState: a living pawn in an Aggro category state
 * (berserk, tantrums, murderous and sadistic rage, slaughterer, social fight). */
export function inAggroMentalState613(p:Pick<Pawn,'state'|'mental'|'social'|'health'>):boolean {
 if(p.state==='dead'||p.health?.death)return false;
 const c=p.mental?.crisis;
 return !!c&&(isAggressiveMentalCrisis(c)||c.kind==='slaughterer')||!!p.social?.fight;
}
export function isGuilty613(w:Pick<World,'schemaVersion'|'tick'>,p:Pawn):boolean {
 if(!isGuilt613(w.schemaVersion))return false;
 return (p.guilt613?.until??0)>w.tick||inAggroMentalState613(p);
}
/** Pawn_GuiltTracker.TicksUntilInnocent, in local ticks (0 while only the
 * mental state makes the pawn guilty). */
export const ticksUntilInnocent613=(w:Pick<World,'tick'>,p:Pawn):number=>Math.max(0,(p.guilt613?.until??0)-w.tick);
/** GuiltTrackerTickInterval: the spent record of an innocent pawn goes, and
 * with it the awaitingExecution mark (schema 616). */
export function expireGuilt613(p:Pawn,tick:number):void {
 if(p.guilt613&&p.guilt613.until<=tick&&!inAggroMentalState613(p))delete p.guilt613;
}
/** Pawn_GuiltTracker.Notify_Guilty: guiltyTicksLeft is set, not extended. */
export function notifyGuilty613(w:World,p:Pawn,duration=GUILTY_DURATION_613):void {
 if(!isGuilt613(w.schemaVersion)||p.state==='dead'||p.health?.death)return;
 p.guilt613={until:w.tick+duration};
}
/** PreApplyDamage for a human victim: a colonist (the player's home faction)
 * who is not in an aggressive mental state. Called on every harmful impact,
 * before shields and armour, with the instigator's combat key. */
export function noteHarmGuilt613(w:World,victim:Pawn,instigatorKey:string|undefined):void {
 if(!isGuilt613(w.schemaVersion)||!isColonist(victim)||inAggroMentalState613(victim))return;
 guiltyInstigator(w,instigatorKey);
}
/** The same for a colony animal (its home faction is the player's) that is
 * not a manhunter. */
export function noteAnimalHarmGuilt613(w:World,a:WildAnimal,instigatorKey:string|undefined):void {
 if(!isGuilt613(w.schemaVersion)||!a.domestic||a.manhunter)return;
 guiltyInstigator(w,instigatorKey);
}
/** InstigatorGuilty: a drafted launcher or attacker is not made guilty. */
function guiltyInstigator(w:World,key:string|undefined):void {
 if(!key?.startsWith('pawn:'))return;
 const id=Number(key.slice(5)),instigator=w.pawns.find(p=>p.id===id);
 if(instigator&&!instigator.draft)notifyGuilty613(w,instigator);
}
/** MakeDowned with a GuiltyOnDowned Lord: a raider of an assault (including
 * its staging, kidnapping and flight toils), never a trader's guard. */
export function noteDownedGuilt613(w:World,p:Pawn):void {
 if(!isGuilt613(w.schemaVersion)||!p.raid)return;
 const calendar=w.raids,id=p.raid.group;
 const group=calendar?.active?.id===id?calendar.active:calendar?.extraActive261?.find(g=>g.id===id);
 if(group?.caravan261?.kind==='defend-caravan')return;
 notifyGuilty613(w,p);
}
/** LordToil_PrisonerEscape.LordToilTick: every prisoner of an active prison
 * break, downed ones included, each tick. */
export function noteEscapeGuilt613(w:World):void {
 if(!isGuilt613(w.schemaVersion))return;
 for(const p of w.pawns)if(p.prisoner?.breakout?.active&&p.state!=='dead')notifyGuilty613(w,p);
}

/* ------------------------------------------------------------ inspection */

/** GenDate.ToStringTicksToPeriod, rounded, in French. */
export function guiltPeriodText613(local:number):string {
 const core=Math.max(0,local)*10;
 if(core<2500){const minutes=Math.max(1,Math.round(core/2500*60));return minutes===1?'1 minute':`${minutes} minutes`;}
 if(core<60000){const hours=Math.round(core/2500);return hours===1?'1 heure':`${hours} heures`;}
 const days=Math.round(core/6000)/10;return `${String(days).replace('.',',')} jour${days>=2?'s':''}`;
}
/** MainTabWindow_Inspect and ITab_Pawn_Visitor: « Considéré comme coupable »
 * with the time left (Pawn_GuiltTracker.Tip). */
export function guiltInspectLine613(w:World,p:Pawn):{label:string;value:string;hint:string}|undefined {
 if(!isGuilty613(w,p)||p.state==='dead')return;
 const left=ticksUntilInnocent613(w,p),aggro=inAggroMentalState613(p);
 const value=`${left>0?`encore ${guiltPeriodText613(left)}`:'pendant sa crise'}${p.guilt613?.awaitingExecution616?' · exécution ordonnée':''}`;
 return {label:'Coupable',value,hint:`Considéré comme coupable : ${left>0?guiltPeriodText613(left):'tant que dure la crise'}. Une personne coupable a blessé un membre de la colonie, a attaqué la colonie, s’est évadée ou est en crise agressive${aggro&&left>0?' (et sa crise la rend coupable tant qu’elle dure)':''}. L’exécuter est jugé juste (−2 au lieu de −5), sa mort en prison n’attriste personne, son bannissement non plus, et un colon coupable accepte toujours d’être arrêté.`};
}
/* ---------------------------------------------------------------- saves */

/** Strict save shape: absent below 613; an end in local ticks no later than
 * one day after the owner's clock; the execution mark only from 616. */
export function validGuiltField613(item:Record<string,unknown>,version:number,localNow:number):boolean {
 const d=Object.getOwnPropertyDescriptor(item,'guilt613');
 if(!d)return !('guilt613' in item);
 if(!isGuilt613(version)||!('value' in d)||d.enumerable!==true)return false;
 const g=d.value as Record<string,unknown>;
 if(!g||typeof g!=='object'||Array.isArray(g)||Object.getPrototypeOf(g)!==Object.prototype)return false;
 const keys=Reflect.ownKeys(g),u=Object.getOwnPropertyDescriptor(g,'until'),mark=Object.getOwnPropertyDescriptor(g,'awaitingExecution616');
 if(keys.length!==(mark?2:1)||!u||!('value' in u)||u.enumerable!==true)return false;
 if(mark&&(Number(version)<616||!('value' in mark)||mark.enumerable!==true||mark.value!==true))return false;
 return Number.isSafeInteger(u.value)&&u.value>=0&&u.value<=localNow+GUILTY_DURATION_613;
}
