import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {readRwsSave} from '../src/import/rimworld/rws-save.ts';
import {convertRwsSave} from '../src/import/rimworld/convert.ts';
import {validateWorld,serializeCampaignUnchecked,deserializeCampaign} from '../src/sim/serialization.ts';
import {animalCore256} from '../src/sim/animal-core-v256.ts';
import {animalDietFlags256,animalItemDiet256,animalPlantDiet256} from '../src/sim/animal-diet-v256.ts';
import {animalSpecies,isAnimalSpeciesInVersion} from '../src/sim/animal-species.ts';
import {animalFoodPerDay,animalNutritionMax,gestationTicks} from '../src/sim/animal-life.ts';
import {animalFoods,finishAnimalMeal} from '../src/sim/wildlife-food.ts';
import {animalMarketValue261} from '../src/sim/caravan-animal-value-261.ts';
import {corpseProducts,type CorpseState} from '../src/sim/corpses.ts';
import {createMedicalRecord} from '../src/sim/injury-state.ts';
import {newCookingBill,validBillSettings} from '../src/sim/cooking-bills.ts';
import {unavailableEcologyItem} from '../src/sim/cave-products-256.ts';
import {rawFoodPoisonChance} from '../src/sim/food-poisoning.ts';
import {createScenarioWorld} from '../src/sim/new-game.ts';
import {eligibleAlphabeavers423,resolveSelectedAlphabeavers423} from '../src/sim/alphabeaver-incident-423.ts';
import {ROT_DAYS} from '../src/sim/food-preservation.ts';
import {validMiscIncidents} from '../src/sim/cassandra-misc-save.ts';
import {TICKS_PER_DAY} from '../src/sim/types.ts';

