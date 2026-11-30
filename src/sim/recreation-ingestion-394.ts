import {CORE_DRUGS_395,isCoreDrug395,type DrugIntake395} from './core-drugs-395.ts';
import {coreDrugPolicyOf395} from './alcohol-policy-265.ts';
import {coreDrugPiles395} from './pile-index.ts';
import {allowedAreaAllows} from './allowed-area-state.ts';
import {createSelfFoodAccessibilityQuery379,selfAllowedFood} from './prison-food.ts';
import type {FoodItemId} from './food-policy.ts';
import {pawnBody} from './health-rules.ts';
import {selfFoodPermission299} from './human-ingestion-clock299.ts';
import {reservedSource} from './materials.ts';
import {routeToCell,cellIndex} from './pathfinding.ts';
import {assignPileOwner,chemicalPiles383,recreationFoodPiles394} from './pile-index.ts';
import {appendPileEntries} from './pile-identity-directory.ts';
import {copyPileCondition} from './pile-condition.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {gainRecreation} from './recreation-rules.ts';
import {ambrosiaPolicyOf383,drugPolicyFor265} from './alcohol-policy-265.ts';
import {chemicalDesireDegree392} from './chemical-desire-392.ts';
import {isColonist} from './affiliation.ts';
import {ticksUntilRot} from './food-preservation.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import type {NeedContext} from './needs.ts';
import type {Cell,MaterialPile,Pawn,World} from './types.ts';

export const JOY_FOOD_WEIGHT_394=2.5;
export function chemicalJoyWeight394(pawn:Pawn):number {
 if(pawn.traits?.includes('teetotaler'))return 0;
 const degree=chemicalDesireDegree392(pawn);
 return degree===2?20:degree===1?8:4;
}

/** These two Core foods grant joy per actual unit swallowed. */
export function gainFoodJoy394(version:number,pawn:Pawn,pile:Pick<MaterialPile,'item'|'quantity'>):void {
 if(version<394)return;
 const perUnit=pile.item==='chocolate'?10:pile.item==='insect-jelly'?8:0;
 if(perUnit)gainRecreation(pawn.recreation,'gluttonous',perUnit*pile.quantity);
}

export function joyFoodSources394(world:World,pawn:Pawn):readonly MaterialPile[]|undefined {
 if(world.schemaVersion<394||pawn.recreation.bored.gluttonous)return;
 const piles=recreationFoodPiles394(world);
 if(!piles.length)return;
 const {manipulation,eating}=pawnBody(pawn).capacities;
 if(manipulation<=0||eating<=0)return;
 const allowed=selfAllowedFood(world,pawn),accessible=createSelfFoodAccessibilityQuery379(world,pawn);
 return accessibleSources394(world,pawn,piles.filter(p=>allowed.includes(p.item as FoodItemId)&&(p.owner.type!=='ground'||accessible(p))));
}

export function chemicalJoySources394(world:World,pawn:Pawn):readonly MaterialPile[]|undefined {
 if(world.schemaVersion<394||pawn.recreation.bored.chemical)return;
 const beers=chemicalPiles383(world,'beer'),fruit=chemicalPiles383(world,'ambrosia');
 const drugs=world.schemaVersion>=395?coreDrugPiles395(world):[];
 if(!beers.length&&!fruit.length&&!drugs.length||!isColonist(pawn)||pawn.prisoner||pawn.visitor||pawn.raid||pawn.podRescue||pawn.draft||pawn.mental?.crisis||!chemicalJoyWeight394(pawn))return;
 const policy=drugPolicyFor265(world,pawn),trait=chemicalDesireDegree392(pawn)>0;
 const eligible=[...trait||policy.beer.allowedForJoy?beers:[],...trait||ambrosiaPolicyOf383(policy).allowedForJoy?fruit:[],...drugs.filter(p=>isCoreDrug395(p.item)&&CORE_DRUGS_395[p.item].joy>0&&(trait||coreDrugPolicyOf395(policy,p.item).allowedForJoy))];
 if(!eligible.length)return;
 const {manipulation,eating}=pawnBody(pawn).capacities;
 if(manipulation<=0||eating<=0)return;
 return accessibleSources394(world,pawn,eligible);
}

export function accessibleSources394(world:World,pawn:Pawn,piles:readonly MaterialPile[]):MaterialPile[] {
 return piles.filter(pile=>{
  if(pile.quantity<=0||!selfFoodPermission299(pile,false))return false;
  if(pile.item==='ambrosia'&&ticksUntilRot(pile,world.tick)<=0)return false;
  const owner=pile.owner;
  if(owner.type==='inventory')return owner.pawnId===pawn.id;
  return owner.type==='ground'&&allowedAreaAllows(world,pawn,owner)&&!world.tiles[cellIndex(world,owner.x,owner.z)]?.fogged
    &&pile.quantity>reservedSource(world,pile.id,pawn.id);
 });
}

/** The same ingestion task owns the food during pickup, travel and eating. */
export function offerJoyIngestion394(world:World,pawn:Pawn,context:NeedContext,sources:readonly MaterialPile[],reason:Exclude<DrugIntake395['reason'],'ordered'>='joy'):'admitted'|'pending'|'unavailable' {
 let source=sources.find(pile=>pile.owner.type==='inventory'),path:Cell[]=[];
 if(!source){
  const goals=new Set<number>();
  for(const {owner} of sources)if(owner.type==='ground')goals.add(cellIndex(world,owner.x,owner.z));
  const reach=context.search(goals);if(!reach)return 'pending';
  let distance=Infinity;
  for(const candidate of sources){
   const {owner}=candidate;if(owner.type!=='ground')continue;
   const d=(owner.x-pawn.x)**2+(owner.z-pawn.z)**2;if(d>=distance)continue;
   const route=routeToCell(world,owner,reach);
   if(route){distance=d;source=candidate;path=route;}
  }
 }
 if(!source)return 'unavailable';
 const held=source.owner.type==='inventory';
 const available=source.quantity-(held?0:reservedSource(world,source.id,pawn.id));
 const def=ITEM_DEFINITIONS[source.item];
 const quantity=Math.min(available,source.kind==='food'?Math.min(def.maxIngest,Math.max(1,Math.ceil((100-pawn.hunger)/def.nutrition))):1);
 const split=quantity<source.quantity;
 if(quantity<1||split&&(world.piles.length>=32768||!Number.isSafeInteger(world.nextId+1)))return 'unavailable';
 if(!context.release())return 'pending';
 let carriedId:number|null=null;
 if(held){
  const owner={type:'pawn' as const,pawnId:pawn.id};
  if(split){
   markPileContentWrite379(source).quantity-=quantity;carriedId=world.nextId++;
   appendPileEntries(world.piles,{id:carriedId,item:source.item,kind:source.kind,quantity,owner,...copyPileCondition(source)});
  }else{assignPileOwner(source,owner);carriedId=source.id;}
 }
 pawn.need={kind:'eat',phase:held?'choose-spot':'pickup',sourcePileId:source.id,carryPileId:carriedId,quantity,progress:0,dining:null,
  ...source.item==='beer'?{alcoholReason:reason==='binge'?'binge':'joy'}:source.item==='ambrosia'?{ambrosiaReason383:reason==='binge'?'binge':'joy'}:isCoreDrug395(source.item)?{coreDrug395:{item:source.item,reason}}:{}};
 pawn.path=path;pawn.state='moving';pawn.planCooldown=0;pawn.needCooldown=0;
 return 'admitted';
}
