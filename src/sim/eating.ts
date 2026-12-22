import {addToRecord652} from './pawn-records-652.ts';
import {DESPERATE_CORPSE_SCHEMA_568,edibleCorpse568,biteCorpse568} from './desperate-corpse-568.ts';
import {CORE_DRUGS_395,validDrugIntake395} from './core-drugs-395.ts';
import {coreDrugPile395,finishCoreDrug395} from './drug-intake-395.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {pileById,appendPileEntries,splicePileEntries} from './pile-identity-directory.ts';
import {assignPileOwner} from './pile-index.ts';
import {isSchema299OrLater} from './schema-compatibility-257.ts';
import {localIngestionCore299,commitHumanIngestion299,selfFoodPermission299} from './human-ingestion-clock299.ts';
import {captiveIgnoresForbidden591} from './captive-food-591.ts';
import {isSchema265OrLater} from './schema-compatibility-257.ts';
import {beerPile265,completeAlcoholInventory265,takeOwnedBeer265,ingestBeer265} from './alcohol-ingestion-265.ts';
import {isPenoxycyline337,PENOXYCYLINE_FACTS_337} from './penoxycyline-337.ts';
import {penoxycylinePile337,takeOwnedPenoxycyline337,ingestPenoxycyline337} from './penoxycyline-intake-337.ts';
import {ambrosiaPile383,completeAmbrosiaInventory383,takeOwnedAmbrosia383,ingestAmbrosia383,restockAmbrosiaAtPickup383} from './ambrosia-ingestion-383.ts';
import {AMBROSIA_INGEST_TICKS_383} from './ambrosia-clinical-382.ts';
import {journalLetter352,actors352} from './letter-producers-352.ts';
import { allowedAreaServicesAllowed } from './allowed-area-services.ts';
import { copyPileCondition } from './pile-condition.ts';
import { ingestFoodRisk } from './food-hygiene.ts';
import { physicalEatingFactor,pawnBody } from './health-rules.ts';
import { advanceWork } from './work-progress.ts';
import { nutritionOf, ITEM_DEFINITIONS, rawFoodThought } from './items.ts';
import { adjacent } from './pathfinding.ts';
import { reservedSource } from './materials.ts';
import { adjacentTable, chooseDiningPlace, validDiningPlace } from './dining.ts';
import { rememberMeal } from './wellbeing.ts';
import { pasteRequestValid,dispensePasteAtContact,PASTE_COLLECT_TICKS } from './nutrient-paste.ts';
import { consumeActivityValid,consumeContactValid } from './consuming.ts';
import { interruptDraftWork } from './drafting.ts';
import { gainFoodJoy394 } from './recreation-ingestion-394.ts';
import { captiveAddictionIntake588 } from './captive-chemical-need-588.ts';
import type { NeedContext } from './needs.ts';
import type { MaterialPile, Pawn, World } from './types.ts';
import {inventoryFoodHolder567,inventoryFoodAvailable567} from './inventory-food-567.ts';

export const INGEST_TICKS = 50;
export const PORTION_NUTRITION = 35;