const base=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
function imported(){
 const records=`<thing Class="Pawn"><def>Alphabeaver</def><id>Alphabeaver801</id><map>0</map><pos>(17,0,8)</pos><faction>Faction_1</faction><ageTracker><ageBiologicalTicks>8000009</ageBiologicalTicks><growth>1</growth><nextGrowthCheckTick>9223372036854775807</nextGrowthCheckTick></ageTracker></thing>
 <thing Class="ThingWithComps"><def>Meat_Alphabeaver</def><id>Meat_Alphabeaver802</id><map>0</map><pos>(18,0,9)</pos><stackCount>17</stackCount><health>52</health></thing>`;
 const result=convertRwsSave(readRwsSave(base.replace('</things>',records+'</things>')),{planet:false});
 return {...result,animal:result.world.wildlife!.animals.find(a=>a.id===result.thingIds.get('Alphabeaver801'))!};
}
it('imports actual alphabeaver identity, anatomy, meat and precise age with stable reloading',()=>{
 const {world:w,animal:a,thingIds}=imported();
 expect(a.species).toBe('alphabeaver');expect(a.ageTicks*10+a.ageCoreRemainder!).toBe(8000009);
 expect(animalCore256('alphabeaver').race.body).toBe('QuadrupedAnimalWithPawsAndTail');
 expect(w.piles.find(p=>p.id===thingIds.get('Meat_Alphabeaver802'))).toMatchObject({item:'alphabeaver-meat',quantity:17,damage:8});
 expect(validateWorld(w)).toEqual([]);
 const text=serializeCampaignUnchecked(w);expect(serializeCampaignUnchecked(deserializeCampaign(text))).toBe(text);
});
it('uses the Core dendrovore mask, hunger, reproductive and retaliation facts',()=>{
 const {animal:a}=imported(),facts=animalCore256('alphabeaver');
 expect(animalDietFlags256(a.species)).toBe(0x1a91);expect(animalPlantDiet256(a)).toBe(false);expect(animalPlantDiet256(a,true)).toBe(true);
 for(const item of ['alphabeaver-meat','hay','milk','simple-meal'] as const)expect(animalItemDiet256(a,item),item).toBe(false);
 for(const item of ['rice','kibble','raw-fungus','pemmican'] as const){
  expect(animalItemDiet256(a,item),item).toBe(true);
  expect(animalItemDiet256(a,item,false,446),item).toBe(false);
 }
 expect(animalFoodPerDay(a)).toBeCloseTo(4.8);expect(animalNutritionMax(a)).toBeCloseTo(.45);
 expect(gestationTicks(a.species)).toBe(8.5*TICKS_PER_DAY);expect(facts.race.litterSizeCurve).toEqual([[.5,0],[1,1],[3,1],[3.5,0]]);
 expect(facts.race.manhunterOnDamageChance).toBe(.5);expect(facts.race.manhunterOnTameFailChance).toBe(.1);
});
it('physically eats its selected tree while leaving grass in place',()=>{
 const {world:w,animal:a}=imported();
 const tree={id:w.nextId++,kind:'tree' as const,species:'pine' as const,x:a.x+1,z:a.z,amount:27,growth:1,growthTick:w.tick};
 const grass={id:w.nextId++,kind:'wild-plant' as const,species:'grass' as const,x:a.x,z:a.z+1,amount:0,growth:1,growthTick:w.tick};
 w.resources=[tree,grass];w.piles=[];a.food=0;
 const choices=animalFoods(w,a);expect(choices.map(c=>c.id)).toEqual([tree.id]);
 a.meal={kind:'plant',id:tree.id,quantity:1,progress:50};
 finishAnimalMeal(w,a);
 expect(a.food).toBeCloseTo(animalNutritionMax(a));expect(tree.growth).toBeLessThan(1);expect(grass.growth).toBe(1);
 expect(w.piles.some(p=>p.item==='wood'&&p.owner.type==='ground'&&p.owner.x===tree.x&&p.owner.z===tree.z)).toBe(false);
});
it('feeds the ordinary corpse product, meat cooking and raw ingestion paths',()=>{
 const {world:w,animal:a}=imported(),health={...createMedicalRecord(w.tick),body:'alphabeaver' as const,animalBirthTick:w.tick-a.ageTicks};
 const corpse:CorpseState={animalId:a.id,species:a.species,sex:a.sex,ageTicks:a.ageTicks,growthTracker:a.growthTracker,health};
 const products=corpseProducts({corpse})!;
 expect(products.meat.item).toBe('alphabeaver-meat');expect(products.meat.quantity).toBeCloseTo(63);
 expect(products.leather.item).toBe('light-leather');expect(products.leather.quantity).toBeGreaterThan(0);
 expect(animalSpecies(a.species).melee.map(t=>t.damage)).toEqual([7.2,7.2,8.5,3]);
 expect(animalMarketValue261(a)).toEqual({ok:true,value:250});
 expect(newCookingBill(1,'simple-meal',423).filters['alphabeaver-meat']).toBe(true);
 expect(rawFoodPoisonChance('alphabeaver-meat')).toBe(.02);expect(ROT_DAYS['alphabeaver-meat']).toBe(2);
});
it('keeps new species and product permissions out of predecessor saves and bills',()=>{
 expect(isAnimalSpeciesInVersion('alphabeaver',422)).toBe(false);expect(isAnimalSpeciesInVersion('alphabeaver',423)).toBe(true);
 for(const item of ['alphabeaver-meat','alphabeaver-corpse']){expect(unavailableEcologyItem(item,422)).toBe(true);expect(unavailableEcologyItem(item,423)).toBe(false);}
 const old=newCookingBill(1,'simple-meal',422);expect(old.filters['alphabeaver-meat']).toBeUndefined();expect(validBillSettings(old,old.recipe,423)).toBe(true);
});
it('admits a full-fed native incident on allowed biomes and persists its thirty-day refire limit',()=>{
 const w=createScenarioWorld(42,32,'crashlanded',{hilliness:'flat',biome:'arid-shrubland'});
 expect(eligibleAlphabeavers423(w)).toBe(true);expect(resolveSelectedAlphabeavers423(w,12345)).toBe(true);
 const animals=w.wildlife!.animals.filter(a=>a.species==='alphabeaver');
 expect(animals.length).toBeGreaterThanOrEqual(3);expect(animals.length).toBeLessThanOrEqual(5);
 expect(animals.every(a=>!a.domestic&&a.food===animalNutritionMax(a))).toBe(true);
 expect(eligibleAlphabeavers423(w)).toBe(false);expect(validateWorld(w)).toEqual([]);
 const restored=deserializeCampaign(serializeCampaignUnchecked(w));expect(restored).toMatchObject({site:{biome:'arid-shrubland'},miscIncidents:{lastAlphabeaversAt423:w.tick}});
 const copy=restored as typeof w;expect(copy.miscIncidents!.lastAlphabeaversAt423).toBe(w.tick);expect(eligibleAlphabeavers423(copy)).toBe(false);
 expect(validMiscIncidents(copy.miscIncidents,422,copy)).toBe(false);
 const hidden={...copy.miscIncidents};Object.defineProperty(hidden,'lastAlphabeaversAt423',{value:w.tick,enumerable:false});expect(validMiscIncidents(hidden,423,w)).toBe(false);
 const accessor={...copy.miscIncidents};Object.defineProperty(accessor,'lastAlphabeaversAt423',{get:()=>{throw Error('must not read future accessor');},enumerable:true});expect(validMiscIncidents(accessor,423,w)).toBe(false);
 const temperate=createScenarioWorld(42,32,'crashlanded');expect(eligibleAlphabeavers423(temperate)).toBe(false);
});
