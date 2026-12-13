/** Schema 583: the KilledMy* social thoughts of RimWorld Core
 * (Thoughts_Memory_Social.xml, Thought_MemorySocial). A person related to
 * someone killed by another human remembers the killer: the relation's own
 * killedThought (PawnRelationDef, the victim's gender choosing the
 * female variant) and, by opinion of the victim, KilledMyFriend or
 * KilledMyRival. Leaf module: data only, imported by social-state. */
import {SCHEMA_592} from './schema-592.ts';
import {TICKS_PER_DAY} from './types.ts';

export const KILLED_MY_SCHEMA_583=583;
export const isKilledMySchema583=(version:unknown):boolean=>Number(version)>=KILLED_MY_SCHEMA_583;

export const KILLED_MY_KINDS_583=['killed-my-friend','killed-my-rival','killed-my-lover','killed-my-fiance','killed-my-spouse',
 'killed-my-father','killed-my-mother','killed-my-son','killed-my-daughter','killed-my-brother','killed-my-sister','killed-my-kin',
 // Schema 592: the Bond relation's killedThought, about the killer of a bonded animal.
 'killed-my-bonded-animal'] as const;
export type KilledMyKind583=typeof KILLED_MY_KINDS_583[number];
const KINDS=new Set<string>(KILLED_MY_KINDS_583);
export const isKilledMyKind583=(kind:unknown):kind is KilledMyKind583=>typeof kind==='string'&&KINDS.has(kind);
/** A KilledMy* kind a save of this schema may hold: KilledMyBondedAnimal
 * exists from schema 592 only. */
export const isKilledMyKindAt592=(kind:unknown,version:unknown):kind is KilledMyKind583=>isKilledMyKind583(kind)&&(kind!=='killed-my-bonded-animal'||Number(version)>=SCHEMA_592);
/** How many KilledMy* kinds a save of this schema may hold. */
export const killedMyKindCount592=(version:unknown):number=>KILLED_MY_KINDS_583.length-(Number(version)>=SCHEMA_592?0:1);

/** durationDays and stages[0].baseOpinionOffset; every KilledMy* def keeps
 * stackLimit 300, stackLimitForSameOtherPawn 10 and the default
 * stackedEffectMultiplier 0.75. */
export const KILLED_MY_RULES_583:Readonly<Record<KilledMyKind583,{days:number;offset:number;label:string}>>=Object.freeze({
 'killed-my-friend':{days:60,offset:-35,label:'A tué un ami'},
 'killed-my-rival':{days:60,offset:35,label:'A tué un rival'},
 'killed-my-lover':{days:120,offset:-50,label:'A tué mon amour'},
 'killed-my-fiance':{days:120,offset:-65,label:'A tué mon fiancé·e'},
 'killed-my-spouse':{days:120,offset:-65,label:'A tué mon conjoint'},
 'killed-my-father':{days:120,offset:-80,label:'A tué mon père'},
 'killed-my-mother':{days:120,offset:-80,label:'A tué ma mère'},
 'killed-my-son':{days:120,offset:-80,label:'A tué mon fils'},
 'killed-my-daughter':{days:120,offset:-80,label:'A tué ma fille'},
 'killed-my-brother':{days:120,offset:-80,label:'A tué mon frère'},
 'killed-my-sister':{days:120,offset:-80,label:'A tué ma sœur'},
 'killed-my-kin':{days:60,offset:-15,label:'A tué un parent'},
 'killed-my-bonded-animal':{days:60,offset:-10,label:'A tué mon compagnon lié'},
});
export const KILLED_MY_PER_OTHER_583=10,KILLED_MY_PER_KIND_583=300,KILLED_MY_STACK_583=.75;
export const killedMyDuration583=(kind:KilledMyKind583):number=>KILLED_MY_RULES_583[kind].days*TICKS_PER_DAY;

/** Pawn_RelationsTracker.GetFriendDiedThoughtPowerFactor and its rival
 * twin: Lerp(0.15, 1, InverseLerp(±20, ±100, opinion)), in float. */
export function killedMyOpinionFactor583(opinion:number):number {
 const f=Math.fround,t=opinion>=0?Math.min(1,Math.max(0,f(f(opinion-20)/80))):Math.min(1,Math.max(0,f(f(opinion+20)/-80)));
 return f(f(.15)+f(f(f(1)-f(.15))*t));
}
/** The stored opinionOffset: the def's base times the factor (friend and
 * rival only), a float. Relation thoughts keep the base exactly. */
export function validKilledMyOffset583(kind:KilledMyKind583,offset:unknown):boolean {
 if(typeof offset!=='number'||!Number.isFinite(offset)||Math.fround(offset)!==offset)return false;
 const base=KILLED_MY_RULES_583[kind].offset;
 if(kind!=='killed-my-friend'&&kind!=='killed-my-rival')return offset===base;
 const low=Math.fround(base*Math.fround(.15));
 return base<0?offset>=base&&offset<=low:offset<=base&&offset>=low;
}
