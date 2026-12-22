import {maxShieldEnergy396} from '../src/sim/shield-belt-content-396';
import {expect,it,vi} from 'vitest';
import {applyCommand,createWorld} from '../src/sim/index.ts';
import {humanMoveSpeedFactor297} from '../src/sim/human-move-speed-297.ts';
import {CHILDHOODS} from '../src/sim/colonist-backgrounds.ts';
import {toolDefinitions} from '../src/ui3d/native-catalog.ts';
import {medicalTendQuality} from '../src/sim/care-rules.ts';
import {immunityGainSpeed} from '../src/sim/infection-rules.ts';
import {humanAgeImmunityFactor} from '../src/sim/human-age.ts';
import {superImmune361} from '../src/sim/traits.ts';
import {pawnBody} from '../src/sim/health-rules.ts';
import {createMedicalRecord} from '../src/sim/injury-state.ts';
import {researchRate} from '../src/sim/research.ts';
import {WorkEnvironmentCache} from '../src/sim/work-environment.ts';
import {rangedWeaponProfile} from '../src/sim/ranged-statistics.ts';
import {weaponMeleeTools} from '../src/sim/melee-statistics.ts';
import {animalMeleeTools} from '../src/sim/wildlife-melee.ts';
import {animalFoodPerDay,animalNutritionMax} from '../src/sim/animal-life.ts';
import {animalWildness315} from '../src/sim/animal-domestic-v256.ts';
import {structureMaxHp,structureFlammability} from '../src/sim/thing-damage-rules.ts';
import {bedRestEffectiveness,comfortForStructure} from '../src/sim/furniture-stats.ts';
import {planSpikeTrapImpact,spikeTrapMeleeDamage} from '../src/sim/spike-trap-impact.ts';
import {pileMarketValue} from '../src/sim/trade-prices.ts';
import {soilFertility} from '../src/sim/soil.ts';
import {ITEM_DEFINITIONS,type ItemId} from '../src/sim/items.ts';
import {PRODUCTION_RECIPES,type ProductionRecipe} from '../src/sim/production-recipes.ts';
import {addMaterial} from '../src/sim/materials.ts';
import type {Structure,StructureKind,World} from '../src/sim/types.ts';
import {personStats} from '../src/ui/stats/person-stats.ts';
import {itemStats,sampleItem} from '../src/ui/stats/item-stats.ts';
import {structureStats} from '../src/ui/stats/structure-stats.ts';
import {isAncientMonumentKind256} from '../src/sim/ancient-monument-props-256.ts';
import {constructionToolObject} from '../src/ui/construction-material-presentation.ts';
import {animalStats} from '../src/ui/stats/creature-stats.ts';
import {plantStats,terrainStats} from '../src/ui/stats/nature-stats.ts';
import {STAT_CATEGORIES,formatStat,sortStats,type StatEntry} from '../src/ui/stats/stat-model.ts';
import {buildingCard,hasBuildingCard,itemCard,openStatCard,recipeProduct} from '../src/ui3d/native-stat-card.ts';
import {layoutNativePage} from '../src/ui3d/native-layout.ts';
import {buildNativeInspector,setNativeInspectorTab} from '../src/ui3d/native-inspector.ts';
import type {NativePage,NativeUiActions,NativeUiState} from '../src/ui3d/native-contract.ts';
import {controlledInjury} from './scenarios/health.ts';
import {huntingCamp} from './scenarios/hunting.ts';

const raw=(list:readonly StatEntry[],id:string)=>{const entry=list.find(e=>e.id===id);expect(entry,id).toBeDefined();return entry!.raw!;};
const building=(kind:StructureKind,extra:Partial<Structure>={}):Structure=>({id:-1,kind,x:0,z:0,...extra}) as Structure;
/** Neither an unexplained difference nor a broken number, and Core's order. */
function sane(list:readonly StatEntry[],title:string){
  for(const entry of list){
    expect(entry.explanation,`${title} ${entry.id}`).not.toContain('Autres effets');expect(`${entry.value} ${entry.explanation}`,`${title} ${entry.id}`).not.toMatch(/NaN|undefined|Infinity|null/);
    if(entry.raw!==null)expect(Number.isFinite(entry.raw),`${title} ${entry.id}`).toBe(true);
  }
  expect(new Set(list.map(entry=>entry.id)).size,title).toBe(list.length);expect(sortStats(list)).toEqual(list);
}

