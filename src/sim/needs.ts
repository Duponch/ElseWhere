import {exhaustionNotice659,notices659} from './notices-659.ts';
import {desperateCorpses568,corpseSearchPlan568,selectDesperateCorpse568} from './desperate-corpse-568.ts';
import { isAdmittedGuest } from './affiliation.ts';
import {captiveIgnoresForbidden591} from './captive-food-591.ts';
import { needsAssistedFeeding } from './feeding-rules.ts';
import {isDoubleBedKind} from './bed-kinds.ts';
import {isForcedPersonalAnimalOrder378} from './personal-animal-order-state-378.ts';
import {isSchema300OrLater} from './schema-compatibility-257.ts';
import {isSchema299OrLater} from './schema-compatibility-257.ts';
import {foodBingeDue299,selfFoodPermission299} from './human-ingestion-clock299.ts';
import { isBedKind } from './bed-kinds.ts';
import { bedAssignmentReason,bedSlotCell,bedSlotClaimed,pawnBedSlot } from './bed-slots.ts';
import { colonyExpectation } from './colony-economy.ts';
import { depletedHumanHunger } from './human-need-rates.ts';
import { advanceRoomRest } from './room-experience.ts';
import {advanceSoakingWet343,isFirstDays343} from './first-days-343.ts';
import { resetTactics } from './tactics-state.ts';
import type { Reachability } from './pathfinding.ts';
import { interruptWork,retryInterruptedCargo } from './interrupted-cargo.ts';
import { urgentMedicalTask } from './urgent-care.ts';
import { createSourceReservationRead379, reservedSource } from './materials.ts';
import { mealQuantity } from './items.ts';
import {INVENTORY_FOOD_SCHEMA_567,bestInventoryFood567,closestPackAnimalFood567,inventoryFoodScore567,inventoryFoodSpoilsSoon567} from './inventory-food-567.ts';
import {interactionGoals,routeToJob} from './pathfinding.ts';
import { TICKS_PER_DAY } from './types.ts';
import { processEating } from './eating.ts';
import { pileFoodScore, foodSourceSearchPlan, selectFoodSource,pasteDispenserCandidates379 } from './food-selection.ts';
import { planPasteRequest,pasteRequestValid } from './nutrient-paste.ts';
import { updateWellbeing,type FurnitureSight,wellbeingLocalTicks} from './wellbeing.ts';
import { expireMealMemories } from './mood.ts';
import { processSleeping,offerSleeping300 } from './sleeping.ts';
import { updateRecreation } from './recreation-rules.ts';
import { updateRest } from './rest.ts';
import { type FoodItemId } from './food-policy.ts';
import { selfAllowedFood,createSelfFoodAccessibilityQuery379 } from './prison-food.ts';
import { capturePrisonTopology,hasPrisonBedMark379 } from './prison-space.ts';
import type { Cell, MaterialPile, Pawn, World } from './types.ts';
import { structureById } from './structure-navigation.ts';
import {hasPersonalCivilTask,LAY_DOWN_OVERRIDE_CORE_467,MAP_NEED_CADENCE_SCHEMA_467,mapActorIntervalDue467,mapNeedLocalTicks467} from './map-need-cadence-467.ts';
import {LAY_DOWN_WAKE_SCHEMA_541,hungerOverridesSleeping541,layDownReviewDue541} from './lay-down-541.ts';
/** A bed structure with this id, found through the shared id index. */
const bedById=(world:World,id:number):boolean=>{const bed=structureById(world,id);return !!bed&&bed.id===id&&isBedKind(bed.kind);};

// Baseline adult: 1.6 nutrition/day; 100 meter points = one nutrition.
export { HUNGER_PER_TICK } from './human-need-rates.ts';
export { REST_PER_TICK, BED_REST_PER_TICK, GROUND_REST_PER_TICK } from './rest.ts';
export { PORTION_NUTRITION } from './eating.ts';
export { INGEST_TICKS } from './eating.ts';
const NEED_INTERVAL = 20;

export interface NeedContext {
  /** Tick-local topology owned and invalidated by the engine; optional for isolated callers. */
  recreationTopology?():import('./room-topology.ts').RoomTopology;
  /** Existing tick-local light at this same deciding pawn's actual cell. */
  recreationGlow?():number;
  search(goals?: ReadonlySet<number>): Reachability | null;
  /** One search that settles a cell of every group (or exhausts them); an
   * isolated caller without it falls back to a full search. */
  searchGroups?(groups: readonly ReadonlySet<number>[]): Reachability | null;
  move(target: Cell, exact: boolean): void;
  release(): boolean;
  event(message: string): void;
  /** Main tree review of a colonist lying awake as a patient in this bed
   * (patient-rest-review.ts); true when another task replaced the rest. */
  reviewPatient?(bedId:number): boolean;
}

