import {copyBookState} from './book-state-295.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {mergeFertilizedEgg256} from './animal-egg-state-v256.ts';
import { copyRot } from './food-preservation.ts';
import { mergedFoodPoison } from './food-poisoning.ts';
import type { MaterialPile } from './types.ts';

/** A split keeps the condition of the whole stack; it creates no fresh goods. */
type PileCondition=Pick<MaterialPile,'rot'|'damage'|'foodPoison'|'humanIngredient422'|'insectIngredient456'|'egg'|'eggForbidden'|'forbidden'|'book'>;
export function copyPileCondition(pile:PileCondition):PileCondition {
  return {...pile.humanIngredient422?{humanIngredient422:true as const}:{},...pile.insectIngredient456?{insectIngredient456:true as const}:{},...(pile.forbidden?{forbidden:true as const}:{}),...(pile.eggForbidden?{eggForbidden:true as const}:{}),...copyRot(pile),...(pile.egg?{egg:{...pile.egg}}:{}),...(pile.book?{book:copyBookState(pile.book)}:{}),...(pile.damage||pile.book&&pile.damage===0?{damage:pile.damage}:{}),...(pile.foodPoison?{foodPoison:{...pile.foodPoison}}:{})};
}
/** Capture both quantities before the material transfer, including fresh food. */
export function mergePileContamination(target:MaterialPile,quantity:number,source?:MaterialPile['foodPoison'],insectIngredient456?:true):void {
  if(!quantity)return;
  const poison=mergedFoodPoison(target.foodPoison,target.quantity,source,quantity);
  markPileContentWrite379(target);if(poison)markPileContentWrite379(target).foodPoison=poison;else delete markPileContentWrite379(target).foodPoison;
  if(insectIngredient456)target.insectIngredient456=true;
}

/** Before quantity changes; this helper never hatches or advances a clock. */
export function mergePileEgg256(target:MaterialPile,quantity:number,source:MaterialPile['egg']):void {
 if(!quantity||!target.egg&&!source)return;
 if(!target.egg||!source)throw Error('Missing egg biological source.');
 markPileContentWrite379(target).egg=mergeFertilizedEgg256(target.egg,target.quantity,source,quantity);
}
