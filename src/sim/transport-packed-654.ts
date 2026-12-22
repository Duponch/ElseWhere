/** Schema 654: packed buildings in transport pods. `Dialog_LoadTransporters`
 * lists `AllReachableColonyItems`, packages included; a hauler carries the
 * package to the pod (`JobDriver_HaulToTransporter`) and the pod holds it like
 * any thing (Core 1.6 facts, rewritten here). The package keeps the one record
 * every owner uses (`PackedFurniture`), under the pod's `packed654` list; its
 * last cell stays as provenance, as for a loose pile. */
import {assignPileOwner} from './pile-index.ts';
import {furnitureSlot} from './furniture-haul-rules.ts';
import {validatePackedFurnitureRecords} from './furniture-transfer-save.ts';
import {groupPackedMassGrams258} from './group-freight-mass-258.ts';
import {packTradeUnitPrice654} from './post-extras-654.ts';
import type {PackedFurniture} from './furniture-rules.ts';
import type {NumericMembershipSink} from './numeric-membership.ts';
import type {Cell,World} from './types.ts';

export const PACKED_PODS_SCHEMA_654=654;
export function podPackedGrams654(packed:readonly PackedFurniture[]|undefined,version:number):number|undefined {
  let grams=0;
  for(const pack of packed??[]){const unit=groupPackedMassGrams258(pack,version);if(unit===undefined)return;grams+=unit;}
  return grams;
}
/** Strict saved shape: only at schema 654 and later, never an empty list. */
export function registerPodPacked654(value:unknown,world:Pick<World,'width'|'height'|'tick'|'nextId'>,version:number,ids:NumericMembershipSink):boolean {
  if(version<PACKED_PODS_SCHEMA_654||!Array.isArray(value)||!value.length||value.length>4096||Object.keys(value).length!==value.length)return false;
  const packs=value as PackedFurniture[];
  if(packs.some(p=>!p||typeof p!=='object'||p.owner?.type!=='ground')||validatePackedFurnitureRecords(packs,world,version,new Set()).length)return false;
  for(const pack of packs){
    if(groupPackedMassGrams258(pack,version)===undefined)return false;
    for(const id of [pack.building.id,...pack.minifiedId514===undefined?[]:[pack.minifiedId514]]){if(ids.has(id))return false;ids.add(id);}
    for(const id of pack.building.shelf?.cells??[]){if(ids.has(id))return false;ids.add(id);}
  }
  return true;
}
/** A free floor slot for each package around the landing, nearest first; none may be left behind. */
export function planPackedDrop654(world:World,packed:readonly PackedFurniture[]|undefined,cells:readonly Cell[],ground:Set<string>):{commit():void}|undefined {
  const placed:{pack:PackedFurniture;cell:Cell}[]=[];
  for(const pack of packed??[]){
    const cell=cells.find(c=>!ground.has(`${c.x},${c.z}`)&&furnitureSlot(world,c));if(!cell)return;
    ground.add(`${cell.x},${cell.z}`);placed.push({pack,cell});
  }
  return {commit(){for(const {pack,cell} of placed){assignPileOwner(pack,{type:'ground',x:cell.x,z:cell.z});world.packed.push(pack);}}};
}
/** `FactionGiftUtility.GetBaseGoodwillChange`: the player's selling price without negotiator nor settlement gain, over 40. */
export const packedGiftValue654=(pack:PackedFurniture):number|undefined=>packTradeUnitPrice654(pack.building,'sell',0,false);
