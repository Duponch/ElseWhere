import type {MaterialPile} from './types.ts';

const foodsWithIngredients=new Set<unknown>([
 'simple-meal','fine-meal','carnivore-fine-meal','lavish-meal','carnivore-lavish-meal',
 'survival-meal','nutrient-paste-meal','pemmican',
]);

export const foodCanContainHumanMeat422=(item:unknown):boolean=>foodsWithIngredients.has(item);

/** Core's HumanMeat compatibility tag survives cooking, splitting and stacking. */
export function validHumanMealIngredient422(pile:object,item:unknown,version:number):boolean {
 if(!('humanIngredient422'in pile))return true;
 const field=Object.getOwnPropertyDescriptor(pile,'humanIngredient422');
 return version>=422&&field?.enumerable===true&&field.value===true&&foodCanContainHumanMeat422(item);
}

export const hasHumanMeat422=(p:Pick<MaterialPile,'item'|'humanIngredient422'>):boolean=>p.item==='human-meat'||p.humanIngredient422===true;
