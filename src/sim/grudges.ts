/** Core 1.6 grudges: the HarmedMe and BotchedMySurgery social memories
 * (rules in grudge-rules.ts). Every human has a mood here, so every human
 * victim or patient can remember. */
import {factionOf,hostileTo,isColonist} from './affiliation.ts';
import {socialAgeCore383,socialStamp383} from './social-memory-core-383.ts';
import {socialSeed,type SocialMemory} from './social-state.ts';
import {GRUDGE_RULES,isGrudgesSchema,type GrudgeKind} from './grudge-rules.ts';
import type {Pawn,World} from './types.ts';

/** Pawn.HomeFaction compared with Pawn.Faction: a colonist belongs to the
 * player's faction, bound or not to its world id; a prisoner keeps its own. */
const homeKey=(p:Pawn):number|string=>isColonist(p)?'colony':p.worldAffiliation259?.factionId??factionOf(p);
const alive=(p:Pawn):boolean=>p.state!=='dead'&&!p.health?.death;

/** MemoryThoughtHandler.TryGainMemory for a Thought_MemorySocial: the new
 * occurrence is added, then the oldest about the same person past the
 * def's stackLimitForSameOtherPawn, then the oldest of the def past its
 * stackLimit, leave. Social memories never merge. */
export function gainGrudge(world:World,pawn:Pawn,otherId:number,kind:GrudgeKind):void {
 const rules=GRUDGE_RULES[kind],state=pawn.social??={rng:socialSeed(world.seed,pawn.id),memories:[]};
 const age=(m:SocialMemory)=>m.core383?socialAgeCore383(m.core383,world.tick):0;
 const oldest=(list:SocialMemory[])=>list.reduce((a,b)=>age(a)>=age(b)?a:b);
 const same=state.memories.filter(m=>m.kind===kind&&m.otherId===otherId);
 if(same.length>=rules.perOther)state.memories.splice(state.memories.indexOf(oldest(same)),1);
 const all=state.memories.filter(m=>m.kind===kind);
 if(all.length>=rules.perKind)state.memories.splice(state.memories.indexOf(oldest(all)),1);
 state.memories.push({otherId,kind,at:world.tick,offset:Math.fround(rules.offset),
  core383:socialStamp383(pawn.nativeHuman?.sourceThingId382??pawn.id,world.tick,0,1,world.phaseCore297??0)});
}

/** Pawn_HealthTracker.PreApplyDamage, for a blow of external violence that
 * no shield absorbed (bullets, arrows, melee blows, explosions; armour may
 * still deflect it): a human struck by a human remembers HarmedMe about the
 * instigator when they are not enemies, or when the instigator belongs to
 * the victim's own faction and is in a mental state (berserk, social
 * fight, murderous rage). Fire, falling roofs and traps have no human
 * instigator. Called after the blow, for a victim it did not kill. */
export function notifyHarmedMe(world:World,victim:Pawn,instigatorKey:string|undefined):void {
 if(!isGrudgesSchema(world.schemaVersion)||!instigatorKey?.startsWith('pawn:')||!alive(victim))return;
 const instigatorId=Number(instigatorKey.slice(5));
 if(instigatorId===victim.id)return;
 const instigator=world.pawns.find(p=>p.id===instigatorId);
 if(!instigator)return;
 if(hostileTo(instigator,victim,world)&&!(homeKey(instigator)===homeKey(victim)&&instigator.mental?.crisis))return;
 gainGrudge(world,victim,instigatorId,'harmed-me');
}

/** SurgeryOutcome_Failure.TryGainBotchedSurgeryThought: a human patient who
 * survives a failed operation remembers its surgeon. */
export function notifyBotchedSurgery(world:World,patient:Pawn,surgeon:Pawn):void {
 if(!isGrudgesSchema(world.schemaVersion)||!alive(patient)||patient===surgeon)return;
 gainGrudge(world,patient,surgeon.id,'botched-my-surgery');
}
