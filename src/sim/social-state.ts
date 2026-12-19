import {factionOf} from './affiliation.ts';
import {isTraitsSchema361} from './traits.ts';
import {pawnById361,traitOpinionCauses361} from './trait-opinions-361.ts';
import {memoryExpiry271,memoryAge271,memoryReadTick271} from './suspended-memory-271.ts';
import { TICKS_PER_DAY,type Pawn,type World } from './types.ts';
import { pawnBody } from './health-rules.ts';
import {APPAREL,HAT_SOCIAL_IMPACT353,type ApparelItem} from './apparel-definitions.ts';
import {wornPiles} from './pile-index.ts';
import { effectiveSkillLevel } from './work-types.ts';
import { relationshipIndex } from './relationship-runtime.ts';
import { RELATIONSHIP_OPINION,type RelationshipViewKind } from './relationship-state.ts';
import { IMPLIED_RELATION_LABELS_580 } from './relationship-labels-580.ts';
import { DERIVED_RELATION_LABELS_617,relationLabel617,relationSexOfPawn } from './relationship-labels-617.ts';
import { expireRomanceMemories,romanceOpinionCauses,type RomanceOpinionKind } from './romance-memories.ts';
import {coupleOpinionOffset285,COUPLE_MEMORY_DURATION_285} from './couple-memories-285.ts';
import {type SocialCoreStamp383,socialStamp383,socialAgeCore383,socialCoreExpiry383,rebaseSocialStamp383} from './social-memory-core-383.ts';
import {KILLED_MY_KINDS_583,KILLED_MY_RULES_583,KILLED_MY_STACK_583,isKilledMyKind583,isKilledMySchema583,killedMyDuration583,type KilledMyKind583} from './killed-my-rules-583.ts';
import {GRUDGE_KINDS,GRUDGE_RULES,grudgeDuration,isGrudgeKind,type GrudgeKind} from './grudge-rules.ts';
import {hasOwnTale634,taleOpinionCauses634,RAW_HUMAN_DAYS_634,RAW_HUMAN_OPINION_634} from './tale-opinions-634.ts';

