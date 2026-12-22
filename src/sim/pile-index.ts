import {MINIGUN_MOVE_OFFSET_401} from './firearms-401.ts';
import {isCoreDrug395} from './core-drugs-395.ts';
import {APPAREL} from './apparel-definitions.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import type {ApparelItem} from './apparel-definitions.ts';
import type {MaterialPile,World} from './types.ts';
import {terrainJournalReadOwner} from './terrain-read-scope.ts';
import {markPileIdentityUnknownWrite} from './pile-identity-directory.ts';

/* Pile index (chantier 4, 10–11 November 2026).
 *
 * Many systems scanned every pile (about 1 800 on Les Forges) for the piles of
 * one cell or one wearer, on every step of every actor. This index answers
 * those questions from per-cell and per-wearer tables, inside a simulation
 * step only (withPileIndexScope, opened by the engine's step entry points).
 *
 * Contract, inside a scope:
 *  - a pile's `owner` object is never edited in place: a move assigns a new
 *    owner object, through assignPileOwner (which also marks the write);
 *  - any other in-place write to what the index reads (a pile's `kind` or
 *    `item`, an element replaced by index) calls markPileWrite;
 *  - push/splice change the array length or its first or last element.
 * Outside a scope every reader scans, as before. At the start of each
 * outermost scope, and after any marked write or change of length, an index
 * is first checked against the piles, owners, kinds and items it was built
 * from (identity), so writes made between steps (tests, loaders, commands)
 * need no mark; piles pushed since are added, anything else rebuilds it.
 * setPileIndexVerification(true) makes every indexed answer recompute the
 * scan and throw on a difference, which exposes an unmarked write. */

let epoch=0,scopeDepth=0,generation=0;
/** Marks an in-place write to a pile's owner, kind or item, or to the array. */
export function markPileWrite():void {epoch++;markPileIdentityUnknownWrite();}
/** `target.owner = owner`, then markPileWrite; returns `owner` like the assignment. */
export function assignPileOwner<T extends {owner:unknown}>(target:T,owner:T['owner']):T['owner'] {markPileContentWrite379(target).owner=owner;epoch++;return owner;}
/** Runs `step` with pile indexes available; nested scopes share the outermost one. */
export function withPileIndexScope<R>(step:()=>R):R {
  if(scopeDepth===0)generation++;
  scopeDepth++;
  try{return step();}finally{scopeDepth--;}
}
export let verifyPileIndex=false;
export function setPileIndexVerification(on:boolean):void {verifyPileIndex=on;}
export const PILE_CHUNK=1,PILE_MATERIAL_FLOOR=2;
/** The ground piles that slow travel as a material floor, by schema (furniture-travel). */
export const materialFloorPile=(version:number,kind:string):boolean=>version>=29&&kind==='steel'||version>=32&&kind==='blocks'||version>=41&&kind==='component'||version>=123&&(kind==='gold'||kind==='plasteel'||kind==='advanced-component');

