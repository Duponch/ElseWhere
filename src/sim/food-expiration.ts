import type {ItemId} from './items.ts';
import {markRotted659,rottedInStorage659} from './material-notices-659.ts';
import {isPemmicanRecipe} from './pemmican-content.ts';
import {filterPileEntries} from './pile-identity-directory.ts';
import {interruptWork} from './interrupted-cargo.ts';
import { ANIMAL_MEAT_ITEMS,isAnimalMeat } from './biome-items.ts';
import {emitRottenMeat632} from './rot-stink-632.ts';
import { emptySpoilage, isPerishable, ticksUntilRot,type PerishableItem } from './food-preservation.ts';
import { ITEM_DEFINITIONS } from './items.ts';
import { releaseWork } from './work-release.ts';
import type {MaterialPile, World} from './types.ts';
import {thermalPileOwners379,rareFoodPileOwners469} from './perishable-pile-owners-379.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {refreshStock} from './materials.ts';
import {interruptAnimalHaul282} from './animal-hauling-282.ts';
import {isCookingOrder,orderedTargets378} from './order-types.ts';

/** Historical immediate expiry before actions: a last-tick ingredient cannot be ingested or cooked.
 * Only an expiry allocates a set or reconciles tasks; normal checks leave ages intact. */
export function expireFood(world: World): void {
  if(world.schemaVersion>=469)return;
  retireFood(world,thermalPileOwners379(world));
}
/** Ordinary Rare retirement at the actual physical thing-ID bucket. Exposure
 * and availability readers still use the existing analytical thermal anchors;
 * this tranche does not claim sampled CompRottable temperature/progress. */
export interface FoodRetirement469 {readonly requiresHardProjection:boolean}
export function advanceRareFood469(world:World):FoodRetirement469|undefined {
  if(world.schemaVersion<469)return;
  return retireFood(world,rareFoodPileOwners469(world,effectiveCore297(world)));
}
/** Explicit age writers (fallout) already own their affected candidates. No
 * new global expiry scan is needed to commit those immediate terminal ages. */