export type SocialKind='chitchat'|'deep-talk'|'rapport'|'kind-words'|'slight'|'insult'|'fight-cathartic'|'fight-angering'|'recruited-me'|'crashed-together'|'rescued-me'|'butchered-human-opinion'|'ate-raw-human-opinion'|KilledMyKind583|GrudgeKind;
export type SocialInteractionKind=SocialKind|'romance-attempt'|'breakup'|'marriage-proposal';
export type SocialMoodKind383='insult-mood'|'kind-words-mood';
export interface SocialMemory { otherId:number;kind:SocialKind|SocialMoodKind383;at:number;offset:number;suspendedTicks?:number;core383?:SocialCoreStamp383;sourceMemoryOrdinal383?:number }
export interface SocialState {
  rng:number; wants?:true;
  last?:{otherId:number;kind:SocialInteractionKind;tick:number;initiated:boolean};
  /** Reciprocal marker for an actual physical social fight, not an interaction roll. */
  fight?:{opponentId:number;startedAt:number};
  memories:SocialMemory[];
}
export const SOCIAL_LABELS:Readonly<Record<SocialInteractionKind,string>>=Object.freeze({...Object.fromEntries(KILLED_MY_KINDS_583.map(kind=>[kind,KILLED_MY_RULES_583[kind].label])) as Record<KilledMyKind583,string>,...Object.fromEntries(GRUDGE_KINDS.map(kind=>[kind,GRUDGE_RULES[kind].label])) as Record<GrudgeKind,string>,'butchered-human-opinion':'A dépecé une personne','ate-raw-human-opinion':'A mangé de la chair humaine crue','chitchat':'Bavardage','deep-talk':'Discussion approfondie',rapport:'Rapprochement','kind-words':'Mots gentils',slight:'Vexation',insult:'Insulte','fight-cathartic':'Bagarre cathartique','fight-angering':'Bagarre rageante','recruited-me':'M’a recruté','crashed-together':'Naufragés ensemble','rescued-me':'M’a secouru','romance-attempt':'Tentative amoureuse',breakup:'Rupture','marriage-proposal':'Demande en mariage'});
export const DEEP_TALK_DURATION=20*TICKS_PER_DAY;
/** Core ThoughtDef RecruitedMe (schema 319): 120 days. */
export const RECRUITED_ME_DURATION=120*TICKS_PER_DAY;
export const RECRUITED_ME_OPINION=20;
/** Core ThoughtDef CrashedTogether (schema 343): +25, 20 days, one per person. */
export const CRASHED_TOGETHER_OPINION=25;
/** Core ThoughtDef RescuedMe (schema 350): +15, 30 days, three per rescuer, ×0.9. */
export const RESCUED_ME_OPINION=15,RESCUED_ME_DURATION=30*TICKS_PER_DAY;
export const socialMemoryDuration=(kind:SocialKind):number=>isKilledMyKind583(kind)?killedMyDuration583(kind):isGrudgeKind(kind)?grudgeDuration(kind):kind==='butchered-human-opinion'?5*TICKS_PER_DAY:kind==='ate-raw-human-opinion'?RAW_HUMAN_DAYS_634*TICKS_PER_DAY:kind==='recruited-me'?RECRUITED_ME_DURATION:kind==='rescued-me'?RESCUED_ME_DURATION:DEEP_TALK_DURATION;
export const INSULT_MOOD_DURATION=2*TICKS_PER_DAY;
export const isSocialMood383=(kind:SocialMemory['kind']):kind is SocialMoodKind383=>kind==='insult-mood'||kind==='kind-words-mood';
const socialDuration383=(m:SocialMemory):number=>isSocialMood383(m.kind)?INSULT_MOOD_DURATION:socialMemoryDuration(m.kind);
const socialAge=(m:SocialMemory,tick:number):number=>m.core383?socialAgeCore383(m.core383,tick)/10:memoryAge271(m,m.at,tick);
const socialExpiry=(m:SocialMemory):number=>m.core383?socialCoreExpiry383(m.core383,socialDuration383(m)*10):memoryExpiry271(m,m.at+socialDuration383(m));
const f=Math.fround;

/** Independent stream: social rolls never perturb mining, medicine or raids. */
export function socialRandom(state:{rng:number}):number {
  let n=state.rng;n^=n<<13;n^=n>>>17;n^=n<<5;state.rng=n>>>0;return state.rng/4294967296;
}
export function socialSeed(seed:number,id:number):number {return (Math.imul(seed^0x6a09e667,1664525)^Math.imul(id,1013904223))>>>0||1;}
/** Core SocialImpact: base 1 plus the worn gear's equippedStatOffsets, times
 * the Social skill factor and the talking/hearing capacity factors, min 0.2.
 * With no gear offset this is exactly the older formula. */
export function socialImpact(pawn:Pawn,gearOffset=0):number {
  const c=pawnBody(pawn).capacities;
  return Math.max(.2,(1+gearOffset)*(.82+.0275*effectiveSkillLevel(pawn,'social',pawn.skills.social?.level??0))*(.1+.9*Math.min(1,c.talking/.95))*(.7+.3*Math.min(1,c.hearing/.95)));
}
/** Schema 353: the worn cowboy (+0.10) and bowler (+0.15) hats' SocialImpact offsets. */
export function wornSocialImpactOffset353(world:World,pawnId:number):number {
  if(world.schemaVersion<353)return 0;
  let offset=0;
  for(const pile of wornPiles(world,pawnId)){const family=APPAREL[pile.item as ApparelItem]?.family;if(family==='cowboy-hat'||family==='bowler-hat'||world.schemaVersion>=399&&family==='hood')offset+=HAT_SOCIAL_IMPACT353[family];else if(world.schemaVersion>=400&&family==='tribal-headdress')offset+=.15;}
  return offset;
}
/** Stable symmetric affinity; adult ages are not yet modeled (age offset 0).
 * Same asymmetric normal family as Core, independent seed/PRNG, not identical pairs. */