export interface PileIndex {
  readonly width:number;readonly height:number;readonly version:number;
  /** Ground piles of each in-map cell, in array order. */
  readonly groundAt:ReadonlyMap<number,readonly MaterialPile[]>;
  /** Number of ground piles outside the map (absent from groundAt): a reader
   * keyed by `z*width+x` scans instead while there is any. */
  readonly groundOutside:number;
  /** PILE_CHUNK / PILE_MATERIAL_FLOOR of the in-map ground piles of each cell. */
  readonly groundFacts:Uint8Array;
  /** Every ground chunk pile (any position), in array order. */
  readonly groundChunks:readonly MaterialPile[];
  /** Every ground material-floor pile (any position), in array order. */
  readonly groundMaterialFloors:readonly MaterialPile[];
  /** Every ground pile of slag (item 'slag-steel-chunk', any position), in array order. */
  readonly groundSlag:readonly MaterialPile[];
  /** Ground food and corpses, including a public off-map entry, in source order. */
  readonly groundFood:readonly MaterialPile[];
  /** Sum of worn apparel move offsets per integer wearer id, added in array order from 0. */
  readonly wornOffsets:ReadonlyMap<number,number>;
  /** Wearers with an apparel pile whose item has no apparel definition: readers scan (and throw as before). */
  readonly undefinedWorn:ReadonlySet<number>;
  /** Apparel piles per integer wearer id, in array order. */
  readonly worn:ReadonlyMap<number,readonly MaterialPile[]>;
  /** First equipment pile per integer pawn id, in array order. */
  readonly equipment:ReadonlyMap<number,MaterialPile>;
  /** Living references, in source order. Changes of quantity stay live. */
  readonly delivered?:ReadonlyMap<number,readonly MaterialPile[]>;
  readonly carried?:ReadonlyMap<number,readonly MaterialPile[]>;
  /** Personal inventories, by integer owner id (schema 657 idle decisions). */
  readonly inventory657?:ReadonlyMap<number,readonly MaterialPile[]>;
  /** Chemical source identity only. Quantity and accessibility stay live. */
  readonly beerPiles:readonly MaterialPile[];
  readonly ambrosiaPiles:readonly MaterialPile[];
  readonly shieldBelts396?:ReadonlyMap<number,MaterialPile>;
  readonly coreDrugPiles395?:readonly MaterialPile[];
  readonly joyFoodPiles394:readonly MaterialPile[];
}
interface Entry extends PileIndex {
  owner?:object;
  generation:number;epoch:number;length:number;first:MaterialPile|undefined;last:MaterialPile|undefined;groundOutside:number;
  readonly groundAt:Map<number,MaterialPile[]>;readonly groundChunks:MaterialPile[];readonly groundMaterialFloors:MaterialPile[];readonly groundSlag:MaterialPile[];readonly groundFood:MaterialPile[];
  readonly wornOffsets:Map<number,number>;readonly undefinedWorn:Set<number>;readonly worn:Map<number,MaterialPile[]>;readonly equipment:Map<number,MaterialPile>;
  delivered?:Map<number,MaterialPile[]>;carried?:Map<number,MaterialPile[]>;inventory657?:Map<number,MaterialPile[]>;
  shieldBelts396?:Map<number,MaterialPile>;
  coreDrugPiles395?:MaterialPile[];
  readonly beerPiles:MaterialPile[];readonly ambrosiaPiles:MaterialPile[];
  readonly joyFoodPiles394:MaterialPile[];
  /** pile, owner, kind, item of each indexed pile, in array order. */
  readonly seen:unknown[];
}
const entries=new WeakMap<readonly MaterialPile[],Entry>();
interface GroundFactsCapture379 {readonly owner:object;readonly facts:Uint8Array;readonly mask:number}
const groundMasks379=new WeakMap<PileIndex,number>(),groundCaptures379=new WeakMap<PileIndex,GroundFactsCapture379>();
const groundChunkOrder379=new WeakMap<object,readonly number[]>();
/** An immutable navigation capture of the index's real facts. Quantity-only
 * pile changes and appends that do not change a cell retain the same snapshot;
 * actual fact changes retire it at their source. Public reads copy afresh. */
export function capturePileGroundFacts379(index:PileIndex):{readonly facts:Uint8Array;readonly mask:number} {
  const owner=terrainJournalReadOwner(),known=groundMasks379.get(index);
  if(owner&&known!==undefined){const capture=groundCaptures379.get(index);if(capture?.owner===owner)return capture;const next={owner,facts:index.groundFacts.slice(),mask:known};groundCaptures379.set(index,next);return next;}
  groundCaptures379.delete(index);const facts=index.groundFacts.slice();let mask=0;for(const flags of facts)mask|=flags;return {facts,mask};
}
/** Original first chunk cell order for a navigation capture's set iteration.
 * Additional piles on an already flagged cell do not change this order; a
 * changed indexed fact/owner receives a new capture. The stored ordinals are
 * detached from the pile records, so iteration on an old search is exact. */
