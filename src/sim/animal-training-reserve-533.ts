import {animalItemDiet256,legacyAnimalItemDiet593} from './animal-diet-v256.ts';
import {legacyPet593} from './legacy-pets-593.ts';
import {animalNutritionMax} from './animal-life.ts';
import type {AnimalHandlingTask} from './domestic-state.ts';
import {eggAllowedForPlayer256} from './animal-egg-permission-v256.ts';
import {rotAge,isPerishable,ROT_DAYS,ticksUntilRot} from './food-preservation.ts';
import {ITEM_DEFINITIONS,type ItemId} from './items.ts';
import {reservedSource,transferPile} from './materials.ts';
import type {NeedContext} from './needs.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {adjacent,routeToJob,type Reachability} from './pathfinding.ts';
import {copyPileCondition} from './pile-condition.ts';
import {appendPileEntries,pileById} from './pile-identity-directory.ts';
import {assignPileOwner,indexedGroundFood} from './pile-index.ts';
import {roundToInt} from './verse-rand.ts';
import {SCHEMA_VERSION,TICKS_PER_DAY,type MaterialPile,type Pawn,type World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';
import {allowedAreaAllows} from './allowed-area-state.ts';

export const TRAINING_RESERVE_SCHEMA_533=533;
const single=Math.fround;
export const nutritionPerTrainingFeed533=(animal:WildAnimal)=>Math.min(single(.3),single(single(.15)*single(animalNutritionMax(animal))));
export const trainingFoodNutrition533=(item:ItemId)=>single(ITEM_DEFINITIONS[item].nutrition/100);
export function trainingFoodCount533(wanted:number,item:ItemId):number {
  return wanted<=single(.0001)?0:Math.max(1,roundToInt(single(wanted/trainingFoodNutrition533(item))));
}
const reserveNutrition533=(animal:WildAnimal)=>single(nutritionPerTrainingFeed533(animal)*8);
const usableRawFood533=(item:ItemId)=>ITEM_DEFINITIONS[item]?.kind==='food'&&ITEM_DEFINITIONS[item].nutrition>0
  &&item!=='pemmican'&&item!=='insect-jelly'&&item!=='legacy-portion'&&!item.endsWith('-meal')&&!item.endsWith('-fertilized');
// Rough plants are food once held, but the Core search group ignores them.
const collectableRawFood533=(item:ItemId)=>item!=='hay'&&item!=='hops'&&usableRawFood533(item);
const fresh=(w:World,pile:MaterialPile)=>!isPerishable(pile.item)||rotAge(pile,w.tick)<ROT_DAYS[pile.item]*TICKS_PER_DAY;
export const animalTrainingRation533=(a:WildAnimal,item:ItemId,version:number=SCHEMA_VERSION)=>usableRawFood533(item)
  &&(legacyPet593(a.species,version)?legacyAnimalItemDiet593(a.species,item):animalItemDiet256(a,item)===true);
const inventoryFood=(w:World,p:Pawn,a:WildAnimal)=>(pile:MaterialPile)=>pile.owner.type==='inventory'&&pile.owner.pawnId===p.id
  &&animalTrainingRation533(a,pile.item,w.schemaVersion)&&eggAllowedForPlayer256(pile)&&fresh(w,pile);

// Core counts two portions in inventory order. A unit that finishes one
// portion cannot contribute its excess to the next portion.
export function hasTrainingFood533(w:World,p:Pawn,a:WildAnimal):boolean {
  const canFeed=inventoryFood(w,p,a),required=nutritionPerTrainingFeed533(a);
  let portions=0,portion=0;
  for(const pile of w.piles){
    if(!canFeed(pile))continue;
    const nutrition=trainingFoodNutrition533(pile.item);
    for(let i=0;i<pile.quantity;i++){
      portion=single(portion+nutrition);
      if(portion<required)continue;
      if(++portions===2)return true;
      portion=0;
    }
  }
  return false;
}

export const firstTrainingFood533=(w:World,p:Pawn,a:WildAnimal)=>w.piles.find(inventoryFood(w,p,a));

export function proposeTrainingFood533(w:World,p:Pawn,a:WildAnimal,reach:Reachability) {
  const wanted=reserveNutrition533(a);
  let best:ReturnType<typeof candidate>|undefined,bestScore=-Infinity;
  function candidate(pile:MaterialPile,count:number,path:NonNullable<ReturnType<typeof routeToJob>>) {
    const task:AnimalHandlingTask={animalId:0,kind:'gather-training-food',phase:'pickup',sourcePileId:pile.id,carryPileId:null,quantity:count,step:0,progress:0};
    return {task,path,target:pile.owner as Extract<MaterialPile['owner'],{type:'ground'}>};
  }
  for(const pile of indexedGroundFood(w)??w.piles){
    const cell=pile.owner;
    if(cell.type!=='ground'||pile.forbidden||!collectableRawFood533(pile.item)||!animalTrainingRation533(a,pile.item,w.schemaVersion)
      ||!eggAllowedForPlayer256(pile)||!fresh(w,pile)||!allowedAreaAllows(w,p,cell))continue;
    const score=(pile.item==='kibble'?100:0)+(ticksUntilRot(pile,w.tick)<3000?12:0)-Math.abs(p.x-cell.x)-Math.abs(p.z-cell.z);
    if(score<bestScore)continue;
    const count=trainingFoodCount533(wanted,pile.item);
    if(count<1||pile.quantity-reservedSource(w,pile.id)<count)continue;
    const path=routeToJob(w,cell,reach,true);
    if(path){best=candidate(pile,count,path);bestScore=score;}
  }
  return best;
}

/** Use the existing identity for a whole stack. Split one owner only when the
 * hand or the reserve needs a part, with the original age and contamination. */
export function takeTrainingFoodInHand533(w:World,p:Pawn,source:MaterialPile,count:number):MaterialPile|undefined {
  const owner={type:'pawn',pawnId:p.id} as const;
  if(source.quantity===count){assignPileOwner(source,owner);return source;}
  if(w.piles.length>=32768||!Number.isSafeInteger(w.nextId+1))return;
  const split:MaterialPile={id:w.nextId++,kind:'food',item:source.item,quantity:count,owner,...copyPileCondition(source)};
  markPileContentWrite379(source).quantity-=count;
  appendPileEntries(w.piles,split);
  return split;
}

export const returnTrainingFood533=(w:World,p:Pawn,food:MaterialPile)=>transferPile(w,food,{type:'inventory',pawnId:p.id});

export function validTrainingFoodSource533(w:World,task:AnimalHandlingTask,exceptPawn?:number):MaterialPile|undefined {
  const pile=pileById(w,task.sourcePileId);
  if(!pile||pile.owner.type!=='ground'||pile.kind!=='food'||!collectableRawFood533(pile.item)||pile.forbidden||!eggAllowedForPlayer256(pile)
    ||task.quantity>pile.quantity||task.quantity>trainingFoodCount533(single(single(.3)*8),pile.item)
    ||pile.quantity-reservedSource(w,pile.id,exceptPawn)<(exceptPawn===undefined?0:task.quantity))return;
  return pile;
}

export function processTrainingFoodPickup533(w:World,p:Pawn,task:AnimalHandlingTask,ctx:NeedContext,finish:()=>void):void {
  const pile=validTrainingFoodSource533(w,task,p.id);
  if(!pile||pile.owner.type!=='ground'||!fresh(w,pile)||!allowedAreaAllows(w,p,pile.owner)){finish();return;}
  if(!adjacent(p,pile.owner)&&(p.x!==pile.owner.x||p.z!==pile.owner.z)){ctx.move(pile.owner,false);return;}
  if((p.motion?.end??0)>w.tick||p.moveCooldown>0)return;
  const selected=takeTrainingFoodInHand533(w,p,pile,task.quantity);
  if(selected)returnTrainingFood533(w,p,selected);
  finish();
}