export function socialCompatibility(seed:number,a:number,b:number):number {
  const state={rng:socialSeed(seed,Math.min(a,b))^Math.imul(Math.max(a,b),37)};state.rng=state.rng>>>0||1;
  const n=Math.sqrt(-2*Math.log(Math.max(1/4294967296,socialRandom(state))))*Math.sin(2*Math.PI*socialRandom(state));
  return .3+n*(n>0?1.4:1);
}
export function deepTalkWeight(compatibility:number):number {
  const points=[[-1.5,0],[-.5,.1],[.5,1],[1,1.8],[2,3]] as const;
  if(compatibility<=-1.5)return 0;
  for(let i=1;i<points.length;i++){const [x,y]=points[i]!,[px,py]=points[i-1]!;if(compatibility<=x)return .075*(py+(y-py)*(compatibility-px)/(x-px));}
  return .225;
}
export function memoryOffset(memory:SocialMemory,tick:number):number {
  const stamp=memory.core383;
  if(isSocialMood383(memory.kind))return 0;
  const age=stamp?socialAgeCore383(stamp,tick)/10:memoryAge271(memory,memory.at,tick);
  if(memory.kind==='chitchat')return Math.min(10,Math.max(0,memory.offset-Math.floor(age/TICKS_PER_DAY)));
  const duration=socialMemoryDuration(memory.kind);
  if(stamp){const fraction=f(f(f(age/duration)-1)/f(f(.7)-1));return f(memory.offset*Math.max(0,Math.min(1,fraction)));}
  return memory.offset*Math.max(0,Math.min(1,(duration-age)/(duration*.3)));
}
function roundPositiveOpinion(n:number):number {const lo=Math.floor(n);return n<=0?0:Math.max(1,n-lo===.5?lo+lo%2:Math.round(n));}
function roundOpinion(n:number):number {return n<0?-roundPositiveOpinion(-n):roundPositiveOpinion(n);}
export type OpinionCauseKind=SocialKind|`relation-${RelationshipViewKind}`|`romance-${RomanceOpinionKind}`|'couple-intimacy'|`trait-${string}`|`tale-${string}`;
export interface OpinionCause {kind:OpinionCauseKind;count:number;value:number;nextChange:number;label:string;description:string}
export const OPINION_RELATION_LABELS:Readonly<Record<RelationshipViewKind,string>>={parent:'Parent',child:'Enfant',sibling:'Fratrie',lover:'Partenaire', fiance:'Fiancé·e',spouse:'Conjoint','ex-lover':'Ancien partenaire','ex-spouse':'Ancien conjoint',...IMPLIED_RELATION_LABELS_580,...DERIVED_RELATION_LABELS_617};
export function opinionCauses(pawn:Pawn,otherId:number,tick:number,world?:World):OpinionCause[] {
  tick=memoryReadTick271(pawn,tick);
  const memories=pawn.social?.memories.filter(m=>m.otherId===otherId&&memoryOffset(m,tick)!==0&&!(m.core383&&(m.kind==='chitchat'||m.kind==='deep-talk')&&pawn.traits?.includes('psychopath')))??[];
  const causes:OpinionCause[]=(['chitchat','deep-talk','rapport','kind-words','slight','insult','fight-cathartic','fight-angering','recruited-me','crashed-together','rescued-me'] as const).flatMap(kind=>{
    const group=memories.filter(m=>m.kind===kind).sort((a,b)=>a.core383||b.core383?socialAge(a,tick)-socialAge(b,tick):b.at-a.at);if(!group.length)return [];
    const stacked=kind==='deep-talk'||kind==='kind-words'||kind==='slight'||kind==='insult'||kind==='fight-cathartic'||kind==='fight-angering'||kind==='rescued-me';
    let sum=0;
    if(group.some(m=>m.core383)){let weight=f(1);for(const m of group){sum=f(sum+f(memoryOffset(m,tick)*weight));if(stacked)weight=f(weight*f(.9));}}
    else sum=group.reduce((s,m,i)=>s+memoryOffset(m,tick)*(stacked ? .9**i : 1),0);
    const value=roundOpinion(sum),first=group[0]!;
    const nextChange=kind==='chitchat'?(first.core383?socialCoreExpiry383(first.core383,60000-150):memoryExpiry271(first,first.at+(Math.floor(memoryAge271(first,first.at,tick)/TICKS_PER_DAY)+1)*TICKS_PER_DAY)):Math.min(...group.map(socialExpiry));
    return [{kind,count:group.length,value,nextChange,label:SOCIAL_LABELS[kind],description:kind==='crashed-together'?'Arrivés ensemble dans les capsules de survie ; l’effet s’estompe pendant les derniers 30 % des vingt jours.':kind==='rescued-me'?'M’a porté jusqu’à un lit quand j’étais à terre ; l’effet s’estompe pendant les derniers 30 % des trente jours.':'Souvenir dirigé d’un échange social réel.'}];
  });
  // Schema 583: ButcheredHumanlikeCorpseOpinion (stored since 422) and the
  // KilledMy* thoughts count too, each def stacking by the default 0.75.
  // One pass collects them: opinionOf is read for every pair on the social and mood paths.
  let late583:Map<SocialKind,SocialMemory[]>|undefined;
  // HarmedMe and BotchedMySurgery (grudge-rules) join them, each def with its own stacking.
  if(world&&isKilledMySchema583(world.schemaVersion))for(const m of memories)if(m.core383&&(m.kind==='butchered-human-opinion'||m.kind==='ate-raw-human-opinion'||isKilledMyKind583(m.kind)||isGrudgeKind(m.kind))){
    late583??=new Map();const list=late583.get(m.kind);if(list)list.push(m);else late583.set(m.kind,[m]);
  }
  if(late583)for(const kind of ['butchered-human-opinion','ate-raw-human-opinion',...KILLED_MY_KINDS_583,...GRUDGE_KINDS] as const){
    const group=late583.get(kind);if(!group)continue;
    // ThoughtUtility.ThoughtNullified at read time: Cannibal, Bloodlust and Psychopath nullify the butchery opinion.
    if(kind==='butchered-human-opinion'&&pawn.traits?.some(t=>t==='psychopath'||t==='cannibal'||t==='bloodlust'))continue;
    // AteRawHumanlikeMeat: nullified for a cannibal and by the observer's own butchery or meal tale.
    if(kind==='ate-raw-human-opinion'&&(pawn.traits?.includes('cannibal')||hasOwnTale634(world!,pawn,'ButcheredHumanlikeCorpse')||hasOwnTale634(world!,pawn,'AteRawHumanlikeMeat')))continue;
    group.sort((a,b)=>socialAge(a,tick)-socialAge(b,tick));
    const stack=f(isGrudgeKind(kind)?GRUDGE_RULES[kind].stack:KILLED_MY_STACK_583);
    let sum=f(0),weight=f(1);for(const m of group){sum=f(sum+f(memoryOffset(m,tick)*weight));weight=f(weight*stack);}
    causes.push({kind,count:group.length,value:roundOpinion(sum),nextChange:Math.min(...group.map(socialExpiry)),label:SOCIAL_LABELS[kind],
      description:kind==='ate-raw-human-opinion'?'A mangé de la chair humaine crue ; cinq jours, effet décroissant pendant les derniers 30 %.':kind==='butchered-human-opinion'?'A dépecé un cadavre humain ; cinq jours, effet décroissant pendant les derniers 30 %, cumul dégressif.':isGrudgeKind(kind)?GRUDGE_RULES[kind].description:'Souvenir de la mort d’un proche tué par cette personne ; l’effet s’estompe pendant les derniers 30 % de sa durée, cumul dégressif.'});
  }
  if(world&&world.schemaVersion>=195&&world.relationships?.links.length){
    const kinds=relationshipIndex(world).kinds(pawn.id,otherId);
    // Core lists each relation with the label of the other person's gender (GetGenderSpecificLabel).
    const relative=kinds.length?pawnById361(world,otherId):undefined,sex=relative?relationSexOfPawn(relative,world.seed):undefined;
    for(const kind of kinds)causes.push({kind:`relation-${kind}`,count:1,value:RELATIONSHIP_OPINION[kind],nextChange:Infinity,label:relationLabel617(OPINION_RELATION_LABELS,kind,sex),description:'Lien personnel connu ; son effet n’est pas une conversation expirante.'});
  }
  for(const cause of romanceOpinionCauses(pawn,otherId,tick))causes.push({...cause,kind:`romance-${cause.kind}`,value:roundOpinion(cause.value)});
  // Schema 361: the trait situational opinions, between people who know each other.
  if(world&&isTraitsSchema361(world.schemaVersion)){const other=pawnById361(world,otherId);if(other)causes.push(...traitOpinionCauses361(world,pawn,other,factionOf(pawn)===factionOf(other)||causes.length>0));}
  // Schema 634: the thoughts Core reads from its tales about the other person.
  if(world)for(const cause of taleOpinionCauses634(world,pawn,otherId,tick,causes.length>0))causes.push({...cause,value:roundOpinion(cause.value)});
  if(pawn.coupleMemories285){
    const value=coupleOpinionOffset285(pawn,otherId,tick);
    if(value>0){
      const group=pawn.coupleMemories285.filter(m=>m.otherId===otherId&&memoryExpiry271(m,m.at+COUPLE_MEMORY_DURATION_285)>tick);
      causes.push({kind:'couple-intimacy',count:group.length,value,nextChange:Math.min(...group.map(m=>memoryExpiry271(m,m.at+COUPLE_MEMORY_DURATION_285))),label:'Moment intime partagé',
        description:'Souvenir dirigé du partenaire réel ; opinion décroissante pendant les derniers 30 % des trois jours, cumul dégressif.'});
    }
  }
  return causes;
}
export const opinionOf=(pawn:Pawn,otherId:number,tick:number,world?:World):number=>pawn.state==='dead'?0:Math.max(-100,Math.min(100,opinionCauses(pawn,otherId,tick,world).reduce((s,c)=>s+c.value,0)));

