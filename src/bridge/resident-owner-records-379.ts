import {isResidentEnvelopeType} from './resident-protocol';

/** Representation fact, NOT admission authority. The fixed browser Worker
 * listener observes genuine structured clones before application dispatch;
 * their ordinary record identities can never become Proxies subsequently.
 * Validators still recheck the CURRENT prototype and relevant own/inherited
 * keys on each read. A literal/public packet or a synthetic event receives no
 * enrollment. Neither this registry nor a new local record grants a native
 * receipt, replaces validation, or permits an ACK. */
const ordinary=new WeakSet<object>();
const ordinaryArrays=new WeakSet<object>();
export function isOrdinaryResidentOwnerRecord379(value:object):boolean {return ordinary.has(value);}
export function isOrdinaryResidentOwnerArray379(value:object):boolean {return ordinaryArrays.has(value);}

// A contiguous run may share a prototype check only while every operation is
// one of these non-reentrant intrinsics on privately known ordinary objects.
const ownerObjectPrototype=Object.prototype,ownerArrayPrototype=Array.prototype,nativeArray=Array;
const ownDescriptor=Object.getOwnPropertyDescriptor,prototypeOf=Object.getPrototypeOf,ownKeys=Reflect.ownKeys,apply=Reflect.apply;
const weakHas=Function.call.bind(WeakSet.prototype.has) as (set:WeakSet<object>,value:object)=>boolean;
const weakAdd=Function.call.bind(WeakSet.prototype.add) as (set:WeakSet<object>,value:object)=>unknown;
const setHas=Function.call.bind(Set.prototype.has) as (set:ReadonlySet<PropertyKey>,key:PropertyKey)=>boolean;
const hasOwn=Object.hasOwn,nativeSlice=Array.prototype.slice,nativeSpecies=ownDescriptor(Array,Symbol.species)?.get;
const nativeValues=Array.prototype[Symbol.iterator],nativeIteratorPrototype=prototypeOf(apply(nativeValues,[],[])),nativeIteratorNext=ownDescriptor(nativeIteratorPrototype,'next')?.value;

export type ResidentOwnerLeafRun379=(array:readonly unknown[],from:number,accept:(leaf:object)=>boolean)=>number;
/** Internal scanner capability, never a packet flag or admission receipt.
 * `accept` belongs to the scanner and only checks/updates its private memo.
 * Stop BEFORE any unknown object/array, accessor or relevant ownership lane;
 * strict traversal owns that entry and the next run rechecks prototypes. */
export function createResidentOwnerLeafRun379(keys:ReadonlySet<PropertyKey>):ResidentOwnerLeafRun379 {
 const relevant=new Set(keys);
 return (array,from,accept)=>{
  if(!weakHas(ordinaryArrays,array)||prototypeOf(array)!==ownerArrayPrototype||prototypeOf(ownerObjectPrototype)!==null)return from;
  const inherited=ownKeys(ownerObjectPrototype);for(let i=0;i<inherited.length;i++)if(setHas(relevant,inherited[i]!))return from;
  let at=from;
  for(;at<array.length;at++){
   const slot=ownDescriptor(array,at);if(!slot?.enumerable||!hasOwn(slot,'value'))break;
   const row=slot.value;
   if(!row||typeof row!=='object'||!weakHas(ordinary,row)||prototypeOf(row)!==ownerObjectPrototype)break;
   let leaf=true;const fields=ownKeys(row);for(let i=0;i<fields.length;i++)if(setHas(relevant,fields[i]!)){leaf=false;break;}
   if(!leaf||!accept(row))break;
  }
  return at;
 };
}

/** Own construction without another copy. An enrolled source can still have
 * a custom method/constructor/species: those retain the exact original call
 * and grant no result witness. With these data/native-getter descriptors the
 * native slice necessarily constructs an ordinary Array before reading rows. */
function nativeOwnerArraySlice379(source:readonly unknown[]):boolean {
 const slice=ownDescriptor(ownerArrayPrototype,'slice'),constructor=ownDescriptor(ownerArrayPrototype,'constructor'),species=ownDescriptor(nativeArray,Symbol.species);
 return !!(weakHas(ordinaryArrays,source)&&prototypeOf(source)===ownerArrayPrototype
  &&!ownDescriptor(source,'slice')&&!ownDescriptor(source,'constructor')
  &&slice&&hasOwn(slice,'value')&&slice.value===nativeSlice
  &&constructor&&hasOwn(constructor,'value')&&constructor.value===nativeArray
  &&nativeSpecies&&species&&hasOwn(species,'get')&&species.get===nativeSpecies);
}
export function residentOwnerArraySlice379<T>(source:readonly T[],from?:number):T[] {
 if(nativeOwnerArraySlice379(source)){
  const result=apply(nativeSlice,source,from===undefined?[]:[from]) as T[];weakAdd(ordinaryArrays,result);return result;
 }
 return from===undefined?source.slice():source.slice(from);
}

