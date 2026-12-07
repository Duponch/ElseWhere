/** Schema 551: the two Core x4 food recipes Elsewhere lacked.
 *
 * RecipeDefs: Make_PemmicanBulk (workAmount 2800, 1.0 meat + 1.0 plant
 * nutrition, 64 pemmican, research Pemmican; campfire and stoves) and
 * CookMealSurvivalBulk (workAmount 1440, 1.2 protein + 1.2 plant nutrition,
 * 4 packaged survival meals, Cooking 8, research PackagedSurvivalMeal; stoves).
 * One local ingredient unit is .05 nutrition and one local work tick is 10 Core.
 * Below 551 neither recipe exists. */
export const BULK_FOOD_SCHEMA_551=551 as const;
export const PEMMICAN_BULK_RECIPE='make-pemmican-bulk' as const;
export const SURVIVAL_BULK_RECIPE='cook-survival-meal-bulk' as const;
export type BulkFoodRecipe551=typeof PEMMICAN_BULK_RECIPE|typeof SURVIVAL_BULK_RECIPE;
export const BULK_FOOD_RECIPES_551:ReadonlySet<string>=new Set([PEMMICAN_BULK_RECIPE,SURVIVAL_BULK_RECIPE]);
export const isBulkFoodRecipe551=(v:unknown):v is BulkFoodRecipe551=>v===PEMMICAN_BULK_RECIPE||v===SURVIVAL_BULK_RECIPE;
export const isSurvivalMealRecipe=(v:unknown):v is 'cook-survival-meal'|typeof SURVIVAL_BULK_RECIPE=>v==='cook-survival-meal'||v===SURVIVAL_BULK_RECIPE;
