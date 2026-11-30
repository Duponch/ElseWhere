import type {ImportContext} from './convert.ts';
import {savedBytes} from './bytes.ts';
import {child,items,num,text,type XmlNode} from './xml.ts';
import {CORE_RECORD_DEFS_407,isCoreInteraction407,isCoreTale407,isHistorySeriesKind407} from '../../sim/history-core-defs-407.ts';
import {HISTORIC_TALE_LIMIT_407,HISTORY_SAMPLE_LIMIT_407,PLAY_LOG_LIMIT_407,type History407,type HistorySeries407,type PlayLog407,type Tale407,type TaleActor407} from '../../sim/history-407.ts';

const number=(v:number|undefined):v is number=>v!==undefined&&Number.isSafeInteger(v)&&v>=0;
const label=(v:string|undefined,max=256):string|undefined=>{
  const value=v?.trim();return value&&value!=='null'?value.slice(0,max):undefined;
};
const scalar=(n:XmlNode,key:string,max=256)=>label(text(n,key),max);
function savedIdentity(n:XmlNode):TaleActor407 {
  const name=child(n,'name'),short=name&&scalar(name,'nick');
  const full=name&&['first','last'].map(k=>scalar(name,k)).filter(Boolean).join(' ');
  const display=short||full||(name&&scalar(name,'name'));
  const result:TaleActor407={};
  if(display)result.name=display.slice(0,256);
  for(const [key,src] of [['reference','pawn'],['kind','kind'],['faction','faction'],['gender','gender']] as const){
    const value=scalar(n,src);if(value)result[key]=value;
  }
  for(const key of ['age','chronologicalAge'] as const){const age=num(n,key);if(number(age))result[key]=age;}
  return result;
}
function tale(n:XmlNode,version:number):Omit<Tale407,'id'>|undefined {
  const def=text(n,'def'),date=num(n,'date');if(!isCoreTale407(def)||!number(date))return undefined;
  const source=num(n,'id')??(version>=408?0:undefined),artUses=num(n,'uses'),headline=scalar(n,'customLabel',1200);
  const actors=['pawnData','firstPawnData','secondPawnData'].flatMap(k=>{const p=child(n,k);return p?[savedIdentity(p)]:[];}).slice(0,2);
  const subjectNode=child(n,'defData'),d=subjectNode&&scalar(subjectNode,'defName'),type=subjectNode&&scalar(subjectNode,'defType');
  const thingNode=child(n,'thingData'),thingDef=thingNode&&scalar(thingNode,'thingDef');
  const uses=items(n,'uses').map(row=>label(row.text)).filter((v):v is string=>!!v).slice(0,256);
  const result:Omit<Tale407,'id'>={def,date,actors,...number(source)?{sourceId:source}:{},...headline?{label:headline}:{},
    ...d?{subject:{def:d,...type?{type}:{}}}:{},...uses.length?{uses}:{},...version>=408&&number(artUses)&&artUses>0?{artUses408:artUses}:{}};
  if(thingNode&&thingDef){
    result.thing={def:thingDef};
    for(const [key,source] of [['reference','thingID'],['title','title'],['quality','quality'],['material','stuff']] as const){
      const value=scalar(thingNode,source,key==='title'?1200:256);if(value)result.thing[key]=value;
    }
  }
  return result;
}
function recorder(n:XmlNode):HistorySeries407|undefined {
  const def=text(n,'def');if(!isHistorySeriesKind407(def))return undefined;
  const compressed=child(n,'recordsDeflate'),plain=child(n,'records'),payload=compressed??plain;
  if(!payload||!payload.text.trim())return undefined;
  try{
    const bytes=savedBytes(payload.text,!!compressed);
    if(!bytes.length||bytes.length%4||bytes.length/4>HISTORY_SAMPLE_LIMIT_407)return undefined;
    const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    const values=Array.from({length:bytes.length/4},(_,i)=>view.getFloat32(i*4,true));
    return values.every(Number.isFinite)?{def,values}:undefined;
  }catch{return undefined;}
}

