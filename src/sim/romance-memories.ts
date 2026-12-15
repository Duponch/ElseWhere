import {memoryExpiry271,validSuspendedMemory271,memoryReadTick271} from './suspended-memory-271.ts';
import { captureRelationshipPeople } from './relationship-namespace.ts';
import { TICKS_PER_DAY,type Pawn,type World } from './types.ts';
import type { RelationshipPeople } from './relationship-state.ts';
import type { MoodThought } from './mood.ts';

export type RomanceMemoryKind='rebuffed-opinion'|'rebuffed-mood'|'failed-opinion'|'failed-low-opinion-mood'|'breakup-opinion'|'breakup-mood'|'newlywed'|'wedding-guest'|RomanceMemoryKind620|RomanceMemoryKind625;
/** Schema 620: the divorce, honeymoon and refused marriage proposal memories. */
export type RomanceMemoryKind620='honeymoon-opinion'|'divorced-opinion'|'divorced-mood'|'rejected-proposal-opinion'|'rejected-proposal-mood'|'refused-proposal-opinion';
export const ROMANCE_KINDS_620:readonly RomanceMemoryKind620[]=['honeymoon-opinion','divorced-opinion','divorced-mood','rejected-proposal-opinion','rejected-proposal-mood','refused-proposal-opinion'];
/** Schema 625: CheatedOnMe and its CheatedOnMeMood, given to the lover or fiance left for another. */
export type RomanceMemoryKind625='cheated-opinion'|'cheated-mood'|'rescued-relative-mood'|'failed-rescue-relative-mood';
export const ROMANCE_KINDS_625:readonly RomanceMemoryKind625[]=['cheated-opinion','cheated-mood','rescued-relative-mood','failed-rescue-relative-mood'];
export interface RomanceMemory {otherId:number;kind:RomanceMemoryKind;at:number;suspendedTicks?:number}
export type RomanceOpinionKind='rebuffed-opinion'|'failed-opinion'|'breakup-opinion'|'honeymoon-opinion'|'divorced-opinion'|'rejected-proposal-opinion'|'refused-proposal-opinion'|'cheated-opinion';
export const ROMANCE_MEMORY_DEFINITIONS=Object.freeze({
  'rebuffed-opinion':{days:10,offset:-10,limit:300,perOther:5,multiplier:.9,label:'Tentative repoussée'},
  'failed-opinion':{days:10,offset:-15,limit:300,perOther:5,multiplier:.9,label:'Avance non souhaitée'},
  'breakup-opinion':{days:60,offset:-50,limit:300,perOther:1,multiplier:.75,label:'M’a quitté'},
  'rebuffed-mood':{days:3,offset:-5,limit:5,perOther:5,multiplier:.9,label:'Tentative repoussée par'},
  'failed-low-opinion-mood':{days:3,offset:-3,limit:5,perOther:5,multiplier:.9,label:'Avance non souhaitée de'},
  newlywed:{days:30,offset:40,limit:1,perOther:1,multiplier:1,label:'Mariage avec'},
  'wedding-guest':{days:10,offset:20,limit:10,perOther:10,multiplier:.75,label:'A assisté au mariage de'},
  'breakup-mood':{days:25,offset:-15,limit:2,perOther:2,multiplier:.75,label:'Quitté par'},
  // Schema 620 (thoughts-audit-620): HoneymoonPhase (+40 opinion, 30 days), DivorcedMe
  // (-70, 180 days) and DivorcedMeMood (-20, 30 days, stack 2), RejectedMyProposal
  // (-30, 60 days) with RejectedMyProposalMood (-18, 25 days, stack 5, x0.5) for
  // the one refused, IRejectedTheirProposal (-15, 60 days, x0.9) for the one who refused.
  'honeymoon-opinion':{days:30,offset:40,limit:300,perOther:1,multiplier:1,label:'Lune de miel'},
  'divorced-opinion':{days:180,offset:-70,limit:300,perOther:1,multiplier:1,label:'A divorcé de moi'},
  'divorced-mood':{days:30,offset:-20,limit:2,perOther:2,multiplier:.75,label:'Divorce voulu par'},
  'rejected-proposal-opinion':{days:60,offset:-30,limit:300,perOther:1,multiplier:.5,label:'A refusé ma demande'},
  'rejected-proposal-mood':{days:25,offset:-18,limit:5,perOther:5,multiplier:.5,label:'Demande refusée par'},
  'refused-proposal-opinion':{days:60,offset:-15,limit:300,perOther:1,multiplier:.9,label:'J’ai refusé sa demande'},
  // Schema 625: CheatedOnMe (-70, 120 days, one per other person) and its
  // CheatedOnMeMood (-20, 25 days, stack 2), made by TryAddCheaterThought.
  'cheated-opinion':{days:120,offset:-70,limit:300,perOther:1,multiplier:.9,label:'M’a trompé'},
  'cheated-mood':{days:25,offset:-20,limit:2,perOther:2,multiplier:.9,label:'Trompé par'},
  // RescuedRelative (+18) and FailedToRescueRelative (-18): 30 days, stack 5, about the refugee of a rescue quest.
  'rescued-relative-mood':{days:30,offset:18,limit:5,perOther:5,multiplier:.9,label:'A secouru'},
  'failed-rescue-relative-mood':{days:30,offset:-18,limit:5,perOther:5,multiplier:.9,label:'N’a pas pu secourir'},
} as const);
export const ROMANCE_MEMORY_LIMIT=923+4*300+2+5+300+2+5+5;
const opinionKinds:readonly RomanceOpinionKind[]=['rebuffed-opinion','failed-opinion','breakup-opinion','honeymoon-opinion','divorced-opinion','rejected-proposal-opinion','refused-proposal-opinion','cheated-opinion'];
const moodKinds:readonly RomanceMemoryKind[]=['rebuffed-mood','failed-low-opinion-mood','breakup-mood','newlywed','wedding-guest','divorced-mood','rejected-proposal-mood','cheated-mood','rescued-relative-mood','failed-rescue-relative-mood'];
export const romanceMemoryDuration=(kind:RomanceMemoryKind):number=>ROMANCE_MEMORY_DEFINITIONS[kind].days*TICKS_PER_DAY;
const oldest=(a:RomanceMemory,b:RomanceMemory)=>a.at<b.at||a.at===b.at&&a.otherId<b.otherId?a:b;