/** Same physical selection for both providers. Pending navigation/release is
 * not evidence that ordinary food is unavailable, so it cannot fall through. */
/** Schema 565: medical bed rest of a colonist comes from JobGiver_Work in the
 * same priority sorter as JobGiver_GetFood; prisoners and guests have
 * JobGiver_PatientGoToBed ahead of their needs and stay in bed. */
export const PATIENT_FOOD_REVIEW_SCHEMA_565=565;
function patientFoodReview565(world:World,pawn:Pawn):boolean {
 return world.schemaVersion>=PATIENT_FOOD_REVIEW_SCHEMA_565&&pawn.need?.kind==='sleep'&&!!pawn.need.medical&&!pawn.mental?.crisis&&!pawn.prisoner&&!isAdmittedGuest(pawn);
}
function tryFoodNeed(world:World,pawn:Pawn,context:NeedContext,foodBinge299=false):'admitted'|'unavailable'|'pending' {
 const allowed=selfAllowedFood(world,pawn);
 const topology=pawn.prisoner||hasPrisonBedMark379(world)?capturePrisonTopology(world):undefined;
 // Schema 591: a captive, a wild person or a guest ignores forbidden marks.
 const ignoreForbidden=foodBinge299||captiveIgnoresForbidden591(world,pawn);
 const accessible=createSelfFoodAccessibilityQuery379(world,pawn,topology,ignoreForbidden);
 // The eligibility pass observes one decision before search, release or
 // pickup can change an owner's claims. A later admission rechecks its pile.
 const reserved=createSourceReservationRead379(world,undefined,pawn.id);
 const sources=world.piles.filter(pile=>pile.kind==='food'&&selfFoodPermission299(pile,ignoreForbidden)&&allowed.includes(pile.item as FoodItemId)&&accessible(pile)&&pile.quantity>reserved(pile.id));
 const held=world.piles.find(pile=>pile.owner.type==='pawn'&&pile.owner.pawnId===pawn.id&&pile.kind==='food'&&selfFoodPermission299(pile,ignoreForbidden)&&allowed.includes(pile.item as FoodItemId));
 const pasteAvailable=pasteDispenserCandidates379(world).some(s=>s.kind==='nutrient-paste-dispenser'&&planPasteRequest(world,pawn,s,pawn,topology));
 // Schema 567 (FoodUtility.TryFindBestFoodSourceFor): an inventory meal that
 // rots soon is eaten at once; otherwise it competes with the map at -32.
 const inventory567=!foodBinge299&&world.schemaVersion>=INVENTORY_FOOD_SCHEMA_567;
 const invMeal=inventory567?bestInventoryFood567(world,pawn.id,pawn,allowed,true):undefined;
 if(invMeal&&inventoryFoodSpoilsSoon567(world,invMeal))return admitInventoryFood567(world,pawn,context,invMeal);
 // Schema 568: a starving, malnourished eater also ranks fresh animal corpses.
 const corpses568=foodBinge299?[]:desperateCorpses568(world,pawn,accessible,id=>reserved(id),ignoreForbidden);
 if(!sources.length&&!held&&!pasteAvailable&&!corpses568.length)return invMeal?admitInventoryFood567(world,pawn,context,invMeal):inventory567?lastFoodResort567(world,pawn,context,allowed):'unavailable';
 // One flood target, the best ranked source: an unreachable winner exhausts
 // the component, so the other candidates are still routed afterwards.
 const plan=foodSourceSearchPlan(world,pawn,sources,topology,ignoreForbidden),corpsePlan=corpses568.length?corpseSearchPlan568(world,pawn,corpses568):undefined;
 const reach=context.search(corpsePlan&&corpsePlan.score>plan.score?corpsePlan.goals:plan.goals);
 if(!reach)return 'pending';
 const food=selectFoodSource(world,pawn,sources,reach,pawn,topology,ignoreForbidden);
 const corpse=corpses568.length?selectDesperateCorpse568(world,pawn,corpses568,reach):undefined;
 const best=corpse&&(!food||corpse.score>food.score)?{kind:'corpse' as const,...corpse}:food;
 if(!held&&!best)return invMeal?admitInventoryFood567(world,pawn,context,invMeal):inventory567?lastFoodResort567(world,pawn,context,allowed):'unavailable';
 const useHeld=!!held&&(!best||world.foodRules==='legacy'||pileFoodScore(world,held,0,pawn)>=best.score);
 if(!useHeld&&invMeal&&(!best||best.score<=inventoryFoodScore567(world,invMeal,pawn)))return admitInventoryFood567(world,pawn,context,invMeal);
 if(!useHeld&&best?.kind==='corpse'){
  if(!context.release())return 'pending';
  pawn.need={kind:'eat',phase:'pickup',sourcePileId:best.id,carryPileId:null,quantity:1,progress:0,dining:null,desperateCorpse568:true};
  pawn.path=best.path;pawn.state='moving';pawn.planCooldown=0;
  return 'admitted';
 }
 if(!useHeld&&best?.kind==='paste'){
  if(!context.release())return 'pending';
  if(!pasteRequestValid(world,pawn,best.request))return 'unavailable';
  pawn.need={kind:'eat',phase:'pickup',sourcePileId:null,carryPileId:null,quantity:1,progress:0,dining:null,paste:best.request,...(foodBinge299?{foodBinge299:true as const}:{})};
  pawn.path=best.path;pawn.state='moving';pawn.planCooldown=0;
 }else{
  const selected=useHeld?held!:sources.find(pile=>best?.kind==='pile'&&pile.id===best.id)!;
  const quantity=mealQuantity(pawn,selected,selected.quantity-reservedSource(world,selected.id,pawn.id));
  if(!context.release())return 'pending';
  pawn.need={kind:'eat',phase:'pickup',sourcePileId:selected.id,carryPileId:null,quantity,progress:0,dining:null,...(foodBinge299?{foodBinge299:true as const}:{})};
  pawn.path=useHeld?[]:best!.path;pawn.state='moving';pawn.planCooldown=0;
 }
 return 'admitted';
}