export function captureGroundChunkOrder379(index:PileIndex,capture:object):readonly number[] {
 let cells=groundChunkOrder379.get(capture);if(cells)return cells;
 const ordered=new Set<number>();for(const pile of index.groundChunks)if(pile.owner.type==='ground')ordered.add(pile.owner.z*index.width+pile.owner.x);
 cells=[...ordered];groundChunkOrder379.set(capture,cells);return cells;
}
let lastPiles:readonly MaterialPile[]|undefined,lastEntry:Entry|undefined;
const inMap=(x:number,z:number,width:number,height:number)=>Number.isInteger(x)&&Number.isInteger(z)&&x>=0&&z>=0&&x<width&&z<height;
/** True when the first `count` piles are the ones indexed, with the same owner, kind and item. */
function unchanged(piles:readonly MaterialPile[],seen:readonly unknown[],count:number):boolean {
  for(let i=0,j=0;i<count;i++,j+=4){const p=piles[i]!;if(p!==seen[j]||p.owner!==seen[j+1]||p.kind!==seen[j+2]||p.item!==seen[j+3])return false;}
  return true;
}
/** Adds piles[from..] to `e`, in array order: the same result as building with them. */
function add(e:Entry,piles:readonly MaterialPile[],from:number):void {
  const {width,height,version,groundAt,groundFacts,groundChunks,groundMaterialFloors,groundSlag,groundFood,wornOffsets,undefinedWorn,worn,equipment,beerPiles,ambrosiaPiles,joyFoodPiles394,seen}=e;
  const joyFoodAvailable=version>=394;
  for(let n=piles.length,k=from;k<n;k++){
    const p=piles[k]!,owner=p.owner;seen.push(p,owner,p.kind,p.item);
    if(version>=383){if(p.kind==='beer'&&p.item==='beer')beerPiles.push(p);else if(p.kind==='drug'){if(p.item==='ambrosia')ambrosiaPiles.push(p);else if(version>=395&&isCoreDrug395(p.item))(e.coreDrugPiles395??=[]).push(p);}}
    if(joyFoodAvailable&&p.kind==='food'&&(p.item==='insect-jelly'||p.item==='chocolate'))joyFoodPiles394.push(p);
    if(owner.type==='ground'){
      const chunk=version>=28&&p.kind==='chunk',floor=materialFloorPile(version,p.kind);
      if(chunk)groundChunks.push(p);
      if(floor)groundMaterialFloors.push(p);
      if(p.item==='slag-steel-chunk')groundSlag.push(p);
      if(p.kind==='food'||p.kind==='corpse')groundFood.push(p);
      if(inMap(owner.x,owner.z,width,height)){
        const i=owner.z*width+owner.x,list=groundAt.get(i);if(list)list.push(p);else groundAt.set(i,[p]);
        const flags=groundFacts[i]!|(chunk?PILE_CHUNK:0)|(floor?PILE_MATERIAL_FLOOR:0);
        if(flags!==groundFacts[i]){groundFacts[i]=flags;groundMasks379.set(e,(groundMasks379.get(e)??0)|flags);groundCaptures379.delete(e);}
      }else e.groundOutside++;
    }else if(owner.type==='apparel'){
      if(Number.isInteger(owner.pawnId)){
        if(p.item==='shield-belt')(e.shieldBelts396??=new Map()).set(owner.pawnId,p);
        const list=worn.get(owner.pawnId);if(list)list.push(p);else worn.set(owner.pawnId,[p]);
        const definition=Object.hasOwn(APPAREL,p.item)?APPAREL[p.item as ApparelItem]:undefined;
        if(definition)wornOffsets.set(owner.pawnId,(wornOffsets.get(owner.pawnId)??0)+definition.moveOffset);else undefinedWorn.add(owner.pawnId);
      }
    }else if(owner.type==='equipment'){
      if(Number.isInteger(owner.pawnId)&&!equipment.has(owner.pawnId)){
        equipment.set(owner.pawnId,p);
        if(p.item==='minigun'&&version>=401)wornOffsets.set(owner.pawnId,(wornOffsets.get(owner.pawnId)??0)+MINIGUN_MOVE_OFFSET_401);
      }
    }else if(owner.type==='job'){
      const delivered=e.delivered??=new Map();
      const list=delivered.get(owner.jobId);if(list)list.push(p);else delivered.set(owner.jobId,[p]);
    }else if(owner.type==='pawn'){
      const carried=e.carried??=new Map();
      const list=carried.get(owner.pawnId);if(list)list.push(p);else carried.set(owner.pawnId,[p]);
    }else if(owner.type==='inventory'){
      const inventory=e.inventory657??=new Map();
      const list=inventory.get(owner.pawnId);if(list)list.push(p);else inventory.set(owner.pawnId,[p]);
    }
  }
}
function build(world:World):Entry {
  const piles=world.piles,width=world.width,height=world.height;
  const e:Entry={width,height,version:world.schemaVersion,groundAt:new Map(),groundFacts:new Uint8Array(width*height),groundChunks:[],groundMaterialFloors:[],groundSlag:[],groundFood:[],
    wornOffsets:new Map(),undefinedWorn:new Set(),worn:new Map(),equipment:new Map(),beerPiles:[],ambrosiaPiles:[],joyFoodPiles394:[],seen:[],
    generation,owner:terrainJournalReadOwner(),epoch,length:piles.length,first:piles[0],last:piles[piles.length-1],groundOutside:0};
  groundMasks379.set(e,0);add(e,piles,0);
  return e;
}
function current(e:Entry,piles:readonly MaterialPile[],n:number):Entry {
  e.generation=generation;e.owner=terrainJournalReadOwner();e.epoch=epoch;e.length=n;e.first=piles[0];e.last=piles[n-1];
  lastPiles=piles;lastEntry=e;return e;
}
/** The index of `world`'s piles, or undefined outside a simulation step. */
export function pileIndex(world:World):PileIndex|undefined {
  if(!scopeDepth){
    // A public reader can be interleaved with direct fixture edits; it ends
    // the exclusive owner's witness, just like an ordinary scoped read.
    const e=world.piles===lastPiles?lastEntry:entries.get(world.piles);if(e)e.owner=undefined;
    return undefined;
  }
  const piles=world.piles,n=piles.length;
  let e=piles===lastPiles?lastEntry:entries.get(piles);
  if(e&&e.width===world.width&&e.height===world.height&&e.version===world.schemaVersion){
    // The exclusive Worker has no mutable caller between clock tasks. Its
    // owner admits exactly the same marked-write contract across generations;
    // public calls (no owner) still validate every new outermost scope.
    const owner=terrainJournalReadOwner(),sameObservation=e.generation===generation||owner!==undefined&&e.owner===owner;
    if(sameObservation&&e.epoch===epoch&&e.length===n&&e.first===piles[0]&&e.last===piles[n-1]){
      if(verifyPileIndex&&e.generation!==generation&&!unchanged(piles,e.seen,n))pileIndexMismatch('owned pile membership');
      e.generation=generation;
      if(e!==lastEntry){lastPiles=piles;lastEntry=e;}
      return e;
    }
    // Checked against what it was built from; piles pushed since are added.
    if(n>=e.length&&unchanged(piles,e.seen,e.length)){if(n>e.length)add(e,piles,e.length);return current(e,piles,n);}
  }
  e=build(world);entries.set(piles,e);return current(e,piles,n);
}
/** Throws when an indexed answer differs from the scan (verification mode). */
export function pileIndexMismatch(what:string):never {throw Error(`Unmarked pile write: ${what} differs from the scan`);}
const NO_PILES:readonly MaterialPile[]=[];
export function indexedDeliveredPiles(world:World,jobId:number):readonly MaterialPile[]|undefined {
  const index=Number.isSafeInteger(jobId)?pileIndex(world):undefined;
  if(!index)return;
  const rows=index.delivered?.get(jobId)??NO_PILES;
  if(verifyPileIndex){
    const scanned=world.piles.filter(p=>p.owner.type==='job'&&p.owner.jobId===jobId);
    if(rows.length!==scanned.length||rows.some((p,i)=>p!==scanned[i]))pileIndexMismatch('delivered piles');
  }
  return rows;
}
export function indexedCarriedPiles(world:World,pawnId:number):readonly MaterialPile[]|undefined {
  const index=Number.isSafeInteger(pawnId)?pileIndex(world):undefined;
  if(!index)return;
  const rows=index.carried?.get(pawnId)??NO_PILES;
  if(verifyPileIndex){
    const scanned=world.piles.filter(p=>p.owner.type==='pawn'&&p.owner.pawnId===pawnId);
    if(rows.length!==scanned.length||rows.some((p,i)=>p!==scanned[i]))pileIndexMismatch('carried piles');
  }
  return rows;
}
/** The person's own things, in pile order; a scan when no index applies. */
export function inventoryPiles657(world:World,pawnId:number):readonly MaterialPile[] {
  const index=Number.isSafeInteger(pawnId)?pileIndex(world):undefined;
  const scan=()=>world.piles.filter(p=>p.owner.type==='inventory'&&p.owner.pawnId===pawnId);
  if(!index)return scan();
  const rows=index.inventory657?.get(pawnId)??NO_PILES;
  if(verifyPileIndex){
    const scanned=scan();
    if(rows.length!==scanned.length||rows.some((p,i)=>p!==scanned[i]))pileIndexMismatch('inventory piles');
  }
  return rows;
}
export function indexedGroundFood(world:World):readonly MaterialPile[]|undefined {
  const rows=pileIndex(world)?.groundFood;
  if(rows&&verifyPileIndex){
    const scanned=world.piles.filter(p=>p.owner.type==='ground'&&(p.kind==='food'||p.kind==='corpse'));
    if(rows.length!==scanned.length||rows.some((p,i)=>p!==scanned[i]))pileIndexMismatch('ground food');
  }
  return rows;
}
export function recreationFoodPiles394(world:World):readonly MaterialPile[]{
 if(world.schemaVersion<394)return NO_PILES;
 const indexed=pileIndex(world)?.joyFoodPiles394;
 if(indexed&&!verifyPileIndex)return indexed;
 const scanned=world.piles.filter(p=>p.kind==='food'&&(p.item==='insect-jelly'||p.item==='chocolate'));
 if(indexed&&(indexed.length!==scanned.length||indexed.some((p,i)=>p!==scanned[i])))pileIndexMismatch('joy food source');
 return scanned;
}
const EMPTY_DRUG_PILES_395:readonly MaterialPile[]=Object.freeze([]);
export function coreDrugPiles395(world:World):readonly MaterialPile[]{
  const index=pileIndex(world),indexed=index?.coreDrugPiles395??EMPTY_DRUG_PILES_395;
  if(index&&!verifyPileIndex)return indexed;
  const scanned=world.piles.filter(p=>p.kind==='drug'&&isCoreDrug395(p.item));
  if(index&&(indexed.length!==scanned.length||indexed.some((p,i)=>p!==scanned[i])))pileIndexMismatch('Core drug sources');
  return scanned;
}

