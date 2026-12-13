/** Schema 605: a human corpse carried by a caravan is food on the road, as
 * in Core 1.6.4871.
 * - ThingDefGenerator_Corpses: every flesh corpse, a human's included, is
 *   DesperateOnly (2); its Nutrition stat is 5.2 × the body size × the
 *   coverage of the natural parts left (FoodUtility.GetBodyPartNutrition).
 * - CaravanPawnsNeedsUtility: a humanlike eats it only when starving
 *   (CanEatForNutritionNow), an animal whose diet admits corpses whenever it
 *   is hungry, with GetFoodScore 1 + Nutrition / 100; every Core starting food
 *   policy but « Nothing » admits corpses, and Elsewhere's have no corpse line.
 * - Corpse.IngestedCalculateAmounts: one outside part per meal, the closest
 *   to the wanted nutrition, recorded on the dead person's body as on a map
 *   (consumedParts382), so the corpse's Mass stat falls; the torso ends the
 *   corpse, with MessageEatenByPredator about one of the colony's own
 *   (PawnUtility.ShouldSendNotificationAbout).
 * - Corpse.Destroy, PostCorpseDestroy: UnclaimAll, then what the dead person
 *   wore, held and carried is destroyed with the corpse. Core keeps the inner
 *   Pawn among the world's dead pawns; here it becomes the caravan's terminal
 *   record, as a member who died without a corpse before 595, marked
 *   corpseEaten605 with the tick of the last meal. */
import {caravanHumanCorpseMeals605} from './schema-605.ts';
import {humanCorpsePerson570,humanCorpsePartNutrition570,type CorpseBite570} from './corpse-food-570.ts';
import {recordCaravanInventoryEffect256} from './group-animal-food-256.ts';
import {unclaimDetachedActorBed256} from './actor-map-bed-256.ts';
import {boundWorldGroup} from './world-map-context.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {isColonist} from './affiliation.ts';
import type {AwayGroup} from './group-capture.ts';
import type {GroupLoss} from './group-state.ts';
import type {MaterialPile,World} from './types.ts';
export {caravanHumanCorpseMeals605,SCHEMA_605} from './schema-605.ts';

/** A human corpse a caravan carries with its dead person, from 605. */
export function caravanHumanCorpseFood605(w:World,pile:MaterialPile):boolean {
 return caravanHumanCorpseMeals605(w.schemaVersion)&&pile.item==='human-corpse'&&!!pile.humanCorpse?.carried595&&!!humanCorpsePerson570(w,pile);
}
/** The Nutrition stat of a whole human corpse: what its natural parts leave. */
export function caravanHumanCorpseNutrition605(w:World,pile:MaterialPile):number {
 const person=humanCorpsePerson570(w,pile);return person?humanCorpsePartNutrition570(person,'torso'):0;
}
/** Writes one planned meal on a carried human corpse; false changes nothing.
 * The last one (torso) retires the corpse; `eater` names who ate it. */
export function commitCaravanHumanCorpseBite605(w:World,g:AwayGroup,pile:MaterialPile,bite:CorpseBite570,eater:string):boolean {
 const person=humanCorpsePerson570(w,pile),carried=pile.humanCorpse?.carried595,index=g.items.indexOf(pile);
 if(!caravanHumanCorpseMeals605(w.schemaVersion)||!person||!carried||carried.pawn!==person||index<0)return false;
 if(!bite.consumesWhole){if(!bite.consumedParts)return false;markPileContentWrite379(person.body!).consumedParts382=bite.consumedParts;return true;}
 const death=person.health!.death!.tick,tile=g.tile;
 if(w.worldGroups&&!boundWorldGroup(w))throw Error('Missing eaten corpse loss context');
 recordCaravanInventoryEffect256(g,'human-corpse',-1);g.items.splice(index,1);
 // PostCorpseDestroy: UnclaimAll, then apparel, equipment and inventory are
 // destroyed with the corpse (carried595.items leaves with it).
 unclaimDetachedActorBed256(person);delete person.body;delete person.equipmentDropPending;
 const loss:GroupLoss={...g.admission?{admission:g.admission}:{},groupId:g.id,tile,tick:death,pawn:person,items:[],corpseEaten605:w.tick};
 if(w.worldGroups){const r=boundWorldGroup(w)!;if(!w.worldGroups.lossContexts.some(c=>c.groupId===g.id))w.worldGroups.lossContexts.push({groupId:g.id,originMapId:r.originMapId,context:r.context});}
 w.groupLosses??=[];w.groupLosses.push(loss);
 // MessageEatenByPredator, about the colony's own people.
 if(isColonist(person)||person.prisoner){w.events.push({tick:w.tick,type:'command',message:`Le corps de ${person.name} a été dévoré par ${eater}.`});if(w.events.length>80)w.events.splice(0,w.events.length-80);}
 return true;
}
