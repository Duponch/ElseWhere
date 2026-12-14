/** Schema 613: the thoughts that read Core's guilt (guilt-613.ts).
 * - ThoughtUtility.GiveThoughtsForPawnExecuted: a guilty victim gives stage 0
 *   (justified execution, -2, 6 days, stack 5) of KnowGuestExecuted or
 *   KnowColonistExecuted whatever the kind of execution (warden's cut,
 *   euthanasia, deadly organ harvest).
 * - PawnDiedOrDownedThoughtsUtility.TryGiveThoughts: a prisoner of the colony
 *   who dies otherwise than by execution records InnocentPrisonerDied when it
 *   is neither guilty nor in an aggressive mental state; the classic precept
 *   Execution_Classic turns it into KnowPrisonerDiedInnocent (-5, 6 days,
 *   stack 5, nullified by Psychopath and Bloodlust) for the pawns who know of
 *   it: the other pawns of the responsible colonist's faction spawned on its
 *   map (IdeoUtility.Notify_HistoryEvent, PreceptComp_KnowsMemoryThought), or
 *   every free colonist when no colonist is found. FindResponsibleColonist:
 *   the colonist who dealt the blow, else the nearest free colonist standing
 *   on the map, else the nearest one lying there. */
import {isColonist,distanceSquared} from './affiliation.ts';
import {campaignLivingObservers} from './campaign-people.ts';
import {deathThoughtObserver,rememberDeathThought} from './death-thoughts.ts';
import {isGuilt613,isGuilty613} from './guilt-613.ts';
import {carrierOf} from './rescue-state.ts';
import type {DeathThoughtKind} from './death-thoughts-state.ts';
import type {Pawn,World} from './types.ts';

/** The stage GiveThoughtsForPawnExecuted gives: 0 for a guilty victim. Read
 * after the death, as Core does (a dead pawn is in no mental state). */
export function executionThoughtKind613(w:World,victim:Pawn,colonist:boolean,innocent:DeathThoughtKind):DeathThoughtKind {
 if(!isGuilty613(w,victim))return innocent;
 return colonist?'colonist-executed-justified613':'guest-executed-justified613';
}
const spawned=(w:World,p:Pawn)=>!carrierOf(w,p.id)&&p.cryptosleepHeldAt271===undefined&&p.shipCryptosleepHeldAt277===undefined;
const freeColonist=(p:Pawn)=>isColonist(p)&&!p.prisoner&&!p.visitor&&p.state!=='dead'&&!p.health?.death;
const NULLIFIERS=['psychopath','bloodlust'] as const;

/** PawnDiedOrDownedThoughtsUtility.FindResponsibleColonist on this map. */
export function responsibleColonist613(w:World,victim:Pawn,killerKey:string|undefined):Pawn|undefined {
 if(killerKey?.startsWith('pawn:')){const id=Number(killerKey.slice(5)),killer=w.pawns.find(p=>p.id===id);if(killer&&isColonist(killer)&&!killer.prisoner)return killer;}
 if(!spawned(w,victim))return;
 const nearest=(list:Pawn[])=>list.reduce<Pawn|undefined>((best,p)=>!best||distanceSquared(p,victim)<distanceSquared(best,victim)?p:best,undefined);
 const free=w.pawns.filter(p=>p!==victim&&freeColonist(p)&&spawned(w,p));
 return nearest(free.filter(p=>p.state!=='downed'))??nearest(free);
}
/** Called at the death of a person (bereavement.notifyPawnDeath). */
export function notifyPrisonerDied613(w:World,victim:Pawn,killerKey:string|undefined):void {
 if(!isGuilt613(w.schemaVersion)||victim.state!=='dead'||!victim.health?.death||victim.health.death.cause==='execution')return;
 const prisoner=victim.prisoner;
 if(!prisoner||prisoner.releasedAt!==undefined||isGuilty613(w,victim))return;
 const doer=responsibleColonist613(w,victim,killerKey);
 const knows=(p:Pawn)=>p!==victim&&p!==doer&&deathThoughtObserver(p)&&!NULLIFIERS.some(t=>p.traits?.includes(t));
 if(doer&&w.pawns.includes(doer)&&spawned(w,doer)){
  for(const p of w.pawns)if(knows(p)&&spawned(w,p))rememberDeathThought(p,'prisoner-died-innocent613',victim.id,w.tick);
  return;
 }
 // No colonist of this map is responsible: every free colonist knows of it.
 for(const {pawn:p} of campaignLivingObservers(w))if(knows(p))rememberDeathThought(p,'prisoner-died-innocent613',victim.id,w.tick);
}
