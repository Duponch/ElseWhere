import {isAnimalMeat} from './biome-items.ts';
import {isArtRecipe} from './art-rules.ts';
import {isDisposalRecipe} from './burn-apparel-content.ts';
import {ITEM_DEFINITIONS,type ItemId} from './items.ts';
import {isRecipeProduct,stationRecipe,type ProductionRecipe} from './production-recipes.ts';
import {isShelfKind,shelfFixedAccepts,shelfStorageCells,storageCells,type StorageCell} from './shelf-storage.ts';
import {storageAccepts} from './storage-filters.ts';
import {stockpileZoneId} from './stockpile-zones.ts';
import {structureFamily379} from './structure-family-379.ts';
import {targetBuildingPlayerUse263} from './world-target-building-263.ts';
import type {CookingBill} from './cooking-types.ts';
import type {World} from './types.ts';

/** Schema 656: BillStoreModeDefOf.SpecificStockpile (`store656`) and the group
 * a target count reads alone (`count656`, Core includeGroup). A reference
 * names a stockpile zone, one shelf on its own or a group of linked shelves
 * (ISlotGroup: a SlotGroup or a StorageGroup). */
export const BILL_STORES_SCHEMA_656=656;
export type BillStoreRef656={kind:'zone'|'shelf'|'linked';id:number};

export function validBillStoreRef656(value:unknown):value is BillStoreRef656 {
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.getPrototypeOf(value)!==Object.prototype)return false;
 const keys=Reflect.ownKeys(value);if(keys.length!==2)return false;
 for(const key of ['kind','id']){const d=Object.getOwnPropertyDescriptor(value,key);if(!d||!d.enumerable||!Object.hasOwn(d,'value'))return false;}
 const ref=value as BillStoreRef656;
 return (ref.kind==='zone'||ref.kind==='shelf'||ref.kind==='linked')&&Number.isSafeInteger(ref.id)&&ref.id>0;
}
/** Both optional fields of a bill, refused before schema 656. */
export function validBillStores656(bill:object,version:number):boolean {
 for(const key of ['store656','count656']){
  if(!(key in bill))continue;
  const d=Object.getOwnPropertyDescriptor(bill,key);
  if(version<BILL_STORES_SCHEMA_656||!d||!d.enumerable||!Object.hasOwn(d,'value')||!validBillStoreRef656(d.value))return false;
 }
 // A specific stockpile is a way to store, never to drop.
 return !Object.hasOwn(bill,'store656')||(bill as CookingBill).destination==='stockpile';
}
type StoreWorld=Pick<World,'stockpiles'|'structures'>&Partial<Pick<World,'schemaVersion'|'worldFactions'>>;

/** The cells of the referenced group, or none once it is gone. */
export function billStoreCells656(world:StoreWorld,ref:BillStoreRef656):StorageCell[] {
 if(ref.kind==='zone')return world.stockpiles.filter(cell=>stockpileZoneId(cell)===ref.id);
 return structureFamily379(world,'shelves',isShelfKind)
  .filter(s=>(ref.kind==='shelf'?s.id===ref.id:s.shelf?.linked286?.groupId===ref.id)&&targetBuildingPlayerUse263(world,s)).flatMap(shelfStorageCells);
}
export const billStoreExists656=(world:StoreWorld,ref:BillStoreRef656):boolean=>billStoreCells656(world,ref).length>0;

/** The map cells of the group, for a counter that walks the piles. */
export const billStoreCellSet656=(world:StoreWorld&Pick<World,'width'>,ref:BillStoreRef656):ReadonlySet<number>=>new Set(billStoreCells656(world,ref).map(cell=>cell.z*world.width+cell.x));
/** Dialog_BillConfig offers the counting group for a recipe with one product;
 * butchering and stone cutting keep their own counter, and destruction has
 * nothing to count. */
export const supportsCountStore656=(recipe:ProductionRecipe):boolean=>recipe!=='butcher-creature'&&recipe!=='stone-blocks'
 &&recipe!=='smelt-or-destroy'&&recipe!=='smelt-slag'&&recipe!=='smelt-weapon'&&recipe!=='smelt-apparel'&&recipe!=='cremate-corpse'&&!isDisposalRecipe(recipe);
/** RecipeWorkerCounter.CanPossiblyStore: the filters of the group, whatever
 * room it has left. */
export function billStoreAccepts656(cells:readonly StorageCell[],recipe:ProductionRecipe):boolean {
 const cell=cells[0];if(!cell)return false;
 if(isArtRecipe(recipe))return cell.shelfId===undefined&&!!cell.filters.furniture;
 const products=(Object.keys(ITEM_DEFINITIONS) as ItemId[]).filter(item=>recipe==='butcher-creature'?isAnimalMeat(item):isRecipeProduct(recipe,item));
 const accepted=(item:ItemId)=>(cell.bookcase?ITEM_DEFINITIONS[item].kind==='book':cell.shelfId===undefined||shelfFixedAccepts(item))&&storageAccepts(cell,item);
 // Meat and stone are categories in Core: every kind must be accepted.
 return recipe==='butcher-creature'||recipe==='stone-blocks'?products.every(accepted):products.some(accepted);
}
/** Every group a bill may name, by priority (AllGroupsListInPriorityOrder);
 * linked shelves appear once, as their group. */
export function billStoreGroups656(world:StoreWorld):{ref:BillStoreRef656;cells:StorageCell[];priority:number}[] {
 const groups=new Map<string,{ref:BillStoreRef656;cells:StorageCell[];priority:number}>(),linked=new Map<number,number>();
 for(const s of structureFamily379(world,'shelves',isShelfKind))if(s.shelf?.linked286)linked.set(s.id,s.shelf.linked286.groupId);
 for(const cell of storageCells(world)){
  const group=cell.shelfId===undefined?undefined:linked.get(cell.shelfId);
  const ref:BillStoreRef656=cell.shelfId===undefined?{kind:'zone',id:stockpileZoneId(cell)}:group===undefined?{kind:'shelf',id:cell.shelfId}:{kind:'linked',id:group};
  const key=`${ref.kind}:${ref.id}`,known=groups.get(key);
  if(known)known.cells.push(cell);else groups.set(key,{ref,cells:[cell],priority:cell.priority});
 }
 return [...groups.values()].sort((a,b)=>b.priority-a.priority);
}
/** Bill_Production.ValidateSettings: a deleted storage makes the bill drop
 * its products on the floor, a deleted counting group counts everything. */
export function validateBillStore656(world:World,bill:CookingBill):string[] {
 const messages:string[]=[];
 if(bill.store656&&!billStoreExists656(world,bill.store656)){
  delete bill.store656;bill.destination='drop';
  messages.push('La réserve choisie pour une facture n’existe plus : ses produits seront déposés au sol.');
 }
 if(bill.count656&&!billStoreExists656(world,bill.count656)){
  delete bill.count656;
  messages.push('La réserve comptée par une facture n’existe plus : la facture compte de nouveau toute la colonie.');
 }
 return messages;
}
export function validateBillStores656(world:World,notify:(message:string)=>void):void {
 if(Number(world.schemaVersion)<BILL_STORES_SCHEMA_656)return;
 for(const station of structureFamily379(world,'bill-stations',kind=>stationRecipe({kind})!==null))for(const bill of station.bills??[])
  if(bill.store656||bill.count656)for(const message of validateBillStore656(world,bill))notify(message);
}