export function expireRomanceMemories(pawn:Pawn,tick:number):void {
  if((pawn.cryptosleepHeldAt271!==undefined||pawn.shipCryptosleepHeldAt277!==undefined))return;
  if(!pawn.romanceMemories?.some(memory=>memoryExpiry271(memory,memory.at+romanceMemoryDuration(memory.kind))<=tick))return;
  pawn.romanceMemories=pawn.romanceMemories.filter(memory=>memoryExpiry271(memory,memory.at+romanceMemoryDuration(memory.kind))>tick);
  if(!pawn.romanceMemories.length)delete pawn.romanceMemories;
}
export function addRomanceMemory(pawn:Pawn,otherId:number,kind:RomanceMemoryKind,tick:number):void {
  expireRomanceMemories(pawn,tick);
  const memories=(pawn.romanceMemories ??= []),definition=ROMANCE_MEMORY_DEFINITIONS[kind];
  const removeOldest=(group:RomanceMemory[],limit:number)=>{if(group.length>=limit){const index=memories.indexOf(group.reduce(oldest));if(index>=0)memories.splice(index,1);}};
  removeOldest(memories.filter(m=>m.kind===kind&&m.otherId===otherId),definition.perOther);
  removeOldest(memories.filter(m=>m.kind===kind),definition.limit);
  memories.push({otherId,kind,at:tick});
}
/** Success removes these exact Core definitions for this pair. Attached mood
 * memories have independent clocks and are not removed with an opinion. */
