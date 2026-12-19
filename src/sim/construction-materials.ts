import {SPECIAL_BUILDINGS_641} from './special-buildings-data-641.ts';
import {isCrater439} from './crater-data-439.ts';
import {additionalWorkbenchStuff483,workbenchStuffKind483,WORKBENCH_STUFF_FACTS_483,WORKBENCH_METALS_483,WORKBENCH_STUFF_SCHEMA_483} from './workbench-stuff-483.ts';
import {indexedDeliveredPiles} from './pile-index.ts';
import {isAnimalFurnitureKind440} from './animal-bed-kinds-440.ts';
import {ORNATE_DOOR_414,ornateDoorMaterials414,ornateDoorMaterial414} from './ornate-door-414.ts';
import {WALL_TORCH_413} from './wall-torch-413.ts';
import {EGG_BOX_MATERIALS_374,isEggBoxMaterial374,isEggBoxSchema374} from './egg-box-state-374.ts';
import {isSchema298OrLater} from './schema-compatibility-257.ts';
import {isCorePhysicalSchema297} from './physical-schema-297.ts';
import {FIREFOAM_CONTENT_290} from './firefoam-content-290.ts';
import {IED_SPECIAL_412,isIedSpecial412} from './ied-special-412.ts';
import {IED_COMMON_357,IED_TRAPS_357,iedAvailable,isIedTrapKind357} from './ied-traps-357.ts';
import {isJoyTableKind354,isJoyTablesSchema354,isMetalLeisureKind,JOY_TABLES_354,LEISURE_METALS_SCHEMA} from './joy-tables-354.ts';
import {isSchema277OrLater} from './schema-compatibility-257.ts';
import {isShipCasketKind277,SHIP_CASKET_CONTENT_277} from './ship-casket-content-277.ts';
import {isSchema276OrLater} from './schema-compatibility-257.ts';
import {isShipAddedKind276,SHIP_ADDED_CONTENT_276,SHIP_BEAM_CONTENT_276,SHIP_ENGINE_CONTENT_276} from './ship-part-content-276.ts';
import {isSchema275OrLater} from './schema-compatibility-257.ts';
import {isShipComputerSensorsKind298,SHIP_COMPUTER_SENSORS_CONTENT_298} from './ship-computer-sensors-content-298.ts';
import {SHIP_REACTOR_CONSTRUCTION_275} from './ship-reactor-content-275.ts';
import {isSchema271OrLater} from './schema-compatibility-257.ts';
import {CRYPTOSLEEP_CONSTRUCTION_271,CRYPTOSLEEP_PHYSICS_271} from './cryptosleep-content-271.ts';
import {isCaveHiveKind256} from './cave-hive-state-256.ts';
import {shipChunkRecipe256} from './ship-chunk-256.ts';
import {isAncientMonumentKind256,ancientMonumentMaterial256,ancientMonumentRecipe256} from './ancient-monument-props-256.ts';
import {isLocalRoadProp256,localRoadPropRecipe256} from './local-road-props-256.ts';
import {isAncientRuin630,ancientRuinFacts630,ancientRuinSince630} from './ancient-decor-data-628.ts';
import type {LocalRoadProp256} from './local-road-data-256.ts';
import {isTransportBuilding409} from './transport-pod-content-409.ts';
import {FOAM_TURRET_METALS_406} from './foam-turret-content-406.ts';
import {BEDROLL_MATERIALS_256} from './bedroll-textiles-256.ts';
import {isSpecialTextileMaterial383} from './special-textiles-383.ts';
import {isFurnitureCSchema363} from './furniture-c-363.ts';
import {isStrawCouchSchema365} from './straw-couch-365.ts';
import { JOB_DURATION, JOB_WOOD_COST, STRUCTURE_DEFINITIONS } from './definitions.ts';
import { reservedDestination } from './materials.ts';
import type { ItemId } from './items.ts';
import type { Job, JobKind, StructureKind, World } from './types.ts';
import { flooringRecipe,type FloorKind } from './flooring.ts';
import { ROYAL_BED_GOLD_552,ROYAL_BED_SCHEMA_552 } from './royal-bed-552.ts';
import {additionalStuff553,stuffBuildingKind553,stuffBuilding553CoreWork,stuffBuilding553Ingredients,STUFF_BUILDING_FACTS_553,STUFF_BUILDING_MATERIALS_553,STUFF_BUILDINGS_SCHEMA_553} from './stuff-buildings-553.ts';
import { FURNITURE_DEFINITIONS,FURNITURE_METALS_474,expandedFurnitureMetal474,isFurnitureMetal474,furnitureWorkToBuildCore,isHabitatFurnitureKind,isSculptureMaterial,materialAllowed } from './furniture-stats.ts';
import { ART_MATERIALS } from './art-rules.ts';
import { powerConstructionSkill } from './power-construction.ts';
import { SCHEMA_VERSION } from './types.ts';
import {BARRICADE_MATERIALS_382,BARRICADE_382,barricadeStuff382,isBarricadeMaterial382} from './barricade-382.ts';
import {BOOKCASE_FACTS_383,isBookcaseKind383} from './bookcase-383.ts';

