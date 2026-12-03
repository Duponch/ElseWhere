// Test-only observation seam. Imported by the Night project router, never src.
import {campaignAuthority} from '../../src/sim/secondary-site-context.ts';
import type {World} from '../../src/sim/types.ts';
type Owner=ReturnType<typeof import('../../src/sim/core-movement-297.ts').createCoreMovement297>;
type Factory=(world:World)=>Owner;
type Observation={mode:'full'|'daylight'|'previous'|'current';bodySHA256:string;factories:number;invalidations:number;macros:number};
const references=new WeakSet<World>(),previousReferences=new WeakSet<World>(),currentReferences=new WeakSet<World>(),observed=new WeakMap<World,Observation>();
export function fullLightReference297(world:World):void{references.add(campaignAuthority(world));}
export function previousLightReference297(world:World):void{previousReferences.add(campaignAuthority(world));}
export function currentLightReference297(world:World):void{currentReferences.add(campaignAuthority(world));}
export function daylightFactoryObservations297(world:World):Observation|undefined{const value=observed.get(campaignAuthority(world));return value?{...value}:undefined;}
export function createDaylightFactoryForTest297(world:World,full:Factory,daylight:Factory,previous:Factory,current:Factory,digests:Readonly<Record<Observation['mode'],string>>):Owner{
 const owner=campaignAuthority(world),mode=references.has(owner)?'full':previousReferences.has(owner)?'previous':currentReferences.has(owner)?'current':'daylight';
 const bodySHA256=digests[mode],value=(mode==='full'?full:mode==='daylight'?daylight:mode==='previous'?previous:current)(world);
 let n=observed.get(owner);if(n&&n.mode!==mode)throw Error('Test factory mode changed after owner capture');if(!n){n={mode,bodySHA256,factories:0,invalidations:0,macros:0};observed.set(owner,n);}n.factories++;const stats=n;
 return {...value,invalidate(...args:Parameters<Owner['invalidate']>){stats.invalidations++;return Reflect.apply(value.invalidate,value,args);},beginMacro(...args:Parameters<Owner['beginMacro']>){stats.macros++;return Reflect.apply(value.beginMacro,value,args);}};
}
