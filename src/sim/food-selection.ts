import {ANIMAL_EGG_CONTENT_256,eggSpeciesForItem256} from './animal-egg-content-v256.ts';
import { isAnimalMeat } from './biome-items.ts';
import { interactionGoals, routeCost, routeToJob, routeToCell, type Reachability } from './pathfinding.ts';
import { pasteMeatIngredients,planPasteRequest,type PasteRequest } from './nutrient-paste.ts';
import { ITEM_DEFINITIONS, type ItemId } from './items.ts';
import {FOOD_TASTE_MOOD,foodTasteThought,humanMeatIngestionThought,foodMoodOptimality,type FoodEater} from './food-ingestion-thoughts.ts';
import {INSECT_FOOD_SCHEMA,INSECT_MEAT_ITEM,INSECT_MEAT_MOOD_RAW,INSECT_MEAT_MOOD_COOKED} from './insect-food-456.ts';
import {MOOD_POOL_MEMORIES_350} from './mood-pool-memories-350.ts';
import { ticksUntilRot } from './food-preservation.ts';
import { allowedFood, type FoodItemId } from './food-policy.ts';
import { selfAllowedFood,createSelfFoodAccessibilityQuery379,createAssistedFoodAccessibilityQuery379 } from './prison-food.ts';
import { capturePrisonTopology,hasPrisonBedMark379 } from './prison-space.ts';
import {structureFamily379} from './structure-family-379.ts';
import {terrainJournalReadOwner} from './terrain-read-scope.ts';
import type { RoomTopology } from './room-topology.ts';
import { TICKS_PER_DAY } from './types.ts';
import type { Cell, MaterialPile, Pawn, Structure,World } from './types.ts';

/** Neutral non-ingredient scores, omitting Core's common +300. Fine and
 * lavish inherit MealBase's +16, plus the mood curve (+40 / +96).
 * Survival packs override +16 with -5. */
const FOOD_OFFSETS: Readonly<Partial<Record<ItemId, number>>> = {
  pemmican:6,kibble:-1270/9,chocolate:-1000,
  wood: -Infinity, 'nutrient-paste-meal': -49, 'simple-meal': 16, 'fine-meal': 56, 'vegetarian-fine-meal': 56, 'carnivore-fine-meal': 56, 'lavish-meal': 112, 'vegetarian-lavish-meal': 112, 'carnivore-lavish-meal': 112, berries: 0, milk: 0, rice: -82, potato: -82, corn: -82, 'hare-meat': -82, 'survival-meal': -5, 'legacy-portion': 0,
};
export function foodScore(item: ItemId, distance: number,eater?:FoodEater,humanIngredient422?:boolean): number {
  const species=eggSpeciesForItem256(item);
  let score=species?-82-(item===ANIMAL_EGG_CONTENT_256[species].fertilizedItem?150:0)
    :FOOD_OFFSETS[item] ?? (isAnimalMeat(item)||item==='agave-fruit'||item==='raw-fungus'?-82:-Infinity);
  if(eater?.traits?.includes('ascetic')||item==='human-meat'&&eater?.traits?.includes('cannibal')){
    const taste=foodTasteThought(item);
    if(taste)score-=foodMoodOptimality(FOOD_TASTE_MOOD[taste]);
  }
  if(item==='human-meat'||humanIngredient422){
    const human=humanMeatIngestionThought(item,humanIngredient422,eater)!;
    score+=foodMoodOptimality(MOOD_POOL_MEMORIES_350[human].offset);
  }
  return score-distance;
}
export function pileFoodScore(world: {tick:number;schemaVersion?:number}, pile: MaterialPile, distance: number,eater?:FoodEater): number {
  const insect=(pile.insectIngredient456||pile.item===INSECT_MEAT_ITEM)&&(world.schemaVersion??0)>=INSECT_FOOD_SCHEMA?pile.item===INSECT_MEAT_ITEM?INSECT_MEAT_MOOD_RAW:pile.insectIngredient456?INSECT_MEAT_MOOD_COOKED:0:0;
  return foodScore(pile.item, distance,eater,pile.humanIngredient422) + (insect?foodMoodOptimality(insect):0) + (ticksUntilRot(pile, world.tick) < TICKS_PER_DAY / 2 ? 12 : 0);
}
/** Predict the very ingredients of the admitted request, using the existing
 * pile-ID index. No hopper/map scan, mutation, memory or random draw. */
