import {QUEST_RECEIPT_LIMIT_408,validQuestReceipt408,type QuestReceipt408} from './quest-receipts-408.ts';
import {campaignAuthority} from './secondary-site-context.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {CORE_RECORD_DEFS_407,isCoreInteraction407,isCoreTale407,isHistorySeriesKind407,type CoreInteraction407,type CoreTale407,type HistorySeriesKind407} from './history-core-defs-407.ts';
import {appearanceOf} from './pawn-appearance.ts';
import {actualAnimalName256} from './starting-pet-state-256.ts';
import type {WildAnimal} from './wildlife-state.ts';
import type {Pawn,World} from './types.ts';

export const HISTORIC_TALE_LIMIT_407=8192;
export const PLAY_LOG_LIMIT_407=150;
export const HISTORY_SAMPLE_LIMIT_407=40_000;

export interface TaleActor407 {
  name?:string;
  reference?:string;
  kind?:string;
  faction?:string;
  gender?:string;
  age?:number;
  chronologicalAge?:number;
}
export interface Tale407 {
  id:number;
  /** Core saves absolute calendar ticks, not the local map clock. */
  date:number;
  def:CoreTale407;
  sourceId?:number;
  label?:string;
  actors:TaleActor407[];
  subject?:{def:string;type?:string};
  thing?:{def:string;reference?:string;title?:string;quality?:string;material?:string};
  uses?:string[];
  artUses408?:number;
}
export interface PlayLog407 {
  id:number;
  date:number;
  def:CoreInteraction407;
  sourceId?:number;
  initiator:string;
  recipient:string;
  initiatorName?:string;
  recipientName?:string;
  /** Core extraSentencePacks: outcomes told after the interaction itself. */
  extras:string[];
  faction?:string;
  /** Schema 653: what the sentence needs of each party, as it was then: `m`
   * or `f` for a person, `<species>:m` or `<species>:f` for an animal. */
  initiator653?:string;
  recipient653?:string;
}
export interface HistorySeries407 {def:HistorySeriesKind407;values:number[];firstCore408?:number}
export interface History407 {
  startAbsCore:number;
  tales:Tale407[];
  playLog:PlayLog407[];
  series:HistorySeries407[];
  /** Raw counters from the imported Core dossier, indexed by native actor id. */
  pawnRecords?:{actorId:number;values:number[]}[];
  quests408?:QuestReceipt408[];
}
export const emptyHistory407=(startAbsCore:number):History407=>({startAbsCore,tales:[],playLog:[],series:[]});

/** Use the campaign even when the event takes place on a different map. */
export function appendResearchTale407(world:World,pawn:Pawn,project:string):void {
  if(world.schemaVersion<407)return;
  const root=campaignAuthority(world),history=root.history407??emptyHistory407(0),last=history.tales.at(-1);
  const date=history.startAbsCore+effectiveCore297(root),id=(last?.id??0)+1;
  if(!Number.isSafeInteger(id)||!Number.isSafeInteger(date)||date<(last?.date??0))return;
  const tale:Tale407={id,date,def:'FinishedResearchProject',actors:[{name:pawn.name,reference:`Pawn_${pawn.id}`,kind:'Human'}],
    subject:{def:project,type:'ResearchProjectDef'}};
  root.history407={...history,tales:[...history.tales.slice(1-HISTORIC_TALE_LIMIT_407),tale]};
}

export function appendMarriageTale412(world:World,a:Pawn,b:Pawn):void {
  const root=campaignAuthority(world),history=root.history407??emptyHistory407(0),last=history.tales.at(-1);
  const date=history.startAbsCore+effectiveCore297(root),id=(last?.id??0)+1;
  if(!Number.isSafeInteger(id)||!Number.isSafeInteger(date)||date<(last?.date??0))return;
  const tale:Tale407={id,date,def:'Marriage',actors:[a,b].map(p=>({name:p.name,reference:`Pawn_${p.id}`,kind:'Human'}))};
  root.history407={...history,tales:[...history.tales.slice(1-HISTORIC_TALE_LIMIT_407),tale]};
}

export function appendLaunchedShipTale565(world:World,actor:TaleActor407):void {
  const root=campaignAuthority(world),history=root.history407??emptyHistory407(0),last=history.tales.at(-1);
  const date=history.startAbsCore+effectiveCore297(root),id=(last?.id??0)+1;
  if(!Number.isSafeInteger(id)||!Number.isSafeInteger(date)||date<(last?.date??0))return;
  const tale:Tale407={id,date,def:'LaunchedShip',actors:[actor]};
  root.history407={...history,tales:[...history.tales.slice(1-HISTORIC_TALE_LIMIT_407),tale]};
}

