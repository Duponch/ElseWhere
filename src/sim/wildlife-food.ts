import {animalIgnoresForbiddenFood579} from './corpse-forbid-579.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {planAnimalBodyRetirement256} from './animal-body-retirement-256.ts';
import {markResourceChanged,markResourceArrayChanged,closedResourceIdentityLookup} from './resource-mutation-journal.ts';
import {terrainJournalReadOwner} from './terrain-read-scope.ts';
import {animalPlantDiet256,animalItemDiet256,legacyAnimalFungus256} from './animal-diet-v256.ts';
import {isAnimalSpecies256} from './animal-core-v256.ts';
import type { Cell,Resource,World } from './types.ts';
import {splicePileEntries,pileById} from './pile-identity-directory.ts';
import {indexedGroundFood} from './pile-index.ts';
import { ingestFoodRisk } from './food-hygiene.ts';
import type { WildAnimal } from './wildlife-state.ts';
import { createPlantGrowthReader,harvestable,isPlant,plantGrowth,plantHarvestMinGrowth } from './plants.ts';
import { plantLeafless } from './plant-life.ts';
import { ITEM_DEFINITIONS,type ItemId } from './items.ts';
import { isAnimalMeat } from './biome-items.ts';
import { animalSpecies } from './animal-species.ts';
import { corpseFresh } from './corpses.ts';
import { corpsePartNutrition,projectCorpseConsumption,selectCorpsePart } from './corpse-anatomy.ts';
import { edibleCorpse570,planCorpseBite570,commitCorpseBite570 } from './corpse-food-570.ts';
import { reservedSource,reservedSourcesByPile } from './materials.ts';
import { releaseAssignments } from './work-release.ts';
import { animalNutritionMax } from './animal-life.ts';
import { grazingResult,plantNutrition } from './biome-flora.ts';
import { penRegion } from './animal-pens.ts';
import {captureAnimalAreaPolicy287,type AnimalAreaPolicy287} from './animal-area-policy-287.ts';
import {roundToInt} from './verse-rand.ts';
import {ropedSpot643,withinRope643} from './hitching-state-643.ts';

/** A closed pen bounds actual food candidates; it never supplies nutrition. */
export function grazingPen(world:World,a:WildAnimal):ReadonlySet<number>|undefined {
  const id=a.domestic?.penMarkerId;if(!id)return;
  const region=penRegion(world,id);
  return region?.closed&&region.cells.has(a.z*world.width+a.x)?region.cells:undefined;
}

export interface AnimalFood extends Cell { id:number;kind:'plant'|'pile';quantity:number;preference?:number }
/** The closed producer journal already owns exact live identity membership.
 * A malformed/unenrolled/public collection retains the original ordered find.
 * Never keep the resolver across a resource commit: unknown transactions may
 * revoke it, whereas ordinary marked partial grazing keeps the same record. */
