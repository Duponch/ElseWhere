import {caravanOutOfFood659} from './expedition-notices-659.ts';
import {bionicFoodPoisonFactor383} from './artificial-parts-rules.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {groupIngestionCore299,commitHumanIngestion299} from './human-ingestion-clock299.ts';
import {foodPoisonFactor347} from './game-profile.ts';
import {recordCaravanAnimalConsumption256,recordCaravanInventoryEffect256} from './group-animal-food-256.ts';
import type {Pawn,World,MaterialPile} from './types.ts';
import type {AwayGroup} from './group-capture.ts';
import type {GroupReorganization} from './group-reorganization-state.ts';
import type {GroupForageRevision256,GroupForageUnits256,GroupForagedItem256} from './group-forage-state-256.ts';
import {GROUP_FORAGED_ITEMS_256} from './group-forage-state-256.ts';
import {groupCaravanUnitMass256,groupCaravanPileMass256} from './group-caravan-mass-256.ts';
import {freightGroup} from './group-freight.ts';
import {mixedGroupProvisions} from './group-provisions.ts';
import {allowedFoodFromPolicies} from './food-policy.ts';
import {pileFoodScore} from './food-selection.ts';
import {ticksUntilRot} from './food-preservation.ts';
import {bestCaravanFood585,caravanNeverFood584,isCaravanFood585} from './caravan-food-585.ts';
import {bestCaravanFood590,caravanCorpseFood590} from './caravan-corpse-food-590.ts';
import {planCorpseBite570} from './corpse-food-570.ts';
import {commitCaravanHumanCorpseBite605} from './caravan-human-corpse-meals-605.ts';
import {corpseIngestionThoughts570} from './desperate-corpse-568.ts';
import {noteRawHumanMeat634} from './thoughts-634.ts';
import {gainMoodPoolMemory350} from './mood-pool-memories-350.ts';
import {gainFoodJoy394} from './recreation-ingestion-394.ts';
import {ITEM_DEFINITIONS,adultHungerFactor,mealQuantity,rawFoodThought} from './items.ts';
import {ingestionFoodPoison,exposeFoodPoisoningAtRecord} from './food-poisoning.ts';
import {createMedicalRecord,medicalStatus} from './injury-state.ts';
import {rememberIngestionAt} from './wellbeing.ts';
import type {ConsumedGroupMass} from './group-care.ts';
export type GroupFoodOwner256=AwayGroup&{travel?:{revision:1;tickDelta:number;forage:GroupForageRevision256};reorganization?:GroupReorganization&{foodSinceOpening?:{consumed:GroupForageUnits256;spoiled:GroupForageUnits256}}};
function fruitCounters(g:GroupFoodOwner256):{consumed:GroupForageUnits256;spoiled:GroupForageUnits256}|undefined{return g.travel?.forage??g.reorganization?.foodSinceOpening;}
function eligible(g:GroupFoodOwner256,w:World,p:Pawn):MaterialPile|undefined {
 const allowed=allowedFoodFromPolicies(w.foodPolicies,p),owners=new Set([...g.members,...g.animalOwners?.members??[]].filter(p=>p.state!=='dead'&&!p.health?.death).map(p=>p.id)),mixed=mixedGroupProvisions(g)||g.reorganization?.revision===1,fruits=!!fruitCounters(g);
 const held=(pile:MaterialPile)=>pile.owner.type==='inventory'&&owners.has(pile.owner.pawnId)&&allowed.some(food=>food===pile.item)&&ticksUntilRot(pile,w.tick)>0;
 // Schema 585: TryGetBestFood over every carried food with a known mass.
 if(fruits&&isCaravanFood585(w.schemaVersion)){
  const food=(pile:MaterialPile)=>held(pile)&&ITEM_DEFINITIONS[pile.item].nutrition>0&&groupCaravanUnitMass256(pile.item,freightGroup(g),w.schemaVersion)!==undefined;
  // Schema 590: a starving member may also eat a carried fresh corpse.
  if(caravanCorpseFood590(w.schemaVersion))return bestCaravanFood590(w,g.items,p,pile=>pile.owner.type==='inventory'&&owners.has(pile.owner.pawnId),food);
  return bestCaravanFood585(g.items,p,w.tick,food);
 }
 const never584=Number(w.schemaVersion)>=584;
 return g.items.filter(pile=>held(pile)&&!(never584&&caravanNeverFood584(pile.item))&&(pile.item==='survival-meal'||mixed&&pile.item==='pemmican'||fruits&&ITEM_DEFINITIONS[pile.item].nutrition>0))
  .sort((a,b)=>pileFoodScore(w,b,0,p)-pileFoodScore(w,a,0,p)||a.id-b.id)[0];
}
/** One original person in Mono needs order. A received fruit is not recorded
 * as gathered; legacy reorganization gets consumption counters only. */