/** The eaten portion goes into the eater's hands; the source keeps the rest. */
function takeIntoHands(world:World,pawn:Pawn,pile:MaterialPile,task:Extract<NonNullable<Pawn['need']>,{kind:'eat'}>):boolean {
  if (pile.quantity === task.quantity) {
    assignPileOwner(pile,{ type: 'pawn', pawnId: pawn.id }); task.carryPileId = pile.id;
  } else {
    if (world.piles.length >= 32768 || !Number.isSafeInteger(world.nextId + 1)) return false;
    markPileContentWrite379(pile).quantity -= task.quantity; task.carryPileId = world.nextId++;
    appendPileEntries(world.piles,{ id: task.carryPileId, kind: pile.kind, item: pile.item, quantity: task.quantity, owner: { type: 'pawn', pawnId: pawn.id }, ...copyPileCondition(pile) });
  }
  task.phase = 'choose-spot'; pawn.path = []; pawn.state = 'moving'; pawn.needCooldown = 0;
  return true;
}
export function processEating(world: World, pawn: Pawn, context: NeedContext): void {
  const task = pawn.need;
  if (task?.kind !== 'eat') return;
  // Only the explicit mode acquires this interruption contract. Automatic
  // eating keeps its historical release, location choice and resolution.
  const release=()=>{if(task.forced)interruptDraftWork(world,pawn);else context.release();};
  const alcohol=isSchema265OrLater(world.schemaVersion)&&task.alcoholReason!==undefined;
  // Schema 337 scheduled pill: same physical eat job, a drug pile, eaten standing.
  const coreDrug=task.coreDrug395;
  if(coreDrug&&(!validDrugIntake395(coreDrug,world.schemaVersion,!!task.forced)||task.quantity!==1||task.paste||task.phase==='collect')){release();return;}
  const drug=isPenoxycyline337(world.schemaVersion)&&task.drugReason337!==undefined;
  const ambrosia=world.schemaVersion>=383&&task.ambrosiaReason383!==undefined;
  // Schema 588: a prisoner or a wild person reads no forbidden mark on its dose.
  const ignoreFoodForbidden299=isSchema299OrLater(Number(world.schemaVersion))&&task.foodBinge299===true||captiveAddictionIntake588(world,pawn,task)||captiveIgnoresForbidden591(world,pawn);
  if(alcohol||drug||ambrosia||coreDrug){
    const body=pawnBody(pawn);
    // Recheck after every health transition, before pickup, inventory transfer
    // or ingestion work. Hard interruption retains any in-flight cargo and
    // otherwise drops the same held unit; it never creates a dose.
    if(body.capacities.eating<=0||body.capacities.manipulation<=0){interruptDraftWork(world,pawn);return;}
  }
  if(task.forced&&!consumeActivityValid(world,pawn)){release();return;}
  if(task.forced&&(pawn.moveCooldown>0||(pawn.motion?.end??0)>world.tick))return;
  const ownBeer=isSchema265OrLater(world.schemaVersion)&&task.alcoholReason!==undefined&&task.alcoholReason!=='inventory'&&task.phase==='pickup'&&world.piles.some(p=>p.id===task.sourcePileId&&p.owner.type==='inventory'&&p.owner.pawnId===pawn.id&&beerPile265(p));
  const ownDrug=drug&&task.phase==='pickup'&&world.piles.some(p=>p.id===task.sourcePileId&&p.owner.type==='inventory'&&p.owner.pawnId===pawn.id&&penoxycylinePile337(p));
  const ownAmbrosia=ambrosia&&task.ambrosiaReason383!=='inventory'&&task.phase==='pickup'&&world.piles.some(p=>p.id===task.sourcePileId&&p.owner.type==='inventory'&&p.owner.pawnId===pawn.id&&ambrosiaPile383(p));
  if(!ownBeer&&!ownDrug&&!ownAmbrosia&&task.alcoholReason!=='binge'&&!allowedAreaServicesAllowed(world,pawn)){release();return;}
  if(task.phase==='pickup'&&task.paste){
    if(!pasteRequestValid(world,pawn,task.paste)){release();return;}
    const spot=task.paste.spot;
    if(pawn.x!==spot.x||pawn.z!==spot.z){context.move(spot,true);return;}
    if(pawn.moveCooldown>0||(pawn.motion?.end??0)>world.tick||(pawn.stun?.untilCore??0)>world.tick*10)return;
    const meal=dispensePasteAtContact(world,pawn,task.paste);
    if(!meal){release();return;}
    task.carryPileId=meal.id;task.phase='collect';pawn.path=[];pawn.state='moving';return;
  }
  const pile = pileById(world,task.phase === 'pickup' ? task.sourcePileId : task.carryPileId);
  if (!pile || !(alcohol?beerPile265(pile):drug?penoxycylinePile337(pile):ambrosia?ambrosiaPile383(pile):coreDrug?coreDrugPile395(pile)&&pile.item===coreDrug.item:task.desperateCorpse568?world.schemaVersion>=DESPERATE_CORPSE_SCHEMA_568&&edibleCorpse568(world,pile):pile.kind==='food')||task.alcoholReason!=='binge'&&!selfFoodPermission299(pile,ignoreFoodForbidden299)) { release(); return; }
  if(alcohol&&(task.paste||task.phase==='collect'||(task.alcoholReason==='inventory'?(task.phase!=='pickup'||task.quantity<1||task.quantity>3):task.quantity!==1))){release();return;}
  if(drug&&(task.paste||task.phase==='collect'||task.quantity!==1)){release();return;}
  if(ambrosia&&(task.paste||task.phase==='collect'||(task.ambrosiaReason383==='inventory'?(task.phase!=='pickup'||task.quantity<1||task.quantity>3):task.quantity!==1))){release();return;}
  if (task.phase === 'pickup') {
    if(alcohol&&pile.owner.type==='inventory'){if(!takeOwnedBeer265(world,pawn,pile,task))release();return;}
    if(drug&&pile.owner.type==='inventory'){if(!takeOwnedPenoxycyline337(world,pawn,pile,task))release();return;}
    if(ambrosia&&pile.owner.type==='inventory'){if(!takeOwnedAmbrosia383(world,pawn,pile,task))release();return;}
    // Schema 567: food taken from the eater's own inventory, or at contact
    // from a colony animal's (Core JobDriver_Ingest, TakeFromInventory).
    if(!alcohol&&!drug&&!ambrosia&&!coreDrug&&pile.owner.type==='inventory'&&inventoryFoodHolder567(world,pawn,pile.owner.pawnId)){
      if(!inventoryFoodAvailable567(world,pile)){release();return;}
      if(pile.owner.pawnId!==pawn.id){
        const holder=world.wildlife!.animals.find(a=>a.id===(pile.owner as {pawnId:number}).pawnId)!;
        if((pawn.x!==holder.x||pawn.z!==holder.z)&&!adjacent(pawn,holder)){context.move({x:holder.x,z:holder.z},false);return;}
      }
      if(reservedSource(world,pile.id,pawn.id)+task.quantity>pile.quantity){release();return;}
      takeIntoHands(world,pawn,pile,task);return;
    }
    if (pile.owner.type !== 'ground' || reservedSource(world, pile.id) > pile.quantity) { release(); return; }
    if(task.forced&&!consumeContactValid(world,pawn)){
      const contact=pawn.path.at(-1);
      if(contact&&consumeContactValid(world,pawn,contact)
        &&(contact.x===pile.owner.x&&contact.z===pile.owner.z||adjacent(contact,pile.owner)))context.move(contact,true);
      else release();
      return;
    }
    if ((pawn.x !== pile.owner.x || pawn.z !== pile.owner.z) && !adjacent(pawn, pile.owner)) { context.move(pile.owner, false); return; }
    if(alcohol&&task.alcoholReason==='inventory'){if(!completeAlcoholInventory265(world,pawn,pile,task))release();return;}
    if(ambrosia&&task.ambrosiaReason383==='inventory'){if(!completeAmbrosiaInventory383(world,pawn,pile,task))release();return;}
    if(!takeIntoHands(world,pawn,pile,task)){release();return;}
    if(ambrosia)restockAmbrosiaAtPickup383(world,pawn,pile,task);
    return;
  }
  if (pile.owner.type !== 'pawn' || pile.owner.pawnId !== pawn.id || pile.quantity !== task.quantity) { release(); return; }
  if(task.phase==='collect'){
    pawn.path=[];pawn.state='moving';
    if(!task.paste||task.paste.producedAt===undefined){release();return;}
    if(world.tick-task.paste.producedAt<PASTE_COLLECT_TICKS)return;
    task.phase='choose-spot';
  }
  if (task.dining && !validDiningPlace(world, task.dining)) {
    task.phase = 'choose-spot'; task.dining = null; task.progress = 0;delete task.workRemainder;
    pawn.path = []; pawn.state = 'moving'; pawn.needCooldown = 0;
  }
  if (task.phase === 'choose-spot') {
    const choice=task.forced&&pawn.draft
      ?consumeContactValid(world,pawn)?{place:{target:{x:pawn.x,z:pawn.z},seatId:null,tableId:adjacentTable(world,pawn)?.id??null},path:[]}:null
      :chooseDiningPlace(world, pawn, context,alcohol||ambrosia||!!coreDrug,drug||!!coreDrug&&CORE_DRUGS_395[coreDrug.item].seatRadius===0,coreDrug?CORE_DRUGS_395[coreDrug.item].seatRadius:ambrosia?4:undefined);
    if (!choice) {if(task.forced&&pawn.draft)release();return;}
    if(task.forced&&!consumeContactValid(world,pawn,choice.place.target)){release();return;}
    task.dining = choice.place; task.phase = 'travel'; pawn.path = choice.path;
  }
  if (!task.dining) { release(); return; }
  if(task.forced&&(!consumeContactValid(world,pawn,task.dining.target)
    ||(pawn.draft||task.phase==='ingest')&&(pawn.x!==task.dining.target.x||pawn.z!==task.dining.target.z))){release();return;}
  if (task.phase === 'travel') {
    if (pawn.x !== task.dining.target.x || pawn.z !== task.dining.target.z) { context.move(task.dining.target, true); return; }
    task.phase = 'ingest'; pawn.path = []; pawn.state = 'eating';
    // The surface is checked on arrival and again at completion, never remotely.
    task.dining.tableId = adjacentTable(world, pawn)?.id ?? null;
    return;
  }
  pawn.state = 'eating';
  advanceWork(task,coreDrug?1:physicalEatingFactor(pawn));
  if (task.progress >= (coreDrug?CORE_DRUGS_395[coreDrug.item].ingestTicks:drug?PENOXYCYLINE_FACTS_337.ingestTicks:ambrosia?AMBROSIA_INGEST_TICKS_383:INGEST_TICKS)) {
    const ingestedAt299=localIngestionCore299(world,pawn);
    // Schema 568: one body part per chew, until 90 % or the whole body
    // (JobDriver_Ingest jumps back to chewing); then the rest is dropped.
    if(task.desperateCorpse568){
      const atTable=adjacentTable(world,pawn)!==null,bite=biteCorpse568(world,pawn,pile);
      if(bite==='stop'){release();return;}
      commitHumanIngestion299(pawn,ingestedAt299);
      rememberMeal(world,pawn,atTable);
      if(bite==='again'){task.progress=0;delete task.workRemainder;return;}
      if(!context.release()){task.progress=0;delete task.workRemainder;return;}
      pawn.state='idle';pawn.planCooldown=0;pawn.needCooldown=0;
      context.event(`${pawn.name} a mangé un cadavre cru ${atTable?'à table':'sans table'}.`);
      return;
    }
    splicePileEntries(world.piles,world.piles.indexOf(pile), 1);
    pawn.hunger = Math.min(100, pawn.hunger + nutritionOf(pile));addToRecord652(world,pawn,'NutritionEaten',nutritionOf(pile)/100);
    commitHumanIngestion299(pawn,ingestedAt299);
    if(coreDrug){
      pawn.need=null;pawn.state='idle';pawn.planCooldown=0;pawn.needCooldown=0;if(task.forced)pawn.orders.active=null;
      finishCoreDrug395(world,pawn,coreDrug.item);context.event(pawn.name+' a pris '+CORE_DRUGS_395[coreDrug.item].label+'.');return;
    }
    if(alcohol){
      pawn.need=null;pawn.state='idle';pawn.planCooldown=0;pawn.needCooldown=0;if(task.forced)pawn.orders.active=null;
      ingestBeer265(world,pawn);context.event(`${pawn.name} a bu une bière.`);return;
    }
    if(drug){
      pawn.need=null;pawn.state='idle';pawn.planCooldown=0;pawn.needCooldown=0;
      ingestPenoxycyline337(world,pawn);context.event(`${pawn.name} a pris une dose de pénoxycyline.`);return;
    }
    if(ambrosia){
      pawn.need=null;pawn.state='idle';pawn.planCooldown=0;pawn.needCooldown=0;if(task.forced)pawn.orders.active=null;
      const acquired=ingestAmbrosia383(world,pawn);context.event(`${pawn.name} a mangé une ambroisie.`);
      if(acquired){context.event(`${pawn.name} est devenu dépendant à l’ambroisie.`);journalLetter352(world,'negative','Dépendance à l’ambroisie',actors352([pawn.id]));}return;
    }
    const atTable = adjacentTable(world, pawn) !== null;
    gainFoodJoy394(world.schemaVersion,pawn,pile);
    rememberMeal(world, pawn, atTable, rawFoodThought(pile.item), pile.item,pile.humanIngredient422,pile.insectIngredient456);
    pawn.need = null; pawn.state = 'idle'; pawn.planCooldown = 0; pawn.needCooldown = 0;
    if(task.forced)pawn.orders.active=null;
    context.event(`${pawn.name} a mangé une portion (${task.quantity} × ${ITEM_DEFINITIONS[pile.item].label}) ${atTable ? 'à table' : 'sans table'}.`);
    ingestFoodRisk(world,pawn,pile);
  }
}