export function importCoreHistory407(ctx:ImportContext):void {
  const {save,w,notes}=ctx;if(w.schemaVersion<407)return;
  const history:History407={startAbsCore:Math.max(0,save.gameStartAbsTick),tales:[],playLog:[],series:[]};
  const names=new Map(w.pawns.map(p=>[p.id,p.name]));
  for(const own of w.worldPawns?.owners??[])if(own.kind==='human')names.set(own.actor.id,own.actor.name);
  const nameFor=(ref:string)=>{const id=ctx.thingIds.get(ref.replace(/^Thing_/,''));return id===undefined?undefined:names.get(id);};
  const gather=<T extends {date:number}>(rows:XmlNode[],read:(n:XmlNode)=>T|undefined,limit:number,kind:string):Array<T&{id:number}>=>{
    const accepted:T[]=[];
    for(const row of rows){
      notes.countBefore('history');const value=read(row);
      if(value&&accepted.length<limit){accepted.push(value);notes.countAfter('history');}
      else notes.def('history',kind,'dropped',undefined,'Type Core, identifiant, date ou capacité de l’archive indisponible.');
    }
    return accepted.sort((a,b)=>a.date-b.date).map((v,i)=>({...v,id:i+1}));
  };
  history.tales=gather(items(save.game,'taleManager/tales'),row=>tale(row,w.schemaVersion),HISTORIC_TALE_LIMIT_407,'Récit');
  for(const t of history.tales)notes.def('history',`Récit : ${t.def}`,'adapted','récit typé','Participants, événement et date disponibles conservés. Le moteur de grammaire de récit reste distinct.');
  const interaction=(n:XmlNode):Omit<PlayLog407,'id'>|undefined=>{
    const def=text(n,'intDef'),date=num(n,'ticksAbs'),source=num(n,'logID'),initiator=scalar(n,'initiator'),recipient=scalar(n,'recipient');
    if(n.attrs?.Class!=='PlayLogEntry_Interaction'||!isCoreInteraction407(def)||!number(date)||!initiator||!recipient)return undefined;
    const initiatorName=nameFor(initiator),recipientName=nameFor(recipient),faction=scalar(n,'initiatorFaction');
    const extras=items(n,'extras').map(x=>label(x.text)).filter((v):v is string=>!!v).slice(0,32);
    return {def,date,initiator,recipient,extras,...number(source)?{sourceId:source}:{},
      ...initiatorName?{initiatorName}:{},...recipientName?{recipientName}:{},...faction?{faction}:{}};
  };
  history.playLog=gather(items(save.game,'playLog/entries'),interaction,PLAY_LOG_LIMIT_407,'Interaction du journal');
  for(const e of history.playLog)notes.def('history',`Interaction : ${e.def}`,'adapted','interaction datée','Historique et références d’acteurs conservés, avec un résumé Elsewhere.');
  for(const group of items(save.game,'history/autoRecorderGroups'))for(const row of items(group,'recorders')){
    const result=recorder(row);notes.countBefore('history');
    if(!result||history.series.some(s=>s.def===result.def)){
      notes.def('history','Série du tableau de bord','dropped',undefined,'Échantillons non lisibles ou série inconnue.');continue;
    }
    history.series.push(result);notes.countAfter('history');
    notes.def('history',`Courbe : ${result.def}`,'exact','série flottante et fréquence Core');
  }
  // Core stores DefMap<RecordDef,float> as positional values. Restrict that
  // layout to files using only the base-game package.
  if(save.meta.modIds.length===1&&save.meta.modIds[0]?.toLowerCase()==='ludeon.rimworld'){
    const rows=new Map<number,number[]>(),reference=(node:XmlNode)=>text(node,'id');
    const add=(node:XmlNode,id:string|undefined)=>{
      if(!id)return;
      const actorId=ctx.thingIds.get(id),vals=items(node,'records/records/vals');
      if(!vals.length||actorId===undefined||rows.has(actorId))return;
      notes.countBefore('history');
      const values=vals.map(v=>Math.fround(Number(v.text.trim())));
      if(values.length!==CORE_RECORD_DEFS_407.length||rows.size>=4096||!values.every(v=>v>=0&&Number.isFinite(v))){
        notes.def('history','Compteurs personnels','dropped',undefined,'Disposition Core ou valeurs non reconnues.');return;
      }
      rows.set(actorId,values);
      notes.countAfter('history');
      notes.def('history','Compteurs personnels','exact','compteurs Core par acteur');
    };
    for(const thing of ctx.map.things)if(thing.cls==='Pawn')add(thing.node,thing.id);
    for(const key of ['pawnsAlive','pawnsMothballed','pawnsDead']){
      for(const node of items(save.game,'world/worldPawns/'+key))add(node,reference(node));
    }
    if(rows.size)history.pawnRecords=[...rows].sort(([a],[b])=>a-b).map(([actorId,values])=>({actorId,values}));
  }
  if(history.tales.length||history.playLog.length||history.series.length||history.pawnRecords)w.history407=history;
}
