/** Schema 551: the three Core x4 recipes Elsewhere lacked.
 *
 * RecipeDefs: Make_PemmicanBulk (workAmount 2800, 1.0 meat + 1.0 plant
 * nutrition, 64 pemmican, research Pemmican; campfire and stoves) and
 * CookMealSurvivalBulk (workAmount 1440, 1.2 protein + 1.2 plant nutrition,
 * 4 packaged survival meals, Cooking 8, research PackagedSurvivalMeal; stoves).
 * One local ingredient unit is .05 nutrition and one local work tick is 10 Core.
 * Make_MedicineIndustrialBulk is not in RecipeDefs: RecipeDefGenerator builds
 * it from the medicine's recipeMaker (bulkRecipeCount 4): 4 herbal medicine,
 * 4 neutroamine, 12 cloth, WorkToMake 700 x 4, 4 medicine, same skills.
 * Below 551 none of these recipes exists. */
export const BULK_SCHEMA_551=551 as const;
export const PEMMICAN_BULK_RECIPE='make-pemmican-bulk' as const;
export const SURVIVAL_BULK_RECIPE='cook-survival-meal-bulk' as const;
export const MEDICINE_BULK_RECIPE='make-medicine-bulk' as const;
export type BulkRecipe551=typeof PEMMICAN_BULK_RECIPE|typeof SURVIVAL_BULK_RECIPE|typeof MEDICINE_BULK_RECIPE;
export const BULK_RECIPES_551:ReadonlySet<string>=new Set([PEMMICAN_BULK_RECIPE,SURVIVAL_BULK_RECIPE,MEDICINE_BULK_RECIPE]);
export const isBulkRecipe551=(v:unknown):v is BulkRecipe551=>v===PEMMICAN_BULK_RECIPE||v===SURVIVAL_BULK_RECIPE||v===MEDICINE_BULK_RECIPE;
export const isMedicineRecipe=(v:unknown):v is 'make-medicine'|typeof MEDICINE_BULK_RECIPE=>v==='make-medicine'||v===MEDICINE_BULK_RECIPE;
export const isSurvivalMealRecipe=(v:unknown):v is 'cook-survival-meal'|typeof SURVIVAL_BULK_RECIPE=>v==='cook-survival-meal'||v===SURVIVAL_BULK_RECIPE;
