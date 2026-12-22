/** Schema 653: the lines of the Log tab and of the interactions of the Social
 * tab (Core ITab_Pawn_Log_Utility.GenerateLogLinesFor, InteractionCardUtility.
 * DrawInteractionsLog). They are worked out when a tab asks for them: nothing
 * here is saved, published or drawn from the world's random stream. */
import {battleActorFacts653,entryConcerns653Has,isBattleActor653,readBattleLog653,type Battle653,type BattleActor653,type BattleEntry653,type LogKey653} from './battle-log-653.ts';
import {battleName653,battlePhrase653,interactionPhrase653,type InteractionParty653,type PhraseContext653,type PhraseLabels653} from './log-phrases-653.ts';
import type {History407,PlayLog407} from './history-407.ts';
import type {CoreInteraction407} from './history-core-defs-407.ts';
import {campaignAuthority} from './secondary-site-context.ts';
import {projectileProfile} from './ranged-statistics.ts';
import type {World} from './types.ts';
import {VerseRand} from './verse-rand.ts';

/** ITab_Pawn_Log.MaxLogLines; SocialCardUtility draws twelve interactions. */
export const LOG_LINES_653=300,SOCIAL_LINES_653=12;
/** ITab_Pawn_Log_Utility.BattleBottomPadding. */
export const BATTLE_GAP_653=20;
/** BattleLogEntry_RangedFire.DisplayChance, BattleLogEntry_RangedImpact and
 * BattleLogEntry_MeleeCombat.DisplayChanceOnMiss. */
export const COMPACT_FIRE_653=.25,COMPACT_BULLET_MISS_653=.25,COMPACT_MELEE_MISS_653=.5;

export type LogIcon653='blood'|'blood-target'|'downed'|'downed-target'|'skull'|'skull-target';
export type PawnLogLine653=
  |{k:'battle';text:string}
  |{k:'gap';height:number}
  |{k:'entry';/** `b12` a battle entry, `i7` an interaction. */id:string;text:string;/** Core tick of the campaign. */at:number;icon?:LogIcon653;def?:CoreInteraction407;
    /** The other party, that a click shows. */other?:LogKey653};
export interface PawnLogQuery653 {
  key:LogKey653;
  /** « Tout »: also the entries that the compact view leaves out. */
  all:boolean;
  combat:boolean;
  social:boolean;
  max:number;
}
export const validPawnLogQuery653=(q:PawnLogQuery653):boolean=>typeof q.key==='string'&&/^(?:pawn|animal|mech):\d{1,15}$/.test(q.key)&&[q.all,q.combat,q.social].every(v=>typeof v==='boolean')&&Number.isSafeInteger(q.max)&&q.max>=1&&q.max<=LOG_LINES_653;

/** LogEntry.ShowInCompactView: the seed is the number of the entry. */
export function inCompactView653(entry:BattleEntry653):boolean {
  const random=new VerseRand();
  if(entry.k==='fire')return random.chanceSeeded(COMPACT_FIRE_653,entry.i|0);
  if(entry.k==='melee')return entry.y===undefined||random.chanceSeeded(COMPACT_MELEE_MISS_653,entry.i|0);
  if(entry.k!=='hit')return true;
  // A person, or the very thing that was aimed at.
  if(entry.y!=='deflect'&&entry.b!==undefined&&(isBattleActor653(entry.b)||entry.o===undefined))return true;
  const burst=entry.w===undefined?1:projectileProfile(entry.w,'normal')?.burst?.shots??1;
  return random.chanceSeeded(Math.fround(COMPACT_BULLET_MISS_653/burst),entry.i|0);
}
/** LogEntry.IconFromPOV. */
export function battleIcon653(entry:BattleEntry653,pov:LogKey653):LogIcon653|undefined {
  if(entry.k==='harm')return 'blood';
  if(entry.k==='state'){const icon=entry.x==='downed'?'downed':'skull';return pov===entry.b?icon:pov===entry.a?`${icon}-target`:undefined;}
  if(entry.k!=='hit'&&entry.k!=='melee'&&entry.k!=='blast'||!entry.d?.length||entry.y==='deflect')return;
  return pov===entry.b?'blood':pov===entry.a?'blood-target':undefined;
}
/** LogEntry.CanBeClickedFromPOV, ClickedFromPOV: the other one. */
export function battleOther653(entry:BattleEntry653,pov:LogKey653):LogKey653|undefined {
  if(entry.k==='harm')return entry.b;
  if(entry.k!=='state'&&!isBattleActor653(entry.b))return;
  const other=pov===entry.a?entry.b:pov===entry.b?entry.a:undefined;
  return isBattleActor653(other)?other:undefined;
}

interface Someone {key?:LogKey653;name?:string;facts?:string}
/** One party of an interaction. An imported reference that no longer names
 * anyone, or an entry older than schema 653, falls back on the name kept. */