/** Schema 567: the pawn takes its meal from its own inventory (no walk). */
function admitInventoryFood567(world:World,pawn:Pawn,context:NeedContext,pile:MaterialPile,path:Cell[]=[]):'admitted'|'unavailable'|'pending' {
 const quantity=mealQuantity(pawn,pile,pile.quantity-reservedSource(world,pile.id,pawn.id));
 if(quantity<=0)return 'unavailable';
 if(!context.release())return 'pending';
 pawn.need={kind:'eat',phase:'pickup',sourcePileId:pile.id,carryPileId:null,quantity,progress:0,dining:null};
 pawn.path=path;pawn.state='moving';pawn.planCooldown=0;
 return 'admitted';
}
/** Core, no map food: a pack animal's meal, then any food in the inventory,
 * then any food a pack animal carries (DesperateOnly and better). */
function lastFoodResort567(world:World,pawn:Pawn,context:NeedContext,allowed:readonly string[]):'admitted'|'unavailable'|'pending' {
 for(const meal of [true,false]){
  if(!meal){const own=bestInventoryFood567(world,pawn.id,pawn,allowed,false);if(own)return admitInventoryFood567(world,pawn,context,own);}
  const pack=closestPackAnimalFood567(world,pawn,allowed,meal);if(!pack)continue;
  const cell={x:pack.animal.x,z:pack.animal.z},reach=context.search(interactionGoals(world,[cell]));if(!reach)return 'pending';
  const path=routeToJob(world,cell,reach,true);if(path)return admitInventoryFood567(world,pawn,context,pack.pile,path);
 }
 return 'unavailable';
}
/** Needs never grant nutrition for a reservation or rest for a nearby bed.
 * All phases use the same movement/search budget and material owners as work.
 */
export type NeedDecision300='handled'|'unavailable'|'pending-current';
/** Only tasks already owned before the food offer can resume. This does not
 * select work or confer a reservation on a candidate job. */
function ownsCurrentCivilWork300(world:World,pawn:Pawn):boolean {
 return pawn.jobId!==null&&world.jobs.some(job=>job.id===pawn.jobId&&job.reservedBy===pawn.id)
  ||hasPersonalCivilTask(pawn);
}
/** The civil Engine alone consumes the richer decision. Historical/clinical
 * callers keep the boolean wrapper and its original pending ownership. */