export function appendTornadoTale421(world:World):void {
  const root=campaignAuthority(world),history=root.history407??emptyHistory407(0),last=history.tales.at(-1);
  const date=history.startAbsCore+effectiveCore297(root),id=(last?.id??0)+1;
  if(!Number.isSafeInteger(id)||!Number.isSafeInteger(date)||date<(last?.date??0))return;
  const tale:Tale407={id,date,def:'TornadoFromItem',actors:[]};
  root.history407={...history,tales:[...history.tales.slice(1-HISTORIC_TALE_LIMIT_407),tale]};
}

/** Schema 580: IncidentWorker.TryExecute records the incident def's tale on
 * a free colonist present on the map (Tale_SinglePawn); none without one. */
export function appendIncidentTale580(world:World,def:CoreTale407,actor:Pawn|undefined):void {
  if(Number(world.schemaVersion)<580||!actor)return;
  const root=campaignAuthority(world),history=root.history407??emptyHistory407(0),last=history.tales.at(-1);
  const date=history.startAbsCore+effectiveCore297(root),id=(last?.id??0)+1;
  if(!Number.isSafeInteger(id)||!Number.isSafeInteger(date)||date<(last?.date??0))return;
  const tale:Tale407={id,date,def,actors:[{name:actor.name,reference:`Pawn_${actor.id}`,kind:'Human'}]};
  root.history407={...history,tales:[...history.tales.slice(1-HISTORIC_TALE_LIMIT_407),tale]};
}

/** `extras`: the extra sentences of the outcome (Core extraSentencePacks). */
export function appendInteraction407(world:World,def:CoreInteraction407,a:Pawn|WildAnimal,b:Pawn|WildAnimal,extras:readonly string[]=[]):void {
  if(world.schemaVersion<407)return;
  const root=campaignAuthority(world),history=root.history407??emptyHistory407(0),last=history.playLog.at(-1);
  const date=history.startAbsCore+effectiveCore297(root),id=(last?.id??0)+1;
  if(!Number.isSafeInteger(id)||!Number.isSafeInteger(date)||date<(last?.date??0))return;
  const facts=Number(world.schemaVersion)>=653;
  const name=(p:Pawn|WildAnimal)=>'species'in p?actualAnimalName256(p):p.name;
  const party=(p:Pawn|WildAnimal)=>'species'in p?`${p.species}:${p.sex==='female'?'f':'m'}`:(p.appearance?.sex??appearanceOf(p,world.seed).sex)==='female'?'f':'m';
  const nameA=name(a),nameB=name(b);
  const entry:PlayLog407={id,date,def,initiator:`Pawn_${a.id}`,recipient:`Pawn_${b.id}`,...nameA?{initiatorName:nameA}:{},
    ...nameB?{recipientName:nameB}:{},extras:facts?[...extras]:[],...facts?{initiator653:party(a),recipient653:party(b)}:{}};
  root.history407={...history,playLog:[...history.playLog.slice(1-PLAY_LOG_LIMIT_407),entry]};
}

const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype;
const integer=(v:unknown,min=0):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min;
const txt=(v:unknown,max=256):v is string=>typeof v==='string'&&v.length>0&&v.length<=max;
const fields=(v:Record<string,unknown>,keys:readonly string[])=>Reflect.ownKeys(v).every(k=>typeof k==='string'&&keys.includes(k)
  &&Object.getOwnPropertyDescriptor(v,k)?.enumerable&&Object.hasOwn(Object.getOwnPropertyDescriptor(v,k)!,'value'));
function dense(v:unknown,max:number):v is unknown[] {
  if(!Array.isArray(v)||v.length>max||Reflect.ownKeys(v).length!==v.length+1)return false;
  for(let i=0;i<v.length;i++){
    const descriptor=Object.getOwnPropertyDescriptor(v,String(i));
    if(!descriptor?.enumerable||!Object.hasOwn(descriptor,'value'))return false;
  }
  return true;
}
const optionalText=(v:Record<string,unknown>,key:string,max=256)=>!Object.hasOwn(v,key)||txt(v[key],max);
function actor(v:unknown):boolean {
  return plain(v)&&fields(v,['name','reference','kind','faction','gender','age','chronologicalAge'])
    &&['name','reference','kind','faction','gender'].every(k=>optionalText(v,k))
    &&['age','chronologicalAge'].every(k=>!Object.hasOwn(v,k)||integer(v[k]));
}
function subject(v:unknown):boolean {
  return plain(v)&&fields(v,['def','type'])&&txt(v.def)&&optionalText(v,'type');
}
function thing(v:unknown):boolean {
  return plain(v)&&fields(v,['def','reference','title','quality','material'])&&txt(v.def)
    &&optionalText(v,'title',1200)&&['reference','quality','material'].every(k=>optionalText(v,k));
}
const identity=(v:Record<string,unknown>)=>integer(v.id,1)&&integer(v.date)
  &&(!Object.hasOwn(v,'sourceId')||integer(v.sourceId));