/** Shared exact index for the chemical decision owners. Outside a scope, an
 * arbitrary caller remains free to replace pile identities without a mark. */
export function chemicalPiles383(world:World,item:'beer'|'ambrosia'):readonly MaterialPile[]{
 const index=world.schemaVersion>=383?pileIndex(world):undefined,indexed=index&&(item==='beer'?index.beerPiles:index.ambrosiaPiles);
 if(indexed&&!verifyPileIndex)return indexed;
 const scanned=world.piles.filter(p=>p.item===item&&p.kind===(item==='beer'?'beer':'drug'));
 if(indexed&&(indexed.length!==scanned.length||indexed.some((p,i)=>p!==scanned[i])))pileIndexMismatch('chemical source');
 return scanned;
}
/** `world.piles.filter(p=>p.owner.type==='apparel'&&p.owner.pawnId===pawnId)`,
 * from the index inside a step (do not modify the returned list). */
export function indexedWornShield396(world:World,pawnId:number):MaterialPile|undefined {
 const index=pileIndex(world),belt=index?.shieldBelts396?.get(pawnId);
 if(index&&!verifyPileIndex)return belt;
 const scanned=world.piles.find(p=>p.item==='shield-belt'&&p.owner.type==='apparel'&&p.owner.pawnId===pawnId);
 if(index&&belt!==scanned)pileIndexMismatch('shield belt');
 return scanned;
}
export function wornPiles(world:World,pawnId:number):readonly MaterialPile[] {
  const index=Number.isInteger(pawnId)?pileIndex(world):undefined;
  const indexed=index?index.worn.get(pawnId)??NO_PILES:undefined;
  if(indexed&&!verifyPileIndex)return indexed;
  const scanned=world.piles.filter(p=>p.owner.type==='apparel'&&p.owner.pawnId===pawnId);
  if(indexed&&(indexed.length!==scanned.length||indexed.some((p,i)=>p!==scanned[i])))pileIndexMismatch('worn apparel');
  return scanned;
}