export function ingestGroupFood256(w:World,g:GroupFoodOwner256,p:Pawn,c:{coreAt299?:number;random():number;notice(pawn:Pawn,message:string):void}):ConsumedGroupMass {
 const none:ConsumedGroupMass={massRemovedGrams:0,removed:[]};
 if(w.schemaVersion<256||w.group!==g||g.lastPersonalTick!==w.tick||!g.members.includes(p)||g.travel?.revision!==1&&g.reorganization?.revision!==1)throw Error('Invalid prospective food owner');
 if(p.state==='dead'||p.health?.death||adultHungerFactor(p.hunger)>=1)return none;
 const pile=eligible(g,w,p);if(!pile){if(Number(w.schemaVersion)>=659&&w.tick%25===p.id%25)caravanOutOfFood659(w,g.id);return none;}
 if(pile.kind==='corpse')return biteCaravanCorpse590(w,g,p,pile,c);
 const owner=pile.owner,quantity=mealQuantity(p,pile,pile.quantity),mass=groupCaravanUnitMass256(pile.item,freightGroup(g),isCaravanFood585(w.schemaVersion)?w.schemaVersion:256);
 if(owner.type!=='inventory'||mass===undefined||!Number.isSafeInteger(quantity)||quantity<1||quantity>pile.quantity)throw Error('Invalid prospective food possession');
 const ordinary=pile.item!=='survival-meal'&&pile.item!=='pemmican'&&!GROUP_FORAGED_ITEMS_256.includes(pile.item as GroupForagedItem256);
 const fruit=GROUP_FORAGED_ITEMS_256.includes(pile.item as GroupForagedItem256),counter=fruit?fruitCounters(g)!.consumed:undefined;
 let prior:number;if(ordinary)prior=0;else if(fruit)prior=counter![pile.item as GroupForagedItem256];else if(pile.item==='pemmican')prior=g.provisions?.pemmicanConsumedUnits??g.reorganization?.pemmicanSinceOpening?.consumed??NaN;else prior=g.ledger.foodConsumed;
 if(!Number.isSafeInteger(prior)||!Number.isSafeInteger(prior+quantity))throw Error('Prospective food counter overflow');
 const ingestedAt299=groupIngestionCore299(g,p,w.schemaVersion,w.tick,c.coreAt299);
 if(ordinary)recordCaravanAnimalConsumption256(g,pile.item,quantity);
 const cause=ingestionFoodPoison(pile,true,foodPoisonFactor347(w)*bionicFoodPoisonFactor383(p.health),c.random);
 if(pile.quantity===quantity)g.items.splice(g.items.indexOf(pile),1);else markPileContentWrite379(pile).quantity-=quantity;
 p.hunger=Math.min(100,p.hunger+ITEM_DEFINITIONS[pile.item].nutrition*quantity);commitHumanIngestion299(p,ingestedAt299);
 // Schema 585: chocolate and insect jelly give their joy as on the map (ingestible.joy).
 if(isCaravanFood585(w.schemaVersion))gainFoodJoy394(w.schemaVersion,p,{item:pile.item,quantity});rememberIngestionAt(p,w.tick,{raw:rawFoodThought(pile.item),food:pile.item,humanIngredient422:pile.humanIngredient422,insectIngredient456:pile.insectIngredient456,schemaVersion:w.schemaVersion});
 if(pile.item==='human-meat')noteRawHumanMeat634(w,p,g.members);
 if(ordinary){}else if(fruit)counter![pile.item as GroupForagedItem256]=prior+quantity;else if(pile.item==='pemmican'){if(g.provisions)g.provisions.pemmicanConsumedUnits=prior+quantity;else g.reorganization!.pemmicanSinceOpening!.consumed=prior+quantity;}else g.ledger.foodConsumed=prior+quantity;
 if(cause){p.health??=createMedicalRecord(w.tick);p.health.foodPoisoning=exposeFoodPoisoningAtRecord(p.health,cause,pile.item,w.tick);const status=medicalStatus(p.health);if(status!=='mobile')p.state=status;c.notice(p,`${p.name} souffre d’une intoxication alimentaire.`);}
 if(!eligible(g,w,p))if(Number(w.schemaVersion)>=659)caravanOutOfFood659(w,g.id);else c.notice(p,'La caravane ne possède plus de nourriture admissible pour ce membre.');
 return {massRemovedGrams:mass*quantity,removed:[{pawnId:owner.pawnId,grams:mass*quantity}]};
}

