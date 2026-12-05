import type {SnapshotMessage} from './snapshots';
import {captureSectionValues,prepareSectionEdits,residentSectionSourceTrusted,ResidentSectionValues,restorePreparedSectionValue,type SectionEdits,type SectionValues} from './resident-section-journal';
import {capturedResidentJobRows379} from './resident-auxiliary-sections';

type Packet=SnapshotMessage<true>;
type Revision={readonly epoch:number;readonly revision:number;readonly core:number;readonly nextId:number;readonly speed:number;readonly sections?:SectionValues};
export type ResidentGraphicRetention=false|true|'actors';
const anchorJournals=['letters352','history407'] as const;

/** A state phase continues the last committed resident World. Physical actors
 * may already be ahead of that World; the Native Core owner still checks
 * their own frontier before committing the reconstructed publication. */
export interface ResidentSectionPhase {
 readonly epoch:number;
 readonly baseRevision:number;
 readonly revision:number;
 readonly fromCore:number;
 readonly toCore:number;
 readonly allocator?:number;
 readonly sections?:SectionEdits;
 readonly retainGraphics?:true|'actors';
}

const integer=(value:unknown,min:number):value is number=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=min;
function ordinary(value:unknown):value is Record<string,unknown> {
 if(!value||typeof value!=='object'||Object.getPrototypeOf(value)!==Object.prototype)return false;
 return Reflect.ownKeys(value).every(key=>{
  const field=Object.getOwnPropertyDescriptor(value,key);
  return typeof key==='string'&&field?.enumerable===true&&Object.hasOwn(field,'value');
 });
}
function revision(packet:Packet):Revision {
 const core=packet.world.tick*10+(packet.world.phaseCore297??0);
 return {epoch:packet.epoch,revision:packet.revision,core,nextId:packet.world.nextId,speed:packet.speed};
}

function continues(old:Revision|undefined,packet:Packet,next:Revision):old is Revision {
 return !!old&&packet.kind==='delta'&&integer(next.epoch,1)&&integer(next.revision,1)&&integer(next.core,0)
  &&old.epoch===next.epoch&&old.revision===packet.baseRevision&&next.revision===old.revision+1&&next.core>=old.core;
}

export class ResidentSectionPhaseEncoder {
 private previous:Revision|undefined;

 clear():void {this.previous=undefined;}

 prepare(packet:Packet,calm:boolean,transport?:{readonly publication:object;readonly auxiliary:object},retainGraphics:ResidentGraphicRetention=false):{readonly phase:ResidentSectionPhase|undefined;readonly commit:()=>void} {
  const previous=this.previous,next=revision(packet);
  let phase:ResidentSectionPhase|undefined;
  let restored:SectionValues|undefined;
  if(continues(previous,packet,next)&&next.nextId>=previous.nextId&&(retainGraphics==='actors'?runningAfter(previous,next):packet.speed===6)){
   const encoded=transport?.publication as Packet|undefined;
   const encodedWorld=encoded?.world as unknown as Record<string,unknown>|undefined;
   const shared=encoded?anchorJournals.filter(key=>encoded.world[key]===packet.world[key]):[];
   const before=previous.sections;
   // A trusted source compares every section cheaply: a hard publication then
   // carries edits too, instead of the whole unchanged sections (people off
   // the map, factions, policies: most of its bytes on a large colony).
   const every=calm||residentSectionSourceTrusted();
   const sections=encodedWorld&&before&&(every||shared.length)?prepareSectionEdits(transport!,encodedWorld,before,every?undefined:shared):undefined;
   // Keep the new Worker predecessor from the same checked edits whenever
   // the transport carried the exact original section. An auxiliary codec
   // may have replaced a section; its canonical version still needs a copy.
   if(sections&&before&&encodedWorld)for(const key of Object.keys(sections) as (keyof SectionEdits)[]){
    if(encodedWorld[key]!==(packet.world as unknown as Record<string,unknown>)[key])continue;
    const kept=restorePreparedSectionValue(key,sections[key]!,before);
    if(kept)(restored??={})[key]=kept;else if(shared.some(name=>name===key))delete sections[key];
   }
   const carriesSections=sections&&Object.keys(sections).length>0;
   if(calm||carriesSections||retainGraphics==='actors')phase={epoch:next.epoch,baseRevision:previous.revision,revision:next.revision,fromCore:previous.core,toCore:next.core,
    ...next.nextId===previous.nextId?{}:{allocator:next.nextId},...carriesSections?{sections}:{},...retainGraphics?{retainGraphics}:{}};
  }
  if(retainGraphics&&!phase)throw Error('A retained graphic anchor requires a resident phase');
  if(packet.speed===6&&transport){
   const jobs=capturedResidentJobRows379(transport.publication,packet.world.jobs);
   if(jobs)(restored??={}).jobs=jobs;
  }
  const sections=packet.speed===6&&transport?captureSectionValues(packet.world,restored):undefined;
  return {phase,commit:()=>{
   if(this.previous!==previous)throw Error('Lost resident section phase producer predecessor');
   this.previous=sections?{...next,sections}:next;
  }};
 }
}

