import {expect,test} from 'vitest';
import {NaturalResourcePresentation as Reference} from './NaturalResourcePresentation.reference';
import {NaturalResourcePresentation as Candidate} from '../../src/render/NaturalResourcePresentation';
import {camp,transport} from './fixtures';
import type {World,Resource} from '../../src/sim/types';

const sentinel={name:'original Nature getter sentinel'};
type Reader={read(world:World,reset?:boolean,immutable?:boolean):World|undefined;
  readonly changes:ReadonlyMap<number,{resource:Resource|undefined;size:number}>};
type Constructor=new()=>Reader;
type Fixture='proxy'|'hole'|'throw'|'reentrant';

function trace(Constructor:Constructor,entry:'read'|'readScene',fixture:Fixture,warm=false){
  const reader=new Constructor(),tape:string[]=[];let recording=false,fail=fixture==='throw',entered=false;
  const proxy=<T extends object>(target:T,path:string):T=>new Proxy(target,{
    get(t,key,receiver){if(recording)tape.push(path+'.get:'+String(key));return Reflect.get(t,key,receiver);},
    has(t,key){if(recording)tape.push(path+'.has:'+String(key));return Reflect.has(t,key);},
    ownKeys(t){if(recording)tape.push(path+'.ownKeys');return Reflect.ownKeys(t);},
    getOwnPropertyDescriptor(t,key){if(recording)tape.push(path+'.descriptor:'+String(key));return Reflect.getOwnPropertyDescriptor(t,key);},
  });
  if(warm){const source=camp(),native=transport(source).send();reader.read(native,true,true);}
  const raw=camp(),baseGrowth=raw.resources[0]!.growth;
  Object.defineProperty(raw.resources[0]!,'growth',{enumerable:true,configurable:true,get(){
    if(recording)tape.push('original.growth');if(fail)throw sentinel;
    if(fixture==='reentrant'&&!entered){entered=true;reader.read(camp(),true,false);}
    return baseGrowth;
  }});
  raw.resources=raw.resources.map((r,i)=>proxy(r,'resource'+i));
  if(fixture==='hole')raw.resources.length++;
  raw.resources=proxy(raw.resources,'resources');const world=proxy(raw,'world');
  const invoke=(reset=false)=>Reflect.apply((reader as unknown as Record<string,Function>)[entry]!,reader,[world,reset,false]);
  let output:unknown,error:unknown;
  try{recording=true;output=invoke(!warm);}catch(e){error=e;}finally{recording=false;}
  const firstTape=[...tape],firstChanges=[...reader.changes];fail=false;tape.length=0;
  let recovery:unknown,recoveryError:unknown;
  try{recording=true;recovery=invoke();}catch(e){recoveryError=e;}finally{recording=false;}
  return {firstTape,recoveryTape:[...tape],output,error,firstChanges,recovery,recoveryError,changes:[...reader.changes]};
}

function comparedTraces(fixture:Fixture,warm=false){
  const {firstTape:oldFirst,recoveryTape:oldRecovery,...old}=trace(Reference,'read',fixture,warm);
  const direct=trace(Candidate,'read',fixture,warm),scene=trace(Candidate,'readScene',fixture,warm);
  const {firstTape,recoveryTape,...value}=scene;
  expect(scene).toStrictEqual(direct);
  expect(value).toStrictEqual(old);
  // The shared appearance pass reads leaflessness before size and reuses the
  // growth value for ripeness. Both public paths must observe the same getters.
  for(const [prior,current] of [[oldFirst,firstTape],[oldRecovery,recoveryTape]] as const){
    expect(current.length).toBeLessThanOrEqual(prior.length);
    expect(current.filter(read=>read==='original.growth').length).toBeGreaterThan(0);
    expect(current.filter(read=>read==='original.growth').length).toBeLessThanOrEqual(prior.filter(read=>read==='original.growth').length);
  }
  return scene;
}

test('default mutable readScene and literal read agree on Proxy reads, values and current changes',()=>{
  for(const warm of [false,true])comparedTraces('proxy',warm);
});

test('holes and sentinel throws retain the exact errors, partial changes and subsequent recovery',()=>{
  for(const fixture of ['hole','throw'] as const)for(const warm of [false,true]){
    const result=comparedTraces(fixture,warm);
    if(fixture==='throw'){
      expect(result.error).toBe(sentinel);
      expect(result.firstTape.at(-1)).toBe('original.growth');
      expect(result.recoveryError).toBeUndefined();
    }else{
      expect(result.error).toBeInstanceOf(TypeError);
      expect(result.recoveryError).toBeInstanceOf(TypeError);
    }
  }
});

test('getter reentrance preserves exact historic results and subsequent mutable reads',()=>{
  for(const warm of [false,true])comparedTraces('reentrant',warm);
});