/** The resource reader has already proved a complete, dense array. The native
 * iterator copies its references without the index descriptors of a frozen
 * array slice. Any changed hook keeps the original slice semantics. */
export function copyResidentDenseArray379<T>(source:readonly T[]):T[] {
 if(nativeOwnerArraySlice379(source)){
  const nativeIterator=ownDescriptor(ownerArrayPrototype,Symbol.iterator),next=ownDescriptor(nativeIteratorPrototype,'next');
  const result=!ownDescriptor(source,Symbol.iterator)&&nativeIterator?.value===nativeValues&&next?.value===nativeIteratorNext
   ?[...source]:apply(nativeSlice,source,[]) as T[];
  weakAdd(ordinaryArrays,result);return result;
 }
 return source.slice();
}
/** This literal is constructed here, never supplied by a caller. */
export function residentOwnerArray379<T>():T[] {const result:T[]=[];weakAdd(ordinaryArrays,result);return result;}

/** The returned object is constructed HERE by ordinary CopyDataProperties.
 * It cannot be a caller-supplied Proxy. Retained children do not inherit the
 * representation fact and still require their own checks. */
export function residentOwnerRecord379<A extends object,B extends object>(base:A,changes:B):A&B {
 const row={...base,...changes};ordinary.add(row);return row;
}

// Union of the two owner validator lane sets and the fixed transport wrappers.
// Deliberately omit tiles/geography/typed columns: neither owner validator
// traverses those graphs. Motion's copied-array construction separately uses
// ordinary identities to preserve its full Core extent proof at decode.
const lanes=new Set(['publication','auxiliary','actors','full','values','world','summary','map','maps','dynamic','campaign','secondarySite','worldMaps','sites','entries','worldGroups','groups','state','group','pending261','battlefield261','retained','groupLosses','animalLosses','losses','lost','abandoned','abandonedContents','abandonedPawns','contents','humans','animals','pawn','actor','human','animal','body','members','people','pawns','resources','structures','jobs','packed','building','items','piles','wildlife','animalOwners','worldPawns','owners','worldFactions','leaders','heldCaskets259','heldPlayerCaskets271','heldShipCaskets277','casket','cryptosleep','shipCryptosleep277','occupant','visitors','podRescues','departed','banishedDepartures378','startingArrival','pods','scout','commercialTrip','civilianPost','campaignMap','wallDoor296','plan','upserted','orbital','ships','deliveries','cargo','pending','departures','raids','trade','prisonDepartures','arrivals','quests','worldSites263','tradeRequests284','requests','rewards','options','haul','orders','queue','constructionBatch379','haulOpportunity379','sources','destinations']);

function actualMessageReader():((event:MessageEvent<unknown>,source:Worker|MessagePort)=>unknown)|undefined {
 try{
  if(typeof Event!=='function'||typeof MessageEvent!=='function')return;
  const target=Object.getOwnPropertyDescriptor(Event.prototype,'currentTarget')?.get,data=Object.getOwnPropertyDescriptor(MessageEvent.prototype,'data')?.get;
  const trusted=Object.getOwnPropertyDescriptor(new MessageEvent('message'),'isTrusted')?.get??Object.getOwnPropertyDescriptor(Event.prototype,'isTrusted')?.get;
  if(!target||!data||!trusted)return;
  return (event,source)=>{try{return target.call(event)===source&&trusted.call(event)===true?data.call(event):undefined;}catch{return undefined;}};
 }catch{return;}
}
function enroll(root:unknown):void {
 const seen=new WeakMap<object,boolean>(),pending:unknown[]=[root],depths:boolean[]=[false];
 while(pending.length){
  const v=pending.pop(),deep=depths.pop()!;if(!v||typeof v!=='object')continue;
  const prior=seen.get(v);if(prior===true||prior===deep)continue;seen.set(v,deep);
  if(Array.isArray(v)){
   if(Object.getPrototypeOf(v)!==Array.prototype)continue;
   ordinaryArrays.add(v);
   for(let i=0;i<v.length;i++){const d=Object.getOwnPropertyDescriptor(v,i);if(d?.enumerable&&Object.hasOwn(d,'value')){pending.push(d.value);depths.push(deep);}}
   continue;
  }
  if(Object.getPrototypeOf(v)!==Object.prototype)continue;
  ordinary.add(v);
  for(const key of Object.keys(v))if(deep||lanes.has(key)||key==='motion'){
   const d=Object.getOwnPropertyDescriptor(v,key);if(d?.enumerable&&Object.hasOwn(d,'value')){pending.push(d.value);depths.push(deep||key==='actors'||key==='motion');}
  }
 }
}

