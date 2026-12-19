import {additionalStuff553,stuffBuilding553Flammability,stuffBuilding553MaxHp,STUFF_BUILDINGS_SCHEMA_553,type StuffBuildingKind553,type StuffBuildingMaterial553} from './stuff-buildings-553.ts';
import {isNewMetalFlakHelmet503,metalFlakHelmetMaterial503} from './metal-flak-helmet-503.ts';
import {isNewMetalKnife502,metalKnifeFacts502} from './metal-knife-content-502.ts';
import {isOrbitalTargeter421,isUtilityApparel416} from './utility-apparel-content-416.ts';
import {ornateDoorHitPoints414} from './ornate-door-414.ts';
import {additionalWorkbenchStuff483,workbenchStuffKind483,WORKBENCH_STUFF_FACTS_483} from './workbench-stuff-483.ts';
import {isNeolithicWeapon403,neolithicWeapon403} from './neolithic-weapons-403.ts';
import {isBreachAxe402,breachAxeStuff402} from './breach-axe-402.ts';
import {isSchema298OrLater} from './schema-compatibility-257.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {isDevilstrandApparel358} from './devilstrand-358.ts';
import { SCHEMA_VERSION } from './types.ts';
import {BARRICADE_382,barricadeStuff382} from './barricade-382.ts';
import {bookcaseMaxHp383,isBookcaseKind383} from './bookcase-383.ts';
import {isCorePhysicalSchema297} from './physical-schema-297.ts';
import {isNeurotrainer400,NEUROTRAINER_FACTS_400} from './neurotrainers-400.ts';
import {AI_CORE_CONTENT_298} from './ai-core-content-298.ts';
import {NOVEL_MAX_HIT_POINTS_295} from './book-state-295.ts';
import {SHIP_CASKET_CONTENT_277} from './ship-casket-content-277.ts';
import {SHIP_BEAM_CONTENT_276,SHIP_ENGINE_CONTENT_276} from './ship-part-content-276.ts';
import {isSchema273OrLater} from './schema-compatibility-257.ts';
import {isUltratechArtifact411,ULTRATECH_ARTIFACTS_411} from './ultratech-artifacts-411.ts';
import {RESURRECTION_FACTS_417,RESURRECTION_SERUM_417} from './resurrection-content-417.ts';
import {isPsychicPulser405} from './psychic-pulser-content-405.ts';
import {isArchotechPart411} from './archotech-parts-411.ts';
import {isMedicalPart405,medicalPartAvailable405} from './medical-parts-405.ts';
import {isBionicItem383,isProstheticItem273} from './prosthetic-content-273.ts';
import {isLongswordItem270,longswordMaterial270,LONGSWORD_DEFINITIONS_270} from './longsword-content-270.ts';
import {isSpearItem272,spearMaterial272,SPEAR_DEFINITIONS_272} from './spear-content-272.ts';
import {isAncientMonumentKind256,ancientMonumentMaterial256,ancientMonumentMaxHp256,ancientNeutralMaxHp256,ANCIENT_MONUMENT_DEFS_256} from './ancient-monument-props-256.ts';
import {isHabitatFurnitureKind,isFurnitureMetal474,furnitureMetalMaxHp474,FURNITURE_MATERIALS,FURNITURE_DEFINITIONS,isSculptureKind,sculptureMaxHitPoints} from './furniture-stats.ts';
import {roundedFive555,stuffedHitPoints555} from './core-hit-points-555.ts';
import {isMetalLeisureKind,LEISURE_METALS_SCHEMA} from './joy-tables-354.ts';
import {ANIMAL_ITEM_HP_256,ANIMAL_ITEM_FLAMMABILITY_256,isAnimalItem256} from './animal-items-v256.ts';
import {BEDROLL_TEXTILES_256,isBedrollTextile256,textileStructureMaxHp383} from './bedroll-textiles-256.ts';
import {isSpecialTextileMaterial383,isSpecialApparel383,SPECIAL_TEXTILE_FACTS_383} from './special-textiles-383.ts';
import { APPAREL,apparelHitPointsMaximum525 } from './apparel-rules.ts';
import {isSmithingApparel267,smithingApparelStuff267,ARMOR_STUFF_DEFINITIONS267} from './smithing-apparel-267.ts';
import { weaponMaxHitPoints } from './equipment-rules.ts';
import type { ItemId } from './items.ts';
import type { MaterialPile,Resource,Structure } from './types.ts';
import {isSpecializedShell404} from './mortar-shells-404.ts';
import {isIedSchema357,isShellItem357,SHELL_FACTS_357} from './ied-traps-357.ts';
import { floraDefinition } from './biome-flora.ts';

