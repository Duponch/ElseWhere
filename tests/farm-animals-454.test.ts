import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {readRwsSave} from '../src/import/rimworld/rws-save.ts';
import {convertRwsSave} from '../src/import/rimworld/convert.ts';
import {animalCore256} from '../src/sim/animal-core-v256.ts';
import {animalDietFlags256,animalItemDiet256} from '../src/sim/animal-diet-v256.ts';
import {animalSpecies,isAnimalSpeciesInVersion} from '../src/sim/animal-species.ts';
import {animalBodySize,animalNutritionMax,animalFoodPerDay,gestationTicks,adultAgeTicks,juvenileAgeTicks,advanceAnimalLife} from '../src/sim/animal-life.ts';
import {animalProductDefinition,advanceAnimalProducts,productProposal,startProduct,processProduct} from '../src/sim/animal-products.ts';
import {animalMarketValue261} from '../src/sim/caravan-animal-value-261.ts';
import {attachGeneratedAnimalGrowth256} from '../src/sim/animal-growth-runtime-256.ts';
import {drawAnimalLitter256} from '../src/sim/animal-reproduction-v256.ts';
import {corpseProducts,type CorpseState} from '../src/sim/corpses.ts';
import {createMedicalRecord} from '../src/sim/injury-state.ts';
import {newCookingBill,validBillSettings} from '../src/sim/cooking-bills.ts';
import {unavailableEcologyItem} from '../src/sim/cave-products-256.ts';
import {penAnimalsForVersion} from '../src/sim/animal-pens.ts';
import {validConstructionMaterial} from '../src/sim/construction-materials.ts';
import {APPAREL} from '../src/sim/apparel-definitions.ts';
import {extendApparelPolicies308,extendApparelPolicies312} from '../src/sim/apparel-policy.ts';
import {visitorClothingStuff314} from '../src/sim/trade-stock.ts';
import {orbitalTextileStock383} from '../src/sim/textile-stock-383.ts';
import {drawLiveStock407} from '../src/sim/trader-animals-407.ts';
import {resolveSelectedFarmAnimals305} from '../src/sim/misc-incidents-305.ts';
import {blockedCells,reachableCells} from '../src/sim/pathfinding.ts';
import {refreshStock} from '../src/sim/materials.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {animalShape256} from '../src/render/animal-shape-v256.ts';
import {buildBestiaryAnimal} from '../src/render/origami/bestiary-registry.ts';
import {describeBestiaryAnimal,compileBestiaryAnimalBody} from '../src/render/origami/bestiary-geometry.ts';
import {pictoSvg} from '../src/ui/picto-artwork.ts';
import {modelIconUrl} from '../src/ui/pictograms.ts';
import {huntingCamp} from './scenarios/hunting.ts';
import {TICKS_PER_DAY,type World} from '../src/sim/types.ts';
import type {WildAnimal} from '../src/sim/wildlife-state.ts';

const base=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
function imported(){
 const records=['Cow','Sheep'].map((def,i)=>`<thing Class="Pawn"><def>${def}</def><id>${def}${800+i}</id><map>0</map><pos>(${17+i},0,8)</pos><faction>Faction_1</faction><gender>Female</gender><ageTracker><ageBiologicalTicks>8000009</ageBiologicalTicks><growth>1</growth><nextGrowthCheckTick>9223372036854775807</nextGrowthCheckTick></ageTracker><${i?'woolGrowth':'milkFullness'}>0.6</${i?'woolGrowth':'milkFullness'}></thing>`).join('')+
 ['Meat_Cow','Meat_Sheep','WoolSheep'].map((def,i)=>`<thing Class="ThingWithComps"><def>${def}</def><id>${def}${810+i}</id><map>0</map><pos>(${17+i},0,9)</pos><stackCount>17</stackCount></thing>`).join('');
 const result=convertRwsSave(readRwsSave(base.replace('</things>',records+'</things>')),{planet:false});
 return {...result,cow:result.world.wildlife!.animals.find(a=>a.id===result.thingIds.get('Cow800'))!,sheep:result.world.wildlife!.animals.find(a=>a.id===result.thingIds.get('Sheep801'))!};
}
function camp(species:'cow'|'sheep'){
 const w=huntingCamp(),p=w.pawns[0]!;w.pawns=[p];w.piles=[];w.structures=[];w.resources=[];w.jobs=[];w.stockpiles=[];
 delete p.background;delete p.traits;p.priorities.handle=1;p.skills.animals={level:20,xp:0,dailyXp:0,passion:0};
 const a:WildAnimal={id:w.nextId++,species,sex:'female',ageTicks:adultAgeTicks(species),x:p.x+1,z:p.z,food:animalSpecies(species).nutrition,rest:1,state:'idle',path:[],nextDecision:w.tick+80,
  domestic:{since:w.tick,care:'herbal',tameness:5,nextDecay:w.tick+45000,lastTraining:w.tick,productFullness:1}};
 attachGeneratedAnimalGrowth256(a,w.tick*10,w.schemaVersion);w.wildlife!.animals=[a];refreshStock(w);return {w,p,a};
}
function check(w:World){expect(validateWorld(w)).toEqual([]);const saved=serializeWorld(w);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);}