function validTale(v:unknown,version:number):v is Tale407 {
  return plain(v)&&fields(v,['id','date','def','sourceId','label','actors','subject','thing','uses',...(version>=408?['artUses408']:[])])
    &&(!Object.hasOwn(v,'artUses408')||integer(v.artUses408))&&identity(v)
    &&isCoreTale407(v.def)&&optionalText(v,'label',1200)&&dense(v.actors,2)&&v.actors.every(actor)
    &&(!Object.hasOwn(v,'subject')||subject(v.subject))&&(!Object.hasOwn(v,'thing')||thing(v.thing))
    &&(!Object.hasOwn(v,'uses')||dense(v.uses,256)&&v.uses.every(x=>txt(x)));
}
const PARTY_653=/^(?:[a-zA-Z0-9-]{1,40}:)?[mf]$/;
function validLog(v:unknown,version:number):v is PlayLog407 {
  return plain(v)&&fields(v,['id','date','def','sourceId','initiator','recipient','initiatorName','recipientName','extras','faction',...(version>=653?['initiator653','recipient653']:[])])
    &&['initiator653','recipient653'].every(k=>!Object.hasOwn(v,k)||typeof v[k]==='string'&&PARTY_653.test(v[k] as string))
    &&identity(v)&&isCoreInteraction407(v.def)&&txt(v.initiator)&&txt(v.recipient)
    &&['initiatorName','recipientName','faction'].every(k=>optionalText(v,k))
    &&dense(v.extras,32)&&v.extras.every(x=>txt(x));
}
function validSeries(v:unknown,version:number):v is HistorySeries407 {
  return plain(v)&&fields(v,version>=408?['def','values','firstCore408']:['def','values'])
    &&(!Object.hasOwn(v,'firstCore408')||integer(v.firstCore408))&&isHistorySeriesKind407(v.def)&&dense(v.values,HISTORY_SAMPLE_LIMIT_407)
    &&v.values.length>0&&v.values.every(n=>typeof n==='number'&&Number.isFinite(n)&&Math.fround(n)===n);
}
export function validHistory407(input:object,version:number):boolean {
  const d=Object.getOwnPropertyDescriptor(input,'history407');
  if(!d)return !('history407'in input);
  if(version<407||!d.enumerable||!Object.hasOwn(d,'value'))return false;
  const h=d.value as unknown;
  if(!plain(h)||!fields(h,['startAbsCore','tales','playLog','series','pawnRecords',...(version>=408?['quests408']:[])])||!integer(h.startAbsCore)
    ||!dense(h.tales,HISTORIC_TALE_LIMIT_407)||!dense(h.playLog,PLAY_LOG_LIMIT_407)||!dense(h.series,11))return false;
  const ordered=(values:readonly {id:number;date:number}[])=>values.every((v,i)=>i===0||v.id>values[i-1]!.id&&v.date>=values[i-1]!.date);
  if(Object.hasOwn(h,'quests408')&&(!dense(h.quests408,QUEST_RECEIPT_LIMIT_408)||!h.quests408.every(validQuestReceipt408)
    ||new Set(h.quests408.map(q=>q.id)).size!==h.quests408.length))return false;
  const records=h.pawnRecords;
  if(Object.hasOwn(h,'pawnRecords')&&(!dense(records,4096)||!records.every((r,i)=>plain(r)&&fields(r,['actorId','values'])
    &&integer(r.actorId,1)&&(i===0||r.actorId>(records[i-1] as {actorId:number}).actorId)
    &&dense(r.values,CORE_RECORD_DEFS_407.length)&&r.values.length===CORE_RECORD_DEFS_407.length
    &&r.values.every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&Math.fround(n)===n))))return false;
  return h.tales.every(tale=>validTale(tale,version))&&ordered(h.tales)&&h.playLog.every(entry=>validLog(entry,version))&&ordered(h.playLog)&&h.series.every(series=>validSeries(series,version))
    &&new Set(h.series.map(s=>s.def)).size===h.series.length;
}
