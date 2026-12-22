import {smeltCosts433,smeltOrDestroyTotal433,type ReclaimedMetal433} from './smelt-or-destroy-content-433.ts';
import {smeltingIngredientAllowed,validSmeltingIngredients} from './smelting-rules.ts';
import {isWiderSmelterInput660} from './smelting-content.ts';
import {cookingSpot,ingredientWithinReach,validBillSettings} from './cooking-bills.ts';
import {productionStationUsable} from './production-recipes.ts';
import {planGroundPlacement} from './ground-placement.ts';
import {neutralLossPlan} from './destruction-losses.ts';
import {addMaterial,materialCanFit,refreshStock,reservedSource} from './materials.ts';
import {pileById,appendPileEntries,filterPileEntries} from './pile-identity-directory.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import {healthRandom} from './health.ts';
import {pawnBody} from './health-rules.ts';
import {backgroundWorkRefusal} from './colonist-backgrounds.ts';
import {workPriority} from './work-types.ts';
import {roundYield} from './cooking-statistics.ts';
import {structureById} from './structure-navigation.ts';
import type {CookingBill} from './cooking-types.ts';
import type {ProductionContext} from './production-output.ts';
import type {Cell,Pawn,World} from './types.ts';

/** One counter, one physical input, up to two independently rounded metals.
 * Preflight the complete output before consuming the item or publishing RNG.
 * Toils_Recipe drops secondary products and carries only the first product. */
export function finishSmeltOrDestroy433(w:World,p:Pawn,bill:CookingBill,context:ProductionContext):boolean {
 const task=p.cooking,part=task?.ingredients[0],source=part&&pileById(w,part.pileId);
 if(w.schemaVersion<433||!task||task.recipe!=='smelt-or-destroy'&&!((task.recipe==='smelt-weapon'||task.recipe==='smelt-apparel')&&isWiderSmelterInput660(part?.item))||task.phase!=='work'||!part||!source
  ||task.progress!==smeltOrDestroyTotal433(source.item)||!validSmeltingIngredients(task.ingredients,task.recipe)
  ||part.stage!=='placed'||part.quantity!==1||part.item!==source.item||!smeltingIngredientAllowed(bill,source,w.schemaVersion)
  ||source.owner.type!=='ground'||source.owner.x!==part.cell.x||source.owner.z!==part.cell.z
  ||reservedSource(w,source.id,p.id)>0||(p.motion?.end??0)>w.tick||p.stun||p.draft||p.state==='dead'||p.state==='downed'
  ||pawnBody(p).capacities.manipulation<=0||backgroundWorkRefusal(p,'craft')
  ||workPriority(p,'craft')===0&&p.orders.active!=='cook'||p.interruptedCargo
  ||w.piles.some(q=>q.owner.type==='pawn'&&q.owner.pawnId===p.id)||w.packed.some(q=>q.owner.type==='pawn'&&q.owner.pawnId===p.id))return false;
 const station=structureById(w,task.stationId);
 if(!station||station.kind!=='electric-smelter'||!productionStationUsable(station)||!station.bills?.includes(bill)
  ||bill.id!==task.billId||bill.recipe!==task.recipe||!validBillSettings(bill,bill.recipe,w.schemaVersion)
  ||bill.suspended||bill.mode==='times'&&bill.target<=0||p.x!==task.spot.x||p.z!==task.spot.z
  ||task.spot.x!==cookingSpot(station).x||task.spot.z!==cookingSpot(station).z
  ||!ingredientWithinReach(part.cell,task.spot,station,undefined,w.schemaVersion))return false;
 const costs=smeltCosts433(source.item),random={rng:w.rng};
 const products=(costs??[]).map(cost=>({item:cost.item,quantity:roundYield(cost.quantity*.25,()=>healthRandom(random))})).filter(q=>q.quantity>0);
 const loss=costs===undefined?neutralLossPlan(w,{items:{[source.item]:1}}):undefined;
 if(costs===undefined&&!loss)return false;
 const piles=w.piles.filter(q=>q!==source),projected={...w,piles:piles.map(q=>({...q,owner:{...q.owner}}))};
 const placements:{item:ReclaimedMetal433;quantity:number;cell:Cell}[]=[];
 const carry=bill.destination==='stockpile'?products[0]:undefined;
 for(const product of products.slice(carry?1:0)){
  const plan=planGroundPlacement(projected,product.quantity,p,product.item);if(!plan)return false;
  for(const entry of plan){
   placements.push({item:product.item,...entry});
   if(!materialCanFit(projected,ITEM_DEFINITIONS[product.item].kind,entry.quantity,{type:'ground',...entry.cell},product.item))return false;
   addMaterial(projected,ITEM_DEFINITIONS[product.item].kind,entry.quantity,{type:'ground',...entry.cell},product.item);
  }
 }
 const identities=projected.nextId-w.nextId+(carry?1:0);
 if(piles.length+identities>32768||!Number.isSafeInteger(w.nextId+identities))return false;
 w.piles=filterPileEntries(w.piles,q=>q!==source);w.rng=random.rng;if(loss)w.destroyed=loss;
 for(const entry of placements)addMaterial(w,ITEM_DEFINITIONS[entry.item].kind,entry.quantity,{type:'ground',...entry.cell},entry.item);
 if(carry){
  const id=w.nextId++;appendPileEntries(w.piles,{id,item:carry.item,kind:ITEM_DEFINITIONS[carry.item].kind,quantity:carry.quantity,owner:{type:'pawn',pawnId:p.id}});
  task.ingredients=[];task.productId=id;task.phase='output';task.progress=0;task.storageId=null;delete task.storageQuantity;delete task.workTicks;
 }else {p.cooking=null;if(p.orders.active==='cook')p.orders.active=null;p.state='idle';}
 p.path=[];p.planCooldown=0;if(bill.mode==='times')bill.target--;
 refreshStock(w);
 context.event(products.length?`${p.name} a fondu un objet et récupéré ${products.map(q=>`${q.quantity} ${ITEM_DEFINITIONS[q.item].label.toLowerCase()}`).join(' et ')}.`:`${p.name} a détruit un objet sans récupérer de métal.`);
 return true;
}
