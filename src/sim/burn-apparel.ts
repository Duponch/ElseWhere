import {pileById,filterPileEntries} from './pile-identity-directory.ts';
import { allowedAreaWorkAllowed } from './allowed-area-state.ts';
import { isColonist } from './affiliation.ts';
import { backgroundWorkRefusal } from './colonist-backgrounds.ts';
import { canStandAt } from './furniture-travel.ts';
import { cookingSpot,ingredientPlaceFree,validBillSettings,ingredientDropFree573 } from './cooking-bills.ts';
import {disposalIngredientAllowed,isDisposalRecipe,validDisposalIngredients,disposalAvailable,disposalStation} from './burn-apparel-rules.ts';
import {foodStationUsable} from './food-workstations.ts';
import { neutralLossPlan } from './destruction-losses.ts';
import { medicalWorkRefusal } from './health-rules.ts';
import { refreshStock,reservedSource } from './materials.ts';
import { billWork,productionStationUsable,productionWorkTotal } from './production-recipes.ts';
import { workPriority } from './work-types.ts';
import type { CookingBill } from './cooking-types.ts';
import type { ProductionContext } from './production-output.ts';
import type { Pawn,World } from './types.ts';
import { structureById } from './structure-navigation.ts';

/** Destroy one original garment atomically. No output, identity allocation, XP or RNG. */
export function finishDisposal(world:World,pawn:Pawn,bill:CookingBill,context:ProductionContext):boolean {
  const task=pawn.cooking;
  if(!task||!isDisposalRecipe(task.recipe)||!disposalAvailable(task.recipe,world.schemaVersion)||task.phase!=='work'||task.progress!==productionWorkTotal(task.recipe)
    ||!validDisposalIngredients(task.recipe,task.ingredients)||task.ingredients[0]!.stage!=='placed'
    ||task.productId!==null||task.storageId!==null||Object.hasOwn(task,'storageQuantity')||Object.hasOwn(task,'workTicks')
    ||!world.pawns.includes(pawn)||!isColonist(pawn)||pawn.prisoner||pawn.visitor||pawn.raid||pawn.podRescue
    ||(pawn.motion?.end??0)>world.tick||pawn.moveCooldown>0||pawn.stun||pawn.draft||pawn.burning||pawn.mental?.crisis||pawn.collapsePending
    ||medicalWorkRefusal(pawn)||backgroundWorkRefusal(pawn,billWork(bill))||workPriority(pawn,billWork(bill))===0||!allowedAreaWorkAllowed(world,pawn))return false;
  const station=structureById(world,task.stationId),ingredient=task.ingredients[0]!,garment=pileById(world,ingredient.pileId);
  if(!station||!disposalStation(task.recipe,station.kind)||!productionStationUsable(station)||!foodStationUsable(station)||!station.bills?.includes(bill)
    ||bill.id!==task.billId||bill.recipe!==task.recipe||!validBillSettings(bill,bill.recipe,world.schemaVersion)||bill.suspended||!['times','forever'].includes(bill.mode)||bill.destination!=='drop'
    ||!Number.isSafeInteger(bill.target)||bill.target<0||bill.target>9999||bill.mode==='times'&&bill.target<=0
    ||task.spot.x!==cookingSpot(station).x||task.spot.z!==cookingSpot(station).z
    ||!ingredientDropFree573(world,ingredient.cell,task.spot,task.recipe,station)||!canStandAt(world,ingredient.cell)
    ||pawn.x!==task.spot.x||pawn.z!==task.spot.z||!garment||garment.quantity!==ingredient.quantity||garment.item!==ingredient.item||!disposalIngredientAllowed(bill,garment)
    ||garment.owner.type!=='ground'||garment.owner.x!==ingredient.cell.x||garment.owner.z!==ingredient.cell.z
    ||reservedSource(world,garment.id,pawn.id)>0||pawn.interruptedCargo
    ||world.piles.some(p=>p.owner.type==='pawn'&&p.owner.pawnId===pawn.id)||world.packed.some(p=>p.owner.type==='pawn'&&p.owner.pawnId===pawn.id))return false;
  const loss=neutralLossPlan(world,{items:{[garment.item]:garment.quantity}});if(!loss)return false;
  world.piles=filterPileEntries(world.piles,p=>p!==garment);world.destroyed=loss;
  if(bill.mode==='times')bill.target--;
  pawn.cooking=null;if(pawn.orders.active==='cook')pawn.orders.active=null;
  pawn.path=[];pawn.state='idle';pawn.planCooldown=0;
  refreshStock(world);
  context.event(task.recipe==='burn-apparel'?`${pawn.name} a brûlé un vêtement sans récupérer de matière ni combustible.`:
    `${pawn.name} a détruit le stock traité sans récupérer de matière.`);
  return true;
}