function mealResource(world:World,id:number):Resource|undefined {
 const owner=terrainJournalReadOwner(),read=owner?closedResourceIdentityLookup(world.resources,owner):undefined;
 return read?read(id):world.resources.find(r=>r.id===id);
}
/** Core animal food bonuses; older content retains its historical ranking. */
export const animalFoodPreference=(item:ItemId):number=>item==='kibble'?100:item==='hay'?7:0;
// Herbivory is an explicit content profile. New nutritious items do not silently
// become animal food; prepared meals remain admissible under the existing rule.
const herbivoreFoods:ReadonlySet<ItemId>=new Set(['nutrient-paste-meal','berries','rice','potato','corn','agave-fruit','simple-meal','fine-meal','vegetarian-fine-meal','carnivore-fine-meal','lavish-meal','vegetarian-lavish-meal','carnivore-lavish-meal','survival-meal','pemmican','legacy-portion']);
const preparedFoods:ReadonlySet<ItemId>=new Set(['nutrient-paste-meal','simple-meal','fine-meal','vegetarian-fine-meal','carnivore-fine-meal','lavish-meal','vegetarian-lavish-meal','carnivore-lavish-meal','survival-meal','pemmican','legacy-portion']);
// Schema 579: the colony's own animals leave the player's forbidden food alone.
export const animalPileFood=(world:World,a:WildAnimal,p:World['piles'][number]):boolean=>!animalIgnoresForbiddenFood579(world,a,p)&&animalPileFoodBase(world,a,p);
const animalPileFoodBase=(world:World,a:WildAnimal,p:World['piles'][number]):boolean=>isAnimalSpecies256(a.species)
  ?world.schemaVersion>=256&&animalItemDiet256(a,p.item,p.kind==='corpse',world.schemaVersion)===true&&(p.kind==='corpse'?p.corpse?corpseFresh(p,world.tick)&&corpsePartNutrition(p.corpse,'torso')>.001:edibleCorpse570(world,p):p.kind==='food')
  :p.item==='raw-fungus'?p.kind==='food'&&legacyAnimalFungus256(a.species,world.schemaVersion)
  :p.item==='hops'?world.schemaVersion>=265&&p.kind==='food'&&!animalSpecies(a.species).predator
  :p.item==='hay'||p.item==='kibble'
  ?world.schemaVersion>=227&&p.kind==='food'&&(p.item==='kibble'||!animalSpecies(a.species).predator)
  :animalSpecies(a.species).predator
  ?p.kind==='corpse'?p.corpse?world.schemaVersion>=178&&corpseFresh(p,world.tick)&&corpsePartNutrition(p.corpse,'torso')>.001:edibleCorpse570(world,p)
    :p.kind==='food'&&(isAnimalMeat(p.item)||preparedFoods.has(p.item))
  :p.kind==='food'&&herbivoreFoods.has(p.item);
function invalidatePlantWork(world:World,r:Resource,removed=false):void {
  const ids=new Set(world.jobs.filter(j=>j.x===r.x&&j.z===r.z&&(j.kind==='cut'||j.kind==='harvest'&&(removed||!harvestable(world,r)))).map(j=>j.id));
  if(!ids.size)return;
  for(const pawn of world.pawns){if(pawn.jobId!==null&&ids.has(pawn.jobId))releaseAssignments(world,pawn);pawn.orders.queue=pawn.orders.queue.filter(order=>typeof order!=='number'||!ids.has(order));}
  world.jobs=world.jobs.filter(j=>!ids.has(j.id));
}
/** Snapshot-local job claims for repeated active-meal checks in one wildlife tick. */
export function reservedPlantWorkCells(world:World):Set<number> {
  const cells=new Set<number>();
  for(const job of world.jobs){if(job.reservedBy!==null&&['harvest','cut','sow'].includes(job.kind))cells.add(job.z*world.width+job.x);if(job.harvestQueue429)addHarvestJobQueueCells429(world,job,cells);}
  return cells;
}
function unclaimedPlant(world:World,r:Resource,except:number,workCells?:ReadonlySet<number>):boolean {
  return !world.wildlife?.animals.some(a=>a.id!==except&&a.meal?.kind==='plant'&&a.meal.id===r.id)
    &&(workCells?!workCells.has(r.z*world.width+r.x):!reservedPlantWorkCells(world).has(r.z*world.width+r.x));
}
function grazeablePlant(r:Resource,growth:number,world:World):boolean {
  // Plant.IngestibleNow: a tree at any age, another plant once it could be cut
  // for its yield (65 % grown for all but a few) and above the snow.
  if(r.kind==='tree')return plantNutrition(r,growth)>0;
  if(world.snow&&(world.tiles[r.z*world.width+r.x]!.snowDepth??0)>.5)return false;
  return growth>=Math.max(.1,plantHarvestMinGrowth(r))&&plantNutrition(r,growth)>0;
}
/* Animal-independent grazing candidates of one local tick, in resource order.
 * Every structural plant change replaces world.resources (identity check);
 * the only in-place change during wildlife decisions is a partial graze,
 * which each reader re-validates through growth/growthTick. */
