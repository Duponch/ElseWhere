import {afterEach,expect,test,vi} from 'vitest';
import {ResidentActorsEncoder,ResidentActorsFrameOwner,isOwnedResidentActorListInternal,trustResidentActorClones} from '../src/bridge/resident-actors-section';
import {residentOwnerArray379,residentOwnerRecord379} from '../src/bridge/resident-owner-records-379';
import type {SnapshotMessage} from '../src/bridge/snapshots';
import type {World} from '../src/sim/types';

// On the fixed client's display thread (trustResidentActorClones(true)), the
// actor seal reads a node carrying the identity witness directly. Same rows,
// facts and refusals as the descriptor walk; no descriptor per property.
type Row=Record<string,any>;
afterEach(()=>{trustResidentActorClones(false);vi.restoreAllMocks();});

/** The witness the native clone listener gives every node of the actor lanes. */
function witnessed<T>(value:T,holeAt?:unknown[]):T {
 if(value===null||typeof value!=='object'||ArrayBuffer.isView(value))return value;
 if(Array.isArray(value)){
  const out=residentOwnerArray379<unknown>();
  for(let i=0;i<value.length;i++){if(value===holeAt&&i===1){out.length=i+1;continue;}out[i]=witnessed(value[i],holeAt);}
  return out as T;
 }
 const copy:Record<string,unknown>={};for(const key of Object.keys(value))copy[key]=witnessed((value as Record<string,unknown>)[key],holeAt);
 return residentOwnerRecord379(copy,{}) as T;
}
function harness(){
 const human=[{id:1,hunger:1,rest:-0,job:{kind:'haul',target:{x:4,z:5},steps:[1,2,3]},path:[{x:1,z:2},{x:2,z:2},{x:3,z:2}],optional:undefined},
  {id:2,hunger:2,rest:0,job:null,path:[]}] as Row[];
 const animal=[{id:3,age:500,details:{flag:true},path:[]}] as Row[];
 const encoder=new ResidentActorsEncoder();let revision=0;
 const capture=()=>{
  revision++;const packet={type:'snapshot',kind:revision===1?'checkpoint':'delta',epoch:1,revision,baseRevision:revision-1,speed:0,stepMs:0,world:{nextId:100,tick:0,pawns:human,wildlife:{animals:animal}}} as unknown as SnapshotMessage<true>;
  const oracle=structuredClone(packet.world),draft=encoder.prepare(packet);encoder.commit(draft);return{oracle,wire:structuredClone(draft.packet),columns:structuredClone(draft.actors)};
 };
 return {human,animal,capture};
}
const adopt=(reader:ResidentActorsFrameOwner,row:{oracle:unknown;wire:SnapshotMessage<true>;columns:unknown},columns=witnessed(row.columns))=>{
 const draft=reader.prepare(row.wire,columns);if(!draft)return;
 const world=draft.packet.world as World;reader.commit(world,draft);expect(world).toStrictEqual(row.oracle);return world;
};
function frozenDeep(value:unknown):boolean {return value===null||typeof value!=='object'||Object.isFrozen(value)&&Object.values(value).every(frozenDeep);}

test('witnessed rows and replaced values are sealed without a descriptor per property',()=>{
 const h=harness(),first=h.capture();
 h.human[0]!.job={kind:'mine',target:{x:9,z:9},steps:[4,5]};h.human[1]!.path=[{x:7,z:7}];h.animal[0]!.details={flag:false,more:[1,[2,3]]};
 const second=h.capture();
 const run=(trusted:boolean)=>{
  trustResidentActorClones(trusted);
  const reader=new ResidentActorsFrameOwner(),a=witnessed(first.columns),b=witnessed(second.columns);
  // Every node below a row, and below a replaced value. (The list decoder
  // itself still checks the shape of each complete row and of each edit.)
  const nodes=new Set<object>();const collect=(v:unknown)=>{if(v&&typeof v==='object'&&!ArrayBuffer.isView(v)&&!nodes.has(v)){nodes.add(v);for(const child of Object.values(v))collect(child);}};
  for(const list of [(a as Row).pawns.full,(a as Row).animals.full] as Row[][])for(const row of list)for(const child of Object.values(row))collect(child);
  for(const list of [(b as Row).pawns.values,(b as Row).animals.values] as unknown[][][])for(const edit of list)collect(edit[2]);
  const spy=vi.spyOn(Object,'getOwnPropertyDescriptor');
  const one=adopt(reader,first,a)!,two=adopt(reader,second,b)!;
  const reads=spy.mock.calls.filter(([target])=>nodes.has(target as object)).length;spy.mockRestore();
  expect(isOwnedResidentActorListInternal(two.pawns)).toBe(true);expect(isOwnedResidentActorListInternal(two.wildlife!.animals)).toBe(true);
  expect(frozenDeep(one.pawns)).toBe(true);expect(frozenDeep(two.pawns)).toBe(true);expect(frozenDeep(two.wildlife!.animals)).toBe(true);
  return {two,reads};
 };
 const strict=run(false),direct=run(true);
 expect(direct.two).toStrictEqual(strict.two);
 expect(strict.reads).toBeGreaterThan(20);expect(direct.reads).toBe(0);
});

test('the witnessed read is off by default',()=>{
 const h=harness(),first=h.capture(),columns=witnessed(first.columns),path=(columns as Row).pawns.full[0].path as object;
 const spy=vi.spyOn(Object,'getOwnPropertyDescriptor');
 adopt(new ResidentActorsFrameOwner(),first,columns);
 expect(spy.mock.calls.some(([target])=>target===path)).toBe(true);
});

test('a hole in a witnessed array is still refused, and an unwitnessed value keeps the descriptor walk',()=>{
 const h=harness(),first=h.capture();
 trustResidentActorClones(true);
 // The clone of a sparse path keeps its hole: no admission.
 const hole=witnessed(first.columns,(first.columns as Row).pawns.full[0].path);
 expect(1 in (hole as Row).pawns.full[0].path).toBe(false);
 expect(adopt(new ResidentActorsFrameOwner(),first,hole)).toBeUndefined();
 // A getter on an unwitnessed row is refused without being called.
 let calls=0;const raw=structuredClone(first.columns) as Row;
 Object.defineProperty(raw.pawns.full[0].job,'kind',{enumerable:true,configurable:true,get(){calls++;return 'haul';}});
 expect(adopt(new ResidentActorsFrameOwner(),first,raw)).toBeUndefined();expect(calls).toBe(0);
 // The same plain data, unwitnessed, is admitted by the descriptor walk.
 expect(adopt(new ResidentActorsFrameOwner(),first,structuredClone(first.columns))).toBeDefined();
});