/** Only shipped definitions. Missing/non-HP things are deliberately not fuels. */
const BUILDINGS:Readonly<Record<string,readonly [number,number,boolean]>>={
  // Schema 628: Core Ancient* Defs; the Fence and the Lamp leave no resources when killed.
  ...decorTable628((f,k)=>[f.hitPoints,f.flammability,k!=='ancient-fence'&&k!=='ancient-lamp'] as const),
  'active-mech-drop-pod':[500,0,false],
  'firefoam-popper':[50,1,false],
  'tool-cabinet':[100,.5,true],
  // Schema 374 EggBox: 50 HP (stuff factor), Flammability 1, BuildingBase leaves resources.
  'egg-box':[50,1,true],
  'ship-cryptosleep-casket':[SHIP_CASKET_CONTENT_277.maxHitPoints,SHIP_CASKET_CONTENT_277.flammability,SHIP_CASKET_CONTENT_277.leavesResourcesWhenKilled],
  'ship-beam':[SHIP_BEAM_CONTENT_276.maxHitPoints,SHIP_BEAM_CONTENT_276.flammability,SHIP_BEAM_CONTENT_276.leavesResourcesWhenKilled],
  'ship-engine':[SHIP_ENGINE_CONTENT_276.maxHitPoints,SHIP_ENGINE_CONTENT_276.flammability,SHIP_ENGINE_CONTENT_276.leavesResourcesWhenKilled],
  'ship-reactor':[500,0,true],
  'ship-computer':[150,0,true],'ship-sensors':[100,0,true],
  'fueled-smithy':[180,1,true],'electric-smithy':[180,1,true],
  brewery:[180,1,true],'fermenting-barrel':[100,1,true],
  'insect-hive':[130,1,false],'glow-pod':[50,1,false],
  'ship-chunk':[300,0,false],
  'defoliator-ship-part':[1200,0,false],'psychic-droner-ship-part':[1200,0,false],
  'ancient-cryptosleep-casket':[250,1,false],
  'cryptosleep-casket':[250,.5,false],
  shelf:[100,1,true],'small-shelf':[50,1,true],bookcase:[100,1,true],'small-bookcase':[50,1,true],
  'spike-trap':[40,1,true],
  // Schema 357 TrapIEDBase: 40 HP, Flammability 1, leaveResourcesWhenKilled false.
  'ied-high-explosive':[40,1,false],'ied-incendiary':[40,1,false],'ied-emp':[40,1,false],'ied-smoke':[40,1,false],'ied-firefoam':[40,1,false],'ied-antigrain':[40,1,false],
  'electric-crematorium':[300,1,true],
  'animal-sleeping-box':[75,1,true],'animal-bed':[140,1,true],
  bedroll:[75,1,true],
  'double-bed':[200,1,true],
  'royal-bed':[200,1,true],
  'electric-smelter':[180,1,true],
  'biofuel-refinery':[200,1,true],
  'chemfuel-generator':[300,1,true],
  'geothermal-generator':[500,.5,true],
  'nutrient-paste-dispenser':[350,.5,true],
  hopper:[100,.5,true],
  'orbital-beacon':[75,.5,false],
  // Schema 623 Snowman: MaxHitPoints 50, no Flammability, no cost to give back.
  snowman:[50,0,false],
  'comms-console':[250,.6,true],
  'deep-drill':[300,.5,true],
  'long-range-scanner':[250,.5,false],
  'ground-scanner':[200,.5,false],
  'vitals-monitor':[100,.7,true],
  'drug-lab':[120,1,true],
  'hydroponics-basin':[180,.5,true],
  'pod-launcher':[200,.5,true],'transport-pod':[250,.5,true],
  'mini-turret':[100,.7,true],'foam-turret':[100,.7,true],'autocannon-turret':[380,.7,true],'uranium-slug-turret':[380,.7,true],'animal-flap':[20,1,true],mortar:[180,.7,true],
  'ancient-road-barrier':[500,0,true],'ancient-road-lamp':[300,0,true],
  'tube-television':[100,1,true],telescope:[75,1,true],sandbags:[300,0,true],barricade:[300,1,true],fence:[100,1,false],'fence-gate':[120,1,false],'pen-marker':[80,1,false],wall:[300,1,false],door:[160,1,false],autodoor:[160,1,false],bed:[140,1,true],'hospital-bed':[150,1,true],table:[75,1,true],stool:[75,1,true],horseshoes:[75,1,true],'chess-table':[100,1,true],'hoopstone-ring':[100,1,true],'billiards-table':[250,1,true],'game-of-ur-board':[90,1,true],'poker-table':[250,1,true],
  'rocket-swarm-turret':[200,.7,true],'watermill-generator':[400,1,true],'megascreen-television':[85,1,true],'psychic-emanator':[100,0,true],'vanometric-power-cell':[200,0,true],'infinite-chemreactor':[200,1,true],'flatscreen-television':[80,1,true],'moisture-pump':[50,1,true],'wall-torch':[50,0,false],'torch-lamp':[75,0,false],campfire:[80,0,false],'passive-cooler':[80,1,false],stonecutter:[180,1,true],'butcher-table':[180,1,true],
  'fueled-stove':[180,1,true],'electric-stove':[180,1,true],'tailor-bench':[180,1,true],'research-bench':[250,1,true],
  'machining-table':[180,1,true],
  'fabrication-bench':[300,1,true],'hi-tech-research-bench':[250,1,true],'multi-analyzer':[200,1,true],
  'art-bench':[180,1,true],'small-sculpture':[90,1,true],'large-sculpture':[150,1,true],'grand-sculpture':[300,1,true],
  'electric-tailor-bench':[180,1,true],'table-square':[100,1,true],'table-long':[125,1,true],'table-large':[175,1,true],'double-bedroll':[100,1,true],'wall-lamp':[35,1,false],'dining-chair':[75,1,true],armchair:[120,1,true],couch:[160,1,true],'end-table':[60,1,true],dresser:[100,1,true],'flower-pot':[40,1,true],
  'wood-generator':[300,1,true],'flood-light':[120,0,false],'standing-lamp':[50,1,false],'sun-lamp':[50,1,false],cooler:[100,.7,true],vent:[100,1,true],battery:[100,1,true],
  'power-conduit':[80,.7,false],'waterproof-conduit':[80,.7,false],'hidden-conduit':[100,0,false],'power-switch':[120,.5,false],'solar-generator':[300,.7,true],heater:[100,.5,true],'wind-turbine':[150,.5,true],
};
const STUFF_HP:Readonly<Record<string,number>>={wood:.65,steel:1,jade:.5,'granite-blocks':1.7,'limestone-blocks':1.55,'marble-blocks':1.2,'sandstone-blocks':1.4,'slate-blocks':1.3};
const STUFF_BUILDINGS=new Set(['egg-box','shelf','small-shelf','bookcase','small-bookcase','spike-trap','electric-crematorium','double-bed','royal-bed','drug-lab','fence','fence-gate','pen-marker','wall','door','autodoor','bedroll','bed','hospital-bed','table','table-square','table-long','table-large','double-bedroll','stool','dining-chair','end-table','dresser','flower-pot','horseshoes','chess-table','hoopstone-ring','billiards-table','game-of-ur-board','poker-table','stonecutter','butcher-table','fueled-stove','electric-stove','tailor-bench','electric-tailor-bench','research-bench','art-bench','small-sculpture','large-sculpture','grand-sculpture']);
/** Schema 311: Core MaxHitPoints of eight buildings whose table value was
 * wrong before (Fence, FenceGate, PenMarker, Table2x4c, DiningChair,
 * EndTable, Dresser, PlantPot). Older schemas keep validating with theirs. */
