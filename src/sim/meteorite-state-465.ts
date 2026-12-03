import {effectiveCore297} from './core-phase-297.ts';
import {NATURAL_MINEABLE_DEFS_256,ORE_MINEABLE_DEFS_256,type MineableDef256} from './local-mineable-owner-256.ts';
import {rockMaxHP} from './mining-rules.ts';
import type {World,Cell} from './types.ts';

/** Allocated Mineables remain in the real skyfaller holder until impact. */
export interface MeteoriteRock465 {id:number;def:MineableDef256;damage?:number}
export interface MeteoriteIncoming465 {id:number;bornAtCore:number;impactCore:number;roofHit:boolean;cell:Cell;rocks:MeteoriteRock465[];impactLetter:boolean;reflected?:true}
export interface MeteoriteState465 {revision:1;incoming:MeteoriteIncoming465[]}
export type MeteoriteWorld465=World&{meteorites465?:MeteoriteState465};
export const METEORITE_SCHEMA_465=465;
/** ThingSetMaker_Meteorite's filtered DefDatabase enumeration, Core only. */
export const METEORITE_POOLS_465=Object.freeze([
 Object.freeze(['Sandstone','Granite','Limestone','Slate','Marble'] as const),
 Object.freeze(['MineableSteel','MineableSilver'] as const),
 Object.freeze(['MineableGold','MineableUranium','MineablePlasteel','MineableJade','MineableComponentsIndustrial'] as const),
]);
export function meteoriteMineable465(def:unknown):{stone?:keyof typeof NATURAL_MINEABLE_DEFS_256;ore?:keyof typeof ORE_MINEABLE_DEFS_256}|undefined {
 for(const [stone,name] of Object.entries(NATURAL_MINEABLE_DEFS_256))if(def===name)return {stone:stone as keyof typeof NATURAL_MINEABLE_DEFS_256};
 for(const [ore,name] of Object.entries(ORE_MINEABLE_DEFS_256))if(def===name)return {ore:ore as keyof typeof ORE_MINEABLE_DEFS_256};
}
export function meteoriteRockHp465(def:MineableDef256):number {const facts=meteoriteMineable465(def)!;return rockMaxHP({terrain:'rock',stone:facts.stone??'granite',...facts.ore?{ore:facts.ore}:{}});}
export const meteoriteFootprint465=(cell:Cell,reflected=false):Cell[]=>Array.from({length:4},(_,i)=>({x:cell.x+i%2,z:cell.z+(reflected?-1:1)*Math.floor(i/2)}));
export function meteoritePresentation465(w:MeteoriteWorld465):readonly {id:number;kind:'meteorite-incoming';x:number;z:number;remainingCore:number;label:string}[] {
 return (w.meteorites465?.incoming??[]).map(t=>({id:t.id,kind:'meteorite-incoming',...t.cell,remainingCore:Math.max(0,t.impactCore-effectiveCore297(w)),label:'Météorite en chute'}));
}
const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype;
const int=(v:unknown,min:number,max=Number.MAX_SAFE_INTEGER):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
function closed(v:unknown,keys:readonly string[],optional:readonly string[]=[]):v is Record<string,unknown>{return plain(v)&&Reflect.ownKeys(v).every(k=>typeof k==='string'&&(keys.includes(k)||optional.includes(k))&&Object.getOwnPropertyDescriptor(v,k)?.enumerable===true&&Object.hasOwn(Object.getOwnPropertyDescriptor(v,k)!,'value'))&&keys.every(k=>Object.hasOwn(v,k));}
function dense(v:unknown):v is unknown[]{if(!Array.isArray(v)||Object.getPrototypeOf(v)!==Array.prototype||Reflect.ownKeys(v).length!==v.length+1)return false;for(let i=0;i<v.length;i++){const d=Object.getOwnPropertyDescriptor(v,String(i));if(!d?.enumerable||!Object.hasOwn(d,'value'))return false;}return true;}
export function validMeteorites465(value:unknown,version:number,w:Pick<World,'tick'|'nextId'|'width'|'height'|'schemaVersion'|'phaseCore297'>):boolean {
 if(!plain(value))return false;if(!Object.hasOwn(value,'meteorites465'))return !('meteorites465' in value);
 const field=Object.getOwnPropertyDescriptor(value,'meteorites465');if(version<METEORITE_SCHEMA_465||!field?.enumerable||!Object.hasOwn(field,'value')||!closed(field.value,['revision','incoming']))return false;
 const state=field.value,now=effectiveCore297(w),ids=new Set<number>();if(state.revision!==1||!dense(state.incoming)||state.incoming.length>w.width*w.height)return false;
 for(const p of state.incoming){
  if(!closed(p,['id','bornAtCore','impactCore','roofHit','cell','rocks','impactLetter'],['reflected'])||Object.hasOwn(p,'reflected')&&p.reflected!==true||!int(p.id,1,w.nextId-1)||ids.has(p.id)||!int(p.bornAtCore,0,now)||!int(p.impactCore,now+1,p.bornAtCore+200)||typeof p.roofHit!=='boolean'||p.roofHit&&now<p.impactCore-15||typeof p.impactLetter!=='boolean'||!closed(p.cell,['x','z'])||!int(p.cell.x,0,w.width-2)||!int(p.cell.z,p.reflected?1:0,w.height-(p.reflected?1:2))||!dense(p.rocks)||p.rocks.length<1||p.rocks.length>20)return false;
  ids.add(p.id);
  for(const rock of p.rocks){if(!closed(rock,['id','def'],['damage'])||!int(rock.id,1,w.nextId-1)||ids.has(rock.id)||!meteoriteMineable465(rock.def)||Object.hasOwn(rock,'damage')&&!int(rock.damage,1,meteoriteRockHp465(rock.def as MineableDef256)-1))return false;ids.add(rock.id);}
 }
 return true;
}