/** Register immediately after the fixed lane creates its private Worker and
 * before SimulationClient installs its application listener. Authentic native
 * getters reject fabricated receivers/events and stale dispatches. */
export function observeNativeResidentOwners379(source:Worker|MessagePort):()=>void {
 const read=actualMessageReader();
 const listener=(event:MessageEvent<unknown>)=>{
  const raw=read?.(event,source);if(!raw||typeof raw!=='object')return;
  try{
   const type=Object.getOwnPropertyDescriptor(raw,'type'),packet=Object.getOwnPropertyDescriptor(raw,'publication');
   if(!isResidentEnvelopeType(type?.value)||!packet||!Object.hasOwn(packet,'value')||!packet.value||typeof packet.value!=='object')return;
   const kind=Object.getOwnPropertyDescriptor(packet.value,'type')?.value;
   if(kind==='snapshot'||kind==='campaign-only')enroll(raw);
  }catch{/* Representation optimization only: strict admission remains. */}
 };
 source.addEventListener('message',listener as EventListener);
 return ()=>source.removeEventListener('message',listener as EventListener);
}

/** First capture listener on a channel constructed here, before either port
 * escapes. The native structured clone has fresh ordinary data properties:
 * no input getter can run. This fact ends at the first callback outside this
 * module. Later validators receive only the identity witness, never a shape
 * or an immutability claim. */
const isArray=Array.isArray, setPrototype=Object.setPrototypeOf;
const NativeWeakSet=WeakSet,NativeWeakMap=WeakMap;
const NativeChannel=globalThis.MessageChannel,portListener=globalThis.MessagePort?.prototype.addEventListener;
const removePortListener=globalThis.MessagePort?.prototype.removeEventListener;
const firstPort=NativeChannel&&ownDescriptor(NativeChannel.prototype,'port1')?.get;
const privateEventData=actualMessageReader(),receiveTime=globalThis.performance?.now.bind(globalThis.performance);
const arrivalsSet=WeakMap.prototype.set,arrivalsGet=WeakMap.prototype.get;
function enrollFreshClone(root:object):void {
 // Shallow paths visit the named transport lanes. Entering actors or motion
 // visits every nested record. The same identity can occur in both modes.
 // Private null-prototype stacks never invoke an inherited numeric setter.
 const shallow:object[]=setPrototype([root],null),deep:object[]=setPrototype([],null);
 const expanded=new NativeWeakSet<object>();
 let shallowCount=1,deepCount=0;
 while(shallowCount||deepCount){
  const all=deepCount>0;
  const row=all?deep[--deepCount]!:shallow[--shallowCount]!;
  const array=isArray(row),registry=array?ordinaryArrays:ordinary;
  if(prototypeOf(row)!==(array?ownerArrayPrototype:ownerObjectPrototype))continue;
  if(all){
   if(weakHas(expanded,row))continue;
   weakAdd(expanded,row);
  }else if(weakHas(registry,row))continue;
  weakAdd(registry,row);
  if(array){
   for(let i=0;i<row.length;i++){
    if(!hasOwn(row,i))continue;
    const child:unknown=row[i];
    if(child!==null&&typeof child==='object'){
     if(all)deep[deepCount++]=child;
     else shallow[shallowCount++]=child;
    }
   }
  }else {
   for(const key in row){
    if(!hasOwn(row,key))continue;
    const nested=all||key==='motion'||key==='actors';
    if(!nested&&!setHas(lanes,key))continue;
    const child=(row as Record<string,unknown>)[key];
    if(child!==null&&typeof child==='object'){
     if(nested)deep[deepCount++]=child;
     else shallow[shallowCount++]=child;
    }
   }
  }
 }
}

export function createNativeResidentOwnerChannel379(){
 const channel=new NativeChannel();
 const port:MessagePort=firstPort?apply(firstPort,channel,[]):channel.port1;
 const arrival=new NativeWeakMap<MessageEvent<unknown>,number>();
 const listener=(event:MessageEvent<unknown>)=>{
  const raw=privateEventData?.(event,port);
  if(!raw||typeof raw!=='object')return;
  const type=ownDescriptor(raw,'type');
  if(!isResidentEnvelopeType(type?.value))return;
  // Frame admission uses arrival before enrollment, including on a large Full.
  apply(arrivalsSet,arrival,[event,receiveTime()]);
  const packet=ownDescriptor(raw,'publication')?.value;
  if(!packet||typeof packet!=='object')return;
  const kind=ownDescriptor(packet,'type')?.value;
  if(kind==='snapshot'||kind==='campaign-only')enrollFreshClone(raw);
 };
 apply(portListener,port,['message',listener,true]);
 return {channel,arrivalAt:(event:MessageEvent<unknown>)=>apply(arrivalsGet,arrival,[event]) as number|undefined,
  unobserve:()=>apply(removePortListener,port,['message',listener,true])};
}