export function pasteFoodScore(world:World,request:PasteRequest,distance:number,eater:FoodEater):number {
  const {human,insect}=pasteMeatIngredients(world,request);
  return foodScore('nutrient-paste-meal',distance,eater,human)+(insect?foodMoodOptimality(INSECT_MEAT_MOOD_COOKED):0);
}
/** Preserve the original source order and every live request check; only the
 * immutable dispenser kind is preselected by the private owner. */
export function pasteDispenserCandidates379(world:World):readonly Structure[] {
  return terrainJournalReadOwner()?structureFamily379(world,'food-paste-dispenser',kind=>kind==='nutrient-paste-dispenser'):world.structures;
}
export function foodSearchGoals(world: World, pawn: Pawn, sources: readonly MaterialPile[], topology?:RoomTopology,ignoreForbidden=false): Set<number> {
  if(!topology&&(pawn.prisoner||hasPrisonBedMark379(world)))topology=capturePrisonTopology(world);
  const accessible=createSelfFoodAccessibilityQuery379(world,pawn,topology,ignoreForbidden);
  const allowed = selfAllowedFood(world, pawn),membership=allowed.length>=32&&sources.length>=8?new Set(allowed):undefined;
  sources = sources.filter(p => (membership?membership.has(p.item as FoodItemId):allowed.includes(p.item as FoodItemId))&&accessible(p));
  if (world.foodRules === 'legacy') return interactionGoals(world, sources.flatMap(p => p.owner.type === 'ground' ? [p.owner] : []));
  let best: MaterialPile | undefined, score = -Infinity;
  for (const pile of sources) {
    if (pile.owner.type !== 'ground') continue;
    const rank = pileFoodScore(world, pile, Math.abs(pawn.x-pile.owner.x)+Math.abs(pawn.z-pile.owner.z),pawn);
    if (rank > score || (rank === score && (!best || pile.id < best.id))) { best=pile; score=rank; }
  }
  // If this target is unreachable, the flood exhausts the connected component:
  // selectFood can then find the best accessible fallback without another search.
  return interactionGoals(world, best?.owner.type === 'ground' ? [best.owner] : []);
}
export function selectFood(world: World, pawn: Pawn, sources: readonly MaterialPile[], reachable: Reachability, eater: Pawn = pawn, topology?:RoomTopology,ignoreForbidden=false): { id: number; path: Cell[]; score: number } | undefined {
  const allowed = eater===pawn?selfAllowedFood(world,pawn):allowedFood(world,eater);
  // New complete species policies can be large. A decision-local membership
  // set avoids O(policy size × pile count) and needs no invalidation cache.
  const membership=allowed.length>=32&&sources.length>=8?new Set(allowed):undefined;
  if(!topology&&(pawn.prisoner||eater.prisoner||hasPrisonBedMark379(world)))topology=capturePrisonTopology(world);
  const accessible=eater===pawn?createSelfFoodAccessibilityQuery379(world,pawn,topology,ignoreForbidden):createAssistedFoodAccessibilityQuery379(world,pawn,eater,topology);
  let best: { id: number; path: Cell[]; score: number } | undefined;
  for (const pile of sources) {
    if (pile.owner.type !== 'ground' || !ITEM_DEFINITIONS[pile.item].nutrition || !(membership?membership.has(pile.item as FoodItemId):allowed.includes(pile.item as FoodItemId))) continue;
    if(!accessible(pile))continue;
    // Reference map search uses Manhattan distance for ranking, independently
    // of the Euclidean travel duration and actual reachability of the item.
    const distance = Math.abs(pawn.x - pile.owner.x) + Math.abs(pawn.z - pile.owner.z);
    const score = pileFoodScore(world, pile, distance,eater);
    if (world.foodRules !== 'legacy' && best && score < best.score) continue;
    const path = routeToJob(world, pile.owner, reachable, true);
    if (!path) continue;
    const cost = routeCost(world, path, reachable);
    const rank = world.foodRules === 'legacy' ? -cost : score;
    if (!best || rank > best.score || (rank === best.score && pile.id < best.id)) best = { id: pile.id, path, score: rank };
  }
  return best;
}