const BUILDING_HP311:Readonly<Record<string,number>>=Object.freeze({fence:40,'fence-gate':20,'pen-marker':100,'table-long':150,'table-large':175,'double-bedroll':100,'wall-lamp':35,'dining-chair':100,'end-table':75,dresser:120,'flower-pot':75});
export const HP_CHANGED_KINDS311:readonly string[]=Object.freeze(Object.keys(BUILDING_HP311));
const buildingBaseHp=(kind:string,version:number):number=>Number(version)>=311&&Object.hasOwn(BUILDING_HP311,kind)?BUILDING_HP311[kind]!:BUILDINGS[kind]?.[0]??0;
export const structureMaxHp=(s:Pick<Structure,'kind'|'material'|'ancientBed409'>,version:number=SCHEMA_VERSION)=>isFurnitureMetal474(s.material)&&isSculptureKind(s.kind)?sculptureMaxHitPoints(s.kind,s.material,version):version>=STUFF_BUILDINGS_SCHEMA_553&&additionalStuff553(s.kind,s.material)?stuffBuilding553MaxHp(s.kind as StuffBuildingKind553,s.material as StuffBuildingMaterial553):version>=483&&additionalWorkbenchStuff483(s.kind,s.material)&&workbenchStuffKind483(s.kind)?(isFurnitureMetal474(s.material)?furnitureMetalMaxHp474(WORKBENCH_STUFF_FACTS_483[s.kind].hp,s.material):Math.round(WORKBENCH_STUFF_FACTS_483[s.kind].hp*(s.material==='jade'?.5:1))):s.kind==='animal-sleeping-box'?Math.round(75*(barricadeStuff382(s.material)?.hp??1)):s.kind==='animal-bed'&&isBedrollTextile256(s.material)?textileStructureMaxHp383(140,s.material):s.kind==='ornate-door'?roundedFive555(ornateDoorHitPoints414(s.material),version):version>=409&&s.ancientBed409?140:isBookcaseKind383(s.kind)?bookcaseMaxHp383(s.kind,barricadeStuff382(s.material)?.hp??NaN):version>=383&&(s.kind==='sandbags'||s.kind==='armchair'||(s.kind==='bedroll'||s.kind==='double-bedroll'||s.kind==='couch')&&isSpecialTextileMaterial383(s.material))&&isBedrollTextile256(s.material)?textileStructureMaxHp383(s.kind==='sandbags'?300:s.kind==='armchair'?120:s.kind==='bedroll'?75:s.kind==='double-bedroll'?100:160,s.material):s.kind==='barricade'?Math.round(BARRICADE_382.maxHp*(barricadeStuff382(s.material)?.hp??NaN)):isAncientMonumentKind256(s.kind)&&ancientMonumentMaterial256(s.kind,s.material,s.kind==='urn'?version:256)?ancientMonumentMaxHp256(s.kind,s.material):Object.hasOwn(s,'factionId')&&(s.kind==='wall'||s.kind==='door'||s.kind==='table'||s.kind==='table-square')&&ancientMonumentMaterial256('column',s.material,256)?ancientNeutralMaxHp256(s.kind,s.material):version>=474&&isFurnitureMetal474(s.material)&&(isHabitatFurnitureKind(s.kind)||version>=LEISURE_METALS_SCHEMA&&isMetalLeisureKind(s.kind))?furnitureMetalMaxHp474(isHabitatFurnitureKind(s.kind)?FURNITURE_DEFINITIONS[s.kind].maxHitPoints:buildingBaseHp(s.kind,version),s.material):s.material==='jade'&&isHabitatFurnitureKind(s.kind)?Math.round(FURNITURE_DEFINITIONS[s.kind].maxHitPoints*.5):s.kind==='bedroll'&&isBedrollTextile256(s.material)?Math.round(75*BEDROLL_TEXTILES_256[s.material].hitPointsFactor):s.kind==='couch'&&isBedrollTextile256(s.material)?stuffedHitPoints555(160,BEDROLL_TEXTILES_256[s.material].hitPointsFactor,version):stuffedHitPoints555(buildingBaseHp(s.kind,version),STUFF_BUILDINGS.has(s.kind)?STUFF_HP[s.material??'wood']??1:1,version);
export const structureFlammability=(s:Pick<Structure,'kind'|'material'|'ancientBed409'>)=>(additionalStuff553(s.kind,s.material)||s.kind==='mini-turret'||s.kind==='mortar'||s.kind==='column')&&s.material!==undefined?stuffBuilding553Flammability(s.kind as StuffBuildingKind553,s.material as NonNullable<Structure['material']>):SCHEMA_VERSION>=483&&additionalWorkbenchStuff483(s.kind,s.material)?(s.material==='steel'||s.material==='silver'||s.material==='gold'?.4:0):s.kind==='animal-sleeping-box'?barricadeStuff382(s.material)?.flammability??0:s.kind==='animal-bed'&&isBedrollTextile256(s.material)?BEDROLL_TEXTILES_256[s.material].flammabilityFactor:s.kind==='ornate-door'?(s.material==='wood'?1:s.material==='steel'||s.material==='silver'||s.material==='gold'?.4:0):s.ancientBed409?.8:isBookcaseKind383(s.kind)?barricadeStuff382(s.material)?.flammability??0:s.kind==='armchair'&&isBedrollTextile256(s.material)&&s.material!=='cloth'&&s.material!=='light-leather'||s.kind==='double-bedroll'&&isSpecialTextileMaterial383(s.material)?BEDROLL_TEXTILES_256[s.material as keyof typeof BEDROLL_TEXTILES_256].flammabilityFactor:s.kind==='barricade'?(barricadeStuff382(s.material)?.flammability??0):isAncientMonumentKind256(s.kind)?ANCIENT_MONUMENT_DEFS_256[s.kind].flammability*(s.material==='wood'?1:s.material==='steel'?.4:0):s.material==='jade'?0:isFurnitureMetal474(s.material)&&(isHabitatFurnitureKind(s.kind)||isMetalLeisureKind(s.kind))?FURNITURE_MATERIALS[s.material].flammabilityFactor:(s.kind==='bedroll'||s.kind==='couch')&&isBedrollTextile256(s.material)?BEDROLL_TEXTILES_256[s.material].flammabilityFactor:(BUILDINGS[s.kind]?.[1]??0)*(STUFF_BUILDINGS.has(s.kind)?s.material?.endsWith('-blocks')?0:s.material==='steel'?.4:1:1);
export const structureLeavesResources=(s:Pick<Structure,'kind'>)=>isAncientMonumentKind256(s.kind)|| (BUILDINGS[s.kind]?.[2]??false);
export const resourceMaxHp=(r:Pick<Resource,'kind'|'species'>)=>floraDefinition(r)?.hitPoints??(r.kind==='healroot'?60:r.kind==='tree'?200:r.kind==='berries'?120:r.kind==='corn'?150:r.kind==='tinctoria'?100:r.kind==='rock'?0:85);
export const resourceFlammability=(r:Pick<Resource,'kind'|'species'>)=>floraDefinition(r)?.flammability??(r.kind==='rock'?0:r.kind==='tree'?.8:r.kind==='haygrass'?1.3:1);
/** The default version is each item's first schema: pileDamage reads it.
 * Schema 576: the flak pants and plasteel flak helmet (256) had none, so
 * their damage read as negative and every hit on them added hit points. */