import { BUILDING_MATERIALS, CONSTRUCTION_MATERIALS, isBlockMaterial,isUpholsteryMaterial, type ConstructionMaterial } from './building-materials.ts';
import { METAL_CRAFTS_SCHEMA_554,isSmallVolumeStuff554,stuffCount554 } from './stuff-volume-554.ts';
export type { ConstructionMaterial } from './building-materials.ts';
export interface ConstructionCost { item: ItemId; quantity:number }
export interface ConstructionRecipe { ingredients:readonly ConstructionCost[]; work:number; coreWork:number }
/** Replacement component is a physical delivery to a maintenance intention. */
const BREAKDOWN_RECIPE:ConstructionRecipe=Object.freeze({ingredients:Object.freeze([Object.freeze({item:'component' as const,quantity:1})]),work:100,coreWork:1000});
type ConstructionObject={kind:JobKind|StructureKind;material?:ConstructionMaterial;floor?:FloorKind;ancientBed409?:true;tailorSteel379?:true};
// Core base work before the stuff factor, in Core ticks. Absence of material
// deliberately keeps the V1–V29 historical recipe on existing objects.
const costs:Record<Exclude<StructureKind,import('./ancient-decor-data-628.ts').AncientRuinKind630|'snowman'|import('./crater-data-439.ts').CraterKind439|'active-mech-drop-pod'|LocalRoadProp256|import('./crashed-ship-state-462.ts').CrashedShipKind462|'ship-chunk'|'ancient-cryptosleep-casket'|import('./cave-hive-state-256.ts').CaveHiveKind256>,number>={'animal-sleeping-box':25,'animal-bed':40,'flood-light':50,'rocket-swarm-turret':200,'ornate-door':75,'watermill-generator':80,'megascreen-television':260,'psychic-emanator':50,'vanometric-power-cell':100,'infinite-chemreactor':200,'flatscreen-television':140,'moisture-pump':75,'wall-torch':15,'long-range-scanner':200,'marriage-spot':0,'party-spot':0,'caravan-packing-spot':0,'pod-launcher':50,'transport-pod':60,'hoopstone-ring':20,'billiards-table':80,'game-of-ur-board':35,'poker-table':50,'egg-box':20,'tool-cabinet':200,'ship-computer':150,'ship-sensors':140,'firefoam-popper':75,'ship-cryptosleep-casket':SHIP_CASKET_CONTENT_277.ingredients[0]!.quantity,'ship-beam':SHIP_BEAM_CONTENT_276.ingredients[0]!.quantity,'ship-engine':SHIP_ENGINE_CONTENT_276.ingredients[0]!.quantity,'ship-reactor':350,'cryptosleep-casket':180,'fueled-smithy':100,'electric-smithy':100,brewery:120,'fermenting-barrel':30,column:20,urn:20,'stele-large':125,'stele-grand':250,sarcophagus:60,'torch-lamp':20,shelf:20,'small-shelf':10,bookcase:20,'small-bookcase':10,'spike-trap':45,'ied-high-explosive':2,'ied-incendiary':2,'ied-emp':2,'ied-smoke':2,'ied-firefoam':2,'ied-antigrain':1,'electric-crematorium':150,'double-bed':85,'royal-bed':100,'electric-smelter':170,'sleeping-spot':0,'animal-sleeping-spot':0,'biofuel-refinery':150,'chemfuel-generator':100,'geothermal-generator':340,'nutrient-paste-dispenser':125,hopper:15,'orbital-beacon':40,'comms-console':120,'deep-drill':100,'ground-scanner':150,'vitals-monitor':50,'drug-lab':50,'hydroponics-basin':100,'mini-turret':100,mortar:50,'foam-turret':30,'autocannon-turret':350,'uranium-slug-turret':300,'animal-flap':25,'tube-television':80,telescope:50,sandbags:5,barricade:5,fence:1,'fence-gate':25,'pen-marker':30,'art-bench':75,'small-sculpture':50,'large-sculpture':100,'grand-sculpture':400,'machining-table':150,'fabrication-bench':200,'hi-tech-research-bench':250,'multi-analyzer':40,grave:0,heater:50,'wind-turbine':100,'power-conduit':1,'waterproof-conduit':10,'hidden-conduit':2,'power-switch':15,battery:70,'solar-generator':100,'fueled-stove':80,'electric-stove':80,'butcher-table':95,'butcher-spot':0,cooler:90,vent:30,'research-bench':75,'tailor-bench':75,'electric-tailor-bench':75,'crafting-spot':0,'wood-generator':100,'standing-lamp':20,'sun-lamp':40,'passive-cooler':50,door:25,autodoor:25,stonecutter:75,wall:5,bedroll:40,bed:45,'hospital-bed':40,table:28,'table-square':50,'table-large':100,'couch':200,'double-bedroll':85,'double-sleeping-spot':0,'wall-lamp':15,'table-long':95,stool:25,'dining-chair':45,armchair:110,'end-table':30,dresser:50,'flower-pot':20,campfire:20,horseshoes:10,'chess-table':70};
const work:Record<Exclude<StructureKind,import('./ancient-decor-data-628.ts').AncientRuinKind630|'snowman'|import('./crater-data-439.ts').CraterKind439|'active-mech-drop-pod'|LocalRoadProp256|import('./crashed-ship-state-462.ts').CrashedShipKind462|'ship-chunk'|'ancient-cryptosleep-casket'|import('./cave-hive-state-256.ts').CaveHiveKind256>,number>={'animal-sleeping-box':180,'animal-bed':400,'flood-light':600,'rocket-swarm-turret':10000,'ornate-door':15000,'watermill-generator':4000,'megascreen-television':80000,'psychic-emanator':2000,'vanometric-power-cell':0,'infinite-chemreactor':8000,'flatscreen-television':40000,'moisture-pump':1500,'wall-torch':100,'long-range-scanner':10000,'marriage-spot':0,'party-spot':0,'caravan-packing-spot':0,'pod-launcher':3000,'transport-pod':1600,'hoopstone-ring':100,'billiards-table':12000,'game-of-ur-board':6000,'poker-table':10000,'egg-box':2000,'tool-cabinet':1800,'ship-computer':16000,'ship-sensors':30000,'firefoam-popper':1500,'ship-cryptosleep-casket':SHIP_CASKET_CONTENT_277.coreWork,'ship-beam':SHIP_BEAM_CONTENT_276.coreWork,'ship-engine':SHIP_ENGINE_CONTENT_276.coreWork,'ship-reactor':65000,'cryptosleep-casket':3200,'fueled-smithy':3000,'electric-smithy':3000,brewery:2000,'fermenting-barrel':600,column:750,urn:500,'stele-large':8000,'stele-grand':16000,sarcophagus:2400,'torch-lamp':100,shelf:500,'small-shelf':250,bookcase:500,'small-bookcase':250,'spike-trap':3200,'ied-high-explosive':1400,'ied-incendiary':1400,'ied-emp':1400,'ied-smoke':1400,'ied-firefoam':1400,'ied-antigrain':1400,'electric-crematorium':4500,'double-bed':1500,'royal-bed':50000,'electric-smelter':3500,'sleeping-spot':0,'animal-sleeping-spot':0,'biofuel-refinery':2000,'chemfuel-generator':2500,'geothermal-generator':12000,'nutrient-paste-dispenser':2200,hopper:300,'orbital-beacon':800,'comms-console':2200,'deep-drill':10000,'ground-scanner':12000,'vitals-monitor':6000,'drug-lab':3500,'hydroponics-basin':2800,'mini-turret':1800,mortar:2000,'foam-turret':1800,'autocannon-turret':15000,'uranium-slug-turret':15000,'animal-flap':850,'tube-television':10000,telescope:0,sandbags:180,barricade:320,fence:70,'fence-gate':500,'pen-marker':600,'art-bench':2500,'small-sculpture':0,'large-sculpture':0,'grand-sculpture':0,'machining-table':3000,'fabrication-bench':5000,'hi-tech-research-bench':5000,'multi-analyzer':10000,grave:800,heater:1000,'wind-turbine':3300,'power-conduit':35,'waterproof-conduit':35,'hidden-conduit':280,'power-switch':200,battery:800,'solar-generator':2500,'fueled-stove':2000,'electric-stove':2000,'butcher-table':2000,'butcher-spot':0,cooler:1600,vent:400,'research-bench':2800,'tailor-bench':2000,'electric-tailor-bench':2500,'crafting-spot':0,'wood-generator':2500,'standing-lamp':300,'sun-lamp':330,'passive-cooler':200,door:850,autodoor:1100,stonecutter:2000,wall:135,bedroll:600,bed:800,'hospital-bed':2800,table:750,'table-square':1500,'table-long':3000,'table-large':3300,'couch':20000,'double-bedroll':1100,'double-sleeping-spot':0,'wall-lamp':330,stool:450,'dining-chair':8000,armchair:14000,'end-table':1000,dresser:2000,'flower-pot':250,campfire:200,horseshoes:100,'chess-table':8000};
const recipes=new Map<string,ConstructionRecipe>();
const MIXED_FURNITURE_MATERIALS=Object.freeze([...CONSTRUCTION_MATERIALS,...FURNITURE_METALS_474]);
/** Only actual construction-table keys participate in stuff recipes. Natural
 * Hive/GlowPod definitions retain their separate spawn/recovery path. */
function hasConstructionRecipeStats(kind:ConstructionObject['kind']):kind is keyof typeof costs {return Object.hasOwn(costs,kind)&&Object.hasOwn(work,kind);}
// Physical ingredient provenance for salvage and damage. A sculpture has no
// construction job: designation and save validation reject those jobs.
for(const kind of ['small-sculpture','large-sculpture','grand-sculpture'] as const)
  for(const material of ART_MATERIALS){
    const stats=BUILDING_MATERIALS[material],coreWork=Math.round(stats.workFactor+stats.workOffset);
    recipes.set(`${kind}:${material}`,Object.freeze({
      ingredients:Object.freeze([Object.freeze({item:material,quantity:costs[kind]})]),
      work:Math.ceil(coreWork/10),coreWork,
    }));
  }