export type FoodSourceSelection={kind:'pile';id:number;path:Cell[];score:number}
  |{kind:'paste';request:PasteRequest;path:Cell[];score:number};
/** Keep pile-only selectFood for callers that cannot operate a dispenser. */
export function selectFoodSource(world:World,pawn:Pawn,sources:readonly MaterialPile[],reachable:Reachability,eater:Pawn=pawn,topology?:RoomTopology,ignoreForbidden=false):FoodSourceSelection|undefined {
  const pile=selectFood(world,pawn,sources,reachable,eater,topology,ignoreForbidden);
  let best:FoodSourceSelection|undefined=pile?{kind:'pile',...pile}:undefined;
  for(const dispenser of pasteDispenserCandidates379(world)){
    if(dispenser.kind!=='nutrient-paste-dispenser')continue;
    const request=planPasteRequest(world,pawn,dispenser,eater,topology);if(!request)continue;
    const score=pasteFoodScore(world,request,Math.abs(pawn.x-dispenser.x)+Math.abs(pawn.z-dispenser.z),eater);
    if(world.foodRules!=='legacy'&&best&&score<best.score)continue;
    const path=routeToCell(world,request.spot,reachable);if(!path)continue;
    const rank=world.foodRules==='legacy'?-routeCost(world,path,reachable):score;
    const bestId=best?.kind==='pile'?best.id:best?.request.dispenserId;
    if(!best||rank>best.score||rank===best.score&&dispenser.id<bestId!)best={kind:'paste',request,path,score:rank};
  }
  return best;
}
/** The partial flood targets the best ranked source, including its exact
 * machine interaction cell. An unreachable winner exhausts the component. */
export function foodSourceSearchGoals(world:World,pawn:Pawn,sources:readonly MaterialPile[],topology?:RoomTopology,ignoreForbidden=false):Set<number> {
 return foodSourceSearchPlan(world,pawn,sources,topology,ignoreForbidden).goals;
}
/** The same flood target with the score of the best ranked source (-Infinity
 * under the legacy rules or without any), so another candidate can compete. */
export function foodSourceSearchPlan(world:World,pawn:Pawn,sources:readonly MaterialPile[],topology?:RoomTopology,ignoreForbidden=false):{goals:Set<number>;score:number} {
  if(!topology&&(pawn.prisoner||hasPrisonBedMark379(world)))topology=capturePrisonTopology(world);
  const goals=foodSearchGoals(world,pawn,sources,topology,ignoreForbidden),allowed=selfAllowedFood(world,pawn),membership=allowed.length>=32&&sources.length>=8?new Set(allowed):undefined;
  const accessible=createSelfFoodAccessibilityQuery379(world,pawn,topology,ignoreForbidden);
  let bestScore=-Infinity,bestId=Infinity;
  if(world.foodRules!=='legacy')for(const p of sources){
    if(p.owner.type!=='ground'||!(membership?membership.has(p.item as FoodItemId):allowed.includes(p.item as FoodItemId))||!accessible(p))continue;
    const score=pileFoodScore(world,p,Math.abs(pawn.x-p.owner.x)+Math.abs(pawn.z-p.owner.z),pawn);
    if(score>bestScore||score===bestScore&&p.id<bestId){bestScore=score;bestId=p.id;}
  }
  for(const dispenser of pasteDispenserCandidates379(world)){
    if(dispenser.kind!=='nutrient-paste-dispenser')continue;
    const request=planPasteRequest(world,pawn,dispenser,pawn,topology);if(!request)continue;
    const index=request.spot.z*world.width+request.spot.x;
    if(world.foodRules==='legacy'){goals.add(index);continue;}
    const score=pasteFoodScore(world,request,Math.abs(pawn.x-dispenser.x)+Math.abs(pawn.z-dispenser.z),pawn);
    if(score>bestScore||score===bestScore&&dispenser.id<bestId){bestScore=score;bestId=dispenser.id;goals.clear();goals.add(index);}
  }
  return {goals,score:bestScore};
}