function runningAfter(before:Revision,next:Revision):boolean {
 return next.speed===before.speed&&(next.speed===1||next.speed===3||next.speed===6)&&next.core>before.core;
}

interface Prepared {
 readonly packet:Packet;
 readonly previous:Revision|undefined;
 readonly restored?:SectionValues;
}

export class ResidentSectionPhaseReader {
 private previous:Revision|undefined;
 private readonly values=new ResidentSectionValues();

 clear():void {this.previous=undefined;}

 prepare(packet:Packet,phase:unknown):Prepared|'stale'|undefined {
  const previous=this.previous;
  const own=(object:object,key:string):unknown=>Object.getOwnPropertyDescriptor(object,key)?.value;
  const epoch=own(packet,'epoch'),index=own(packet,'revision'),raw=own(packet,'world');
  if(!integer(epoch,1)||!integer(index,1)||!ordinary(packet)||!ordinary(raw))return;
  if(previous&&(epoch<previous.epoch||epoch===previous.epoch&&index<=previous.revision))return 'stale';
  const tick=own(raw,'tick'),corePhase=own(raw,'phaseCore297'),nextIdMarker=own(raw,'nextId');
  if(!integer(tick,0)||!integer(corePhase,0)||corePhase>9||nextIdMarker!==0)return;
  const next={epoch,revision:index,core:tick*10+corePhase,nextId:nextIdMarker,speed:packet.speed};
  if(packet.kind!=='delta'||!phase||typeof phase!=='object'||Object.getPrototypeOf(phase)!==Object.prototype||!continues(previous,packet,next))return;
  const fields=Object.getOwnPropertyDescriptors(phase),allocator=fields.allocator,sections=fields.sections,graphics=fields.retainGraphics;
  const expected=['epoch','baseRevision','revision','fromCore','toCore',...allocator?['allocator']:[],...sections?['sections']:[],...graphics?['retainGraphics']:[]];
  if(Reflect.ownKeys(fields).length!==expected.length||expected.some(key=>!fields[key]?.enumerable||!Object.hasOwn(fields[key]!,'value')))return;
  if(fields.epoch!.value!==next.epoch||fields.baseRevision!.value!==previous.revision||fields.revision!.value!==next.revision
   ||fields.fromCore!.value!==previous.core||fields.toCore!.value!==next.core)return;
  if(graphics?.value==='actors'){
   if(!runningAfter(previous,next))return;
  }else if(packet.speed!==6||graphics&&graphics.value!==true)return;
  const nextId=allocator?allocator.value:previous.nextId;
  if(!integer(nextId,previous.nextId)||allocator&&nextId===previous.nextId)return;
  const world={...packet.world,nextId};
  const restored=sections&&previous.sections&&this.values.restore(world as unknown as Record<string,unknown>,sections.value,previous.sections);
  if(sections&&!restored)return;
  const reconstructed={...packet,world} as typeof packet;
  return {packet:reconstructed,previous,restored};
 }

 commit(draft:Prepared,packet:Packet):void {
  if(!this.canCommit(draft))throw Error('Lost resident section phase reader predecessor');
  this.observe(packet,draft.restored);
 }

 canCommit(draft:Prepared):boolean {return draft.previous===this.previous;}

 observe(packet:Packet,restored?:SectionValues):void {
  const next=revision(packet);
  const previous=continues(this.previous,packet,next)?this.previous.sections:undefined;
  this.previous=packet.speed===6?{...next,sections:this.values.capture(packet.world,restored,previous)}:next;
 }
}
