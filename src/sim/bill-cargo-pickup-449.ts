import {canMergeEggPile256,eggAllowedForPlayer256} from './animal-egg-permission-v256.ts';
import {allowedAreaAllows} from './allowed-area-state.ts';
import {carryQuantityBound379,carryStackLimit379} from './carry-quantity-379.ts';
import {mergeRot,rotAge} from './food-preservation.ts';
import {hasTravellingCargo} from './interrupted-cargo.ts';
import {materialAllowedForPlayer256} from './material-permission-256.ts';
import {refreshStock} from './materials.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {mergePileContamination,mergePileEgg256} from './pile-condition.ts';
import {pileById,splicePileEntries} from './pile-identity-directory.ts';
import {mergeThingDamage,pileMaxHp} from './thing-damage-rules.ts';
import {releaseAssignments,releaseWork} from './work-release.ts';
import type {CookingIngredient,CookingTask} from './cooking-types.ts';
import type {Cell,MaterialPile,Pawn,World} from './types.ts';

export function validBillCargoPickupHeader449(task:CookingTask,version:number,nextId:number):boolean {
 const field=Object.getOwnPropertyDescriptor(task,'pickupWithCargo449');
 return version>=449&&!!field?.enumerable&&Object.hasOwn(field,'value')&&Number.isSafeInteger(field.value)
  &&field.value>0&&field.value<nextId&&task.phase==='gather';
}

/** A DoBill source already selected by Core while the previous stack was
 * carried. Both reservations have to describe one compatible local deposit. */
export function billCargoPickup449(w:World,p:Pawn,task:CookingTask,held:CookingIngredient|undefined,sourceId:number,read?:(id:number)=>MaterialPile|undefined) {
 const next=Array.isArray(task.ingredients)?task.ingredients.find(i=>i?.stage==='source'):undefined;
 if(!held?.cell||!next?.cell||next.pileId!==sourceId||held.item!==next.item||held.cell.x!==next.cell.x||held.cell.z!==next.cell.z
  ||!Number.isSafeInteger(held.quantity)||held.quantity<1||!Number.isSafeInteger(next.quantity)||next.quantity<1)return;
 const cargo=read?read(held.pileId):pileById(w,held.pileId),source=read?read(sourceId):pileById(w,sourceId);
 if(!cargo||cargo.owner.type!=='pawn'||cargo.owner.pawnId!==p.id||cargo.quantity!==held.quantity||!source||source.owner.type!=='ground'
   ||cargo.item!==held.item||cargo.item!==source.item||cargo.kind!==source.kind||!canMergeEggPile256(cargo,source)
   ||!materialAllowedForPlayer256(source)||!eggAllowedForPlayer256(source)||!allowedAreaAllows(w,p,source.owner)
   ||source.quantity<next.quantity||held.quantity>=carryQuantityBound379(w,cargo.item))return;
 return {next,cargo,source,cell:source.owner};
}

export function processBillCargoPickup449(w:World,p:Pawn,task:CookingTask,held:CookingIngredient,move:(cell:Cell,onCell:boolean)=>void):void {
 const pair=billCargoPickup449(w,p,task,held,task.pickupWithCargo449!);
 const count=pair?Math.min(pair.next.quantity,carryStackLimit379(w,p,pair.cargo.item)-pair.cargo.quantity):0;
 if(pair&&count>0){
  const {next,cargo,source,cell}=pair;
  if(Math.abs(p.x-cell.x)+Math.abs(p.z-cell.z)>1){move(cell,false);return;}
  if(p.moveCooldown>0||(p.motion?.end??0)>w.tick)return;
  mergePileEgg256(cargo,count,source.egg);
  mergePileContamination(cargo,count,source.foodPoison,source.insectIngredient456);
  mergeThingDamage(cargo,count,source.damage,pileMaxHp(cargo,w.schemaVersion));
  mergeRot(cargo,count,rotAge(source,w.tick),w.tick);
  markPileContentWrite379(cargo).quantity+=count;
  markPileContentWrite379(source).quantity-=count;
  if(source.quantity===0)splicePileEntries(w.piles,w.piles.indexOf(source),1);
  held.quantity+=count;next.quantity-=count;
  if(!next.quantity)task.ingredients.splice(task.ingredients.indexOf(next),1);
  refreshStock(w);
 }
 delete task.pickupWithCargo449;p.path=[];p.planCooldown=0;
 task.actionCell={...held.cell};
}

/** FailOnForbidden at the permission command boundary. The existing
 * interruption transaction keeps the charged edge and the carried stack. */
export function reconcileBillCargoPermissions449(w:World):void {
 for(const p of w.pawns){
  const task=p.cooking;if(task?.pickupWithCargo449===undefined)continue;
  const target=pileById(w,task.pickupWithCargo449);
  if(!target||materialAllowedForPlayer256(target))continue;
  const travelling=hasTravellingCargo(w,p);
  if(!travelling&&releaseWork(w,p))continue;
  releaseAssignments(w,p);
  p.interruptedCargo=true;p.planCooldown=travelling?0:1+p.id%20;
 }
}