/** InsultedMood is a separate two-day thought in Core, with fixed -5 per
 * occurrence before stacking, independent of the speaker's SocialImpact. */
function socialMoodMemories(pawn:Pawn,tick:number,kind:'insult'|'kind-words'):{otherId:number;count:number;offset:number;expiresAt:number}[] {
  const memories=pawn.social?.memories;if(!memories?.length)return [];
  tick=memoryReadTick271(pawn,tick);
  // Historical opinions carried an implicit mood until its two-day deadline.
  // New Core occurrences have their own independent lifetime and can be
  // forgotten independently (including a source mood whose opinion is gone).
  let coreGroups:Map<number,{count:number;power:number;expiresAt:number}>|undefined,coreCount=0,corePower=f(0);
  const moodKind=kind==='insult'?'insult-mood':'kind-words-mood';
  let active:SocialMemory[]|undefined;
  for(const m of memories){
    if(m.kind===moodKind&&m.core383){
      const expiresAt=socialExpiry(m);if(expiresAt<=tick)continue;
      const power=f(f((kind==='insult'?-5:5)*m.core383.moodPowerFactor)+m.offset);
      if(power!==0){coreCount++;corePower=f(corePower+power);coreGroups??=new Map();const group=coreGroups.get(m.otherId)??{count:0,power:f(0),expiresAt:0};group.count++;group.power=f(group.power+power);group.expiresAt=Math.max(group.expiresAt,expiresAt);coreGroups.set(m.otherId,group);}
    }else if(m.kind===kind&&!m.core383&&memoryExpiry271(m,m.at+INSULT_MOOD_DURATION)>tick)(active??=[]).push(m);
  }
  if(!active&&!coreGroups)return [];
  active??=[];if(active.length>1)active.sort((a,b)=>b.at-a.at||a.otherId-b.otherId);const legacyLimit=Math.max(0,10-coreCount);if(active.length>legacyLimit)active.length=legacyLimit;
  const groups=new Map<number,{otherId:number;count:number;offset:number;expiresAt:number}>();
  for(const [index,m] of active.entries()){
    let group=groups.get(m.otherId);if(!group){group={otherId:m.otherId,count:0,offset:0,expiresAt:memoryExpiry271(m,m.at+INSULT_MOOD_DURATION)};groups.set(m.otherId,group);}
    group.count++;group.offset+=(kind==='insult'?-5:5)*.9**index;group.expiresAt=Math.max(group.expiresAt,memoryExpiry271(m,m.at+INSULT_MOOD_DURATION));
  }
  // Core's literal InsultedMood and KindWordsMood labels group across
  // speakers. Its total is one average times one geometric weight sum,
  // not an independently restarted stack per speaker. Keep the existing
  // per-speaker display rows, partitioning that exact total between them.
  if(coreGroups){
    for(const m of active){const power=kind==='insult'?-5:5;coreCount++;corePower=f(corePower+power);const group=coreGroups.get(m.otherId)??{count:0,power:f(0),expiresAt:0};group.count++;group.power=f(group.power+power);group.expiresAt=Math.max(group.expiresAt,memoryExpiry271(m,m.at+INSULT_MOOD_DURATION));coreGroups.set(m.otherId,group);}
    let sum=f(0),weight=f(1);for(let i=0;i<coreCount;i++){sum=f(sum+weight);weight=f(weight*f(.9));}
    const total=f(f(corePower/coreCount)*sum);groups.clear();let assigned=0,remaining=coreGroups.size;
    for(const [otherId,g] of coreGroups){const offset=--remaining===0?total-assigned:f(f(g.power/coreCount)*sum);assigned+=offset;groups.set(otherId,{otherId,count:g.count,offset,expiresAt:g.expiresAt});}
  }
  return [...groups.values()];
}
export const insultMoodMemories=(pawn:Pawn,tick:number)=>socialMoodMemories(pawn,tick,'insult');
export const kindWordsMoodMemories=(pawn:Pawn,tick:number)=>socialMoodMemories(pawn,tick,'kind-words');