export function processNeedsDecision300(world:World,pawn:Pawn,context:NeedContext):NeedDecision300 {
 const result=processNeedsResult300(world,pawn,context,true);
 return result===true?'handled':result===false?'unavailable':result;
}
export function processNeeds(world:World,pawn:Pawn,context:NeedContext):boolean {
 return processNeedsResult300(world,pawn,context,false)!==false;
}
export type NeedOffer300='admitted'|'unavailable'|'pending';
export type NeedPreparation300='open'|'interrupted-sleep'|'interrupted-idle'|'direct-order'|'urgent-sleep'|'urgent-work';
/** Real preconditions, separate from admission/continuation. This may retire a
 * missing bed, perform the existing exhaustion collapse or retry cargo; it
 * never grants rest/nutrition or advances an Eating/Sleeping processor. */
export function prepareNeeds300(world:World,pawn:Pawn,context:NeedContext):NeedPreparation300 {
  // The id index confirms the usual case (the bed exists); otherwise the full scans decide.
  if (pawn.bedId !== null && !bedById(world,pawn.bedId) && !world.structures.some(bed => bed.id === pawn.bedId && isBedKind(bed.kind))&&!world.packed?.some(pack=>pack.building.id===pawn.bedId&&isBedKind(pack.building.kind))) pawn.bedId = null;
  if(pawn.bedId===null)delete pawn.bedSlot;
  collapseFromExhaustion(world,pawn,context);
  if(pawn.interruptedCargo){retryInterruptedCargo(world,pawn);if(pawn.interruptedCargo){if(pawn.need?.kind==='sleep')return 'interrupted-sleep';pawn.state='idle';return 'interrupted-idle';}}
  if(pawn.orders.active!==null||isForcedPersonalAnimalOrder378(pawn))return 'direct-order';
  if(world.schemaVersion>=50&&urgentMedicalTask(pawn,world))return pawn.need?.kind==='sleep'?'urgent-sleep':'urgent-work';
  return 'open';
}
/** Read-only gates for an offer called outside the macro wrapper. Its owner
 * must run the real preparation at the intended point; no collapse/cargo
 * operation is repeated merely to ask whether a provider has an offer. */
function needsOfferAllowed300(world:World,pawn:Pawn):boolean {
 return !pawn.interruptedCargo&&pawn.orders.active===null&&!isForcedPersonalAnimalOrder378(pawn)&&!(world.schemaVersion>=50&&urgentMedicalTask(pawn,world))
  &&!((world.restRules==='legacy'?pawn.rest===0:pawn.collapsePending)&&pawn.need?.kind!=='sleep');
}
function offerFoodNeedResult300(world:World,pawn:Pawn,context:NeedContext,canPlan:boolean):NeedOffer300 {
  // Core's ordinary provider precedes compulsive eating. A resolved false
  // source permits fallback; an exhausted search budget is still pending.
  const binge299=isSchema299OrLater(Number(world.schemaVersion))&&pawn.mental?.crisis?.kind==='food-binge';
  const nativeSleep=world.schemaVersion>=LAY_DOWN_WAKE_SCHEMA_541&&pawn.need?.kind==='sleep'&&!pawn.need.medical&&!pawn.mental?.crisis;
  // Schema 565: a colonist resting for medical reasons waits to be fed while
  // Core's JobGiver_GetFood gives priority 0 (ShouldBeFedBySomeone) and gets
  // up by itself once Starving, at the LayDown override review.
  const ordinaryFood=patientFoodReview565(world,pawn)?(needsAssistedFeeding(pawn,world.schemaVersion)?pawn.hunger<=0:pawn.hunger<30):nativeSleep?(pawn.state==='sleeping'&&pawn.rest<100?hungerOverridesSleeping541(pawn):pawn.hunger<30)
    :binge299?pawn.hunger<30:pawn.mental?.crisis?.kind==='food-binge'||pawn.hunger<=(pawn.mental?.crisis?5:pawn.need?.kind==='sleep'?12.5:30);
  if(pawn.need?.kind!=='eat'&&(binge299||ordinaryFood)&&canPlan&&(world.restRules==='adult'||pawn.rest>(pawn.need?.kind==='sleep'?5:0))){
   let attempted=false,result:'admitted'|'unavailable'|'pending'='unavailable';
   if(ordinaryFood){attempted=true;result=tryFoodNeed(world,pawn,context);if(result==='pending')return 'pending';}
   if(binge299&&result==='unavailable'&&foodBingeDue299(world,pawn)){attempted=true;result=tryFoodNeed(world,pawn,context,true);if(result==='pending')return 'pending';}
   if(attempted)pawn.needCooldown=NEED_INTERVAL;
   return result;
  }

  return 'unavailable';
}
/** New food admission only. No Eating/Sleeping continuation or gain. */
export function offerFoodNeed300(world:World,pawn:Pawn,context:NeedContext,canPlan=pawn.needCooldown===0):NeedOffer300 {
 return needsOfferAllowed300(world,pawn)?offerFoodNeedResult300(world,pawn,context,canPlan):'unavailable';
}
/** Composite food→rest admission only; callers keep any already active need
 * with its existing processor. canPlan can be captured BEFORE preparation,
 * preserving the macro's historical eligibility snapshot. */