it('gives a person the value of the simulation, with every factor explained, healthy or wounded',()=>{
  for(const seed of [6015,6016,6017])for(const wounded of [false,true]){
    const w=createWorld(seed,24,24);
    for(const p of w.pawns){
      if(wounded){controlledInjury(w,p,'left-arm',6000,'cut');controlledInjury(w,p,'left-eye',4000,'bruise');}
      const before=JSON.stringify(w),list=personStats(w,p);sane(list,p.name);expect(JSON.stringify(w)).toBe(before);
      expect(raw(list,'MoveSpeed')).toBeCloseTo(4.6*humanMoveSpeedFactor297(w,p),10);expect(raw(list,'MedicalTendQuality')).toBe(medicalTendQuality(p));
      p.state==='idle'?expect(raw(list,'ImmunityGainSpeed')).toBeCloseTo(immunityGainSpeed(p.health??createMedicalRecord(w.tick),{phase:0,hunger:p.hunger,rest:p.rest,posture:'standing',starving:false,ageImmunityFactor:humanAgeImmunityFactor(p.age),...superImmune361(p)},pawnBody(p).capacities.bloodFiltration),10):undefined;
    }
  }
});

it('drives a real research bench with the displayed research speed: traits count, not only light and skill',()=>{
  const w=createWorld(6018,16,16),p=w.pawns[0]!;w.structures=[building('research-bench',{id:w.nextId++,x:5,z:5})];
  const read=()=>raw(personStats(w,p),'ResearchSpeed'),bench=w.structures[0]!;
  const rate=()=>researchRate(p,bench,new WorkEnvironmentCache().read(w),20,w);
  p.traits=[];const neutral=[read(),rate()];
  p.traits=['industrious'];const eager=[read(),rate()];
  expect(eager[0]!/neutral[0]!).toBeCloseTo(1.35,5);expect(eager[1]!/neutral[1]!).toBeCloseTo(1.35,2);
  expect(personStats(w,p).find(e=>e.id==='WorkSpeedGlobal')!.explanation).toContain('+35 %');
});

it('keeps the line of a work that a person never does, without a value, like IsDisabledFor, and none for a dead body',()=>{
  const w=createWorld(6019,16,16),p=w.pawns[0]!;p.background={childhood:Object.keys(CHILDHOODS)[0],adulthood:'merchant'} as never;
  const speed=personStats(w,p).find(e=>e.id==='ConstructionSpeed')!;expect(speed).toMatchObject({value:'—',raw:null});expect(speed.explanation).toContain('Négociant');
  expect(raw(personStats(w,p),'PlantHarvestYield')).toBeGreaterThan(0);p.state='dead';expect(personStats(w,p)).toEqual([]);
});

it('gives weapons, garments, goods and materials the values of the fight, the wear and the trade',()=>{
  for(const item of Object.keys(ITEM_DEFINITIONS) as ItemId[])sane(itemStats(sampleItem(item)),item);
  const gun=sampleItem('revolver');gun.weapon!.quality='legendary';const profile=rangedWeaponProfile('revolver','legendary')!,list=itemStats(gun);
  expect(raw(list,'AccuracyMedium')).toBe(profile.accuracy[2]);expect(raw(list,'MarketValue')).toBe(pileMarketValue(gun,652));
  expect(list.find(e=>e.id==='Damage')!.explanation).toContain('Qualité (légendaire) : ×150 %');
  // The average weighs each tool by its squared damage, MeleeWeapon_AverageDPS.
  const sword=sampleItem('steel-longsword'),tools=weaponMeleeTools(652,'steel-longsword',sword.weapon!.quality),weights=tools.map(t=>t.damage**2),sum=weights.reduce((a,b)=>a+b,0);
  const average=(value:(tool:typeof tools[number])=>number)=>tools.reduce((n,tool,i)=>n+value(tool)*weights[i]!/sum,0);
  expect(raw(itemStats(sword),'MeleeWeapon_AverageDPS')).toBeCloseTo(average(t=>t.damage)/average(t=>t.cooldownCore/60),6);
  const belt=sampleItem('shield-belt');belt.apparel!.quality='good';expect(raw(itemStats(belt),'EnergyShieldEnergyMax')).toBe(maxShieldEnergy396('good'));
  expect(itemStats(belt).find(e=>e.id==='EnergyShieldRechargeRate')!.value).toBe('14 %/s');
  const coat=sampleItem('cloth-duster');coat.apparel!.hitPoints=100;expect(itemStats(coat).find(e=>e.id==='HitPoints')!.value).toBe('100 / 200');expect(raw(itemStats(coat),'MarketValue')).toBe(pileMarketValue(coat,652));
});

