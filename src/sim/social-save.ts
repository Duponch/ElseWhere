import {memoryAge271,validSuspendedMemory271} from './suspended-memory-271.ts';
import { CRASHED_TOGETHER_OPINION,DEEP_TALK_DURATION,RECRUITED_ME_DURATION,RECRUITED_ME_OPINION,RESCUED_ME_DURATION,RESCUED_ME_OPINION } from './social-state.ts';
import { TICKS_PER_DAY,type World,type Pawn } from './types.ts';
import {socialAgeCore383,validSocialStamp383,validSourceMemoryOrdinal383} from './social-memory-core-383.ts';
import {KILLED_MY_PER_KIND_583,isKilledMyKind583,isKilledMyKindAt592,killedMyDuration583,killedMyKindCount592,validKilledMyOffset583} from './killed-my-rules-583.ts';
import {RAW_HUMAN_DAYS_634,RAW_HUMAN_OPINION_634} from './tale-opinions-634.ts';
import {GRUDGE_RULES,grudgeDuration,grudgeKindCount,grudgeKindInVersion,isGrudgeKind} from './grudge-rules.ts';
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const integer=(v:unknown,lo:number,hi=Number.MAX_SAFE_INTEGER):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=lo&&v<=hi;
const interactionKind=(v:unknown,version:number)=>v==='chitchat'||v==='deep-talk'||version>=86&&v==='rapport'||version>=125&&(v==='slight'||v==='insult')||version>=134&&v==='kind-words';
const lastKind=(v:unknown,version:number)=>interactionKind(v,version)||version>=195&&(v==='romance-attempt'||v==='breakup')||version>=412&&v==='marriage-proposal';
const memoryKind=(v:unknown,version:number)=>grudgeKindInVersion(v,version)||version>=583&&isKilledMyKindAt592(v,version)||version>=422&&v==='butchered-human-opinion'||version>=634&&v==='ate-raw-human-opinion'||interactionKind(v,version)||version>=125&&(v==='fight-cathartic'||v==='fight-angering')||version>=319&&v==='recruited-me'||version>=343&&v==='crashed-together'||version>=350&&v==='rescued-me';
const validOffset=(kind:unknown,offset:unknown):boolean=>typeof offset==='number'&&Number.isFinite(offset)&&(
  kind==='slight'?offset<0&&offset>=-6.850000001:
  kind==='insult'?offset<0&&offset>=-20.550000001:
  kind==='fight-cathartic'?offset===38:
  kind==='fight-angering'?offset===-22:
  kind==='recruited-me'?offset===RECRUITED_ME_OPINION:
  kind==='crashed-together'?offset===CRASHED_TOGETHER_OPINION:
  kind==='rescued-me'?offset===RESCUED_ME_OPINION:
  offset>0&&offset<=(kind==='chitchat'?Number.MAX_SAFE_INTEGER:kind==='rapport'?2.740000001:20.550000001));
