import { furnitureDropCell } from './furniture-transfer.ts';
import { cancelGroupPreparation } from './group-authority.ts';
import { dropRetainingIdentity } from './ground-placement.ts';
import { setMaterialForbidden256 } from './material-permission-256.ts';
import { refreshStock } from './materials.ts';
import { assignPileOwner } from './pile-index.ts';
import { inHome } from './repairs.ts';
import { carrierOf } from './rescue-state.ts';
import type { Pawn,World } from './types.ts';

/** Schema 577: Pawn.DropAndForbidEverything also empties the inventory. At
 * MakeDowned (outside a bed) and at Kill, a spawned person drops each thing
 * it carries in its inventory near its cell (Pawn_InventoryTracker.
 * DropAllNearPawn, ThingPlaceMode.Near), forbidden outside the home area
 * (SetForbiddenIfOutsideHomeArea). A thing without room stays carried, as a
 * failed TryDrop leaves it in the container. */
export const INCAPACITATION_DROP_SCHEMA_577=577;

/** Dead: the body takes the death cell first (schema 575), the things lie
 * near it. Downed: the person's own cell is a valid Near cell. */
export function dropIncapacitatedInventory577(w:World,pawn:Pawn,skipOrigin:boolean):void {
  if(w.schemaVersion<INCAPACITATION_DROP_SCHEMA_577||!w.pawns.includes(pawn)||carrierOf(w,pawn.id))return;
  const id=pawn.id,dropped=new Set<number>(),droppedPacks=new Set<number>();
  const outside=(x:number,z:number)=>!inHome(w,z*w.width+x);
  for(const pile of w.piles.filter(p=>p.owner.type==='inventory'&&p.owner.pawnId===id)){
    if(!dropRetainingIdentity(w,pile,pawn,false,skipOrigin)||pile.owner.type!=='ground')continue;
    if(outside(pile.owner.x,pile.owner.z))setMaterialForbidden256(pile,true);
    dropped.add(pile.id);
  }
  for(const pack of (w.packed??[]).filter(p=>p.owner.type==='inventory'&&p.owner.pawnId===id)){
    const cell=furnitureDropCell(w,pawn,id);if(!cell||skipOrigin&&cell.x===pawn.x&&cell.z===pawn.z)continue;
    assignPileOwner(pack,{type:'ground',...cell});
    if(pack.minifiedId514!==undefined&&outside(cell.x,cell.z))pack.forbidden514=true;
    droppedPacks.add(pack.building.id);
  }
  if(!dropped.size&&!droppedPacks.size)return;
  // The ground wood and food stock is a derived count of the physical piles.
  if(dropped.size)refreshStock(w);
  // The things are no longer carried: personal food and pending unloading
  // lists only name what the person still holds.
  if(pawn.visitor)pawn.visitor.personalFoodIds=pawn.visitor.personalFoodIds.filter(f=>!dropped.has(f));
  const group=w.group as {phase?:string;pendingPileIds?:number[];pendingPackedIds?:number[]}|undefined;
  if(group?.phase!=='unloading'||!Array.isArray(group.pendingPileIds))return;
  group.pendingPileIds=group.pendingPileIds.filter(p=>!dropped.has(p));
  if(Array.isArray(group.pendingPackedIds)){group.pendingPackedIds=group.pendingPackedIds.filter(p=>!droppedPacks.has(p));if(!group.pendingPackedIds.length)delete group.pendingPackedIds;}
  // Nothing left to unload: the group ends as its driver would end it.
  if(!group.pendingPileIds.length&&!group.pendingPackedIds?.length)cancelGroupPreparation(w);
}