it('gives buildings, animals, plants and ground the values applied on the map',()=>{
  for(const kind of toolDefinitions.map(tool=>tool.id as string).filter(hasBuildingCard)){expect(buildingCard({kind}).facts?.length,kind).toBeGreaterThan(0);const {material}=constructionToolObject(kind);sane(structureStats(undefined,building(kind,isAncientMonumentKind256(kind)?{material}:{})),kind);}
  const bed=building('bed',{material:'wood',quality:'excellent'}),stats=structureStats(undefined,bed);
  expect(raw(stats,'BedRestEffectiveness')).toBe(bedRestEffectiveness(bed));expect(raw(stats,'Comfort')).toBe(comfortForStructure({schemaVersion:652,structures:[bed]} as never,bed));expect(raw(stats,'Flammability')).toBe(structureFlammability(bed));
  const wall=building('wall',{material:'granite-blocks'});expect(raw(structureStats(undefined,wall),'HitPoints')).toBe(structureMaxHp(wall));expect(structureMaxHp(wall)).toBe(510);
  expect(raw(structureStats(undefined,building('spike-trap',{material:'steel'})),'TrapMeleeDamage')).toBe(spikeTrapMeleeDamage('steel'));expect(planSpikeTrapImpact).toBeTypeOf('function');
  const w=huntingCamp(),animal=w.wildlife!.animals[0]!,beast=animalStats(w,animal);sane(beast,'hare');
  expect(raw(beast,'Wildness')).toBe(animalWildness315(animal.species));expect(raw(beast,'MaxNutrition')).toBe(animalNutritionMax(animal));expect(raw(beast,'FoodConsumption')).toBeCloseTo(animalFoodPerDay(animal),10);
  expect(beast.find(e=>e.id==='MeleeDPS')!.explanation.match(/ des coups/g)).toHaveLength(animalMeleeTools(animal,w.schemaVersion).filter(tool=>tool.weight>0).length);
  const plant=w.resources[0]!;sane(plantStats(w,plant),'plant');sane(terrainStats(w,{x:3,z:3}),'ground');expect(raw(terrainStats(w,{x:3,z:3}),'Fertility')).toBe(soilFertility(w.tiles[3*w.width+3]!.terrain));
});

it('opens the same card on a catalogue item, a building and the product of a recipe, searches it and closes it alone',()=>{
  let page!:NativePage;const host={showPage:(next:NativePage)=>{page=next;}},closed=vi.fn();
  openStatCard(host,itemCard('revolver'));page.onClose=closed;
  expect(page).toMatchObject({layout:'info',modal:true});expect(page.rows.find(row=>row.id==='stat-Damage')?.value).toBe('12');
  const headings=page.rows.filter(row=>row.infoHeading).map(row=>row.label),order:string[]=Object.values(STAT_CATEGORIES).sort((a,b)=>a.order-b.order).map(c=>c.label);
  expect(headings.map(label=>order.indexOf(label))).toEqual(headings.map(label=>order.indexOf(label)).sort((a,b)=>a-b));
  page.rows.find(row=>row.id==='info-search')!.input!.onChange!('precision');
  expect(page.rows.filter(row=>row.infoEntry?.match==='match').map(row=>row.id)).toEqual(['stat-AccuracyTouch','stat-AccuracyShort','stat-AccuracyMedium','stat-AccuracyLong']);
  page.onClose=closed;void page.actions![0]!.onActivate();expect(closed).toHaveBeenCalledOnce();
  expect(buildingCard({kind:'bed',material:'wood'}).facts.find(fact=>fact.id==='stat-BedRestEffectiveness')?.value).toBe('100 %');
  expect(recipeProduct('make-revolver')).toBe('revolver');expect([recipeProduct('butcher-creature'),recipeProduct('smelt-weapon'),recipeProduct('make-longsword'),recipeProduct('parka')]).toEqual([undefined,undefined,'steel-longsword','cloth-parka']);
  for(const recipe of Object.keys(PRODUCTION_RECIPES) as ProductionRecipe[])expect(()=>recipeProduct(recipe)).not.toThrow();
});

it('shows the records of the selected person in two columns, durations then counts',async()=>{
  const world:World=createWorld(6020,16,16),pawn=world.pawns[0]!;addMaterial(world,'food',2,{type:'inventory',pawnId:pawn.id},'rice');
  setNativeInspectorTab('none');let page!:NativePage;
  const state={world,epoch:6_520_001,panel:null,category:'orders',tool:'select',orientation:0,selectedPawnIds:[pawn.id],selectedObjects:[],constructionMaterial:'wood',creationStorage:{priority:3,filters:{wood:true,food:true}},speed:0,hasGame:true,busy:false,saves:[]} as unknown as NativeUiState;
  const actions=new Proxy({command:async(command:never)=>applyCommand(world,command),showPage:(next:NativePage)=>{page=next;},readState:()=>state,isCurrentPage:()=>true} as Record<string,unknown>,{get:(target,key)=>key in target?target[key as string]:()=>{}}) as unknown as NativeUiActions;
  page=buildNativeInspector(state,actions)!;
  await page.actions!.find(control=>control.id==='inspect-info')!.onActivate();
  await page.rows.find(row=>row.id==='info-tabs')!.controls!.find(control=>control.id==='info-tab-records')!.onActivate();
  expect(page.infoCard?.section).toBe('records');
  const box=layoutNativePage(page,{width:1440,height:900},false,(text,size)=>text.length*size*.54),rows=box.rows.filter(row=>row.row.region==='details');
  const kills=rows.find(row=>row.row.label==='Ennemis tués'||row.row.id.includes('Kills'))!,time=rows.find(row=>row.row.id.includes('TimeAsColonist'))!;
  expect(kills.x).toBeGreaterThan(time.x+time.width);expect(formatStat(.5,'percent')).toBe('50 %');
});
