/** Independent canonical Full expansion. Deliberately imports no product
 * decoder, private source lease or prepared/adopted object. The replay hashes
 * the complete original graph after removing the wire-only section. */
export function createFullRetainedCanonicalExpander379(){
 let epoch=-1,revision=-1,tick=-1,jobs:any[]|undefined,thermal:any|undefined;
 const clear=()=>{epoch=revision=tick=-1;jobs=thermal=undefined;};
 const own=Object.hasOwn;
 const need=(v:unknown,reason:string)=>{if(!v)throw Error('Retained Full canonical expansion: '+reason);};
 return (message:any):any=>{
  if(message?.type!=='resident-publication')return message;
  const packet=message.publication;
  if(packet?.type==='campaign-only'){clear();return message;}
  if(packet?.type!=='snapshot')return message;
  const section=message.auxiliary?.retained379;if(!section){clear();return message;}
  const checkpoint=packet.kind==='checkpoint',world={...packet.world};
  need(section.epoch===packet.epoch&&section.revision===packet.revision&&section.tick===world.tick&&section.checkpoint===checkpoint,'header');
  if(checkpoint)clear();else need(packet.epoch===epoch&&packet.baseRevision===revision&&section.baseRevision===revision&&packet.revision===revision+1&&world.tick>=tick,'missing predecessor');
  const j=section.jobs;
  if(j.mode==='literal'){need(world.jobs!==0,'literal jobs marker');jobs=undefined;}
  else{
   need(j.mode==='rows'&&world.jobs===0&&j.reset===!jobs,'jobs marker/reset');
   const byId=new Map<number,any>((jobs??[]).map(row=>[row.id,row])),touched=new Set<number>();
   for(const id of j.removed){need(!touched.has(id)&&byId.delete(id),'jobs removal');touched.add(id);}
   for(const row of j.upserted){need(!touched.has(row.id),'jobs duplicate upsert');touched.add(row.id);byId.set(row.id,row);}
   const rows: any[]=own(j,'order')?j.order.map((id:number)=>byId.get(id)):[...byId.values()];
   need(rows.length===byId.size&&rows.length===j.count&&rows.every(Boolean)&&new Set(rows.map(r=>r.id)).size===rows.length,'jobs order/count');
   jobs=structuredClone(rows);world.jobs=rows;
  }
  const t=section.thermal;
  if(t.mode==='literal'){need(world.thermal!==0,'literal thermal marker');thermal=undefined;}
  else{
   need(t.mode==='regions'&&own(world,'thermal')&&world.thermal===0,'thermal marker');
   let value:any;
   if(t.reset){need(t.value?.regions?.length===t.count,'thermal reset');value=t.value;}
   else{
    need(thermal?.regions?.length===t.count&&t.temperatures instanceof Float64Array&&t.temperatures.length%2===0,'thermal predecessor/column');
    const regions=thermal.regions.slice();let last=-1;
    for(let i=0;i<t.temperatures.length;i+=2){const index=t.temperatures[i],temperature=t.temperatures[i+1];need(Number.isSafeInteger(index)&&index>last&&index<regions.length&&Number.isFinite(temperature),'thermal slot');last=index;regions[index]={...regions[index],temperature};}
    value={...thermal,regions};
   }
   thermal=structuredClone(value);world.thermal=value;
  }
  epoch=packet.epoch;revision=packet.revision;tick=world.tick;
  const {retained379:_retained,...auxiliary}=message.auxiliary;
  return {...message,publication:{...packet,world},auxiliary};
 };
}

/** Restore the literal filth graph before hashing either wire representation.
 * This oracle keeps its own predecessor and uses none of the MAIN readers. */
export function createFilthCanonicalExpander(){
 let previous:undefined|{epoch:number;revision:number;items:any[]|undefined};
 return (message:any):any=>{
  if(message?.type!=='resident-publication')return message;
  const packet=message.publication,meta=message.auxiliary?.filth;
  if(packet?.type!=='snapshot'||!meta){previous=undefined;return message;}
  const {section}=meta,world={...packet.world},checkpoint=packet.kind==='checkpoint';
  if(meta.epoch!==packet.epoch||meta.revision!==packet.revision||meta.tick!==world.tick||meta.checkpoint!==checkpoint
    ||!checkpoint&&(!previous||previous.epoch!==meta.epoch||previous.revision!==packet.baseRevision||meta.baseRevision!==packet.baseRevision))throw Error('Missing canonical filth predecessor');
  const old=checkpoint?undefined:previous?.items;
  let items:any[]|undefined;
  if(section.mode==='absent'){
   if(Object.hasOwn(world,'filth'))throw Error('Unexpected canonical filth');
  }else if(world.filth!==0)throw Error('Missing canonical filth marker');
  else if(section.mode==='literal')world.filth=section.value;
  else{
   if(section.mode!=='items'||section.reset!==!old)throw Error('Invalid canonical filth reset');
   const byId=new Map<number,any>((old??[]).map(row=>[row.id,row])),touched=new Set<number>();
   for(const id of section.removed){if(touched.has(id)||!byId.delete(id))throw Error('Invalid canonical filth removal');touched.add(id);}
   for(const row of section.upserted){if(touched.has(row.id))throw Error('Repeated canonical filth row');touched.add(row.id);byId.set(row.id,row);}
   if(section.clocks){
    const clocks=section.clocks;if(!old||clocks.length%2)throw Error('Invalid canonical filth clocks');
    for(let i=0;i<clocks.length;i+=2){
     const [id,clock]=[clocks[i],clocks[i+1]],before=byId.get(id);
     if(touched.has(id)||!before||!Number.isSafeInteger(clock)||clock<0)throw Error('Invalid canonical filth clock');
     touched.add(id);byId.set(id,{...before,nextCheckCore:clock});
    }
   }
   items=section.order?section.order.map((id:number)=>byId.get(id)):[...byId.values()];
   if(!items||items.length!==section.count||items.length!==byId.size||items.some(r=>!r)||new Set(items.map(r=>r.id)).size!==items.length)throw Error('Invalid canonical filth count/order');
   world.filth={...section.header,items};
  }
  previous={epoch:packet.epoch,revision:packet.revision,items:items&&structuredClone(items)};
  const {filth:_filth,...auxiliary}=message.auxiliary;
  return {...message,publication:{...packet,world},auxiliary};
 };
}