/** Cleanup runs on retained dead actors too. Merging chitchat never refreshes its clock. */
export function expireSocialMemories(pawn:Pawn,tick:number):void {
  if((pawn.cryptosleepHeldAt271!==undefined||pawn.shipCryptosleepHeldAt277!==undefined))return;
  if(pawn.romanceMemories)expireRomanceMemories(pawn,tick);
  const s=pawn.social,list=s?.memories;if(!list?.length)return;
  // No extra pass, callback allocations or changing array identity unless an
  // occurrence actually expires. Each record's age is independently owned.
  let survivors:SocialMemory[]|undefined;
  for(let i=0;i<list.length;i++){
    const m=list[i]!,stamp=m.core383;
    if(m.kind==='chitchat'){
      const age=stamp?socialAgeCore383(stamp,tick)/10:memoryAge271(m,m.at,tick),days=Math.floor(age/TICKS_PER_DAY);
      if(days>0){m.offset=Math.max(0,stamp?f(m.offset-days):m.offset-days);if(stamp){m.core383=rebaseSocialStamp383(stamp,pawn.nativeHuman?.sourceThingId382??pawn.id,tick,(age%TICKS_PER_DAY)*10);m.at=tick-Math.floor(age%TICKS_PER_DAY);delete m.suspendedTicks;}else m.at+=days*TICKS_PER_DAY;}
    }
    const expired=stamp?(m.kind==='chitchat'?m.offset===0:socialExpiry(m)<=tick):memoryOffset(m,tick)===0;
    if(expired){survivors??=list.slice(0,i);}else if(survivors)survivors.push(m);
  }
  if(survivors)s!.memories=survivors;
}
export function addSocialMemory(state:SocialState,otherId:number,kind:SocialKind,tick:number,impact:number,coreOwner?:{pawn:Pawn;world:Pick<World,'schemaVersion'|'phaseCore297'>}):void {
  if(coreOwner&&coreOwner.world.schemaVersion>=383){addCoreSocialMemory383(state,otherId,kind,tick,impact,coreOwner);return;}
  const same=state.memories.filter(m=>m.kind===kind&&m.otherId===otherId);
  if(kind==='chitchat'&&same.length){same[0]!.offset+=.66*impact;return;}
  if(kind!=='chitchat'&&same.length>=(kind==='recruited-me'?1:kind==='rescued-me'||kind==='butchered-human-opinion'?3:kind==='rapport'?50:kind==='fight-cathartic'||kind==='fight-angering'?5:10))state.memories.splice(state.memories.indexOf(same.reduce((a,b)=>a.at<=b.at?a:b)),1);
  const all=state.memories.filter(m=>m.kind===kind);
  if(all.length>=300)state.memories.splice(state.memories.indexOf(all.reduce((a,b)=>a.at<=b.at?a:b)),1);
  state.memories.push({otherId,kind,at:tick,offset:(kind==='chitchat'?.66:kind==='rapport'?2:kind==='kind-words'?15:kind==='slight'?-5:kind==='insult'?-15:kind==='fight-cathartic'?38:kind==='fight-angering'?-22:15)*(kind==='recruited-me'||kind==='rescued-me'?0:impact)+(kind==='recruited-me'?RECRUITED_ME_OPINION:kind==='rescued-me'?RESCUED_ME_OPINION:0)});
}