for(const kind of Object.keys(JOB_DURATION) as JobKind[]) {
  if(kind==='firefoam-popper'){recipes.set('firefoam-popper:steel',FIREFOAM_CONTENT_290);continue;}
  // Schema 354: Metallic, Woody and Stony stuff plus the fixed costList
  // (Cloth then WoodLog); a wooden table merges its WoodLog with the stuff.
  if(isJoyTableKind354(kind)){
    const f=JOY_TABLES_354[kind];
    for(const material of MIXED_FURNITURE_MATERIALS){
      if(isUpholsteryMaterial(material))continue;
      const stats=BUILDING_MATERIALS[material],coreWork=Math.round(work[kind]*stats.workFactor+stats.workOffset);
      const amounts=new Map<ConstructionMaterial,number>([[material,costs[kind]]]);
      if(f.cloth)amounts.set('cloth' as ConstructionMaterial,f.cloth);
      if(f.wood)amounts.set('wood',(amounts.get('wood')??0)+f.wood);
      recipes.set(`${kind}:${material}`,Object.freeze({ingredients:Object.freeze([...amounts].map(([item,quantity])=>Object.freeze({item,quantity}))),work:Math.ceil(coreWork/10),coreWork}));
    }
    continue;
  }
  if(isAncientMonumentKind256(kind))continue;
  if(kind==='electric-crematorium'){for(const material of CONSTRUCTION_MATERIALS.filter(isBlockMaterial)){const stats=BUILDING_MATERIALS[material],coreWork=Math.round(4500*stats.workFactor+stats.workOffset);const ingredients:ConstructionCost[]=[{item:material,quantity:150},{item:'steel',quantity:20},{item:'component',quantity:2}];recipes.set(`${kind}:${material}`,Object.freeze({ingredients:Object.freeze(ingredients.map(c=>Object.freeze(c))),work:Math.ceil(coreWork/10),coreWork}));}continue;}
  if(kind==='bedroll'){for(const material of BEDROLL_MATERIALS_256){const coreWork=furnitureWorkToBuildCore('bedroll',material);recipes.set(`bedroll:${material}`,Object.freeze({ingredients:Object.freeze([Object.freeze({item:material,quantity:40})]),work:Math.ceil(coreWork/10),coreWork}));}continue;}
  // Schema 363 BedrollDouble: 85 Fabric/Leathery stuff, WorkToBuild 1100; WallLamp: 15 Steel, 330.
  if(kind==='double-bedroll'){for(const material of BEDROLL_MATERIALS_256){const coreWork=furnitureWorkToBuildCore('double-bedroll',material);recipes.set(`double-bedroll:${material}`,Object.freeze({ingredients:Object.freeze([Object.freeze({item:material,quantity:85})]),work:Math.ceil(coreWork/10),coreWork}));}continue;}
  // Schema 365 Couch: 200 Fabric/Leathery stuff, WorkToBuild 20000.
  if(kind==='animal-sleeping-box'){for(const material of BARRICADE_MATERIALS_382){const stats=barricadeStuff382(material)!,coreWork=Math.round(180*stats.work+stats.offset);recipes.set(`${kind}:${material}`,Object.freeze({ingredients:Object.freeze([Object.freeze({item:material,quantity:25})]),work:Math.ceil(coreWork/10),coreWork}));}continue;}
  if(kind==='animal-bed'){for(const material of BEDROLL_MATERIALS_256){const coreWork=furnitureWorkToBuildCore(kind,material);recipes.set(`${kind}:${material}`,Object.freeze({ingredients:Object.freeze([Object.freeze({item:material,quantity:40})]),work:Math.ceil(coreWork/10),coreWork}));}continue;}
  if(kind==='couch'){for(const material of BEDROLL_MATERIALS_256){const coreWork=furnitureWorkToBuildCore('couch',material);recipes.set(`couch:${material}`,Object.freeze({ingredients:Object.freeze([Object.freeze({item:material,quantity:200})]),work:Math.ceil(coreWork/10),coreWork}));}continue;}
  if(kind==='flood-light'){recipes.set('flood-light:steel',Object.freeze({ingredients:Object.freeze([Object.freeze({item:'steel' as const,quantity:50})]),work:60,coreWork:600}));continue;}
  if(kind==='wall-lamp'){recipes.set('wall-lamp:steel',Object.freeze({ingredients:Object.freeze([Object.freeze({item:'steel' as const,quantity:15})]),work:33,coreWork:330}));continue;}
  if(kind==='ornate-door'){
    for(const material of ornateDoorMaterials414){
      const costs=new Map<ConstructionMaterial,number>([[material,ORNATE_DOOR_414.stuff]]);
      costs.set('gold',(costs.get('gold')??0)+ORNATE_DOOR_414.gold);
      const stats=BUILDING_MATERIALS[material],coreWork=Math.round(ORNATE_DOOR_414.baseWork*stats.workFactor+stats.workOffset);
      recipes.set(`ornate-door:${material}`,Object.freeze({ingredients:Object.freeze([...costs].map(([item,quantity])=>Object.freeze({item,quantity}))),work:Math.ceil(coreWork/10),coreWork}));
    }
    continue;
  }
  if(kind==='watermill-generator'){recipes.set('watermill-generator:steel',Object.freeze({ingredients:Object.freeze([{item:'wood' as const,quantity:280},{item:'steel' as const,quantity:80},{item:'component' as const,quantity:3}].map(c=>Object.freeze(c))),work:400,coreWork:4000}));continue;}
  // Schema 641: Buildings_Special.xml costList (ComponentSpacer = advanced component); never built, only deconstructed.
  if(kind==='psychic-emanator'||kind==='vanometric-power-cell'||kind==='infinite-chemreactor'){const facts=SPECIAL_BUILDINGS_641[kind];recipes.set(`${kind}:steel`,Object.freeze({ingredients:Object.freeze([{item:'steel' as const,quantity:facts.steel},{item:'advanced-component' as const,quantity:facts.advancedComponents}].map(c=>Object.freeze(c))),work:Math.ceil(facts.workCore/10),coreWork:facts.workCore}));continue;}
  if(kind==='megascreen-television'){recipes.set('megascreen-television:steel',Object.freeze({ingredients:Object.freeze([{item:'steel' as const,quantity:260},{item:'component' as const,quantity:22}].map(c=>Object.freeze(c))),work:8000,coreWork:80000}));continue;}
  if(kind==='flatscreen-television'){recipes.set('flatscreen-television:steel',Object.freeze({ingredients:Object.freeze([{item:'steel' as const,quantity:140},{item:'component' as const,quantity:16}].map(c=>Object.freeze(c))),work:4000,coreWork:40000}));continue;}
  if(kind==='moisture-pump'){recipes.set('moisture-pump:steel',Object.freeze({ingredients:Object.freeze([{item:'steel' as const,quantity:75},{item:'component' as const,quantity:4}].map(c=>Object.freeze(c))),work:150,coreWork:1500}));continue;}
  if(kind==='wall-torch'){recipes.set('wall-torch:wood',Object.freeze({ingredients:Object.freeze([Object.freeze({item:'wood' as const,quantity:WALL_TORCH_413.wood})]),work:10,coreWork:WALL_TORCH_413.coreWork}));continue;}
  if(kind==='torch-lamp'){recipes.set('torch-lamp:wood',Object.freeze({ingredients:Object.freeze([Object.freeze({item:'wood' as const,quantity:20})]),work:10,coreWork:100}));continue;}
  if(kind==='vent'){recipes.set('vent:steel',Object.freeze({ingredients:Object.freeze([Object.freeze({item:'steel' as const,quantity:30})]),work:40,coreWork:400}));continue;}
  if(kind==='brewery'||kind==='fermenting-barrel'){const ingredients:ConstructionCost[]=[{item:'wood',quantity:kind==='brewery'?120:30},{item:'steel',quantity:kind==='brewery'?30:10}];recipes.set(`${kind}:wood`,Object.freeze({ingredients:Object.freeze(ingredients.map(c=>Object.freeze(c))),work:work[kind]/10,coreWork:work[kind]}));continue;}
  if(isShipCasketKind277(kind)){recipes.set(`${kind}:steel`,SHIP_CASKET_CONTENT_277);continue;}
  if(isShipAddedKind276(kind)){recipes.set(`${kind}:steel`,SHIP_ADDED_CONTENT_276[kind]);continue;}
  if(isShipComputerSensorsKind298(kind)){const facts=SHIP_COMPUTER_SENSORS_CONTENT_298[kind];recipes.set(`${kind}:steel`,Object.freeze({ingredients:facts.ingredients,work:facts.work,coreWork:facts.coreWork}));continue;}
  if(kind==='ship-reactor'){recipes.set('ship-reactor:steel',SHIP_REACTOR_CONSTRUCTION_275);continue;}
  if(kind==='cryptosleep-casket'){recipes.set('cryptosleep-casket:steel',CRYPTOSLEEP_CONSTRUCTION_271);continue;}
  if(kind==='fueled-smithy'||kind==='electric-smithy'){const ingredients:ConstructionCost[]=[{item:'steel',quantity:100},...(kind==='electric-smithy'?[{item:'component' as const,quantity:3}]:[])];recipes.set(`${kind}:steel`,Object.freeze({ingredients:Object.freeze(ingredients.map(c=>Object.freeze(c))),work:300,coreWork:3000}));continue;}
  if(kind==='geothermal-generator'){const ingredients:ConstructionCost[]=[{item:'steel',quantity:340},{item:'component',quantity:8}];recipes.set(`${kind}:steel`,Object.freeze({ingredients:Object.freeze(ingredients.map(c=>Object.freeze(c))),work:1200,coreWork:12000}));continue;}
  if(kind==='electric-smelter'){const ingredients:ConstructionCost[]=[{item:'steel',quantity:170},{item:'component',quantity:2}];recipes.set(`${kind}:steel`,Object.freeze({ingredients:Object.freeze(ingredients.map(c=>Object.freeze(c))),work:350,coreWork:3500}));continue;}
  if(kind==='biofuel-refinery'||kind==='chemfuel-generator'){const ingredients:ConstructionCost[]=[{item:'steel',quantity:costs[kind]},{item:'component',quantity:3}];recipes.set(`${kind}:steel`,Object.freeze({ingredients:Object.freeze(ingredients.map(c=>Object.freeze(c))),work:work[kind]/10,coreWork:work[kind]}));continue;}
  if(kind==='nutrient-paste-dispenser'||kind==='hopper'){const ingredients:ConstructionCost[]=[{item:'steel',quantity:costs[kind]},...(kind==='nutrient-paste-dispenser'?[{item:'component' as const,quantity:3}]:[])];recipes.set(`${kind}:steel`,Object.freeze({ingredients:Object.freeze(ingredients.map(c=>Object.freeze(c))),work:work[kind]/10,coreWork:work[kind]}));continue;}
  if(kind==='orbital-beacon'||kind==='comms-console'){
    const ingredients:ConstructionCost[]=[{item:'steel',quantity:costs[kind]},{item:'component',quantity:kind==='orbital-beacon'?1:4}];
    recipes.set(`${kind}:steel`,Object.freeze({ingredients:Object.freeze(ingredients.map(c=>Object.freeze(c))),work:work[kind]/10,coreWork:work[kind]}));continue;
  }
  if(isTransportBuilding409(kind)){
    const ingredients:ConstructionCost[]=[{item:'steel',quantity:costs[kind]},{item:'component',quantity:1}];
    recipes.set(`${kind}:steel`,Object.freeze({ingredients:Object.freeze(ingredients.map(c=>Object.freeze(c))),work:work[kind]/10,coreWork:work[kind]}));continue;
  }
  if(kind==='long-range-scanner'){
    const ingredients:ConstructionCost[]=[{item:'steel',quantity:200},{item:'component',quantity:6},{item:'advanced-component',quantity:2}];
    recipes.set(`${kind}:steel`,Object.freeze({ingredients:Object.freeze(ingredients.map(c=>Object.freeze(c))),work:1000,coreWork:10000}));continue;
  }
  if(kind==='deep-drill'||kind==='ground-scanner'){
    const ingredients:ConstructionCost[]=kind==='deep-drill'?[{item:'steel',quantity:100},{item:'component',quantity:2}]
      :[{item:'steel',quantity:150},{item:'component',quantity:4},{item:'advanced-component',quantity:1}];
    recipes.set(`${kind}:steel`,Object.freeze({ingredients:Object.freeze(ingredients.map(c=>Object.freeze(c))),work:work[kind]/10,coreWork:work[kind]}));continue;
  }
  // Schema 355 Core ToolCabinet: 200 Steel without stuff, WorkToBuild 1800.
  // Schema 357 TrapIED_*: two shells of its kind without stuff, WorkToBuild 1400.
  if(isIedTrapKind357(kind)){recipes.set(`${kind}:steel`,Object.freeze({ingredients:Object.freeze([Object.freeze({item:IED_TRAPS_357[kind].shell,quantity:isIedSpecial412(kind)?IED_SPECIAL_412[kind].shellCount:IED_COMMON_357.shellCount})]),work:IED_COMMON_357.work,coreWork:IED_COMMON_357.coreWork}));continue;}
  // Schema 374 Core EggBox: 20 Metallic or Woody stuff, WorkToBuild 2000 × the stuff factor.
  if(kind==='egg-box'){for(const material of EGG_BOX_MATERIALS_374){const stats=BUILDING_MATERIALS[material],coreWork=Math.round(work[kind]*stats.workFactor+stats.workOffset);recipes.set(`egg-box:${material}`,Object.freeze({ingredients:Object.freeze([Object.freeze({item:material,quantity:costs[kind]})]),work:Math.ceil(coreWork/10),coreWork}));}continue;}
  if(kind==='tool-cabinet'){recipes.set('tool-cabinet:steel',Object.freeze({ingredients:Object.freeze([Object.freeze({item:'steel' as const,quantity:200})]),work:180,coreWork:1800}));continue;}
  if(kind==='vitals-monitor'){recipes.set('vitals-monitor:steel',Object.freeze({ingredients:Object.freeze([{item:'steel' as const,quantity:50},{item:'component' as const,quantity:3}].map(c=>Object.freeze(c))),work:600,coreWork:6000}));continue;}
  if(kind==='hydroponics-basin'){recipes.set('hydroponics-basin:steel',Object.freeze({ingredients:Object.freeze([{item:'steel' as const,quantity:100},{item:'component' as const,quantity:1}].map(c=>Object.freeze(c))),work:280,coreWork:2800}));continue;}
  if(kind==='animal-flap'){
    for(const material of BEDROLL_MATERIALS_256){
      const stats=BUILDING_MATERIALS[material],coreWork=Math.round(work[kind]*stats.workFactor+stats.workOffset);
      recipes.set(`${kind}:${material}`,Object.freeze({ingredients:Object.freeze([{item:material,quantity:25}]),work:Math.ceil(coreWork/10),coreWork}));
    }
    continue;
  }
  if(kind==='rocket-swarm-turret'){
    const ingredients=[{item:'steel',quantity:200},{item:'plasteel',quantity:20},{item:'component',quantity:2},{item:'chemfuel',quantity:180}] as const;
    recipes.set('rocket-swarm-turret:steel',Object.freeze({ingredients:Object.freeze(ingredients.map(i=>Object.freeze(i))),work:1000,coreWork:10000}));continue;
  }
  if(kind==='uranium-slug-turret'){
    const ingredients:ConstructionCost[]=[{item:'steel',quantity:300},{item:'plasteel',quantity:30},{item:'uranium',quantity:60},{item:'component',quantity:6}];
    recipes.set('uranium-slug-turret:steel',Object.freeze({ingredients:Object.freeze(ingredients),work:1500,coreWork:15000}));continue;
  }
  if(kind==='autocannon-turret'){
    recipes.set('autocannon-turret:steel',Object.freeze({ingredients:Object.freeze([{item:'steel' as const,quantity:350},{item:'plasteel' as const,quantity:40},{item:'component' as const,quantity:6}]),work:1500,coreWork:15000}));continue;
  }
  if(kind==='foam-turret'){
    for(const material of FOAM_TURRET_METALS_406){
      const stats=BUILDING_MATERIALS[material],coreWork=Math.round(work[kind]*stats.workFactor+stats.workOffset);
      const ingredients:ConstructionCost[]=[{item:'steel',quantity:material==='steel'?100:70},{item:'component',quantity:3},{item:'chemfuel',quantity:140}];
      if(material!=='steel')ingredients.push({item:material,quantity:30});
      recipes.set(`${kind}:${material}`,Object.freeze({ingredients:Object.freeze(ingredients),work:Math.ceil(coreWork/10),coreWork}));
    }
    continue;
  }
  if(kind==='mortar'){recipes.set('mortar:steel',Object.freeze({ingredients:Object.freeze([{item:'steel' as const,quantity:50},{item:'component' as const,quantity:6},{item:'reinforced-barrel' as const,quantity:1}]),work:200,coreWork:2000}));continue;}
  if(kind==='mini-turret'){recipes.set('mini-turret:steel',Object.freeze({ingredients:Object.freeze([{item:'steel' as const,quantity:100},{item:'component' as const,quantity:3}].map(c=>Object.freeze(c))),work:180,coreWork:1800}));continue;}
  if(kind==='tube-television'){recipes.set('tube-television:steel',Object.freeze({ingredients:Object.freeze([{item:'steel' as const,quantity:80},{item:'component' as const,quantity:4}].map(c=>Object.freeze(c))),work:1000,coreWork:10000}));continue;}
  if(kind==='sandbags'){for(const material of BEDROLL_MATERIALS_256)recipes.set(`sandbags:${material}`,Object.freeze({ingredients:Object.freeze([Object.freeze({item:material,quantity:5})]),work:18,coreWork:180}));continue;}
  if(kind==='barricade'){
    for(const material of BARRICADE_MATERIALS_382){const facts=barricadeStuff382(material)!,coreWork=Math.round(BARRICADE_382.work*facts.work+facts.offset);recipes.set(`${kind}:${material}`,Object.freeze({ingredients:Object.freeze([Object.freeze({item:material,quantity:BARRICADE_382.cost})]),work:Math.ceil(coreWork/10),coreWork}));}continue;
  }
  if(isBookcaseKind383(kind)){
    const bookcase=BOOKCASE_FACTS_383[kind];
    for(const material of BARRICADE_MATERIALS_382){const facts=barricadeStuff382(material)!,coreWork=Math.round(bookcase.coreWork*facts.work+facts.offset);recipes.set(`${kind}:${material}`,Object.freeze({ingredients:Object.freeze([Object.freeze({item:material,quantity:bookcase.stuff})]),work:Math.ceil(coreWork/10),coreWork}));}continue;
  }
  if(kind==='hospital-bed'){
    for(const material of ['steel',...FURNITURE_METALS_474] as const){
      const amounts=new Map<ConstructionMaterial,number>([[material,40]]);
      amounts.set('steel',(amounts.get('steel')??0)+80);
      const ingredients:ConstructionCost[]=[...amounts].map(([item,quantity])=>Object.freeze({item,quantity}));
      ingredients.push(Object.freeze({item:'component',quantity:5}));
      const coreWork=Math.round(furnitureWorkToBuildCore(kind,material));
      recipes.set(kind+':'+material,Object.freeze({ingredients:Object.freeze(ingredients),work:Math.ceil(coreWork/10),coreWork}));
    }
    continue;
  }
  if(kind==='lay-floor'||kind==='remove-floor'||kind==='build-bridge'||kind==='remove-bridge')continue;
  // Sculptures are finished furniture delivered by an art bill, never plans.
  if(kind==='small-sculpture'||kind==='large-sculpture'||kind==='grand-sculpture')continue;
  if(kind==='drug-lab'){
    for(const material of ['wood','steel'] as const){
      const stats=BUILDING_MATERIALS[material],coreWork=Math.round(work[kind]*stats.workFactor+stats.workOffset);
      const ingredients:ConstructionCost[]=material==='steel'?[{item:'steel',quantity:125},{item:'component',quantity:6}]
        :[{item:material,quantity:50},{item:'steel',quantity:75},{item:'component',quantity:6}];
      recipes.set(`${kind}:${material}`,Object.freeze({ingredients:Object.freeze(ingredients.map(c=>Object.freeze(c))),work:Math.ceil(coreWork/10),coreWork}));
    }
    continue;
  }
  if(kind==='art-bench'){
    for(const material of ['wood','steel'] as const){
      const amounts=new Map<ConstructionMaterial,number>([[material,75],['steel',50]]);
      if(material==='steel')amounts.set('steel',125);
      const stats=BUILDING_MATERIALS[material],coreWork=Math.round(work[kind]*stats.workFactor+stats.workOffset);
      const ingredients=Object.freeze([...amounts].map(([item,quantity])=>Object.freeze({item,quantity})));
      recipes.set(`${kind}:${material}`,Object.freeze({ingredients,work:Math.ceil(coreWork/10),coreWork}));
    }
    continue;
  }
  if(kind==='grave'){recipes.set('grave:legacy',Object.freeze({ingredients:[],work:80,coreWork:800}));continue;}
  if(kind==='hi-tech-research-bench'||kind==='multi-analyzer'||kind==='fabrication-bench'){
    const ingredients:ConstructionCost[]=kind==='hi-tech-research-bench'
      ?[{item:'steel',quantity:250},{item:'component',quantity:10}]
      :kind==='multi-analyzer'
        ?[{item:'steel',quantity:40},{item:'plasteel',quantity:50},{item:'gold',quantity:20},{item:'component',quantity:8}]
        :[{item:'steel',quantity:200},{item:'component',quantity:12},{item:'advanced-component',quantity:2}];
    recipes.set(`${kind}:steel`,Object.freeze({ingredients:Object.freeze(ingredients.map(c=>Object.freeze(c))),work:work[kind]/10,coreWork:work[kind]}));continue;
  }
  if(kind==='machining-table'||kind==='heater'||kind==='wind-turbine'||kind==='power-conduit'||kind==='waterproof-conduit'||kind==='hidden-conduit'||kind==='power-switch'||kind==='battery'||kind==='solar-generator'){
    const components=kind==='machining-table'?5:kind==='heater'?1:kind==='wind-turbine'?2:kind==='power-switch'?1:kind==='battery'?2:kind==='solar-generator'?3:0;
    const ingredients:ConstructionCost[]=[{item:'steel',quantity:costs[kind]},...(components?[{item:'component' as const,quantity:components}]:[])];
    recipes.set(`${kind}:steel`,Object.freeze({ingredients:Object.freeze(ingredients.map(c=>Object.freeze(c))),work:work[kind]/10,coreWork:work[kind]}));continue;
  }
  if(kind==='fueled-stove'||kind==='electric-stove'||kind==='butcher-table'){
    const material=kind==='butcher-table'?'wood':'steel';
    const ingredients:ConstructionCost[]=[{item:material,quantity:costs[kind]},...(kind==='electric-stove'?[{item:'component' as const,quantity:2}]:[])];
    const coreWork=work[kind]*BUILDING_MATERIALS[material].workFactor;
    recipes.set(`${kind}:${material}`,Object.freeze({ingredients:Object.freeze(ingredients.map(c=>Object.freeze(c))),work:coreWork/10,coreWork}));continue;
  }
  if(kind==='electric-tailor-bench')for(const material of ['wood','steel'] as const){const amounts=new Map<ConstructionMaterial,number>([[material,75],['steel',50]]);const ingredients:ConstructionCost[]=[...amounts].map(([item,quantity])=>Object.freeze({item,quantity}));ingredients.push(Object.freeze({item:'component',quantity:2}));const stats=BUILDING_MATERIALS[material],coreWork=Math.round(work[kind]*stats.workFactor+stats.workOffset);recipes.set(`${kind}:${material}`,Object.freeze({ingredients:Object.freeze(ingredients),work:Math.ceil(coreWork/10),coreWork}));}
  if(kind==='marriage-spot'||kind==='party-spot'||kind==='caravan-packing-spot'||kind==='sleeping-spot'||kind==='double-sleeping-spot'||kind==='animal-sleeping-spot'||kind==='crafting-spot'||kind==='butcher-spot'){recipes.set(`${kind}:legacy`,Object.freeze({ingredients:[],work:0,coreWork:0}));continue;}
  if(kind==='cooler'||kind==='wood-generator'||kind==='standing-lamp'||kind==='sun-lamp') {
    const ingredients:readonly ConstructionCost[]=kind==='cooler'?[{item:'steel',quantity:90},{item:'component',quantity:3}]:kind==='wood-generator'?[{item:'steel',quantity:100},{item:'component',quantity:2}]:[{item:'steel',quantity:costs[kind]}];
    recipes.set(`${kind}:steel`,Object.freeze({ingredients:Object.freeze(ingredients.map(c=>Object.freeze(c))),work:work[kind]/10,coreWork:work[kind]}));continue;
  }
  if(kind!=='research-bench'&&kind!=='tailor-bench'&&kind!=='electric-tailor-bench'&&kind!=='stonecutter'&&kind!=='passive-cooler'&&kind!=='armchair'&&kind!=='autodoor')recipes.set(`${kind}:legacy`,Object.freeze({ingredients:Object.freeze(JOB_WOOD_COST[kind]?[Object.freeze({item:'wood' as const,quantity:JOB_WOOD_COST[kind]})]:[]),work:JOB_DURATION[kind],coreWork:JOB_DURATION[kind]*10}));
  if(kind==='armchair'){for(const material of BEDROLL_MATERIALS_256){const coreWork=furnitureWorkToBuildCore(kind,material);recipes.set(`${kind}:${material}`,Object.freeze({ingredients:Object.freeze([Object.freeze({item:material,quantity:110})]),work:Math.ceil(coreWork/10),coreWork}));}continue;}
  if(kind in STRUCTURE_DEFINITIONS&&hasConstructionRecipeStats(kind))for(const material of isHabitatFurnitureKind(kind)||kind==='horseshoes'?MIXED_FURNITURE_MATERIALS:CONSTRUCTION_MATERIALS) {
    // Only the actual Stony furniture catalogue is broadened by prospective jade.
    const extraMetal=isFurnitureMetal474(material);
    if((material==='jade'||extraMetal)&&!(kind==='horseshoes'&&extraMetal)&&(!isHabitatFurnitureKind(kind)||!materialAllowed(kind,material)))continue;
    if(kind==='electric-tailor-bench'||isUpholsteryMaterial(material)||(kind==='campfire'||kind==='passive-cooler')&&material!=='wood'||(kind==='stonecutter'||kind==='tailor-bench')&&isBlockMaterial(material)||kind==='dining-chair'&&isBlockMaterial(material))continue;
    const k=kind;
    const stats=BUILDING_MATERIALS[material];
    const coreWork=material==='jade'&&isHabitatFurnitureKind(k)?furnitureWorkToBuildCore(k,material):Math.round(k==='campfire'||k==='passive-cooler'?work[k]:work[k]*stats.workFactor+stats.workOffset);
    const amounts=new Map<ConstructionMaterial,number>([[material,costs[k]]]);
    if(k==='research-bench')amounts.set('steel',(amounts.get('steel')??0)+25);
    if(k==='stonecutter')amounts.set('steel',(amounts.get('steel')??0)+30);
    if(k==='autodoor')amounts.set('steel',(amounts.get('steel')??0)+40);
    if(k==='royal-bed')amounts.set('gold',(amounts.get('gold')??0)+ROYAL_BED_GOLD_552);
    const ingredients:ConstructionCost[]=[...amounts].map(([item,quantity])=>Object.freeze({item,quantity}));
    if(k==='autodoor')ingredients.push(Object.freeze({item:'component',quantity:2}));
    recipes.set(`${kind}:${material}`,Object.freeze({ingredients:Object.freeze(ingredients),work:Math.ceil(coreWork/10),coreWork}));
  }
}
// Add pairs prospectively; the historical electric steel key remains intact.
for(const kind of Object.keys(WORKBENCH_STUFF_FACTS_483) as (keyof typeof WORKBENCH_STUFF_FACTS_483)[]){
 const facts=WORKBENCH_STUFF_FACTS_483[kind];
 for(const material of ['steel','jade',...WORKBENCH_METALS_483] as const)if(additionalWorkbenchStuff483(kind,material)){
  const amounts=new Map<ItemId,number>([[material,facts.stuff]]);
  if(facts.wood)amounts.set('wood',(amounts.get('wood')??0)+facts.wood);
  if(facts.steel)amounts.set('steel',(amounts.get('steel')??0)+facts.steel);
  if(facts.components)amounts.set('component',facts.components);
  const stats=BUILDING_MATERIALS[material],coreWork=Math.round(facts.work*stats.workFactor+stats.workOffset);
  recipes.set(`${kind}:${material}`,Object.freeze({ingredients:Object.freeze([...amounts].map(([item,quantity])=>Object.freeze({item,quantity}))),work:Math.ceil(coreWork/10),coreWork}));
 }
}
// Schema 553: metals and jade of the thirteen stuffable buildings, prospectively.
for(const kind of Object.keys(STUFF_BUILDING_FACTS_553) as (keyof typeof STUFF_BUILDING_FACTS_553)[])for(const material of STUFF_BUILDING_MATERIALS_553)if(additionalStuff553(kind,material)){
 const coreWork=stuffBuilding553CoreWork(kind,material);
 recipes.set(`${kind}:${material}`,Object.freeze({ingredients:stuffBuilding553Ingredients(kind,material),work:Math.ceil(coreWork/10),coreWork}));
}
// Schema 554: Core CostListAdjusted divides CostStuffCount by VolumePerUnit, so
// silver and gold pay ten times their stuff count. A fixed cost of the same
// item (royal bed and ornate door gold) is what a non-precious stuff pays.
{
 const fixedCost=(kind:string,item:ItemId):number=>{
  for(const ref of ['plasteel','uranium','steel','wood'] as const){const r=recipes.get(`${kind}:${ref}`);if(r)return r.ingredients.find(c=>c.item===item)?.quantity??0;}
  return 0;
 };
 for(const [key,recipe] of recipes){
  const cut=key.lastIndexOf(':'),material=key.slice(cut+1);
  if(!isSmallVolumeStuff554(material))continue;
  const extra=fixedCost(key.slice(0,cut),material);
  recipes.set(key,Object.freeze({...recipe,ingredients:Object.freeze(recipe.ingredients.map(c=>c.item===material?Object.freeze({item:c.item,quantity:stuffCount554(material,c.quantity-extra)+extra}):c))}));
 }
}
export function validConstructionMaterial(kind:unknown,material:unknown,version:number=SCHEMA_VERSION):boolean {
  if(additionalWorkbenchStuff483(kind,material))return version>=WORKBENCH_STUFF_SCHEMA_483;
  if(additionalStuff553(kind,material))return version>=STUFF_BUILDINGS_SCHEMA_553;
  if(isFurnitureMetal474(material)){
    if(isMetalLeisureKind(kind))return version>=LEISURE_METALS_SCHEMA&&recipes.has(`${kind}:${material}`);
    if(expandedFurnitureMetal474(kind,material))return version>=474&&recipes.has(`${kind}:${material}`);
  }
  if(isCrater439(kind))return version>=439&&material===undefined;
  if(isBookcaseKind383(kind))return version>=383&&isBarricadeMaterial382(material);
  if(version<454&&material==='sheep-wool')return false;
  if(version<403&&material==='patchleather')return false;
  if(version<422&&material==='humanleather'||version<383&&isSpecialTextileMaterial383(material))return false;
  if(kind==='barricade')return version>=382&&isBarricadeMaterial382(material);
  if(isJoyTableKind354(kind))return isJoyTablesSchema354(version)&&typeof material==='string'&&!isUpholsteryMaterial(material as ConstructionMaterial)&&recipes.has(`${kind}:${material}`);
  if(isShipComputerSensorsKind298(kind))return isSchema298OrLater(version)&&material==='steel';
  if(kind==='firefoam-popper')return (version===290||(version===291||(version===292||(version===293||(version===294||(version===295||(version===296||isCorePhysicalSchema297(version))))))))&&material==='steel';
  if(isShipCasketKind277(kind))return isSchema277OrLater(version)&&material==='steel';
  if(isShipAddedKind276(kind))return isSchema276OrLater(version)&&material==='steel';
  if(kind==='ship-reactor')return isSchema275OrLater(version)&&material==='steel';
  if(kind==='cryptosleep-casket')return isSchema271OrLater(version)&&material==='steel';
  if(kind==='ancient-cryptosleep-casket')return version>=256&&material===undefined;
  if(isAncientMonumentKind256(kind))return ancientMonumentMaterial256(kind,material,version);
  if(kind==='active-mech-drop-pod')return version>=424&&material===undefined;
  if(kind==='ship-chunk')return version>=256&&material===undefined;
  if(isCaveHiveKind256(kind))return version>=256&&material===undefined;
  if(isLocalRoadProp256(kind))return version>=256&&material===undefined;
  if(isAncientRuin630(kind))return version>=ancientRuinSince630(kind)&&material===undefined;
  if(kind==='grand-sculpture'&&version<427)return false;
  if(isAnimalFurnitureKind440(kind))return version>=440&&(kind==='animal-sleeping-box'?isBarricadeMaterial382(material):materialAllowed(kind,material))&&recipes.has(`${kind}:${material}`);
  if(material==='jade')return version>=256&&(kind==='small-sculpture'||kind==='large-sculpture'||kind==='grand-sculpture'||isHabitatFurnitureKind(kind)&&materialAllowed(kind,material))&&recipes.has(`${kind}:${material}`);
  if(kind==='bedroll')return version>=256&&(material!=='devilstrand'||version>=358)&&materialAllowed('bedroll',material);
  if(kind==='double-bedroll')return isFurnitureCSchema363(version)&&materialAllowed('double-bedroll',material);
  if(kind==='couch')return isStrawCouchSchema365(version)&&materialAllowed('couch',material);
  if(kind==='table-large')return isFurnitureCSchema363(version)&&typeof material==='string'&&recipes.has(`${kind}:${material}`);
  if(kind==='flood-light')return version>=434&&material==='steel';
  if(kind==='wall-lamp')return isFurnitureCSchema363(version)&&material==='steel';
  if(kind==='double-sleeping-spot')return isFurnitureCSchema363(version)&&material===undefined;
  if(kind==='ornate-door')return version>=414&&ornateDoorMaterial414(material);
  if(kind==='rocket-swarm-turret')return version>=414&&material==='steel';
  if(kind==='watermill-generator')return version>=414&&material==='steel';
  if(kind==='megascreen-television')return version>=442&&material==='steel';
  if(kind==='psychic-emanator'||kind==='vanometric-power-cell'||kind==='infinite-chemreactor')return version>=641&&material==='steel';
  if(kind==='flatscreen-television')return version>=413&&material==='steel';
  if(kind==='moisture-pump')return version>=413&&material==='steel';
  if(kind==='wall-torch')return version>=413&&material==='wood';
  if(kind==='torch-lamp')return version>=249&&material==='wood';
  if(kind==='shelf'||kind==='small-shelf')return version>=229&&materialAllowed(kind,material);
  if(kind==='double-bed')return version>=224&&materialAllowed('double-bed',material);
  if(kind==='royal-bed')return version>=ROYAL_BED_SCHEMA_552&&materialAllowed('royal-bed',material);
  if(kind==='electric-crematorium')return version>=225&&typeof material==='string'&&isBlockMaterial(material as ConstructionMaterial)&&recipes.has(`${kind}:${material}`);
  if(kind==='brewery'||kind==='fermenting-barrel')return version>=265&&material==='wood';
  if(kind==='fueled-smithy'||kind==='electric-smithy')return version>=267&&material==='steel';
  if(kind==='geothermal-generator')return version>=264&&material==='steel';
  if(kind==='electric-smelter')return version>=222&&material==='steel';
  if(kind==='biofuel-refinery'||kind==='chemfuel-generator')return version>=218&&material==='steel';
  if(kind==='nutrient-paste-dispenser'||kind==='hopper')return version>=217&&material==='steel';
  if(kind==='orbital-beacon'||kind==='comms-console')return version>=216&&material==='steel';
  if(isTransportBuilding409(kind))return version>=409&&material==='steel';
  if(kind==='long-range-scanner')return version>=412&&material==='steel';
  if(kind==='deep-drill'||kind==='ground-scanner')return version>=215&&material==='steel';
  if(kind==='tool-cabinet')return version>=355&&material==='steel';
  if(kind==='egg-box')return isEggBoxSchema374(version)&&isEggBoxMaterial374(material);
  if(isIedTrapKind357(kind))return iedAvailable(kind,version)&&material==='steel';
  if(kind==='vitals-monitor')return version>=211&&material==='steel';
  if(kind==='hydroponics-basin')return version>=203&&material==='steel';
  if(kind==='spike-trap')return version>=226&&typeof material==='string'&&!isUpholsteryMaterial(material)&&recipes.has(`${kind}:${material}`);
  if(kind==='animal-flap')return version>=406&&isUpholsteryMaterial(material);
  if(kind==='autocannon-turret')return version>=406&&material==='steel';
  if(kind==='uranium-slug-turret')return version>=410&&material==='steel';
  if(kind==='foam-turret')return version>=406&&(FOAM_TURRET_METALS_406 as readonly unknown[]).includes(material);
  if(kind==='mortar')return version>=404&&material==='steel';
  if(kind==='mini-turret')return version>=193&&material==='steel';
  if(kind==='tube-television')return version>=190&&material==='steel';
  if(kind==='sandbags')return version>=189&&(material==='cloth'||version>=383&&isUpholsteryMaterial(material));
  if(kind==='hospital-bed')return version>=187&&material==='steel';
  if(kind==='sun-lamp')return version>=177&&material==='steel';
  if(kind==='chess-table')return version>=122&&typeof material==='string'&&(CONSTRUCTION_MATERIALS as readonly string[]).includes(material)&&recipes.has(`${kind}:${material}`);
  if(kind==='autodoor')return version>=143&&typeof material==='string'&&recipes.has(`${kind}:${material}`);
  if(kind==='fence'||kind==='fence-gate'||kind==='pen-marker')return version>=119&&typeof material==='string'&&recipes.has(`${kind}:${material}`);
  if(kind==='drug-lab')return version>=206&&(material==='wood'||material==='steel');
  if(kind==='art-bench')return version>=104&&(material==='wood'||material==='steel');
  if(kind==='small-sculpture'||kind==='large-sculpture'||kind==='grand-sculpture')return version>=104&&isSculptureMaterial(material)&&(version>=METAL_CRAFTS_SCHEMA_554||!isFurnitureMetal474(material));
  if(kind==='fabrication-bench'||kind==='hi-tech-research-bench'||kind==='multi-analyzer')return version>=123&&material==='steel';
  if(kind==='machining-table')return version>=101&&material==='steel';
  if(kind==='build-bridge'||kind==='remove-bridge')return version>=247&&material===undefined;
  if(kind==='grave'||kind==='lay-floor'||kind==='remove-floor')return version>=89&&material===undefined;
  if(kind==='heater'||kind==='wind-turbine')return version>=87&&material==='steel';
  if(kind==='waterproof-conduit')return version>=472&&material==='steel';
  if(kind==='hidden-conduit')return version>=382&&material==='steel';
  if(kind==='power-conduit'||kind==='power-switch'||kind==='battery'||kind==='solar-generator')return version>=85&&material==='steel';
  if(kind==='fueled-stove'||kind==='electric-stove'||kind==='butcher-table')return version>=84&&material===(kind==='butcher-table'?'wood':'steel');
  if(kind==='vent')return version>=244&&material==='steel';
  if(kind==='cooler')return version>=75&&material==='steel';
  if(kind==='research-bench'||kind==='tailor-bench')return version>=73&&typeof material==='string'&&recipes.has(`${kind}:${material}`);
  if(kind==='armchair')return version>=90&&(material==='cloth'||material==='light-leather'||version>=383&&isUpholsteryMaterial(material));
  if(kind==='electric-tailor-bench'||kind==='dining-chair'||kind==='end-table'||kind==='dresser'||kind==='table-square'||kind==='table-long'||kind==='flower-pot')return version>=90&&typeof material==='string'&&recipes.has(`${kind}:${material}`);
  if(kind==='sleeping-spot')return version>=232&&material===undefined;
  if(kind==='animal-sleeping-spot')return version>=221&&material===undefined;
  if(kind==='marriage-spot'||kind==='party-spot')return version>=412&&material===undefined;
  if(kind==='caravan-packing-spot')return version>=409&&material===undefined;
  if(kind==='crafting-spot')return material===undefined;
  if(kind==='wood-generator'||kind==='standing-lamp')return version>=42&&material==='steel';
  if(kind==='passive-cooler')return version>=40&&material==='wood';
  return material===undefined||typeof kind==='string'&&typeof material==='string'&&(CONSTRUCTION_MATERIALS as readonly string[]).includes(material)&&(version>=33||!isBlockMaterial(material))&&recipes.has(`${kind}:${material}`);
}
const SOFT_STUFF_CHOICES383:readonly ConstructionMaterial[]=Object.freeze(['cloth',...BEDROLL_MATERIALS_256.filter(m=>m!=='cloth')]);
export const constructionMaterials=(kind:string):readonly ConstructionMaterial[]=>kind==='ornate-door'?ornateDoorMaterials414:kind==='animal-sleeping-box'||kind==='barricade'||isBookcaseKind383(kind)?BARRICADE_MATERIALS_382:kind==='armchair'||kind==='sandbags'||kind==='animal-flap'?SOFT_STUFF_CHOICES383:kind==='animal-bed'||kind==='bedroll'||kind==='double-bedroll'||kind==='couch'?BEDROLL_MATERIALS_256:(isHabitatFurnitureKind(kind)||isMetalLeisureKind(kind)||workbenchStuffKind483(kind)||stuffBuildingKind553(kind)?MIXED_FURNITURE_MATERIALS:CONSTRUCTION_MATERIALS).filter(material=>validConstructionMaterial(kind,material));
/** Schema 311: Core constructionSkillPrerequisite of the wood-fired (4) and
 * chemfuel (6) generators, which required none here before. */
