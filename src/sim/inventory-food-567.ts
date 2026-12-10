import {pawnWorldGroup} from './world-map-context.ts';
import {formingCaravanAnimalIds566} from './forming-caravan-566.ts';
import {ticksUntilRot} from './food-preservation.ts';
import {pileFoodScore} from './food-selection.ts';
import {selfFoodPermission299} from './human-ingestion-clock299.ts';
import {reservedSource} from './materials.ts';
import {mealQuantity,type ItemId} from './items.ts';
import {TICKS_PER_DAY} from './types.ts';
import type {MaterialPile,Pawn,World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';

/** Schema 567: a pawn eats from its own inventory, then from a pack animal's,
 * as Core's FoodUtility.TryFindBestFoodSourceFor (canUseInventory,
 * canUsePackAnimalInventory) does for JobGiver_GetFood. */
export const INVENTORY_FOOD_SCHEMA_567=567;
/** Core's 32-point optimality penalty of inventory food against map food. */
export const INVENTORY_FOOD_PENALTY_567=32;

/** Elsewhere foods whose Core preferability is MealAwful to MealLavish
 * (Items_Food.xml, Items_Resource_AnimalProduct.xml). Raw food, eggs, kibble
 * and chocolate are RawBad, RawTasty or DesperateOnly. */
const MEAL_ITEMS_567:ReadonlySet<ItemId>=new Set<ItemId>(['nutrient-paste-meal','survival-meal','simple-meal','fine-meal','vegetarian-fine-meal','carnivore-fine-meal','lavish-meal','vegetarian-lavish-meal','carnivore-lavish-meal','pemmican','insect-jelly'] as ItemId[]);
export const inventoryMeal567=(item:ItemId):boolean=>MEAL_ITEMS_567.has(item);

/** Inventory goods still owned by a local group (forming caravan, unloading
 * arrival) are counted again at departure or unloading: Elsewhere does not
 * let them be eaten, an adaptation (Core would eat them). */
function groupHeld567(w:World,holderId:number,forming:ReadonlySet<number>|undefined):boolean {
 return !!pawnWorldGroup(w,holderId)||(w.group?'memberIds'in w.group&&w.group.memberIds.includes(holderId):false)||!!forming?.has(holderId);
}
function eatable567(w:World,pile:MaterialPile,eater:Pawn,allowed:readonly string[],meal:boolean):boolean {
 return pile.kind==='food'&&allowed.includes(pile.item)&&selfFoodPermission299(pile,false)&&(!meal||inventoryMeal567(pile.item))
  &&mealQuantity(eater,pile,pile.quantity-reservedSource(w,pile.id,eater.id))>0;
}
/** Core BestFoodInInventory: the first eatable stack in container order. */
export function bestInventoryFood567(w:World,holderId:number,eater:Pawn,allowed:readonly string[],meal:boolean,forming=formingCaravanAnimalIds566(w)):MaterialPile|undefined {
 if(w.schemaVersion<INVENTORY_FOOD_SCHEMA_567||groupHeld567(w,holderId,forming))return;
 for(const pile of w.piles)if(pile.owner.type==='inventory'&&pile.owner.pawnId===holderId&&eatable567(w,pile,eater,allowed,meal))return pile;
}
/** Core: a fresh inventory meal that rots within 30 000 ticks is eaten first. */
export function inventoryFoodSpoilsSoon567(w:World,pile:MaterialPile):boolean {
 return ticksUntilRot(pile,w.tick)<TICKS_PER_DAY/2;
}
/** Optimality of inventory food against a map source's score. */
export function inventoryFoodScore567(w:World,pile:MaterialPile,eater:Pawn,distance=0):number {
 return pileFoodScore(w,pile,distance,eater)-INVENTORY_FOOD_PENALTY_567;
}
/** Core FirstFoodInClosestPackAnimalInventory: the closest colony animal
 * carrying eatable food. Reachability is checked by the caller's search. */
export function closestPackAnimalFood567(w:World,eater:Pawn,allowed:readonly string[],meal:boolean):{animal:WildAnimal;pile:MaterialPile}|undefined {
 if(w.schemaVersion<INVENTORY_FOOD_SCHEMA_567||eater.prisoner)return;
 const forming=formingCaravanAnimalIds566(w);
 let best:{animal:WildAnimal;pile:MaterialPile;d:number}|undefined;
 for(const a of w.wildlife?.animals??[]){
  if(!a.domestic||a.state==='dead'||a.state==='downed')continue;
  const d=Math.abs(a.x-eater.x)+Math.abs(a.z-eater.z);if(best&&best.d<=d)continue;
  const pile=bestInventoryFood567(w,a.id,eater,allowed,meal,forming);if(pile)best={animal:a,pile,d};
 }
 return best&&{animal:best.animal,pile:best.pile};
}
/** A holder an eat task may take food from: the eater itself or a living
 * colony animal (save validation and pickup). */
export function inventoryFoodHolder567(w:World,eater:Pawn,holderId:number):boolean {
 if(w.schemaVersion<INVENTORY_FOOD_SCHEMA_567)return false;
 if(holderId===eater.id)return true;
 const a=w.wildlife?.animals.find(x=>x.id===holderId);
 return !!a&&!!a.domestic&&a.state!=='dead'&&a.state!=='downed';
}
/** The source is still free food of a holder outside any local group. */
export function inventoryFoodAvailable567(w:World,pile:MaterialPile):boolean {
 return pile.kind==='food'&&pile.owner.type==='inventory'&&selfFoodPermission299(pile,false)&&!groupHeld567(w,pile.owner.pawnId,formingCaravanAnimalIds566(w));
}