/** Schema 590 (Corpse.IngestedCalculateAmounts, ThingDefGenerator_Corpses):
 * a starving member eats one outside part of a carried fresh corpse, the one
 * closest to the nutrition it wants; the torso ends the corpse. The taste
 * thought is AteCorpse, as on the map (Ascetic excepted). From 605 a human
 * corpse too, with the thoughts of raw human flesh (cannibal's own). */
function biteCaravanCorpse590(w:World,g:GroupFoodOwner256,p:Pawn,pile:MaterialPile,c:{coreAt299?:number}):ConsumedGroupMass {
 const freight=freightGroup(g),before=groupCaravanPileMass256(pile,freight,w.schemaVersion),thoughts=corpseIngestionThoughts570(w,pile,p);
 const bite=planCorpseBite570(w,pile,Math.max(0,(100-p.hunger)/100));
 if(!bite||before===undefined||pile.owner.type!=='inventory')return {massRemovedGrams:0,removed:[]};
 const owner=pile.owner.pawnId,human=pile.item==='human-corpse',ingestedAt299=groupIngestionCore299(g,p,w.schemaVersion,w.tick,c.coreAt299);let after=0;
 // Schema 605: the eaten part is the carried person's; the torso retires it.
 if(human&&!commitCaravanHumanCorpseBite605(w,g,pile,bite,p.name))return {massRemovedGrams:0,removed:[]};
 if(human){if(!bite.consumesWhole)after=groupCaravanPileMass256(pile,freight,w.schemaVersion)??before;}
 else if(bite.consumesWhole){recordCaravanInventoryEffect256(g,pile.item,-1);g.items.splice(g.items.indexOf(pile),1);}
 else{markPileContentWrite379(pile.corpse!).consumedParts=bite.consumedParts;after=groupCaravanPileMass256(pile,freight,w.schemaVersion)??before;}
 p.hunger=Math.min(100,p.hunger+bite.nutrition*100);commitHumanIngestion299(p,ingestedAt299);
 for(const kind of thoughts)gainMoodPoolMemory350(p,kind,w.tick);
 if(human&&thoughts.some(kind=>kind!=='ate-corpse'))noteRawHumanMeat634(w,p,g.members);
 const grams=Math.max(0,before-after);return {massRemovedGrams:grams,removed:grams?[{pawnId:owner,grams}]:[]};
}
