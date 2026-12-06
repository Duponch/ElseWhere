import {expect,test} from 'vitest';
import {encodeCorePhaseWire379,decodeOwnedCorePhaseWire379,type CorePhaseWire379} from '../src/bridge/core-phase-wire-379';
import {captureNativeMessageForDeferred297,isCapturedCoreData297} from '../src/bridge/native-message-capture';
import type {CorePhaseEnvelope297} from '../src/bridge/core-phase-projection-297';

// The fixed lane's first listener reads a phase packet as the structured
// clone of its own Worker's message. The decoder then reads the packet's
// tables in place (decodeOwnedCorePhaseWire379(raw,true)): same frozen tree
// as the checked read, without a copy or a descriptor per table entry.
const phase=(type:CorePhaseEnvelope297['type']='actor-frontier-297'):CorePhaseEnvelope297=>({type,audioCues:[],epoch:1,mapId:0,baseRevision:1,phaseSeq:1,nextId:100,fromCore:200,toCore:type==='actor-phase-297'?201:230,speed:1,
 actors:[{kind:'human',id:7,index:0,fields:{x:11,z:10,state:'moving',moveCooldown:0,planCooldown:0,path:[{x:11,z:10},{x:12,z:10}]}},{kind:'animal',id:9,index:0,fields:{x:3,z:4,state:'idle'}} as unknown as CorePhaseEnvelope297['actors'][number]],tracks:[],projectiles:{upserted:[],removed:[]}});
const clone=(input:unknown):CorePhaseWire379=>{const packed=encodeCorePhaseWire379(input as CorePhaseEnvelope297);if(!packed)throw Error('Expected graph packing');return structuredClone(packed.message,{transfer:packed.transfer});};
/** Prototypes, descriptor flags, own key order, exact doubles, frozen nodes. */
function equivalent(a:unknown,b:unknown):void {
 if(a===null||b===null||typeof a!=='object'||typeof b!=='object'){expect(Object.is(a,b)).toBe(true);return;}
 expect(Object.getPrototypeOf(a)).toBe(Object.getPrototypeOf(b));expect(Object.isFrozen(a)).toBe(true);expect(Object.isFrozen(b)).toBe(true);
 const keys=Reflect.ownKeys(a);expect(keys).toEqual(Reflect.ownKeys(b));
 for(const key of keys){const A=Object.getOwnPropertyDescriptor(a,key)!,B=Object.getOwnPropertyDescriptor(b,key)!;
  expect([A.enumerable,A.writable,A.configurable,Object.hasOwn(A,'value')]).toEqual([B.enumerable,B.writable,B.configurable,true]);equivalent(A.value,B.value);}
}

test.each(['actor-frontier-297','actor-phase-297'] as const)('a native clone of %s decodes to the tree of the checked read',type=>{
 const input=phase(type);
 equivalent(decodeOwnedCorePhaseWire379(clone(input),true),decodeOwnedCorePhaseWire379(clone(input)));
 const held=captureNativeMessageForDeferred297(clone(input),true);
 equivalent(held,captureNativeMessageForDeferred297(clone(input)));expect(isCapturedCoreData297(held)).toBe(true);
});

test('own undefined, signed zero, poison keys, index keys and shared references survive the in-place read',()=>{
 const poison=JSON.parse('{"z":1,"10":10,"2":2,"__proto__":{"p":1},"constructor":{"prototype":{"p":2}}}');poison.value=undefined;poison.zero=-0;
 const shared={poison,list:[-0,undefined,true,null,false]},input={...phase(),payload:{one:shared,two:shared,child:shared.list}};
 const fast=decodeOwnedCorePhaseWire379(clone(input),true) as {payload:{one:{poison:Record<string,unknown>;list:unknown[]};two:object}};
 equivalent(fast,decodeOwnedCorePhaseWire379(clone(input)));
 expect(Object.is(fast.payload.one.poison.zero,-0)).toBe(true);expect(Object.hasOwn(fast.payload.one.poison,'value')).toBe(true);
 expect(Object.getPrototypeOf(fast.payload.one.poison)).toBe(Object.prototype);expect(({} as {p?:number}).p).toBeUndefined();
 // Each occurrence of a shared raw object is its own frozen copy, as in the checked read.
 expect(fast.payload.two).not.toBe(fast.payload.one);expect(fast.payload.two).toEqual(fast.payload.one);
});

test('the words of a native clone are still checked',()=>{
 const input=phase();
 const truncated=clone(input),words=new Int32Array(truncated.phaseWire379.words);
 expect(()=>decodeOwnedCorePhaseWire379({...truncated,phaseWire379:{...truncated.phaseWire379,words:words.slice(0,words.length-2).buffer}},true)).toThrow();
 const trailing=clone(input),more=new Int32Array(new Int32Array(trailing.phaseWire379.words).length+1);more.set(new Int32Array(trailing.phaseWire379.words));more[more.length-1]=3<<28;
 expect(()=>decodeOwnedCorePhaseWire379({...trailing,phaseWire379:{...trailing.phaseWire379,words:more.buffer}},true)).toThrow('trailing data');
 const format=clone(input);expect(()=>decodeOwnedCorePhaseWire379({...format,phaseWire379:{...format.phaseWire379,format:'other'}},true)).toThrow('header');
 const header=clone(input);expect(()=>decodeOwnedCorePhaseWire379({...header,toCore:header.toCore+1},true)).toThrow('header mismatch');
 const empty=clone(input);expect(()=>decodeOwnedCorePhaseWire379({...empty,phaseWire379:{...empty.phaseWire379,words:new ArrayBuffer(0)}},true)).toThrow('empty packet');
 const shapes=clone(input);expect(()=>decodeOwnedCorePhaseWire379({...shapes,phaseWire379:{...shapes.phaseWire379,shapes:shapes.phaseWire379.shapes.slice(0,1)}},true)).toThrow();
});