it('imports actual cow and sheep identities, precise ages, product fullness and their own raw items',()=>{
 const {world:w,cow,sheep,thingIds}=imported();
 expect(cow.species).toBe('cow');expect(sheep.species).toBe('sheep');
 for(const a of [cow,sheep]){expect(a.ageTicks*10+a.ageCoreRemainder!).toBe(8000009);expect(a.domestic?.productFullness).toBe(.6);expect(animalCore256(a.species as 'cow'|'sheep').race.body).toBe('QuadrupedAnimalWithHooves');}
 expect(animalBodySize(cow)).toBeCloseTo(2.4);expect(animalNutritionMax(sheep)).toBeCloseTo(.75);
 expect(animalMarketValue261(cow)).toEqual({ok:true,value:300});expect(animalMarketValue261(sheep)).toEqual({ok:true,value:210});
 for(const [ref,item]of [['Meat_Cow810','cow-meat'],['Meat_Sheep811','sheep-meat'],['WoolSheep812','sheep-wool']] as const)
  expect(w.piles.find(p=>p.id===thingIds.get(ref))).toMatchObject({item,quantity:17});
 check(w);
});

it.each(['cow','sheep'] as const)('uses the real %s food, life-stage, combat and corpse facts',species=>{
 const {w,a}=camp(species),f=animalCore256(species);
 expect(animalDietFlags256(species)).toBe(0x1f51);expect(animalItemDiet256(a,'hay')).toBe(true);expect(animalItemDiet256(a,'cow-meat')).toBe(false);
 expect(animalFoodPerDay(a)).toBeCloseTo(species==='cow'?.856:.36);expect(gestationTicks(species)).toBeCloseTo((species==='cow'?6.66:5.661)*TICKS_PER_DAY);
 expect(juvenileAgeTicks(species)).toBe(Math.round((species==='cow'?.2:.25)*60*TICKS_PER_DAY));
 expect(f.race.manhunterOnDamageChance).toBe(0);expect(f.race.packAnimal).toBe(false);expect(f.race.trainability).toBe('None');
 expect(f.tools.map(t=>t.power)).toEqual(species==='cow'?[8.8,7,8,8]:[14,6,6,8]);
 // Each hoof has both Blunt and Poke capacity in Core; the native combat
 // catalogue represents those as separate tools on the same real limb.
 expect(animalSpecies(species).melee.map(t=>t.damage)).toEqual(species==='cow'?[8.8,7,8,8,8,8]:[14,6,6,6,6,8]);
 const corpse:CorpseState={animalId:a.id,species,sex:a.sex,ageTicks:a.ageTicks,growthTracker:a.growthTracker,health:{...createMedicalRecord(w.tick),body:species,animalBirthTick:w.tick-a.ageTicks}};
 expect(corpseProducts({corpse})).toMatchObject({meat:{item:`${species}-meat`},leather:{item:'plainleather'}});
 expect(corpseProducts({corpse})!.meat.quantity).toBeCloseTo(140*(species==='cow'?2.4:.75));check(w);
});