export const constructionSkillRequired=(kind:unknown,version:number=SCHEMA_VERSION):number=>kind==='rocket-swarm-turret'&&version>=414?5:kind==='ornate-door'&&version>=414?5:kind==='watermill-generator'&&version>=414?6:kind==='flatscreen-television'&&version>=413?8:kind==='moisture-pump'&&version>=413?6:isTransportBuilding409(kind)&&version>=409?6:isJoyTableKind354(kind)?JOY_TABLES_354[kind].constructionSkill:Number(version)>=311&&kind==='wood-generator'?4:Number(version)>=311&&kind==='chemfuel-generator'?6:isShipComputerSensorsKind298(kind)?SHIP_COMPUTER_SENSORS_CONTENT_298[kind].constructionSkill:kind==='tool-cabinet'&&Number(version)>=355?4:isIedTrapKind357(kind)?IED_COMMON_357.constructionSkill:kind==='firefoam-popper'?5:kind==='cryptosleep-casket'?CRYPTOSLEEP_PHYSICS_271.constructionSkill:kind==='electric-smithy'?5:kind==='fueled-smithy'?4:kind==='sarcophagus'?5:kind==='spike-trap'?3:kind==='electric-crematorium'||kind==='electric-smelter'||kind==='biofuel-refinery'?4:kind==='nutrient-paste-dispenser'?5:kind==='comms-console'?5:kind==='drug-lab'?4:kind==='autocannon-turret'||kind==='uranium-slug-turret'?6:kind==='mini-turret'||kind==='mortar'||kind==='foam-turret'?5:kind==='tube-television'?7:kind==='autodoor'?6:kind==='cooler'?5:kind==='electric-stove'||kind==='electric-tailor-bench'||kind==='machining-table'?4:kind==='fabrication-bench'||kind==='hi-tech-research-bench'?6:kind==='multi-analyzer'?8:isHabitatFurnitureKind(kind)?FURNITURE_DEFINITIONS[kind].constructionSkill:powerConstructionSkill(kind as JobKind);
/** New acquisition only: Core combines the75 Stuff with its fixed50 Steel.
 * Existing steel benches retain their actual historical50 paid Steel. */
