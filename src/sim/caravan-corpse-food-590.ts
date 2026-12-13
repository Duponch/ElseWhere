import {SCHEMA_590} from './schema-590.ts';
import {animalItemDiet256} from './animal-diet-v256.ts';
import {coreFoodPreferability585,caravanNeverFood584,caravanFoodNow585,caravanFoodScore585} from './caravan-food-585.ts';
import {corpsePartNutrition} from './corpse-anatomy.ts';
import {CORPSE_ROT_TICKS} from './corpses.ts';
import {rotAge} from './food-preservation.ts';
import {edibleCorpse570} from './corpse-food-570.ts';
import {caravanHumanCorpseFood605,caravanHumanCorpseNutrition605} from './caravan-human-corpse-meals-605.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import type {MaterialPile,Pawn,World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';

/** Schema 590 (Caravan_NeedsTracker.TrySatisfyFoodNeed,
 * CaravanInventoryUtility.TryGetBestFood, CaravanPawnsNeedsUtility,
 * ThingDefGenerator_Corpses, Corpse.IngestibleNow, Corpse.IngestedCalculateAmounts):
 * - a fresh flesh corpse carried by a caravan is food (DesperateOnly, 2): an
 *   animal whose diet includes corpses eats it whenever it is hungry, a human
 *   only when starving (CanEatForNutritionNow: preferability ≤ 3 needs the
 *   Starving category); every Core starting food policy but « Nothing »
 *   allows corpses, and Elsewhere's policies have no corpse line, so a corpse
 *   is never refused by a policy, as on the map (desperate-corpse-568.ts);
 * - each feeding eats one outside body part, the one closest to the wanted
 *   nutrition; the torso ends the corpse (planCorpseBite570); a human gets
 *   AteCorpse as on the map;
 * - an animal scores food as Core: kibble and hay 5, DesperateOnlyForHumanlikes 4,
 *   RawBad 3, RawTasty 2, below MealAwful 1, meals 0, plus the nutrition / 100
 *   (at most 0.999); Elsewhere gave meat 4 and meals 1, and fed hops, which
 *   Core never selects for a caravan (canAutoSelectAsFoodForCaravan). */
export const caravanCorpseFood590=(version:unknown):boolean=>Number(version)>=SCHEMA_590;
/** FoodPreferability.DesperateOnly, every flesh corpse. */
const CORPSE_PREFERABILITY_590=2;

/** Corpse.IngestibleNow for an animal corpse carried by the caravan, and
 * from 605 for a carried human corpse (caravan-human-corpse-meals-605.ts). */
export function caravanEdibleCorpse590(w:World,pile:MaterialPile):boolean {
 return caravanCorpseFood590(w.schemaVersion)&&pile.kind==='corpse'&&(!!pile.corpse&&pile.item!=='human-corpse'||caravanHumanCorpseFood605(w,pile))&&edibleCorpse570(w,pile);
}
/** The corpse's Nutrition stat: what is left of the whole body, Core units.
 * A human corpse's dead person travels with it (needs the world from 605). */
export const caravanCorpseNutrition590=(pile:MaterialPile,w?:World):number=>pile.corpse?corpsePartNutrition(pile.corpse,'torso'):w&&pile.item==='human-corpse'?caravanHumanCorpseNutrition605(w,pile):0;

/** CaravanPawnsNeedsUtility.GetFoodScore(ThingDef, animal). */
export function caravanAnimalFoodScore590(pile:MaterialPile,w?:World):number {
 const corpse=pile.kind==='corpse',nutrition=corpse?caravanCorpseNutrition590(pile,w):ITEM_DEFINITIONS[pile.item].nutrition/100;
 const preferability=corpse?CORPSE_PREFERABILITY_590:coreFoodPreferability585(pile.item);
 const base=pile.item==='kibble'||pile.item==='hay'?5:preferability===3?4:preferability===4?3:preferability===5?2:preferability!==undefined&&preferability<7?1:0;
 return Math.fround(base+Math.min(Math.fround(nutrition/100),.999));
}
/** CanEatForNutritionEver for an animal: a carried flesh corpse its diet
 * admits, never a food a caravan does not auto-select. */
export function caravanAnimalCorpse590(w:World,a:WildAnimal,pile:MaterialPile):boolean {
 return caravanEdibleCorpse590(w,pile)&&animalItemDiet256(a,pile.item,true,w.schemaVersion)===true;
}
export const caravanAnimalNeverFood590=(version:unknown,item:string):boolean=>caravanCorpseFood590(version)&&caravanNeverFood584(item);

/** GetFoodScore for a human eating a corpse: DesperateOnly plus the rot
 * urgency (TicksUntilRotAtCurrentTemp, capped at 3 600 000 Core ticks). */
function corpseScore590(pile:MaterialPile,tick:number):number {
 const rate=pile.rot?.rate??1,left=Math.max(0,CORPSE_ROT_TICKS-rotAge(pile,tick));
 const core=rate<=0?3_600_000:Math.min(left/rate*10,3_600_000);
 return CORPSE_PREFERABILITY_590+Math.min(1-core/3_600_000,.999);
}
/** TryGetBestFood for a human, carried corpses included: the first stack
 * with the strictly highest score wins. */
export function bestCaravanFood590(w:World,piles:readonly MaterialPile[],eater:Pawn,owned:(pile:MaterialPile)=>boolean,eligible:(pile:MaterialPile)=>boolean):MaterialPile|undefined {
 let best:MaterialPile|undefined,score=-Infinity;
 for(const pile of piles){
  let s:number;
  if(pile.kind==='corpse'){if(eater.hunger>0||!owned(pile)||!caravanEdibleCorpse590(w,pile))continue;s=corpseScore590(pile,w.tick);}
  else{if(!eligible(pile)||!caravanFoodNow585(pile.item,eater))continue;s=caravanFoodScore585(pile,w.tick);}
  if(best===undefined||s>score){best=pile;score=s;}
 }
 return best;
}