it.each(['cow','sheep'] as const)('requires real handling work to collect %s product into its own ground pile',species=>{
 const {w,p,a}=camp(species),def=animalProductDefinition(a)!;expect(def).toMatchObject(species==='cow'?{item:'milk',quantity:14,days:1,femaleOnly:true}:{item:'sheep-wool',quantity:45,days:10,femaleOnly:false});
 a.sex='male';expect(animalProductDefinition(a)?.item).toBe(species==='cow'?undefined:'sheep-wool');a.sex='female';
 a.domestic!.productFullness=0;advanceAnimalProducts(w);expect(a.domestic!.productFullness).toBeCloseTo(1/(def.days*TICKS_PER_DAY));
 a.domestic!.productFullness=1;const proposal=productProposal(w,p,reachableCells(w,p,blockedCells(w),new Set()));expect(proposal).toBeDefined();startProduct(p,proposal!);
 const rng=w.rng;processProduct(w,p,p.animalHandling as Parameters<typeof processProduct>[2],{search(){return null;},move(){throw Error('Adjacent owner moved');},release(){return true;},event(){}});
 expect(p.animalHandling?.progress).toBeGreaterThan(0);expect(w.piles).toEqual([]);expect(a.domestic!.productFullness).toBe(1);check(w);
 for(let i=0;i<2000&&p.animalHandling;i++)processProduct(w,p,p.animalHandling as Parameters<typeof processProduct>[2],{search(){return null;},move(){throw Error('Adjacent owner moved');},release(){return true;},event(){}});
 expect(w.piles.filter(p=>p.item===def.item).reduce((sum,p)=>sum+p.quantity,0)).toBe(def.quantity);expect(w.piles.every(p=>p.owner.type==='ground')).toBe(true);expect(w.rng).toBe(rng);expect(a.domestic!.productFullness).toBe(0);check(w);
});

it('births actual native calves/lambs with growth and parent identities and keeps the distinct litter curves',()=>{
 let calls=0;expect(drawAnimalLitter256('cow',()=>{calls++;return .5;})).toBe(1);expect(calls).toBe(0);
 const sizes=new Set<number>();for(let i=0;i<20;i++)sizes.add(drawAnimalLitter256('sheep',()=>i/20));expect([...sizes].sort()).toEqual([1,2]);
 for(const species of ['cow','sheep'] as const){
  const {w,a}=camp(species),father={...structuredClone(a),id:a.id,sex:'male' as const};if(species==='cow')delete father.domestic!.productFullness;
  a.id=w.nextId++;a.pregnancy={fatherId:father.id,progress:gestationTicks(species),coreProgress399:1};w.wildlife!.animals=[father,a];
  advanceAnimalLife(w);const children=w.wildlife!.animals.filter(c=>c.parents?.motherId===a.id);expect(children.length).toBeGreaterThan(0);expect(children.every(c=>c.species===species&&c.ageTicks===0&&c.growthTracker?.value===0&&c.parents?.fatherId===father.id&&!!c.domestic)).toBe(true);expect(a.pregnancy).toBeUndefined();check(w);
 }
});