export function pileMaxHp(p:Pick<MaterialPile,'kind'|'item'>&Partial<Pick<MaterialPile,'apparel'>>,version=p.item==='death-acidifier'?418:p.item===RESURRECTION_SERUM_417?417:isUltratechArtifact411(p.item)||isArchotechPart411(p.item)?411:isPsychicPulser405(p.item)?405:isSpecializedShell404(p.item)||p.item==='reinforced-barrel'?404:p.kind==='neurotrainer'?400:p.item==='chocolate'?394:p.item==='thrumbofur'?382:isSpecialTextileMaterial383(p.item)||isSpecialApparel383(p.item)?383:isShellItem357(p.item)?357:p.item==='devilstrand'?358:p.item==='ai-core'?298:p.item==='novel'?295:p.item==='textbook'||p.item==='schematic'?391:isMedicalPart405(p.item)?405:isBionicItem383(p.item)?383:isProstheticItem273(p.item)?273:isSmithingApparel267(p.item)?267:p.item==='flak-pants'||p.item==='plasteel-flak-helmet'?256:193):number {
  if(p.item==='chocolate')return version>=394&&p.kind==='food'?60:0;
  if(isSpecialTextileMaterial383(p.item))return (version>=(p.item==='thrumbofur'?382:383))&&p.kind==='textile'?SPECIAL_TEXTILE_FACTS_383[p.item].maxHitPoints:0;
  if(isSpecialApparel383(p.item))return (version>=383)&&p.kind==='apparel'?APPAREL[p.item].hitPoints:0;
  if(p.kind==='neurotrainer')return version>=400&&isNeurotrainer400(p.item)?NEUROTRAINER_FACTS_400.maxHitPoints:0;
  if(p.item==='ai-core')return isSchema298OrLater(version)&&p.kind==='ai-core'?AI_CORE_CONTENT_298.maxHitPoints:0;
  if(p.item==='textbook'||p.item==='schematic')return version>=391&&p.kind==='book'?NOVEL_MAX_HIT_POINTS_295:0;
  if(p.item==='novel')return (version===295||(version===296||isCorePhysicalSchema297(version)))&&p.kind==='book'?NOVEL_MAX_HIT_POINTS_295:0;
  if(isProstheticItem273(p.item))return isSchema273OrLater(version)&&(!isBionicItem383(p.item)||version>=383)&&(!isMedicalPart405(p.item)||medicalPartAvailable405(p.item,version))&&(!isArchotechPart411(p.item)||version>=411)&&p.kind==='prosthesis'?50:0;
  if(isSmithingApparel267(p.item))return version>=267&&p.kind==='apparel'?APPAREL[p.item].hitPoints:0;
  if(version<256&&(p.item==='flak-pants'||p.item==='plasteel-flak-helmet'))return 0;
  if(p.item==='slag-steel-chunk')return version>=256?300:0;
  if(p.item==='hops'||p.item==='wort'||p.item==='beer')return version>=265?(p.item==='beer'?50:60):0;
  if(p.item==='human-meat')return version>=422&&p.kind==='food'?60:0;
  if(p.item==='dye'||p.item==='ambrosia')return version>=382?50:0;
  if(p.item==='reinforced-barrel')return version>=404&&p.kind==='component'?75:0;
  if(p.item===RESURRECTION_SERUM_417)return version>=417&&p.kind==='artifact'?RESURRECTION_FACTS_417.hitPoints:0;
  if(isUltratechArtifact411(p.item))return version>=411&&p.kind==='artifact'?ULTRATECH_ARTIFACTS_411[p.item].hitPoints:0;
  if(p.item==='skull')return version>=416&&p.kind==='artifact'?100:0;
  if(isPsychicPulser405(p.item))return version>=405&&p.kind==='artifact'?80:0;
  if(isSpecializedShell404(p.item))return version>=404&&p.kind==='shell'?60:0;
  if(isShellItem357(p.item))return isIedSchema357(version)&&p.kind==='shell'?SHELL_FACTS_357.maxHitPoints:0;  // Schema 358: Core DevilstrandCloth MaxHitPoints 100.
  if(p.item==='devilstrand')return version>=358&&p.kind==='textile'?100:0;
  if(p.item==='raw-fungus')return version>=256?60:0;
  if(isAnimalItem256(p.item))return version>=256?(ANIMAL_ITEM_HP_256 as Readonly<Record<string,number>>)[p.item]??(p.kind==='corpse'?100:0):0;
  if(version>=256&&p.item==='steel')return 100;
  if(p.kind==='plant')return version>=235?100:0;
  if(p.kind==='apparel')return Object.hasOwn(APPAREL,p.item)?apparelHitPointsMaximum525(p):0;
  if(p.kind==='weapon')return weaponMaxHitPoints(p.item);if(p.kind==='corpse'||p.kind==='mech-corpse')return 100;
  if(p.kind==='food')return ['nutrient-paste-meal','simple-meal','fine-meal','vegetarian-fine-meal','carnivore-fine-meal','lavish-meal','vegetarian-lavish-meal','carnivore-lavish-meal','survival-meal','legacy-portion'].includes(p.item)?50:60;
  if(p.kind==='chemfuel')return 50;if(p.kind==='medicine')return 60;if(p.kind==='neutroamine')return 50;if(p.kind==='drug')return 50;if(p.kind==='unfinished')return 50;
  if(version>=193){if(p.kind==='chunk')return 300;if(p.item==='muffalo-wool')return 90;if(p.item==='advanced-component')return 70;if(['plainleather','bluefur','camelhide','foxfur'].includes(p.item))return 60;}
  return p.item==='wood'?150:p.item==='cloth'?80:p.item==='light-leather'?60:p.item==='component'?70:0;
}
export function pileFlammability(p:Pick<MaterialPile,'kind'|'item'>):number {
  if(isNewMetalKnife502(p.item))return metalKnifeFacts502(p.item).flammability;
  if(p.item===RESURRECTION_SERUM_417)return RESURRECTION_FACTS_417.flammability;
  if(isUltratechArtifact411(p.item))return .2;
  if(isOrbitalTargeter421(p.item))return .5;
  if(isUtilityApparel416(p.item)||p.item==='shield-belt'||p.item==='psychic-foil-helmet')return .4;
  if(isSpecialTextileMaterial383(p.item))return SPECIAL_TEXTILE_FACTS_383[p.item].flammability;
  if(isSpecialApparel383(p.item))return SPECIAL_TEXTILE_FACTS_383[APPAREL[p.item].material as keyof typeof SPECIAL_TEXTILE_FACTS_383].flammability;
  if(p.item==='dye'||p.item==='ambrosia')return 1;
  if(p.item==='human-meat')return .5;
  if(p.kind==='neurotrainer')return NEUROTRAINER_FACTS_400.flammability;
  if(p.item==='ai-core'&&p.kind==='ai-core')return AI_CORE_CONTENT_298.flammability;
  if(p.kind==='book')return 1;
  if(isProstheticItem273(p.item))return .7;
  if(isSpearItem272(p.item))return SPEAR_DEFINITIONS_272[spearMaterial272(p.item)].flammability;
  if(isLongswordItem270(p.item))return LONGSWORD_DEFINITIONS_270[longswordMaterial270(p.item)].flammability;
  if(isNeolithicWeapon403(p.item))return neolithicWeapon403(p.item).flammability;
  if(isBreachAxe402(p.item))return breachAxeStuff402(p.item).flammability;
  if(isMaceItem269(p.item))return MACE_DEFINITIONS_269[maceMaterial269(p.item)].flammability;
  if(isSmithingApparel267(p.item))return ARMOR_STUFF_DEFINITIONS267[smithingApparelStuff267(p.item)].flammability;
  if(isAnimalItem256(p.item))return (ANIMAL_ITEM_FLAMMABILITY_256 as Readonly<Record<string,number>>)[p.item]??(p.kind==='corpse'?.7:0);
  if(p.item==='hops')return 1;if(p.item==='wort')return .2;if(p.item==='beer')return .5;
  if(p.item==='reinforced-barrel')return .1;
  if(isSpecializedShell404(p.item)||isShellItem357(p.item))return SHELL_FACTS_357.flammability;  // Schema 358: DevilstrandCloth 0.4; a devilstrand garment is apparel 1.0 x stuff factor 0.4.
  if(p.item==='devilstrand'||isDevilstrandApparel358(p.item))return .4;
  if(p.kind==='plant')return .8;
  if(p.item==='recon-armor'||p.item==='marine-armor'||p.item==='marine-helmet')return .4;
  if(p.item==='plasteel-flak-helmet')return 0;
  if(isNewMetalFlakHelmet503(p.item))return ARMOR_STUFF_DEFINITIONS267[metalFlakHelmetMaterial503(p.item)].flammability;
  if(p.item==='flak-pants'||p.item==='flak-jacket')return .6;
  if(p.kind==='apparel')return (p.item==='flak-vest'||p.item==='flak-helmet')?.6:1.2;
  if(p.kind==='mech-corpse')return 0;
  if(p.kind==='weapon')return p.item==='elephant-tusk'?.9:p.item==='thrumbo-horn'?.4:p.item==='plasteel-knife'?0:.5;if(p.kind==='corpse')return .7;if(p.kind==='food')return p.item==='chocolate'?1:p.item==='pemmican'?.6:p.item==='hay'?1.5:1;
  if(p.kind==='medicine')return p.item==='herbal-medicine'?1.3:.7;
  if(p.kind==='chemfuel')return 2;if(p.kind==='neutroamine')return .7;if(p.kind==='drug')return .7;
  // Unfinished apparel inherits the default zero stat; its embedded cloth is not a second ground pile.
  return p.item==='wood'?1:p.item==='cloth'?1.2:p.item==='light-leather'?1:p.item==='component'?.6:0;
}
export function pileDamage(p:MaterialPile):number {return p.apparel?pileMaxHp(p)-p.apparel.hitPoints:p.weapon?pileMaxHp(p)-p.weapon.hitPoints:p.damage??0;}
export function copyThingDamage(target:{damage?:number},source:{damage?:number}):void {markPileContentWrite379(target);if(source.damage)markPileContentWrite379(target).damage=source.damage;else delete markPileContentWrite379(target).damage;}
/** Call before adding quantity. Core stacks average surviving HP, rounding up. */
export function mergeThingDamage(target:Pick<MaterialPile,'item'|'kind'|'quantity'|'damage'>,quantity:number,sourceDamage=0,maxHp=pileMaxHp(target)):void {
  if(!maxHp||!quantity)return;const hp=Math.ceil(((maxHp-(target.damage??0))*target.quantity+(maxHp-sourceDamage)*quantity)/(target.quantity+quantity));
  markPileContentWrite379(target);if(hp<maxHp)markPileContentWrite379(target).damage=maxHp-hp;else delete markPileContentWrite379(target).damage;
}
export type FireItemLoss=Partial<Record<ItemId,number>>;

