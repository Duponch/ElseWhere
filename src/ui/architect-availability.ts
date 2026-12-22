import {buildingAllowed655,scenarioCommandRefusal655} from '../sim/scenario-rules-655.ts';
import { FLOOR_DEFINITIONS,isBuildableFloor,isFloorKind,floorAvailable } from '../sim/flooring';
import { FURNITURE_DEFINITIONS,furnitureResearchAt,isHabitatFurnitureKind } from '../sim/furniture-stats';
import { researchUnlocked,type ResearchProject } from '../sim/research';
import {isSchema276OrLater,isSchema277OrLater,isSchema281OrLater} from '../sim/schema-compatibility-257';
import {isShipAddedKind276} from '../sim/ship-part-content-276';
import type { World } from '../sim/types';
import type { ArchitectCategory, Tool } from './layout';
import {isSchema290OrLater} from '../sim/schema-compatibility-257.ts';
import {isJoyTableKind354,joyTableTechAllows354} from '../sim/joy-tables-354.ts';
import {foundationalBuildProject382} from '../sim/foundational-research-382.ts';

/** Research requirements for ordinary construction, without installation's
 * exemptions. Furniture and floors keep their delivered definition as owner. */
const BUILD_RESEARCH:Readonly<Partial<Record<Tool,ResearchProject>>>=Object.freeze({
  'flood-light':'advanced-lights','ship-computer':'ship-computer','ship-sensors':'ship-sensors',
  'firefoam-popper':'firefoam','ship-cryptosleep-casket':'ship-cryptosleep','ship-beam':'ship-basics','ship-engine':'ship-engine',
  'ship-reactor':'ship-reactor','cryptosleep-casket':'cryptosleep',vent:'complex-furniture',autodoor:'autodoors','mini-turret':'gun-turrets',mortar:'mortars','pod-launcher':'transport-pods','transport-pod':'transport-pods','foam-turret':'foam-turret','autocannon-turret':'autocannon-turret','uranium-slug-turret':'uranium-slug-turret','vitals-monitor':'vitals-monitor',
  'rocket-swarm-turret':'rocket-swarm-turret','ornate-door':'complex-furniture','watermill-generator':'watermill-generator','flatscreen-television':'flatscreen-television','moisture-pump':'moisture-pump','tube-television':'tube-television',cooler:'air-conditioning',battery:'batteries',
  'billiards-table':'complex-furniture','poker-table':'complex-furniture',
  'fueled-smithy':'smithing','electric-smithy':'smithing',brewery:'brewing','fermenting-barrel':'brewing','geothermal-generator':'geothermal-power','solar-generator':'solar-power','hydroponics-basin':'hydroponics',
  'deep-drill':'deep-drilling','ground-scanner':'ground-scanner','long-range-scanner':'long-range-mineral-scanner',
  'orbital-beacon':'microelectronics','comms-console':'microelectronics',
  'nutrient-paste-dispenser':'nutrient-paste',hopper:'nutrient-paste',
  'tailor-bench':'complex-clothing','electric-tailor-bench':'complex-clothing',
  'drug-lab':'drug-production','biofuel-refinery':'biofuel-refining',
  'machining-table':'machining','hi-tech-research-bench':'microelectronics',
  'multi-analyzer':'multi-analyzer','fabrication-bench':'fabrication',
  'tool-cabinet':'complex-furniture',sarcophagus:'complex-furniture','stele-large':'complex-furniture','stele-grand':'complex-furniture',
  'ied-high-explosive':'ieds','ied-incendiary':'ieds','ied-emp':'ieds','ied-smoke':'ieds','ied-firefoam':'ieds','ied-antigrain':'ieds',
});

/** Existing command/material compatibility boundaries. These describe the
 * format, never the colony's stock, selected material, workers or terrain. */