function addCoreSocialMemory383(state:SocialState,otherId:number,kind:SocialKind,tick:number,impact:number,{pawn,world}:NonNullable<Parameters<typeof addSocialMemory>[5]>):void {
 const id=pawn.nativeHuman?.sourceThingId382??pawn.id,phase=world.phaseCore297??0;
 const stamp=(power:number)=>socialStamp383(id,tick,0,power,phase);
 const base=kind==='butchered-human-opinion'?-10:kind==='ate-raw-human-opinion'?RAW_HUMAN_OPINION_634:kind==='chitchat'?.66:kind==='rapport'?2:kind==='kind-words'?15:kind==='slight'?-5:kind==='insult'?-15:kind==='fight-cathartic'?38:kind==='fight-angering'?-22:kind==='recruited-me'?20:kind==='crashed-together'?25:15;
 const fixed=['butchered-human-opinion','ate-raw-human-opinion','fight-cathartic','fight-angering','recruited-me','crashed-together','rescued-me'].includes(kind),power=f(impact),offset=f(f(base)*(fixed?1:power));
 const same=state.memories.filter(m=>m.kind===kind&&m.otherId===otherId),oldest=(list:SocialMemory[])=>list.reduce((a,b)=>socialAge(a,tick)>=socialAge(b,tick)?a:b);
 const discard=(m:SocialMemory)=>state.memories.splice(state.memories.indexOf(m),1);
 if(kind==='chitchat'&&same.length){same[0]!.offset=f(same[0]!.offset+offset);return;}
 const cap=kind==='recruited-me'||kind==='crashed-together'||kind==='ate-raw-human-opinion'?1:kind==='rescued-me'||kind==='butchered-human-opinion'?3:kind==='rapport'?50:kind==='fight-cathartic'||kind==='fight-angering'?5:10;
 if(same.length>=cap)discard(oldest(same));
 const global=state.memories.filter(m=>m.kind===kind);if(global.length>=(kind==='butchered-human-opinion'?100:300))discard(oldest(global));
 state.memories.push({otherId,kind,at:tick,offset,core383:stamp(fixed?1:power)});
 if(kind==='insult'||kind==='kind-words'){
  const moodKind:SocialMoodKind383=kind==='insult'?'insult-mood':'kind-words-mood',moods=state.memories.filter(m=>m.kind===moodKind);
  // Non-social Thought_Memory groups by the literal label here, so the
  // tenth moral occurrence renews the oldest group entry irrespective of
  // speaker and preserves its actual reference and power.
  if(moods.length>=10){const renew=oldest(moods);renew.at=tick;renew.core383=stamp(renew.core383!.moodPowerFactor);delete renew.suspendedTicks;return;}
  state.memories.push({kind:moodKind,otherId,at:tick,offset:0,core383:stamp(1)});
 }
}

/** Called once when an actual social fight ends, including before its first
 * strike. Each eligible participant draws from their own persisted stream. */
export function addFightAftermath(world:World,a:Pawn,b:Pawn):void {
  for(const [pawn,other] of [[a,b],[b,a]] as const){
    if(pawn.state==='dead'||other.state==='dead')continue;
    const state=pawn.social??={rng:socialSeed(world.seed,pawn.id),memories:[]};
    expireSocialMemories(pawn,world.tick);
    addSocialMemory(state,other.id,socialRandom(state)<.5?'fight-cathartic':'fight-angering',world.tick,1,{pawn,world});
  }
}