export const isRepairableStructure=(s:Pick<Structure,'kind'|'material'|'ancientBed409'>):boolean=>!s.ancientBed409&&structureMaxHp(s)>0;
import {isMaceItem269,maceMaterial269,MACE_DEFINITIONS_269} from './mace-content-269.ts';
import {decorTable628} from './ancient-decor-data-628.ts';
/** Migration 310 -> 311: a damaged building of a corrected kind keeps the
 * same fraction of its hit points (at least one, and at least one point of
 * damage while it was damaged). Applies to every saved building record. */
export function rescaleStructureDamage311(value:unknown):void {
  if(Array.isArray(value)){for(const v of value)rescaleStructureDamage311(v);return;}
  if(!value||typeof value!=='object')return;
  const o=value as Record<string,unknown>;
  if(typeof o.kind==='string'&&Object.hasOwn(BUILDING_HP311,o.kind)&&Number.isSafeInteger(o.damage)&&Number.isSafeInteger(o.id)&&Number(o.damage)>0){
    const s=o as unknown as Pick<Structure,'kind'|'material'>,oldMax=structureMaxHp(s,310),newMax=structureMaxHp(s,311);
    if(oldMax>0&&newMax>0&&Number(o.damage)<oldMax){
      const hp=Math.max(1,Math.round((oldMax-Number(o.damage))*newMax/oldMax)),damage=Math.max(1,newMax-hp);
      if(damage<newMax)markPileContentWrite379(o).damage=damage;
    }
  }
  for(const v of Object.values(o))if(v&&typeof v==='object')rescaleStructureDamage311(v);
}
