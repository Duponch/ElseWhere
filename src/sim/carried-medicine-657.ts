/** Core HealthAIUtility.FindBestMedicine beyond the ground: the medicine the
 * healer carries is preferred at equal potency, and a colony animal's pack is
 * searched when neither the healer nor the map has any. */
import {allowedAreaAllows} from './allowed-area-state.ts';
import {formingCaravanAnimalIds566} from './forming-caravan-566.ts';
import {reservedSource} from './materials.ts';
import {materialAllowedForPlayer256} from './material-permission-256.ts';
import {isMedicine,MEDICINES,type MedicineItem} from './medicine-rules.ts';
import {inventoryPiles657} from './pile-index.ts';
import {adjacent,routeToJob,type Reachability} from './pathfinding.ts';
import {isPlayerHomeMap} from './player-home-map.ts';
import {heldByTravel657} from './travel-hold-657.ts';
import type {Cell,MaterialPile,Pawn,World} from './types.ts';

type Allowed=(item:MedicineItem)=>boolean;
/** Core Toils_Tend.MaxMedicineReservations concerns shared ground stacks; a
 * carried stack has the same reservation rule through its quantity. */
const available=(world:World)=>Number(world.schemaVersion)>=657;
export const medicinePotency657=(pile:Pick<MaterialPile,'item'>):number=>isMedicine(pile.item)?MEDICINES[pile.item].potency:0;

/** `cargo` is what a hauling animal has in its mouth: Core keeps it apart from
 * the pack (carryTracker). */
function bestIn(world:World,holderId:number,allowed:Allowed,cargo?:number|null):MaterialPile|undefined {
 let best:MaterialPile|undefined;
 for(const pile of inventoryPiles657(world,holderId)){
  if(pile.id===cargo||!isMedicine(pile.item)||pile.forbidden||!materialAllowedForPlayer256(pile)||!allowed(pile.item)||pile.quantity<=reservedSource(world,pile.id))continue;
  if(!best||medicinePotency657(pile)>medicinePotency657(best))best=pile;
 }
 return best;
}
/** The healer's own best medicine; a traveller's pack is left to the trip. */
export function healerMedicine657(world:World,healer:Pawn,allowed:Allowed):MaterialPile|undefined {
 if(!available(world)||heldByTravel657(world,healer.id)&&isPlayerHomeMap(world))return;
 return bestIn(world,healer.id,allowed);
}
const usableAnimal=(world:World,id:number,forming=formingCaravanAnimalIds566(world))=>!forming?.has(id)
 &&!(world.group&&'animalIds'in world.group&&Array.isArray(world.group.animalIds)&&world.group.animalIds.includes(id)&&isPlayerHomeMap(world));
export function packAnimalMedicine657(world:World,healer:Pawn,allowed:Allowed,reach:Reachability):{pile:MaterialPile;path:Cell[]}|undefined {
 if(!available(world))return;
 let best:{pile:MaterialPile;path:Cell[]}|undefined;
 for(const animal of world.wildlife?.animals??[]){
  if(!animal.domestic||animal.state==='dead'||!inventoryPiles657(world,animal.id).length||!usableAnimal(world,animal.id))continue;
  const pile=bestIn(world,animal.id,allowed,animal.haul?.carryPileId);
  if(!pile||best&&medicinePotency657(best.pile)>=medicinePotency657(pile)||!allowedAreaAllows(world,healer,animal))continue;
  const path=routeToJob(world,animal,reach,true);if(path)best={pile,path};
 }
 return best;
}
/** Where a chosen dose is taken: its cell on the map, the bedside for the
 * healer's own pack (Core picks it from the pack there), beside the animal.
 * Undefined once the source no longer answers. */
export function medicinePlace657(world:World,healer:Pawn,pile:MaterialPile,bedside:Cell):{at:Cell;exact:boolean}|undefined {
 const owner=pile.owner;
 if(owner.type==='ground')return {at:owner,exact:false};
 if(owner.type!=='inventory'||!available(world))return;
 if(owner.pawnId===healer.id)return heldByTravel657(world,healer.id)&&isPlayerHomeMap(world)?undefined:{at:bedside,exact:true};
 const animal=world.wildlife?.animals.find(a=>a.id===owner.pawnId);
 return animal?.domestic&&animal.state!=='dead'&&animal.haul?.carryPileId!==pile.id&&usableAnimal(world,animal.id)?{at:animal,exact:false}:undefined;
}
export const atMedicine657=(healer:Pawn,place:{at:Cell;exact:boolean}):boolean=>healer.x===place.at.x&&healer.z===place.at.z||!place.exact&&adjacent(healer,place.at);