interface GrazingCandidate {readonly r:Resource;readonly sourceGrowth:number|undefined;readonly sourceTick:number|undefined;readonly tree:boolean}
const grazingCaches=new WeakMap<World,{resources:readonly Resource[];tick:number;snow:unknown;candidates:GrazingCandidate[]}>();
function grazingCandidates(world:World):readonly GrazingCandidate[] {
  const cached=grazingCaches.get(world);
  if(cached&&cached.resources===world.resources&&cached.tick===world.tick&&cached.snow===world.snow)return cached.candidates;
  // One synchronous pass, no mutation inside: the pass reader shares the
  // fertility and light-integral inputs of the same formula (createPlantGrowthReader).
  const candidates:GrazingCandidate[]=[],readGrowth=createPlantGrowthReader(world);
  for(const r of world.resources)if((r.kind!=='haygrass'||world.schemaVersion>=227)&&isPlant(r)&&(r.kind==='tree'||!plantLeafless(world,r))){
    const growth=readGrowth(r);
    if(grazeablePlant(r,growth,world))candidates.push({r,sourceGrowth:r.growth,sourceTick:r.growthTick,tree:r.kind==='tree'});
  }
  grazingCaches.set(world,{resources:world.resources,tick:world.tick,snow:world.snow,candidates});
  return candidates;
}
export function animalFoods(world:World,a:WildAnimal,readArea:(a:WildAnimal)=>AnimalAreaPolicy287|undefined=a=>captureAnimalAreaPolicy287(world,a)):AnimalFood[] {
  const result:AnimalFood[]=[];
  const capacity=animalNutritionMax(a);
  const nutritionWanted=world.schemaVersion>=446?Math.fround(Math.fround(capacity)-Math.fround(a.food)):undefined;
  // Schema 643: a roped animal eats within 8 cells of its spot.
  const pen=grazingPen(world,a),policy=readArea(a),rope=ropedSpot643(world,a),inside=(c:Cell)=>(!policy||policy.has(c.z*world.width+c.x))&&withinRope643(rope,c);
  const plantDiet=animalPlantDiet256(a),treeDiet=animalPlantDiet256(a,true);
  // A food search can inspect thousands of plants. Collect competing claims
  // once for this decision instead of walking every animal and job per plant.
  if((plantDiet||treeDiet)??!animalSpecies(a.species).predator){
    const claimedPlants=new Set<number>();
    for(const other of world.wildlife?.animals??[])if(other.id!==a.id&&other.meal?.kind==='plant')claimedPlants.add(other.meal.id);
    const reservedPlantCells=reservedPlantWorkCells(world);
    for(const entry of grazingCandidates(world)){
      const r=entry.r;
      // A partial graze earlier in this tick rewrites growth in place: re-read it.
      if((r.growth!==entry.sourceGrowth||r.growthTick!==entry.sourceTick)&&!grazeablePlant(r,plantGrowth(world,r),world))continue;
      if(inside(r)&&(!pen||pen.has(r.z*world.width+r.x))&&((entry.tree?treeDiet:plantDiet)??true)&&!claimedPlants.has(r.id)&&!reservedPlantCells.has(r.z*world.width+r.x))result.push({id:r.id,kind:'plant',x:r.x,z:r.z,quantity:1});
    }
  }
  let reservations:ReadonlyMap<number,number>|undefined;
  for(const p of indexedGroundFood(world)??world.piles)if(p.owner.type==='ground'&&(p.kind==='food'||p.kind==='corpse')&&animalPileFood(world,a,p)&&inside(p.owner)&&(!pen||pen.has(p.owner.z*world.width+p.owner.x))) {
    // No reservation scan is needed when this decision sees only plants.
    reservations??=reservedSourcesByPile(world,a.id);
    const available=p.quantity-(reservations.get(p.id)??0),nutrition=ITEM_DEFINITIONS[p.item].nutrition/100;
    if(p.kind==='corpse'){if(available===1)result.push({id:p.id,kind:'pile',x:p.owner.x,z:p.owner.z,quantity:1});continue;}
    if(available>0&&nutrition>0){
      const preference=animalFoodPreference(p.item);
      // Core StackCountForNutrition rounds single-precision servings to the
      // nearest integer. A float32 capacity of 0.2 is exactly four rice units.
      const portions=nutritionWanted===undefined?Math.ceil((capacity-a.food)/nutrition):roundToInt(Math.fround(nutritionWanted/Math.fround(nutrition)));
      const limit=ITEM_DEFINITIONS[p.item].maxIngest;
      const maxIngest=nutritionWanted===undefined?(preference?limit:Infinity):limit>0?limit:Infinity;
      result.push({id:p.id,kind:'pile',x:p.owner.x,z:p.owner.z,quantity:Math.min(available,maxIngest,Math.max(1,portions)),...(preference?{preference}:{})});
    }
  }
  return result;
}
/** `saved`: a meal a published save holds may have begun on a young plant or a
 * tree this animal no longer chooses. It loads; the next tick gives it up. */
