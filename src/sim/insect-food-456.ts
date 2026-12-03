import {foodCanContainHumanMeat422} from './human-food-422.ts';

export const INSECT_FOOD_SCHEMA=456;
export const INSECT_MEAT_ITEM='megaspider-meat';
export const CORE_INSECT_MEAT='Meat_Megaspider';
export const INSECT_MEAT_MOOD_RAW=-6;
export const INSECT_MEAT_MOOD_COOKED=-3;

/** Core packs and meals may retain this ingredient independently of human
 * meat. Stacking the two sorts of ordinary insect and non-insect meal is
 * allowed in Core without the optional Ideology compatibility tag. */
export function validInsectMealIngredient456(pile:object,item:unknown,version:number):boolean {
 if(!('insectIngredient456' in pile))return true;
 const field=Object.getOwnPropertyDescriptor(pile,'insectIngredient456');
 return version>=INSECT_FOOD_SCHEMA&&field?.enumerable===true&&field.value===true&&foodCanContainHumanMeat422(item);
}