export function expireExplicitFood469(world:World,piles:Iterable<MaterialPile>):boolean {
  return world.schemaVersion>=469&&!!retireFood(world,piles);
}
function retireFood(world:World,piles:Iterable<MaterialPile>):FoodRetirement469|undefined {
  let expired: Set<number> | undefined;
  let expiredCarriers: Set<number> | undefined;
  let losses: ReturnType<typeof emptySpoilage> | undefined;
  const stored659=new Map<ItemId,{x:number;z:number}>();
  let requiresHardProjection=false;
  for (const pile of piles) if (pile.kind!=='corpse' && !pile.egg && isPerishable(pile.item) && ticksUntilRot(pile, world.tick) <= 0) {
    (expired ??= new Set()).add(pile.id);
    if(pile.owner.type==='pawn')(expiredCarriers??=new Set()).add(pile.owner.pawnId);
    requiresHardProjection||=pile.owner.type!=='ground';
    losses??=emptySpoilage();losses[pile.item]=(losses[pile.item]??0)+pile.quantity;
    if(!stored659.has(pile.item)){const cell=rottedInStorage659(world,pile);if(cell)stored659.set(pile.item,cell);}
    // Schema 632: CompRottable with rotDestroys, raw meat leaves rot stink.
    if(isAnimalMeat(pile.item))emitRottenMeat632(world,pile);
  }
  if (!expired) return;
  world.piles = filterPileEntries(world.piles,pile => !expired.has(pile.id));
  for (const pawn of world.pawns) {
    const ledger=pawn.surgery?.ledger493;
    if(ledger?.holds.some(hold=>expired.has(hold.pileId))){
      ledger.holds=ledger.holds.filter(hold=>!expired.has(hold.pileId));requiresHardProjection=true;
    }
    if(world.schemaVersion>=469){
      if(pawn.orders.queue.length){
        const remaining=pawn.orders.queue.filter(order=>typeof order==='number'||(isCookingOrder(order)
          ?!order.cooking.ingredients.some(i=>expired.has(i.pileId))&&(order.cooking.productId===null||!expired.has(order.cooking.productId))
          :!expired.has(order.phase==='pickup'?order.sourcePileId:order.carryPileId!)));
        if(remaining.length!==pawn.orders.queue.length){pawn.orders.queue=remaining;requiresHardProjection=true;}
      }
      if(pawn.orderedQueue378){
        const remaining=pawn.orderedQueue378.filter(order=>!orderedTargets378(order).some(t=>t.kind==='pile'&&expired.has(t.id)));
        if(remaining.length!==pawn.orderedQueue378.length){
          if(remaining.length)pawn.orderedQueue378=remaining;else delete pawn.orderedQueue378;
          requiresHardProjection=true;
        }
      }
    }
    // A retained payload still ages normally; its loss does not cancel sleep.
    if(pawn.interruptedCargo&&expiredCarriers?.has(pawn.id)){delete pawn.interruptedCargo;pawn.planCooldown=0;}
    const collection=pawn.animalCare?.collection488??pawn.surgery?.collection488;
    if(collection&&(expired.has(collection.targetPileId)||collection.heldPileId!==null&&expired.has(collection.heldPileId)||collection.queue.some(row=>expired.has(row.pileId)))
      ||pawn.animalCare?.ingredients?.some(row=>row.corePlaced488&&expired.has(row.pileId))
      ||pawn.surgery?.ingredients?.some(row=>row.corePlaced488&&expired.has(row.pileId))){
      requiresHardProjection=true;
      interruptWork(world,pawn,true);
      continue;
    }
    const c = pawn.cooking, h = pawn.haul, n = pawn.need;
    const affected = c && (c.ingredients.some(i => expired.has(i.pileId)) || c.productId !== null && expired.has(c.productId))
      || h && expired.has(h.phase === 'pickup' ? h.sourcePileId : h.carryPileId!)
      || pawn.animalHandling && expired.has(pawn.animalHandling.phase==='pickup'?pawn.animalHandling.sourcePileId:pawn.animalHandling.carryPileId!)
      || pawn.wildManTame470 && expired.has((pawn.wildManTame470.phase==='pickup'?pawn.wildManTame470.sourcePileId:pawn.wildManTame470.carryPileId)??-1)
      || pawn.animalFeed && expired.has(pawn.animalFeed.phase==='pickup'?pawn.animalFeed.sourcePileId:pawn.animalFeed.carryPileId!)
      || pawn.animalCare?.medicine && expired.has(pawn.animalCare.phase==='pickup'?pawn.animalCare.medicine.sourcePileId:pawn.animalCare.medicine.carryPileId!)
      || pawn.tend?.medicine && expired.has(pawn.tend.phase==='pickup'?pawn.tend.medicine.sourcePileId:pawn.tend.medicine.carryPileId!)
      || world.schemaVersion>=475&&pawn.surgery?.medicine && expired.has(pawn.surgery.phase==='pickup'?pawn.surgery.medicine.sourcePileId:pawn.surgery.medicine.carryPileId!)
      || pawn.feed && expired.has((pawn.feed.phase==='pickup'?pawn.feed.sourcePileId:pawn.feed.carryPileId)??-1)
      || pawn.ward?.kind==='food' && expired.has(pawn.ward.phase==='pickup'?pawn.ward.sourcePileId:pawn.ward.carryPileId!)
      || n?.kind === 'eat' && expired.has((n.phase === 'pickup' ? n.sourcePileId : n.carryPileId)??-1);
    requiresHardProjection||=!!affected;
    if(affected&&isPemmicanRecipe(c?.recipe)){interruptWork(world,pawn,true);continue;}
    if (!affected || releaseWork(world, pawn)) continue;
    // Another ingredient may still be carried when a remote reservation rots.
    // Retain that cargo until a physical drop is possible, without dangling IDs
    // or pretending that an incomplete recipe can resume its work progress.
    if (c) {
      c.ingredients = c.ingredients.filter(i => i.stage === 'held' && !expired.has(i.pileId));
      c.phase = 'interrupted'; c.progress = 0; delete c.workTicks; c.productId = null; c.storageId = null;
      pawn.path = []; pawn.state = pawn.moveCooldown > 0 ? 'moving' : 'working';
    }
  }
  if(world.schemaVersion>=469){
    for(const animal of world.wildlife?.animals??[]){
      if(animal.meal?.kind==='pile'&&expired.has(animal.meal.id)){
        requiresHardProjection=true;
        delete animal.meal;animal.path=[];
        animal.state=(animal.motion?.end??0)>effectiveCore297(world)/10?'moving':'idle';animal.nextDecision=world.tick;
      }
      const haul=animal.haul;
      if(haul&&expired.has(haul.phase==='pickup'?haul.sourcePileId:haul.carryPileId!)){
        requiresHardProjection=true;
        interruptAnimalHaul282(world,animal);
      }
    }
    refreshStock(world);
  }
  const retiredItems:readonly PerishableItem[]=world.schemaVersion>=469?Object.keys(losses!) as PerishableItem[]:['raw-fungus','pemmican','hay','nutrient-paste-meal','berries', 'milk', 'rice', 'potato', 'corn', 'simple-meal','fine-meal','vegetarian-fine-meal','carnivore-fine-meal','lavish-meal','vegetarian-lavish-meal','carnivore-lavish-meal','herbal-medicine','agave-fruit',...ANIMAL_MEAT_ITEMS];
  for (const item of retiredItems) if (losses![item]) {
    world.spoiled[item]=(world.spoiled[item]??0)+losses![item]!;
    world.events.push({ tick: world.tick, type: 'need', message: `${losses![item]} ${ITEM_DEFINITIONS[item].label} ont pourri.` });
    markRotted659(world,stored659.get(item));
  }
  if (world.events.length > 80) world.events.splice(0, world.events.length - 80);
  return {requiresHardProjection};
}