it('gates all new species/products/materials before 454 while old bill filters remain valid and unchanged',()=>{
 for(const species of ['cow','sheep']){expect(isAnimalSpeciesInVersion(species,453)).toBe(false);expect(isAnimalSpeciesInVersion(species,454)).toBe(true);expect(penAnimalsForVersion(453)).not.toContain(species);expect(penAnimalsForVersion(454)).toContain(species);}
 for(const item of ['cow-meat','cow-corpse','sheep-meat','sheep-corpse','sheep-wool','sheep-wool-shirt']){expect(unavailableEcologyItem(item,453)).toBe(true);expect(unavailableEcologyItem(item,454)).toBe(false);}
 const old=newCookingBill(1,'simple-meal',453),saved=structuredClone(old);expect(old.filters['cow-meat']).toBeUndefined();expect(validBillSettings(old,old.recipe,454)).toBe(true);expect(old).toEqual(saved);expect(newCookingBill(1,'simple-meal',454).filters['cow-meat']).toBe(true);
 expect(newCookingBill(2,'shirt',453).filters['sheep-wool']).toBeUndefined();expect(newCookingBill(2,'shirt',454).filters['sheep-wool']).toBe(true);
 expect(validConstructionMaterial('bedroll','sheep-wool',453)).toBe(false);expect(validConstructionMaterial('bedroll','sheep-wool',454)).toBe(true);expect(APPAREL['sheep-wool-shirt'].material).toBe('sheep-wool');
 // The old empty Core WoolSheep ticket has its original weight and draws.
 expect(visitorClothingStuff314(.75,true,453)).toBeUndefined();expect(visitorClothingStuff314(.75,true,454)).toBe('sheep-wool');
 let roll=0;const stock=orbitalTextileStock383(()=>[0,.15,0][roll++]??0,454);expect(stock[0]?.item).toBe('sheep-wool');
});

it('includes the real species in contemporary caravan stock and farm arrivals without a wild-biome substitution',()=>{
 const {w}=camp('cow'),offered=new Set<string>();
 for(let seed=1;seed<=128;seed++)for(const row of drawLiveStock407(w,'outlander-bulk',seed))offered.add(row.species);
 expect(offered.has('cow')).toBe(true);expect(offered.has('sheep')).toBe(true);
 const arrivals=new Set<string>();for(let seed=1;seed<=64&&arrivals.size<2;seed++){
  w.wildlife!.animals=[];if(resolveSelectedFarmAnimals305(w,seed*7411))for(const a of w.wildlife!.animals)if(a.species==='cow'||a.species==='sheep'){arrivals.add(a.species);expect(a.domestic).toBeDefined();}
 }
 expect([...arrivals].sort()).toEqual(['cow','sheep']);check(w);
});

it('keeps the historical wool policy expansion distinct from a new sheep-wool catalogue',()=>{
 const legacy={allowedItems:['muffalo-wool-shirt','plainleather-duster'],allowedMaterials:['muffalo-wool','plainleather']};
 extendApparelPolicies308([legacy]);extendApparelPolicies312([legacy]);
 expect(legacy.allowedItems).toEqual(expect.arrayContaining(['alpaca-wool-shirt','alpaca-wool-tshirt','dog-leather-duster','dog-leather-jacket']));
 expect(legacy.allowedMaterials).toContain('alpaca-wool');
 expect([...legacy.allowedItems,...legacy.allowedMaterials].every(item=>!item.startsWith('sheep-wool'))).toBe(true);
 const modern=camp('sheep').w.apparelPolicies![0]!;
 expect(modern.allowedItems).toContain('sheep-wool-shirt');expect(modern.allowedMaterials).toContain('sheep-wool');
});

it.each(['cow','sheep'] as const)('owns distinct %s geometry for both styles and complete original SVG artwork',species=>{
 const source=animalShape256(species),root=buildBestiaryAnimal(species)!;expect(root).toBeDefined();expect(source.parts.some(p=>p.bodyPart==='head'||p.bone===3)).toBe(true);
 const plan=describeBestiaryAnimal(species,root);expect(plan.sourceLimbCount).toBe(4);expect(plan.nativeLimbCount).toBe(4);expect(plan.parts.every(p=>Number.isSafeInteger(p.nativeRecordIndex))).toBe(true);
 const compiled=compileBestiaryAnimalBody(species,root,()=>0,false);expect(compiled.body.getAttribute('position').count).toBeGreaterThan(0);compiled.body.dispose();root.traverse(o=>{if('geometry'in o)(o.geometry as {dispose():void}).dispose();});
 for(const id of [species,`item-${species}-corpse`,`item-${species}-meat`,...species==='sheep'?['item-sheep-wool',...Object.keys(APPAREL).filter(i=>i.startsWith('sheep-wool-')).map(i=>'item-'+i)]:[]]){
  expect(pictoSvg(id),id).toContain('<svg');expect(modelIconUrl(id),id).toMatch(/^data:image\/svg\+xml/);
 }
});
