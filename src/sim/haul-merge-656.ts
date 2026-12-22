import {canMergeEggPile256} from './animal-egg-permission-v256.ts';
import {groundFire} from './fire-rules.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import {automaticallyHaulable} from './mining-rules.ts';
import {isShelfKind,storageCellAccepts,storageCells,type StorageCell} from './shelf-storage.ts';
import {stockpileZoneId} from './stockpile-zones.ts';
import {structureFamily379} from './structure-family-379.ts';
import type {Cell,MaterialPile,World} from './types.ts';

/** ISlotGroup.StorageGroup ?? SlotGroup: one stockpile zone, one linked group
 * of shelves, or one shelf on its own. */
export function storageGroupKeys656(world:Pick<World,'structures'>):(cell:StorageCell)=>string {
 let linked:Map<number,number>|undefined;
 return cell=>{
  if(cell.shelfId===undefined)return `zone:${stockpileZoneId(cell)}`;
  if(!linked){linked=new Map();for(const s of structureFamily379(world,'shelves',isShelfKind))if(s.shelf?.linked286)linked.set(s.id,s.shelf.linked286.groupId);}
  const group=linked.get(cell.shelfId);return group===undefined?`shelf:${cell.shelfId}`:`linked:${group}`;
 };
}
type Entry={pile:MaterialPile;cell:StorageCell};
/** ListerMergeables: the stored stacks that are not full, kept only where one
 * storage holds at least two of the same item. */
function mergeableRows(world:Pick<World,'structures'|'width'>,piles:readonly MaterialPile[],byCell:ReadonlyMap<number,StorageCell>):Entry[][] {
 if(!byCell.size)return [];
 let key:((cell:StorageCell)=>string)|undefined;
 // Most items have one stack in progress at most: names are built after that.
 const partial=new Map<string,Entry[]>();
 for(const pile of piles){
  if(pile.owner.type!=='ground'||pile.quantity>=ITEM_DEFINITIONS[pile.item].stackLimit)continue;
  const cell=byCell.get(pile.owner.z*world.width+pile.owner.x);if(!cell)continue;
  const list=partial.get(pile.item);if(list)list.push({pile,cell});else partial.set(pile.item,[{pile,cell}]);
 }
 const rows:Entry[][]=[];
 for(const list of partial.values()){
  if(list.length<2)continue;
  key??=storageGroupKeys656(world);
  const groups=new Map<string,Entry[]>();
  for(const entry of list){const id=key(entry.cell),row=groups.get(id);if(row)row.push(entry);else groups.set(id,[entry]);}
  for(const row of groups.values())if(row.length>1)rows.push(row);
 }
 return rows;
}
/** WorkGiver_Merge.ShouldSkip, before any path search. */
export function mayMergeStorage656(world:World):boolean {
 const cells=storageCells(world);if(!cells.length)return false;
 return mergeableRows(world,world.piles.filter(automaticallyHaulable),new Map(cells.map(cell=>[cell.z*world.width+cell.x,cell]))).length>0;
}
export interface MergeRead656 {
 /** Loose piles this hauler may take, unforbidden and inside its area. */
 piles:readonly MaterialPile[];
 /** The storage by map cell, in the order of its cells. */
 zones:ReadonlyMap<number,StorageCell>;
 /** Any reservation excludes the thing or the cell (Pawn.CanReserve). */
 pileReserved(pile:MaterialPile):boolean;
 cellReserved(cell:StorageCell):boolean;
 reach(cell:Cell):boolean;
 capacity(cell:StorageCell,pile:MaterialPile):number;
 /** Schema 660: the one stack of a direct order. */
 only?:number;
}
export interface MergeProposal656 {source:MaterialPile;held:MaterialPile;cell:StorageCell;quantity:number}
const at=(pile:MaterialPile):Cell=>pile.owner as unknown as Cell;

/** Core WorkGiver_Merge: a stored stack that is not full goes onto the first
 * stack of the same storage that is at least as large and has room. */
export function mergeProposal656(world:World,pawn:Cell,read:MergeRead656):MergeProposal656|undefined {
 const rows=mergeableRows(world,read.piles,read.zones);if(!rows.length)return;
 // HeldThings walks the cells of the group in order.
 const ordinal=new Map<StorageCell,number>();for(const cell of read.zones.values())ordinal.set(cell,ordinal.size);
 for(const list of rows)list.sort((a,b)=>ordinal.get(a.cell)!-ordinal.get(b.cell)!||a.pile.id-b.pile.id);
 const near=(pile:MaterialPile)=>(at(pile).x-pawn.x)**2+(at(pile).z-pawn.z)**2;
 const sources=rows.flatMap(list=>list.map(entry=>({entry,list}))).sort((a,b)=>near(a.entry.pile)-near(b.entry.pile)||a.entry.pile.id-b.entry.pile.id);
 for(const {entry,list} of sources){
  const source=entry.pile;
  if(read.only!==undefined&&source.id!==read.only||read.pileReserved(source)||read.cellReserved(entry.cell))continue;
  const target=list.find(({pile,cell})=>pile!==source&&cell!==entry.cell&&pile.quantity>=source.quantity&&canMergeEggPile256(pile,source)
   &&!read.pileReserved(pile)&&!read.cellReserved(cell)&&storageCellAccepts(world,cell,source)
   &&!world.fires?.items.some(fire=>groundFire(fire)&&fire.x===cell.x&&fire.z===cell.z)
   &&read.capacity(cell,source)>0&&read.reach(cell));
  if(!target||!read.reach(at(source)))continue;
  const quantity=Math.min(ITEM_DEFINITIONS[source.item].stackLimit-target.pile.quantity,source.quantity,read.capacity(target.cell,source));
  if(quantity>0)return {source,held:target.pile,cell:target.cell,quantity};
 }
 return;
}