export function offerNeeds300(world:World,pawn:Pawn,context:NeedContext,canPlan=pawn.needCooldown===0):NeedOffer300 {
 if(!needsOfferAllowed300(world,pawn))return 'unavailable';
 const food=offerFoodNeedResult300(world,pawn,context,canPlan);if(food!=='unavailable')return food;
 if(pawn.need?.kind==='eat')return 'unavailable';
 return (pawn.need?.kind==='sleep'||pawn.mental?.crisis?.kind!=='food-binge')?offerSleeping300(world,pawn,context,canPlan):'unavailable';
}

function processNeedsResult300(world:World,pawn:Pawn,context:NeedContext,allowPendingCurrent300:boolean):boolean|'pending-current' {
  // Capture before collapse/release, exactly as the original macro did.
  const canPlan = pawn.needCooldown === 0,preparation=prepareNeeds300(world,pawn,context);
  if(preparation==='interrupted-sleep'){processSleeping(world,pawn,context,canPlan);return true;}
  if(preparation==='interrupted-idle')return true;
  if(preparation==='direct-order'||preparation==='urgent-work')return false;
  if(preparation==='urgent-sleep')return processSleeping(world,pawn,context,canPlan);

  const nativeCadence=world.schemaVersion>=MAP_NEED_CADENCE_SCHEMA_467;
  // A retained assignment or personal driver still owns the pawn. Forced
  // interruptions are handled above and by the actual work driver.
  if(nativeCadence&&!pawn.need&&(pawn.jobId!==null||hasPersonalCivilTask(pawn)||pawn.recreation.task))return false;
  const sleep=pawn.need?.kind==='sleep'?pawn.need:undefined;
  // LayDown only asks the main tree from its active lying toil. Explicit wake
  // and medical continuation still run whenever their owning task is visited.
  const canOfferFood=canPlan&&(!nativeCadence||!sleep||sleep.phase==='sleep'&&(!sleep.medical||patientFoodReview565(world,pawn))
    &&(world.schemaVersion>=LAY_DOWN_WAKE_SCHEMA_541?layDownReviewDue541(world,pawn):mapActorIntervalDue467(pawn.id,world.tick,LAY_DOWN_OVERRIDE_CORE_467)));
  const foodOffer=offerFoodNeedResult300(world,pawn,context,canOfferFood);
  if(foodOffer==='pending')return allowPendingCurrent300&&isSchema300OrLater(Number(world.schemaVersion))&&ownsCurrentCivilWork300(world,pawn)?'pending-current':true;

  if (pawn.need?.kind === 'eat') { processEating(world, pawn, context); return true; }

  // The food-binge tree has no voluntary rest provider. Collapse still creates
  // a real sleep task and is handled here, allowing recovery on the next tick.
  if ((pawn.need?.kind === 'sleep' || pawn.mental?.crisis?.kind !== 'food-binge') && processSleeping(world, pawn, context, canPlan)) return true;
  if (pawn.hunger <= 20) {
    const job = world.jobs.find(candidate => candidate.id === pawn.jobId);
    // Fuel carried for a cooking bill is part of food preparation. Cancelling it
    // here lets the planner select it again forever ahead of harvesting.
    const cookingFuel = pawn.haul?.destination.type === 'fuel' && pawn.haul.destination.forCooking;
    // In299, an unavailable food provider falls through to ordinary work.
    // Historical worlds retain their critical-hunger interruption rule.
    if (!isSchema299OrLater(Number(world.schemaVersion)) && ((job && job.kind !== 'harvest') || pawn.haul && !cookingFuel)) if (!context.release()) return true;
    // Cooking may still provide food for others even under a restrictive diet.
    // Its processor can wait for a navigation budget while keeping its product;
    // do not overwrite the active task's state during that wait.
    if (pawn.jobId === null && pawn.haul === null && !pawn.hunting && !pawn.orbitalTrade && !pawn.deepWork && !pawn.research && !pawn.cooking && !pawn.ward&&!pawn.feed&&!pawn.tend&&!pawn.surgery && !pawn.rescue && !pawn.animalRescue) pawn.state = 'hungry';
  } else if (pawn.state === 'hungry') pawn.state = 'idle';
  return false;
}