const TAILOR_STEEL_RECIPE_379:ConstructionRecipe=Object.freeze({...recipes.get('electric-tailor-bench:steel')!,ingredients:Object.freeze([Object.freeze({item:'steel' as const,quantity:125}),Object.freeze({item:'component' as const,quantity:2})])});
export function newConstructionRecipe379(entity:ConstructionObject,version:number=SCHEMA_VERSION):ConstructionRecipe {
  return constructionRecipe(Number(version)>=379&&entity.kind==='electric-tailor-bench'&&entity.material==='steel'?{...entity,tailorSteel379:true}:entity);
}
export function constructionRecipe(entity:ConstructionObject):ConstructionRecipe {
  if(additionalWorkbenchStuff483(entity.kind,entity.material)||additionalStuff553(entity.kind,entity.material))return recipes.get(`${entity.kind}:${entity.material}`)!;
  if(isCrater439(entity.kind))return {ingredients:[],work:0,coreWork:0};
  // Schema 623: the Snowman has no cost; taking it down costs its WorkToBuild (1000) like any building.
  if(entity.kind==='snowman')return {ingredients:[],work:100,coreWork:1000};
  if(entity.ancientBed409)return {ingredients:[],work:80,coreWork:800};
  if(entity.kind==='electric-tailor-bench'&&entity.material==='steel'&&entity.tailorSteel379===true)return TAILOR_STEEL_RECIPE_379;
  if(entity.kind==='smooth-floor')return {ingredients:[],work:280,coreWork:2800};
  // Schema 367 JobDriver_SmoothWall: BaseWorkAmount 6500, no ingredient.
  if(entity.kind==='smooth-wall')return {ingredients:[],work:650,coreWork:6500};
  if(entity.kind==='ancient-cryptosleep-casket')return {ingredients:[{item:'steel',quantity:180},{item:'uranium',quantity:5}],work:.1,coreWork:1};
  if(isAncientMonumentKind256(entity.kind)){if(!ancientMonumentMaterial256(entity.kind,entity.material,SCHEMA_VERSION))throw Error('Missing actual ancient Stuff');return ancientMonumentRecipe256(entity.kind,entity.material);}
  // Fixed ingredients are for recovery/wealth, never Architecte jobs.
  if(entity.kind==='active-mech-drop-pod')return {ingredients:[],work:0,coreWork:0};
  if(entity.kind==='ship-chunk')return shipChunkRecipe256();
  if(isCaveHiveKind256(entity.kind))return {ingredients:[],work:0,coreWork:0}; // Natural spawn, never an Architecte recipe.
  if(isLocalRoadProp256(entity.kind))return localRoadPropRecipe256(entity.kind);
  // Schema 628: Core Ancient* Defs have no cost list; only the WorkToBuild stat is read to take them down.
  if(isAncientRuin630(entity.kind))return {ingredients:[],work:Math.ceil(ancientRuinFacts630(entity.kind).coreWork/10),coreWork:ancientRuinFacts630(entity.kind).coreWork};
  if(entity.kind==='build-bridge')return {ingredients:[{item:'wood',quantity:12}],work:150,coreWork:1500};
  if(entity.kind==='remove-bridge')return {ingredients:[],work:30,coreWork:300};
  if(entity.kind==='fix-breakdown')return BREAKDOWN_RECIPE;
  if(entity.kind==='lay-floor'||entity.kind==='remove-floor')return flooringRecipe(entity.floor,entity.kind==='remove-floor');
  return recipes.get(`${entity.kind}:${entity.material??'legacy'}`)!;
}
export const requiredMaterial=(entity:ConstructionObject,item:ItemId):number=>constructionRecipe(entity).ingredients.find(c=>c.item===item)?.quantity??0;
export function deliveredMaterial(world:World,job:Job,item:ItemId):number {
  let amount=0;
  const indexed=indexedDeliveredPiles(world,job.id);
  if(indexed){for(const pile of indexed)if(pile.item===item)amount+=pile.quantity;}
  else for(const pile of world.piles)if(pile.item===item&&pile.owner.type==='job'&&pile.owner.jobId===job.id)amount+=pile.quantity;
  return amount;
}
export function constructionSupplied(world:World,job:Job):boolean {
  return constructionRecipe(job).ingredients.every(c=>deliveredMaterial(world,job,c.item)===c.quantity);
}
export function constructionCapacity(world:World,job:Job,item:ItemId,exceptPawn?:number):number {
  return Math.max(0,requiredMaterial(job,item)-deliveredMaterial(world,job,item)-reservedDestination(world,{type:'job',jobId:job.id},exceptPawn,item));
}
