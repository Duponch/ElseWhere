import {ANIMAL_EGG_CONTENT_256,eggSpeciesForItem256} from './animal-egg-content-v256.ts';
import {isAnimalMeat} from './biome-items.ts';
import {ticksUntilRot} from './food-preservation.ts';
import type {ItemId} from './items.ts';
import type {MaterialPile,Pawn} from './types.ts';

/** Schema 584: CompProperties ingestible.canAutoSelectAsFoodForCaravan is
 * false for these Core items (Ambrosia, Beer, RawHops, SmokeleafLeaves,
 * PsychoidLeaves): Caravan_NeedsTracker never feeds a member with them.
 * Ambrosia became caravan freight at 584; eating it there had no known mass. */
const CARAVAN_NEVER_FOOD_584:ReadonlySet<string>=new Set(['ambrosia','beer','hops','smokeleaf-leaves','psychoid-leaves']);
export const caravanNeverFood584=(item:string):boolean=>CARAVAN_NEVER_FOOD_584.has(item);

/** Schema 585: eggs and chocolate become caravan food, and a caravan member
 * picks its food as CaravanInventoryUtility.TryGetBestFood does. */
export const CARAVAN_FOOD_SCHEMA_585=585;
export const isCaravanFood585=(version:unknown):boolean=>Number(version)>=CARAVAN_FOOD_SCHEMA_585;

/** Core FoodPreferability as a number (Undefined 0 … MealLavish 10), read
 * from ingestible.preferability in Items_Food.xml, Items_Resource_*.xml and
 * ThingDefGenerator_Meat (every meat is RawBad). The Elsewhere legacy
 * portion has no Core counterpart: adapted as a simple meal (MealSimple 8),
 * the rank its food policy gives it among the meals. */
const PREFERABILITY_585:Readonly<Partial<Record<ItemId,number>>>={
 'lavish-meal':10,'vegetarian-lavish-meal':10,'carnivore-lavish-meal':10,
 'fine-meal':9,'vegetarian-fine-meal':9,'carnivore-fine-meal':9,'insect-jelly':9,
 'simple-meal':8,'survival-meal':8,pemmican:8,'legacy-portion':8,
 'nutrient-paste-meal':7,
 berries:5,milk:5,
 kibble:4,'raw-fungus':4,rice:4,potato:4,corn:4,'agave-fruit':4,
 chocolate:2,ambrosia:2,
};
export function coreFoodPreferability585(item:ItemId):number|undefined {
 const species=eggSpeciesForItem256(item);
 if(species)return ANIMAL_EGG_CONTENT_256[species].fertilizedItem===item?2:4;
 if(isAnimalMeat(item))return 4;
 return PREFERABILITY_585[item];
}
/** CaravanPawnsNeedsUtility.CanEatForNutritionEver/Now for a human: better
 * than DesperateOnly, auto-selectable, and above DesperateOnlyForHumanlikes
 * unless the member is Starving (food level 0). */
export function caravanFoodNow585(item:ItemId,eater:Pawn):boolean {
 return caravanFoodEver585(item)&&(coreFoodPreferability585(item)!>3||eater.hunger<=0);
}
/** CanEatForNutritionEver for a human, food policy aside: what
 * DaysWorthOfFoodCalculator counts, desperate-only food included. */
export function caravanFoodEver585(item:ItemId):boolean {
 const preferability=coreFoodPreferability585(item);
 return preferability!==undefined&&preferability>1&&!caravanNeverFood584(item);
}
/** GetFoodScore(ThingDef) for a human: lowPriorityCaravanFood scores 2. */
export const caravanFoodDefScore585=(item:ItemId):number=>item==='insect-jelly'?2:coreFoodPreferability585(item)!;
/** GetFoodScore for a human: the preferability (2 for lowPriorityCaravanFood,
 * insect jelly only in Core), plus the rot urgency kept below 1. Elsewhere
 * ticks are ten Core ticks; 3 600 000 Core ticks is Core's cap. */
export function caravanFoodScore585(pile:MaterialPile,tick:number):number {
 const base=caravanFoodDefScore585(pile.item);
 const core=Math.min(ticksUntilRot(pile,tick)*10,3_600_000);
 return base+Math.min(1-core/3_600_000,.999);
}
/** TryGetBestFood: the first stack with the strictly highest score wins. */
export function bestCaravanFood585(piles:readonly MaterialPile[],eater:Pawn,tick:number,eligible:(pile:MaterialPile)=>boolean):MaterialPile|undefined {
 let best:MaterialPile|undefined,score=-Infinity;
 for(const pile of piles){
  if(!eligible(pile)||!caravanFoodNow585(pile.item,eater))continue;
  const s=caravanFoodScore585(pile,tick);if(best===undefined||s>score){best=pile;score=s;}
 }
 return best;
}