export function removeSuccessfulRomanceMemories(pawn:Pawn,otherId:number):void {
  if(!pawn.romanceMemories)return;
  pawn.romanceMemories=pawn.romanceMemories.filter(m=>m.otherId!==otherId||!['breakup-opinion','failed-opinion','failed-low-opinion-mood'].includes(m.kind));
  if(!pawn.romanceMemories.length)delete pawn.romanceMemories;
}
export interface RomanceOpinionCause {kind:RomanceOpinionKind;count:number;value:number;nextChange:number;label:string;description:string}
export function romanceOpinionCauses(pawn:Pawn,otherId:number,tick:number):RomanceOpinionCause[] {
  tick=memoryReadTick271(pawn,tick);
  return opinionKinds.flatMap(kind=>{
    const definition=ROMANCE_MEMORY_DEFINITIONS[kind],duration=romanceMemoryDuration(kind);
    const memories=(pawn.romanceMemories??[]).filter(m=>m.kind===kind&&m.otherId===otherId&&memoryExpiry271(m,m.at+duration)>tick).sort((a,b)=>b.at-a.at);
    if(!memories.length)return [];
    const value=memories.reduce((sum,m,index)=>sum+definition.offset*Math.min(1,(memoryExpiry271(m,m.at+duration)-tick)/(duration*.3))*definition.multiplier**index,0);
    return [{kind,count:memories.length,value,nextChange:Math.min(...memories.map(m=>memoryExpiry271(m,m.at+duration))),label:definition.label,
      description:'Souvenir dirigé d’un échange amoureux réel ; son opinion décroît pendant les derniers 30 % de sa durée.'}];
  });
}
export function romanceMoodThoughts(world:World,pawn:Pawn):MoodThought[] {return romanceMoodThoughtsAt(pawn,world.tick,captureRelationshipPeople(world));}
export function romanceMoodThoughtsAt(pawn:Pawn,tick:number,people:Pick<ReadonlyMap<number,{readonly name:string}>,'get'>):MoodThought[] {
  tick=memoryReadTick271(pawn,tick);
  if(!pawn.romanceMemories)return [];
  const groups=new Map<string,RomanceMemory[]>();
  for(const m of pawn.romanceMemories){
    if(!moodKinds.includes(m.kind)||memoryExpiry271(m,m.at+romanceMemoryDuration(m.kind))<=tick)continue;
    const label=`${ROMANCE_MEMORY_DEFINITIONS[m.kind].label} ${people.get(m.otherId)?.name??'cette personne'}`,key=`${m.kind}:${label}`;
    const group=groups.get(key)??[];group.push(m);groups.set(key,group);
  }
  return [...groups.values()].map<MoodThought>(group=>{
    group.sort((a,b)=>b.at-a.at||a.otherId-b.otherId);
    const memory=group[0]!,definition=ROMANCE_MEMORY_DEFINITIONS[memory.kind],name=people.get(memory.otherId)?.name??'cette personne';
    return {id:`romance-${memory.kind}-${memory.otherId}`,label:`${definition.label} ${name}${group.length>1?` ×${group.length}`:''}`,
      offset:group.reduce((sum,_m,index)=>sum+definition.offset*definition.multiplier**index,0),kind:'memory',
      expiresAt:Math.min(...group.map(m=>memoryExpiry271(m,m.at+romanceMemoryDuration(m.kind)))),description:'Souvenir amoureux réel ; humeur distincte de l’opinion envers cette personne.'};
  });
}
const object=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
const integer=(value:unknown,lo:number,hi=Number.MAX_SAFE_INTEGER):value is number=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=lo&&value<=hi;
export function validRomanceMemoryShape(value:unknown,version:number,tick:number,civilTick=tick):value is RomanceMemory[]|undefined {
  if(value===undefined)return true;
  if(version<195||!Array.isArray(value)||!value.length||value.length>ROMANCE_MEMORY_LIMIT)return false;
  const totals=new Map<string,number>(),pairs=new Map<string,number>();
  for(const m of value){
    if(!object(m)||Object.keys(m).length!==(Object.hasOwn(m,'suspendedTicks')?4:3)||Object.keys(m).some(k=>!['otherId','kind','at','suspendedTicks'].includes(k))||!validSuspendedMemory271(m,version,tick,Number(m.at))||!integer(m.otherId,1)
      ||typeof m.kind!=='string'||!Object.hasOwn(ROMANCE_MEMORY_DEFINITIONS,m.kind)||version<412&&(m.kind==='newlywed'||m.kind==='wedding-guest')||version<620&&ROMANCE_KINDS_620.includes(m.kind as RomanceMemoryKind620)||version<625&&ROMANCE_KINDS_625.includes(m.kind as RomanceMemoryKind625)||!integer(m.at,0,civilTick))return false;
    const kind=m.kind as RomanceMemoryKind,definition=ROMANCE_MEMORY_DEFINITIONS[kind];
    if(memoryExpiry271(m,m.at+romanceMemoryDuration(kind))<=Math.max(tick,m.at))return false;
    const count=(totals.get(kind)??0)+1,key=`${kind}:${m.otherId}`,pairCount=(pairs.get(key)??0)+1;
    totals.set(kind,count);pairs.set(key,pairCount);if(count>definition.limit||pairCount>definition.perOther)return false;
  }
  return true;
}
export function validRomanceMemories(value:unknown,pawnId:number,version:number,world:World,people?:RelationshipPeople,activeTick=world.tick,civilTick=activeTick):boolean {
  if(!validRomanceMemoryShape(value,version,activeTick,civilTick))return false;
  if(value===undefined)return true;
  const known=people??captureRelationshipPeople(world);
  return known.has(pawnId)&&value.every(memory=>memory.otherId!==pawnId&&known.has(memory.otherId));
}