const MIN_SCHEMA:Readonly<Partial<Record<Tool,number>>>=Object.freeze({
  'paint-building':438,'paint-floor':438,'remove-building-paint':438,'remove-floor-paint':438,'fill-in':439,'open-container':439,'mine-vein':437,'flood-light':434,allow:256,forbid:256,strip:351,'egg-box':374,plan:369,'remove-plan':369,couch:365,'straw-matting':365,'table-large':363,'double-bedroll':363,'double-sleeping-spot':363,'wall-lamp':363,
  'hoopstone-ring':354,'billiards-table':354,'game-of-ur-board':354,'poker-table':354,'tool-cabinet':355,'ied-high-explosive':357,'ied-incendiary':357,'ied-emp':412,'ied-smoke':412,'ied-firefoam':412,'ied-antigrain':412,
  'ship-computer':298,'ship-sensors':298,
  'ship-cryptosleep-casket':277,'ship-beam':276,'ship-engine':276,
  'ship-reactor':275,'cryptosleep-casket':271,'fueled-smithy':267,'electric-smithy':267,brewery:265,'fermenting-barrel':265,'geothermal-generator':264,bedroll:256,'torch-lamp':249,'wall-torch':413,'moisture-pump':413,'rocket-swarm-turret':414,'watermill-generator':414,'ornate-door':414,'flatscreen-television':413,'build-bridge':247,'remove-bridge':247,vent:244,'sleeping-spot':232,shelf:229,'small-shelf':229,bookcase:383,'small-bookcase':383,'spike-trap':226,
  'electric-crematorium':225,'double-bed':224,'royal-bed':552,'electric-smelter':222,
  'animal-sleeping-box':440,'animal-bed':440,'animal-sleeping-spot':221,'biofuel-refinery':218,'chemfuel-generator':218,
  'nutrient-paste-dispenser':217,hopper:217,'orbital-beacon':216,
  'comms-console':216,'deep-drill':215,'ground-scanner':215,'long-range-scanner':412,'marriage-spot':412,'party-spot':412,
  'vitals-monitor':211,'sterile-tile':211,'concrete':549,'paved-tile':549,'silver-tile':549,'gold-tile':549,'drug-lab':206,
  'hydroponics-basin':203,'mini-turret':193,mortar:404,'caravan-packing-spot':409,'pod-launcher':409,'transport-pod':409,'foam-turret':406,'autocannon-turret':406,'uranium-slug-turret':410,'animal-flap':406,'tube-television':190,
  sandbags:189,barricade:382,'hospital-bed':187,'sun-lamp':177,autodoor:143,
  'fabrication-bench':123,'hi-tech-research-bench':123,'multi-analyzer':123,
  'chess-table':122,fence:119,'fence-gate':119,'pen-marker':119,
  'art-bench':104,'machining-table':101,'electric-tailor-bench':90,
  armchair:90,'dining-chair':90,'end-table':90,dresser:90,
  'table-square':90,'table-long':90,'flower-pot':90,grave:89,'remove-floor':89,
  heater:87,'wind-turbine':87,'power-conduit':85,'hidden-conduit':382,'waterproof-conduit':472,'power-switch':85,
  battery:85,'solar-generator':85,'fueled-stove':84,'electric-stove':84,
  column:256,sarcophagus:256,'stele-large':256,'stele-grand':256,
  'butcher-table':84,cooler:75,'research-bench':73,'tailor-bench':73,
  'wood-generator':42,'standing-lamp':42,'passive-cooler':40,
});

const KEY_RESEARCH:readonly ResearchProject[]=Object.freeze([...new Set([
  'ship-basics','electricity','passive-cooler',...Object.values(BUILD_RESEARCH),
  ...Object.values(FURNITURE_DEFINITIONS).map(definition=>definition.research),
  ...Object.values(FLOOR_DEFINITIONS).map(definition=>definition.research),
].filter((project):project is ResearchProject=>project!==null&&project!==undefined))]);

/** The Ship category follows ShipBasics, before its reactor research finishes. */
export const architectCategoryAvailable=(world:World,category:ArchitectCategory):boolean=>category==='ship'?researchUnlocked(world,'ship-basics'):category==='power'?researchUnlocked(world,'electricity'):true;

/** Catalogue visibility only. Placement still has its own shared simulation
 * validation; an occupied cell or an empty stock never removes an icon. */
export function architectToolAvailable(world:World,tool:Tool):boolean {
  // Schema 655: a designator or building that the scenario of the game took away.
  if(world.gameProfile?.scenario655&&(!buildingAllowed655(world,tool)||scenarioCommandRefusal655(world,{type:'designate',kind:tool} as {type:string})))return false;
  if(tool==='megascreen-television'||tool==='psychic-emanator'||tool==='vanometric-power-cell'||tool==='infinite-chemreactor')return false;
  if(tool==='firefoam-popper'&&!isSchema290OrLater(world.schemaVersion))return false;
  if(isJoyTableKind354(tool)&&!joyTableTechAllows354(tool,world))return false;
  if(tool==='smooth-floor'&&!isSchema281OrLater(world.schemaVersion))return false;
  if((tool==='smooth-wall'||tool==='smooth-surface')&&world.schemaVersion<367)return false;
  if(tool==='ship-cryptosleep-casket'&&!isSchema277OrLater(world.schemaVersion))return false;
  if(isShipAddedKind276(tool)&&!isSchema276OrLater(world.schemaVersion))return false;
  if((tool==='snow-clear'||tool==='remove-snow-clear')&&!world.snow)return false;
  if(isFloorKind(tool)&&(!isBuildableFloor(tool)||!floorAvailable(tool,world.schemaVersion)))return false;
  if(world.schemaVersion<(MIN_SCHEMA[tool]??(isBuildableFloor(tool)?89:0)))return false;
  const foundation=foundationalBuildProject382(tool);if(foundation&&!researchUnlocked(world,foundation))return false;
  const project=isBuildableFloor(tool)?FLOOR_DEFINITIONS[tool].research
    :isHabitatFurnitureKind(tool)?furnitureResearchAt(tool,world)
    :tool==='stonecutter'&&Number(world.schemaVersion)>=584?'stonecutting'
    :BUILD_RESEARCH[tool];
  return !project||researchUnlocked(world,project);
}

/** Completion bits, read when adopting a snapshot. Progress,
 * project selection and completion dates do not trigger catalogue DOM work. */
export function architectAvailabilityKey(world:World):string {
  // The completion vector stays collision-free as the delivered catalogue grows.
  let completed='';
  for(const project of KEY_RESEARCH)completed+=researchUnlocked(world,project)?'1':'0';
  return `${world.schemaVersion}:${world.snow?1:0}:${completed}`;
}