const moodKind383=(v:unknown)=>v==='insult-mood'||v==='kind-words-mood';
const coreOffset383=(kind:unknown,v:unknown):boolean=>isGrudgeKind(kind)?v===GRUDGE_RULES[kind].offset:isKilledMyKind583(kind)?validKilledMyOffset583(kind,v):kind==='butchered-human-opinion'?v===-10:kind==='ate-raw-human-opinion'?v===RAW_HUMAN_OPINION_634:typeof v==='number'&&Number.isFinite(v)&&(moodKind383(kind)?Number.isInteger(v)&&v>=-2147483648&&v<=2147483647:Math.fround(v)===v&&(kind==='slight'||kind==='insult'?v<0:kind==='fight-angering'?v===-22:kind==='fight-cathartic'?v===38:kind==='recruited-me'?v===RECRUITED_ME_OPINION:kind==='crashed-together'?v===CRASHED_TOGETHER_OPINION:kind==='rescued-me'?v===RESCUED_ME_OPINION:v>0));
function validSourceMemoryOrdinals383(p:Pawn,version:number):boolean {
 const seen=new Set<number>();
 for(const list of [p.memories,p.roomMemories,p.coupleMemories285,p.social?.memories])if(Array.isArray(list))for(const m of list){
  if(!object(m)||!validSourceMemoryOrdinal383(m,version))return false;
  if(typeof m.sourceMemoryOrdinal383==='number'){if(seen.has(m.sourceMemoryOrdinal383))return false;seen.add(m.sourceMemoryOrdinal383);}
 }
 return true;
}
export function validateHumanSocial(p:Pawn,version:number,tick:number,ids:ReadonlySet<number>,localPawns:readonly Pawn[],civilTick=tick):string[] {
  const errors:string[]=[];
    if(version>=383&&!validSourceMemoryOrdinals383(p,version))errors.push('Invalid source memory order.');
    const s:unknown=p.social;if(s===undefined)return errors;
    if(version<70||!object(s)||Object.keys(s).some(k=>!['rng','wants','last','memories',...(version>=125?['fight']:[])].includes(k))||!integer(s.rng,1,0xffffffff)||s.wants!==undefined&&s.wants!==true||!Array.isArray(s.memories)||s.memories.length>(version>=583?2720+killedMyKindCount592(version)*KILLED_MY_PER_KIND_583+grudgeKindCount(version)*KILLED_MY_PER_KIND_583+(version>=634?KILLED_MY_PER_KIND_583:0):version>=383?2720:version>=350?2700:version>=134?2400:version>=125?2100:version>=86?900:600)){errors.push('Invalid social state.');return errors;}
    const other=(id:unknown)=>integer(id,1)&&id!==p.id&&ids.has(id);
    const l=s.last;if(l!==undefined&&(!object(l)||Object.keys(l).some(k=>!['otherId','kind','tick','initiated'].includes(k))||!other(l.otherId)||!lastKind(l.kind,version)||!integer(l.tick,0,tick)||typeof l.initiated!=='boolean'))errors.push('Invalid last interaction.');
    const fight=s.fight;
    if(fight!==undefined){
      if(version<125||!object(fight)||Object.keys(fight).some(k=>!['opponentId','startedAt'].includes(k))||!other(fight.opponentId)||!integer(fight.startedAt,0,tick))errors.push('Invalid social fight.');
      else {
        const opponent=localPawns.find(q=>q.id===fight.opponentId),reply=opponent?.social?.fight;
        if(!reply||reply.opponentId!==p.id||reply.startedAt!==fight.startedAt)errors.push('Non-reciprocal social fight.');
      }
    }
    const counts=new Map<string,number>(),killedCounts=new Map<string,number>();let chats=0,deep=0,rapport=0,kindWords=0,slight=0,insult=0,cathartic=0,angering=0,crashed=0,rescued=0,butcher=0,insultMood=0,kindWordsMood=0,rawHuman=0;
    for(const m of s.memories){
      if(!object(m)||Object.keys(m).some(k=>!['otherId','kind','at','offset','suspendedTicks',...(version>=383?['core383','sourceMemoryOrdinal383']:[])].includes(k))||!validSuspendedMemory271(m,version,tick,Number(m.at))||!validSourceMemoryOrdinal383(m,version)||!other(m.otherId)||!integer(m.at,0,civilTick)){errors.push('Invalid social memory.');continue;}
      const mood=moodKind383(m.kind),grudge=isGrudgeKind(m.kind)?m.kind:undefined,killedKind=isKilledMyKind583(m.kind)?m.kind:grudge,killed=killedKind!==undefined,duration=grudge?grudgeDuration(grudge):isKilledMyKind583(m.kind)?killedMyDuration583(m.kind):m.kind==='butchered-human-opinion'?5*TICKS_PER_DAY:m.kind==='ate-raw-human-opinion'?RAW_HUMAN_DAYS_634*TICKS_PER_DAY:m.kind==='chitchat'?TICKS_PER_DAY:m.kind==='recruited-me'?RECRUITED_ME_DURATION:m.kind==='rescued-me'?RESCUED_ME_DURATION:mood?2*TICKS_PER_DAY:DEEP_TALK_DURATION;
      const core=Object.hasOwn(m,'core383');
      // Schema 583: KilledMy* occurrences (and the grudges) exist only as Core-stamped memories.
      if((killed||m.kind==='ate-raw-human-opinion')&&!core){errors.push('Invalid social memory.');continue;}
      if(!memoryKind(m.kind,version)&&!(version>=383&&mood)||(core?!(validSocialStamp383(m.core383,version,civilTick,p.nativeHuman?.sourceThingId382??p.id)&&coreOffset383(m.kind,m.offset)&&(m.kind==='chitchat'?socialAgeCore383(m.core383,tick)<duration*10:socialAgeCore383(m.core383,tick)<=duration*10)):mood||!validOffset(m.kind,m.offset)||memoryAge271(m,m.at,tick)>=duration)){errors.push('Invalid social memory.');continue;}
      const key=`${m.otherId}:${m.kind}`,count=(counts.get(key)??0)+1;counts.set(key,count);
      if(count>(grudge?GRUDGE_RULES[grudge].perOther:m.kind==='chitchat'||m.kind==='recruited-me'||m.kind==='crashed-together'||m.kind==='ate-raw-human-opinion'?1:m.kind==='rescued-me'||m.kind==='butchered-human-opinion'?3:m.kind==='rapport'?50:m.kind==='fight-cathartic'||m.kind==='fight-angering'?5:10))errors.push('Too many social memories for one person.');
      if(m.kind==='chitchat')chats++;else if(m.kind==='rapport')rapport++;else if(m.kind==='kind-words')kindWords++;else if(m.kind==='slight')slight++;else if(m.kind==='insult')insult++;else if(m.kind==='fight-cathartic')cathartic++;else if(m.kind==='fight-angering')angering++;else if(m.kind==='crashed-together')crashed++;else if(m.kind==='rescued-me')rescued++;else if(m.kind==='butchered-human-opinion')butcher++;else if(m.kind==='insult-mood')insultMood++;else if(m.kind==='kind-words-mood')kindWordsMood++;else if(m.kind==='ate-raw-human-opinion')rawHuman++;else if(killedKind)killedCounts.set(killedKind,(killedCounts.get(killedKind)??0)+1);else deep++;
    }
    if([...killedCounts.values()].some(n=>n>KILLED_MY_PER_KIND_583)||chats>300||deep>300||rapport>300||kindWords>300||slight>300||insult>300||cathartic>300||angering>300||crashed>300||rescued>300||butcher>100||rawHuman>KILLED_MY_PER_KIND_583||insultMood>10||kindWordsMood>10)errors.push('Too many social memories of one kind.');

  return errors;
}
export function validateSocial(world:World,version:number,knownIds:ReadonlySet<number>=new Set(world.pawns.map(p=>p.id))):string[] {
  return world.pawns.flatMap(p=>validateHumanSocial(p,version,world.tick,knownIds,world.pawns));
}