function someone(world:World,log:PlayLog407,side:'initiator'|'recipient'):Someone {
  const number=/^Pawn_(\d+)$/.exec(log[side])?.[1],name=log[`${side}Name`],id=number===undefined?undefined:Number(number);
  const person=id===undefined?world.pawns.find(p=>name!==undefined&&p.name===name):world.pawns.find(p=>p.id===id);
  const animal=person||id===undefined?undefined:world.wildlife?.animals.find(a=>a.id===id);
  const key=person?`pawn:${person.id}`:animal?`animal:${animal.id}`:undefined;
  const live=key===undefined?undefined:battleActorFacts653(world,key),sex=live?.g?'f':'m';
  const facts=log[`${side}653`]??(live?live.s===undefined?sex:`${live.s}:${sex}`:undefined),shown=live?.n??name;
  return {...key===undefined?{}:{key},...shown===undefined?{}:{name:shown},...facts===undefined?{}:{facts}};
}
function interactionConcerns(log:PlayLog407,id:number,name:string|undefined):boolean {
  const own=`Pawn_${id}`;
  if(log.initiator===own||log.recipient===own)return true;
  return name!==undefined&&(log.initiatorName===name&&!log.initiator.startsWith('Pawn_')||log.recipientName===name&&!log.recipient.startsWith('Pawn_'));
}

/** A sentence is worked out once, like LogEntry.cachedString. */
const sentences=new WeakMap<BattleEntry653|PlayLog407,string>();
const sentence=(entry:BattleEntry653|PlayLog407,make:()=>string):string=>{let text=sentences.get(entry);if(text===undefined)sentences.set(entry,text=make());return text;};

/** GenerateLogLinesFor: newest first, battles under their name, interactions
 * at their place in time. `world` is the map on screen. */
export function pawnLog653(world:World,query:PawnLogQuery653,labels:PhraseLabels653):PawnLogLine653[] {
  const root=campaignAuthority(world),lines:PawnLogLine653[]=[],pov=query.key,id=Number(pov.slice(pov.indexOf(':')+1));
  const history:History407|undefined=query.social?root.history407:undefined,start=history?.startAbsCore??0;
  const name=pov.startsWith('pawn:')?world.pawns.find(p=>p.id===id)?.name:undefined;
  // PlayLog.AllEntries: newest first. A machine takes no part in any.
  const social=pov.startsWith('mech:')?[]:(history?.playLog??[]).filter(log=>interactionConcerns(log,id,name)).reverse();
  let next=0,count=0,current:Battle653|undefined;
  const tell=(log:PlayLog407):void=>{
    const initiator=someone(world,log,'initiator'),recipient=someone(world,log,'recipient'),own=(p:Someone)=>p.key===pov;
    const other=own(initiator)?recipient.key:own(recipient)?initiator.key:undefined;
    const party=(p:Someone):InteractionParty653=>({name:p.name,facts:p.facts});
    lines.push({k:'entry',id:`i${log.id}`,text:sentence(log,()=>interactionPhrase653(log,party(initiator),party(recipient))),at:log.date-start,def:log.def,...other===undefined?{}:{other}});
    count++;
  };
  const log=query.combat?readBattleLog653(world):undefined;
  if(log){
    const live=new Map<LogKey653,BattleActor653>();
    const actors=new Map(log.actors.map(a=>[a.k,a]));
    // The people of the map read as they are now; the others as they were.
    const context:PhraseContext653={labels,faction:f=>root.worldFactions?.factions.find(x=>x.id===f)?.name,
      actors:{get:(key:LogKey653)=>{let row=live.get(key);if(!row){row=battleActorFacts653(world,key)??actors.get(key);if(row)live.set(key,row);}return row;}} as ReadonlyMap<LogKey653,BattleActor653>};
    let first=true;
    for(const battle of log.battles)for(let i=battle.e.length-1;i>=0;i--){
      const entry=battle.e[i]!;
      if(!entryConcerns653Has(entry,pov)||!query.all&&!inCompactView653(entry))continue;
      while(next<social.length&&social[next]!.date-start>entry.t){
        if(current&&current!==battle){lines.push({k:'gap',height:BATTLE_GAP_653});current=undefined;}
        tell(social[next++]!);
        if(count>=query.max)return lines;
        first=false;
      }
      if(current!==battle){
        if(!first)lines.push({k:'gap',height:BATTLE_GAP_653});
        lines.push({k:'battle',text:battleName653(battle,context)});
        current=battle;first=false;
      }
      const icon=battleIcon653(entry,pov),other=battleOther653(entry,pov);
      lines.push({k:'entry',id:`b${entry.i}`,text:sentence(entry,()=>battlePhrase653(entry,context)),at:entry.t,...icon?{icon}:{},...other===undefined?{}:{other}});
      if(++count>=query.max)return lines;
    }
  }
  while(next<social.length){
    if(current){lines.push({k:'gap',height:BATTLE_GAP_653});current=undefined;}
    tell(social[next++]!);
    if(count>=query.max)return lines;
  }
  return lines;
}
/** What came last about anyone: a tab left open reads again only when this
 * changes (Core records.LastBattleTick and PlayLog.LastTick). */
export const pawnLogMark653=(world:World):string=>{const root=campaignAuthority(world);return `${root.battleLog653?.next??0}:${root.history407?.playLog.at(-1)?.id??0}`;};