export function animalMealTarget(world:World,a:WildAnimal,resourcesById?:ReadonlyMap<number,Resource>,workCells?:ReadonlySet<number>,readArea:(a:WildAnimal)=>AnimalAreaPolicy287|undefined=a=>captureAnimalAreaPolicy287(world,a),saved=false):Cell|undefined {
  const meal=a.meal;if(!meal)return;
  const pen=grazingPen(world,a),policy=readArea(a),rope=ropedSpot643(world,a),inside=(c:Cell)=>(!policy||policy.has(c.z*world.width+c.x))&&withinRope643(rope,c);
  if(meal.kind==='plant') {
    if(!((animalPlantDiet256(a)||animalPlantDiet256(a,true))??!animalSpecies(a.species).predator))return;
    const r=resourcesById?resourcesById.get(meal.id):mealResource(world,meal.id);
    if(!r||(!saved||isAnimalSpecies256(a.species))&&animalPlantDiet256(a,r.kind==='tree')===false||r.kind==='haygrass'&&world.schemaVersion<227||!isPlant(r)||r.kind!=='tree'&&plantLeafless(world,r))return;
    const growth=plantGrowth(world,r);
    return inside(r)&&(saved?plantNutrition(r,growth)>0:grazeablePlant(r,growth,world))&&unclaimedPlant(world,r,a.id,workCells)&&(!pen||pen.has(r.z*world.width+r.x))?r:undefined;
  }
  const p=pileById(world,meal.id);
  return p&&animalPileFood(world,a,p)&&p.owner.type==='ground'&&inside(p.owner)&&p.quantity-reservedSource(world,p.id,a.id)>=meal.quantity&&(!animalFoodPreference(p.item)||meal.quantity<=ITEM_DEFINITIONS[p.item].maxIngest)&&(!p.corpse||meal.quantity===1)&&(!pen||pen.has(p.owner.z*world.width+p.owner.x))?p.owner:undefined;
}
/** Called only after physical contact and the complete ingestion interval. */
export function finishAnimalMeal(world:World,a:WildAnimal,readArea?:(a:WildAnimal)=>AnimalAreaPolicy287|undefined):void {
  const target=animalMealTarget(world,a,undefined,undefined,readArea);
  if(!target||(a.motion?.end??0)>world.tick||Math.abs(a.x-target.x)+Math.abs(a.z-target.z)>1)return;
  const s=world.wildlife!,m=a.meal!,ingested=m.kind==='pile'?pileById(world,m.id):undefined;let nutrition=0;
  const capacity=animalNutritionMax(a);
  if(m.kind==='plant') {
    const r=mealResource(world,m.id)!;if(!isPlant(r))return;
    const growth=plantGrowth(world,r),result=grazingResult(r,growth,capacity-a.food);nutrition=result.nutrition;
    if(result.removes){
      const beforeResources=world.resources;world.resources=world.resources.filter(p=>p!==r);markResourceArrayChanged(world,beforeResources,[],[r]);s.eatenPlants++;
      invalidatePlantWork(world,r,true);
    } else {r.growth=growth-result.growthConsumed;r.growthTick=world.tick;markResourceChanged(world,r);invalidatePlantWork(world,r);}
  } else {
    const p=pileById(world,m.id)!;
    // Schema 570: a human corpse, one outside part per bite like any corpse.
    if(!p.corpse&&p.kind==='corpse'){
      const bite=planCorpseBite570(world,p,capacity-a.food);if(!bite)return;
      if(bite.consumesWhole&&(world.pawns.some(pawn=>pawn.melee?.strike?.targetId===p.id)
        ||s.animals.some(other=>other.strike?.targetId===p.id))){m.progress=0;return;}
      nutrition=bite.nutrition;
      if(!Number.isFinite(s.eatenNutrition+nutrition)||s.eatenNutrition+nutrition>Number.MAX_SAFE_INTEGER
        ||bite.consumesWhole&&!Number.isSafeInteger(s.eatenItems+1))return;
      if(!commitCorpseBite570(world,p,bite))return;
      if(bite.consumesWhole){
        s.eatenItems++;
        for(const hunter of s.animals)if(hunter.predation?.targetId===p.id){
          delete hunter.predation;hunter.path=[];hunter.nextDecision=world.tick;
          if((hunter.motion?.end??0)<=world.tick)hunter.state='idle';
        }
      }
      a.food=Math.min(capacity,a.food+nutrition);s.eatenNutrition+=nutrition;
      if(!bite.consumesWhole&&a.food<capacity*.9){m.progress=0;a.state='eating';return;}
      delete a.meal;a.state='idle';a.nextDecision=world.tick;return;
    }
    if(p.corpse){
      const part=selectCorpsePart(p.corpse,capacity-a.food),projection=part&&projectCorpseConsumption(p.corpse,part.part,world.tick);
      if(!part||!projection)return;
      // Keep the original target identity until every committed recovery ends.
      if(projection.consumesWhole&&(world.pawns.some(pawn=>pawn.melee?.strike?.targetId===p.id)
        ||s.animals.some(other=>other.strike?.targetId===p.id))){m.progress=0;return;}
      nutrition=part.nutrition;
      if(!Number.isFinite(s.eatenNutrition+nutrition)||s.eatenNutrition+nutrition>Number.MAX_SAFE_INTEGER
        ||projection.consumesWhole&&!Number.isSafeInteger(s.eatenItems+1))return;
      if(projection.consumesWhole){
        if(world.schemaVersion>=256){const contents=planAnimalBodyRetirement256(world,p.id,false);if(!contents||!contents.commit())return;}
        splicePileEntries(world.piles,world.piles.indexOf(p),1);s.eatenItems++;
        for(const hunter of s.animals)if(hunter.predation?.targetId===p.id){
          delete hunter.predation;hunter.path=[];hunter.nextDecision=world.tick;
          if((hunter.motion?.end??0)<=world.tick)hunter.state='idle';
        }
      }
      else p.corpse.consumedParts=projection.consumedParts;
      a.food=Math.min(capacity,a.food+nutrition);s.eatenNutrition+=nutrition;
      if(!projection.consumesWhole&&a.food<capacity*.9){m.progress=0;a.state='eating';return;}
      delete a.meal;a.state='idle';a.nextDecision=world.tick;return;
    }
    nutrition=ITEM_DEFINITIONS[p.item].nutrition*m.quantity/100;
    markPileContentWrite379(p).quantity-=m.quantity;s.eatenItems+=m.quantity;if(!p.quantity)splicePileEntries(world.piles,world.piles.indexOf(p),1);
  }
  a.food=Math.min(capacity,a.food+nutrition);s.eatenNutrition+=nutrition;
  delete a.meal;a.state='idle';a.nextDecision=world.tick;
  if(ingested)ingestFoodRisk(world,a,ingested,false);
}
import {addHarvestJobQueueCells429} from './harvest-queue-429.ts';
