import {STORAGE_FILTER_TREE,storageNodeLeaves,storageTreePermissions,type StorageLeafId} from './storage-filter-tree';
import type {StorageFilters} from '../sim/types';
import type {ItemId} from '../sim/items';

/** Core ThingFilter.SetFromPreset, read on the category tree of the catalogue:
 * an item added to the game follows its category without a list to maintain.
 * DefaultStockpile: Foods, Manufactured, ResourcesRaw, Items, Buildings,
 * Weapons, Apparel (BodyParts lie under Manufactured here). Uprooted plants,
 * chunks and corpses are left out. DumpingStockpile: Corpses and Chunks. */
export type StoragePreset='stockpile'|'dumping';
const BRANCHES:Readonly<Record<StoragePreset,readonly string[]>>=Object.freeze({
  stockpile:['foods','manufactured','raw-resources','objects','buildings','weapons','apparel'],
  dumping:['corpses','chunks'],
});
export interface StoragePresetSettings {priority:number;filters:StorageFilters;items?:Partial<Record<ItemId,boolean>>}
/** StoragePriority.Normal; a fresh object each time, since a settings panel edits it. */
export function storagePreset(preset:StoragePreset):StoragePresetSettings {
  const selected=new Set<StorageLeafId>();
  for(const id of BRANCHES[preset]){
    const node=STORAGE_FILTER_TREE.find(branch=>branch.id===id);if(!node)throw new Error(`Unknown storage category: ${id}`);
    for(const leaf of storageNodeLeaves(node))selected.add(leaf);
  }
  const {filters,items}=storageTreePermissions(selected);
  return {priority:2,filters,...(items?{items}:{})};
}
