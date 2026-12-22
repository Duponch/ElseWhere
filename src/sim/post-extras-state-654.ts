/** Schema 654: what a foreign settlement's post holds besides piles, read from
 * Core 1.6 `Base_Outlander_Standard` and `Base_Neolithic_Standard`: packed
 * furniture and works of art (`MinifiedThing`), people and animals for sale.
 * Shapes and strict checks only; the draws are in `post-extras-654.ts`.
 *
 * A packed building keeps the one format of every owner (`PackedFurniture`):
 * the stock only leaves out the `owner`, because the post itself holds it. A
 * person or an animal is a small record on reserved identities, as on a ship
 * in orbit (schema 639): the pawn is made when it is bought. */
import {validCaravanBedrollPacks256} from './group-bedroll-capture-256.ts';
import {isTradeAnimal407,type SaleSpecies407} from './trader-animals-407.ts';
import type {PackedFurniture} from './furniture-rules.ts';
import type {Pawn} from './types.ts';

export const POST_EXTRAS_SCHEMA_654=654;
export const isPostExtras654=(version:unknown):boolean=>Number(version)>=POST_EXTRAS_SCHEMA_654;
/** Core `Books` category: a book keeps its own copy record (`book`) in the stock. */
export const POST_BOOKS_654=Object.freeze(['textbook','novel','schematic'] as const);
export const isPostBook654=(item:unknown):item is typeof POST_BOOKS_654[number]=>(POST_BOOKS_654 as readonly unknown[]).includes(item);
export type PostPack654=Omit<PackedFurniture,'owner'>;
export type PostPawn654=
  |{kind:'animal';id:number;species:SaleSpecies407;sex:'female'|'male'}
  /** `span`: the identities reserved for the person and his gear; `grams`: the mass of that gear. */
  |{kind:'slave';id:number;name:string;span:number;value:number;years:number;factionId:number|null;grams:number};
/** Lifetime count of the buildings, people and animals exchanged with caravans. */
export interface PostUnits654 {bought:number;sold:number}
export interface PostExtrasFields654 {packed654?:PostPack654[];pawns654?:PostPawn654[];units654?:PostUnits654}

export const POST_PACKS_MAX_654=512;
export const POST_PAWNS_MAX_654=64;
export const POST_SLAVE_SPAN_MAX_654=64;
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const int=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
const only=(v:Record<string,unknown>,keys:readonly string[])=>Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const HOLDER=[{id:1}] as unknown as readonly Pawn[];

/** The identities one package brings: inner building, minified thing, shelf cells, bills. */
export const postPackIds654=(p:PostPack654):number[]=>[p.building.id,...p.minifiedId514===undefined?[]:[p.minifiedId514],...p.building.shelf?.cells??[],...(p.building.bills??[]).map(b=>b.id)];
/** The strict shape of a list of packages without owner (a post, a ship, a capsule). */
export const validPackList654=(packs:unknown,tick:number,nextId:number,version:number):packs is PostPack654[]=>
  Array.isArray(packs)&&!!packs.length&&packs.length<=POST_PACKS_MAX_654&&!packs.some(p=>!obj(p)||Object.keys(p).some(k=>k!=='building'&&k!=='minifiedId514')||!obj(p.building))
    &&validCaravanBedrollPacks256(packs.map(p=>({...p as object,owner:{type:'inventory',pawnId:1}})),HOLDER,nextId,version,tick);
/** Every identity the extras of a post own: inner building, minified thing,
 * shelf cells, bills, people with their reserved span, animals. */
export function postExtraIds654(post:PostExtrasFields654):number[] {
  const ids=(post.packed654??[]).flatMap(postPackIds654);
  for(const s of post.pawns654??[])if(s.kind==='slave')for(let i=0;i<s.span;i++)ids.push(s.id+i);else ids.push(s.id);
  return ids;
}
function validPawns(value:unknown,nextId:number):value is PostPawn654[] {
  if(!Array.isArray(value)||!value.length||value.length>POST_PAWNS_MAX_654)return false;
  return value.every(s=>obj(s)&&int(s.id,1,nextId-1)&&(s.kind==='animal'
    ?only(s,['kind','id','species','sex'])&&isTradeAnimal407(s.species)&&(s.sex==='female'||s.sex==='male')
    :s.kind==='slave'&&only(s,['kind','id','name','span','value','years','factionId','grams'])&&typeof s.name==='string'&&!!s.name.trim()&&s.name.length<=80
      &&int(s.span,1,POST_SLAVE_SPAN_MAX_654)&&Number(s.id)+s.span<=nextId&&typeof s.value==='number'&&Number.isFinite(s.value)&&s.value>0
      &&int(s.years,0,1000)&&(s.factionId===null||int(s.factionId,1))&&int(s.grams)));
}
/** The three optional fields of a post, absent when empty; identities distinct
 * from the piles' (`ids` receives them). */
export function validPostExtras654(value:Record<string,unknown>,tick:number,nextId:number,version:number,ids:Set<number>):value is Record<string,unknown>&PostExtrasFields654 {
  if(!['packed654','pawns654','units654'].some(k=>Object.hasOwn(value,k)))return true;
  if(!isPostExtras654(version))return false;
  if(Object.hasOwn(value,'packed654')&&!validPackList654(value.packed654,tick,nextId,version))return false;
  if(Object.hasOwn(value,'pawns654')&&!validPawns(value.pawns654,nextId))return false;
  if(Object.hasOwn(value,'units654')){
    const u=value.units654;
    if(!obj(u)||!only(u,['bought','sold'])||!int(u.bought)||!int(u.sold)||u.bought+u.sold===0)return false;
  }
  for(const id of postExtraIds654(value as PostExtrasFields654)){if(!int(id,1,nextId-1)||ids.has(id))return false;ids.add(id);}
  return true;
}
/** Holding the identities of a post (its piles and its extras). */
export const postHoldsId654=(post:PostExtrasFields654&{stock:readonly {id:number}[]},id:number):boolean=>post.stock.some(p=>p.id===id)||postExtraIds654(post).includes(id);