export function updateNeeds(world: World, pawn: Pawn,body?:import('./body-capacities.ts').BodyAssessment,readFurnitureSight?:FurnitureSight,topology?:import('./room-topology.ts').RoomTopology|(()=>import('./room-topology.ts').RoomTopology),readTemperature?:()=>number): void {
  const elapsed=mapNeedLocalTicks467(world.schemaVersion,pawn.id,world.tick);
  if(elapsed)pawn.hunger=depletedHumanHunger(pawn,world.foodRules==='legacy',elapsed);
  updateRest(world,pawn,elapsed);
  advanceRoomRest(world,pawn);
  if(elapsed&&!pawn.prisoner)updateRecreation(pawn,body,(colonyExpectation(world,pawn)?.joyToleranceDropPerDay??.18)*100/TICKS_PER_DAY*elapsed,elapsed);
  if (pawn.needCooldown > 0) pawn.needCooldown--;
  if(isFirstDays343(world.schemaVersion))advanceSoakingWet343(world,pawn);
  const wellbeingTicks=wellbeingLocalTicks(world,pawn);
  if(wellbeingTicks)updateWellbeing(world, pawn,body,readFurnitureSight,topology,readTemperature,wellbeingTicks);
  // Mood steps at the interval, but a memory still ends at its own tick: the
  // save validation reads every memory against the current tick, so an expired
  // one must not linger until the pawn's next interval. Mood at each interval
  // reads the same memories either way (the step expires them first).
  else expireMealMemories(world,pawn);
}

export function collapseFromExhaustion(world:World,pawn:Pawn,context:Pick<NeedContext,'event'>):void {
  // A completed attack still owns its recovery. Exhaustion starts its real
  // sleep task when that recovery expires, without discarding the strike.
  if(world.schemaVersion>=192&&pawn.melee?.strike)return;
  // Collapse is an emergency interruption, including travel with a meal in hand.
  if ((world.restRules === 'legacy' ? pawn.rest === 0 : pawn.collapsePending) && pawn.need?.kind !== 'sleep') {
    // Involuntary collapse is a hard interruption, unlike a player cancelling
    // an order. A fired bullet keeps its independent world lifetime.
    delete pawn.shooting;delete pawn.flee;delete pawn.melee;resetTactics(pawn);if(pawn.raid){delete pawn.raid.trash581;delete pawn.raid.sap638;}
    interruptWork(world,pawn);
    if(pawn.draft){pawn.draft.target=null;pawn.draft.queue=[];}
    // An actor woken on its own bed can collapse there before leaving it.
    // The physical bed is real; declaring this cell a floor is an invalid save.
    const bed=world.structures.find(b=>{
      if(b.id!==pawn.bedId||!isBedKind(b.kind))return false;
      if(isDoubleBedKind(b.kind)){
        const slot=pawnBedSlot(pawn,b),head=slot!==undefined?bedSlotCell(b,slot):undefined;
        return !!head&&head.x===pawn.x&&head.z===pawn.z&&bedAssignmentReason(world,b,pawn,slot!)===undefined&&!bedSlotClaimed(world,b,slot!,pawn.id);
      }
      return b.x===pawn.x&&b.z===pawn.z&&!!b.prisoner===!!pawn.prisoner&&!world.pawns.some(p=>p!==pawn&&(p.need?.kind==='sleep'&&p.need.bedId===b.id||p.rescue?.bedId===b.id));
    });
    pawn.need = { kind: 'sleep', phase: 'sleep', bedId: bed?.id??null, target: { x: pawn.x, z: pawn.z } };
    pawn.state = 'sleeping'; pawn.collapsePending = false; pawn.restZeroTicks = 0;
    if(notices659(world))exhaustionNotice659(world,pawn);else context.event(`${pawn.name} s’effondre de fatigue au sol.`);
  }

}

export function processDraftSleep(world:World,pawn:Pawn,context:NeedContext):boolean {
  collapseFromExhaustion(world,pawn,context);
  if(pawn.need?.kind!=='sleep')return false;
  if(pawn.draft)pawn.draft.lastActiveTick=world.tick;
  retryInterruptedCargo(world,pawn);
  return processSleeping(world,pawn,context,false);
}
