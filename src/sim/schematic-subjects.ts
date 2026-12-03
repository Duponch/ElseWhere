import {researchUnlocked} from './research.ts';
import {RESEARCH_PREREQUISITES} from './research-prerequisites.ts';
import {WEAPON_QUALITIES,type WeaponQuality} from './equipment-rules.ts';
import type {ResearchProject} from './research.ts';
import type {SchematicTopic391} from './book-state-295.ts';
import type {World} from './types.ts';

/** Core Main research facts, with visible parents followed by hidden parents.
 * Core1.6.4871 supplies generalRules and positive cost for every one of these
 * projects. Core alone has zero techprint requirements and no DLC exclusions.
 * The table records the installed research-file and XML declaration order. */
export const CORE_SCHEMATIC_PROJECTS:readonly (readonly [string,ResearchProject])[]=[
 ['PsychoidBrewing','psychoid-brewing'],
 ['TreeSowing','tree-sowing'],
 ['Brewing','brewing'],
 ['ComplexFurniture','complex-furniture'],
 ['PassiveCooler','passive-cooler'],
 ['Stonecutting','stonecutting'],
 ['ComplexClothing','complex-clothing'],
 ['DrugProduction','drug-production'],
 ['Cocoa','cocoa'],
 ['Devilstrand','devilstrand'],
 ['CarpetMaking','carpet-making'],
 ['Pemmican','pemmican'],
 ['Smithing','smithing'],
 ['RecurveBow','recurve-bow'],
 ['PsychiteRefining','psychite-refining'],
 ['WakeUpProduction','wake-up-production'],
 ['GoJuiceProduction','go-juice-production'],
 ['PenoxycylineProduction','penoxycyline-production'],
 ['LongBlades','long-blades'],
 ['PlateArmor','plate-armor'],
 ['Greatbow','greatbow'],
 ['Electricity','electricity'],
 ['Batteries','batteries'],
 ['BiofuelRefining','biofuel-refining'],
 ['WatermillGenerator','watermill-generator'],
 ['NutrientPaste','nutrient-paste'],
 ['SolarPanels','solar-power'],
 ['AirConditioning','air-conditioning'],
 ['Autodoors','autodoors'],
 ['Hydroponics','hydroponics'],
 ['TubeTelevision','tube-television'],
 ['PackagedSurvivalMeal','packaged-survival-meals'],
 ['Firefoam','firefoam'],
 ['IEDs','ieds'],
 ['GeothermalPower','geothermal-power'],
 ['SterileMaterials','sterile-materials'],
 ['ColoredLights','advanced-lights'],
 ['Machining','machining'],
 ['SmokepopBelt','smokepop-belt'],
 ['Prosthetics','prosthetics'],
 ['Gunsmithing','gunsmithing'],
 ['FlakArmor','flak-armor'],
 ['Mortars','mortars'],
 ['BlowbackOperation','blowback-operation'],
 ['GasOperation','gas-operation'],
 ['GunTurrets','gun-turrets'],
 ['FoamTurret','foam-turret'],
 ['MicroelectronicsBasics','microelectronics'],
 ['FlatscreenTelevision','flatscreen-television'],
 ['MoisturePump','moisture-pump'],
 ['HospitalBed','hospital-bed'],
 ['DeepDrilling','deep-drilling'],
 ['GroundPenetratingScanner','ground-scanner'],
 ['TransportPod','transport-pods'],
 ['MedicineProduction','medicine-production'],
 ['LongRangeMineralScanner','long-range-mineral-scanner'],
 ['ShieldBelt','shield-belts'],
 ['PrecisionRifling','precision-rifling'],
 ['HeavyTurrets','autocannon-turret'],
 ['MultibarrelWeapons','multibarrel-weapons'],
 ['MultiAnalyzer','multi-analyzer'],
 ['VitalsMonitor','vitals-monitor'],
 ['Fabrication','fabrication'],
 ['AdvancedFabrication','advanced-fabrication'],
 ['Cryptosleep','cryptosleep'],
 ['ReconArmor','recon-armor'],
 ['PoweredArmor','marine-armor'],
 ['ChargedShot','charged-shot'],
 ['Bionics','bionics'],
 ['SniperTurret','uranium-slug-turret'],
 ['RocketswarmLauncher','rocket-swarm-turret'],
 ['ShipBasics','ship-basics'],
 ['ShipCryptosleep','ship-cryptosleep'],
 ['ShipReactor','ship-reactor'],
 ['ShipEngine','ship-engine'],
 ['ShipComputerCore','ship-computer'],
 ['ShipSensorCluster','ship-sensors'],
];
export function schematicParents(project:ResearchProject):readonly ResearchProject[] {
 // Schematic generation uses the native gates for these two projects.
 if(project==='packaged-survival-meals')return ['nutrient-paste'];
 if(project==='hospital-bed')return ['microelectronics','sterile-materials','complex-furniture'];
 const {visible,hidden}=RESEARCH_PREREQUISITES[project];
 return [...visible,...hidden];
}
export const SCHEMATIC_QUALITY_POINTS=Object.freeze([.008,.012,.016,.020,.024,.028,.032] as const);
interface SchematicDraw {
 chance(chance:number):boolean;
 range(minInclusive:number,maxExclusive:number):number;
}

/** ReadingOutcomeDoerGainResearch and the partial random permutation used by
 * TakeRandomDistinct. Reading the list and its prerequisites is observational. */
export function drawCoreSchematicTopics(world:Pick<World,'research'|'schemaVersion'>,quality:WeaponQuality,random:SchematicDraw):SchematicTopic391[] {
 const eligible=CORE_SCHEMATIC_PROJECTS.filter(([,project])=>!researchUnlocked(world,project)&&schematicParents(project).every(parent=>researchUnlocked(world,parent)));
 const pool=eligible.length?eligible:[...CORE_SCHEMATIC_PROJECTS];
 const requested=random.chance(.25)?2:1,chosen:typeof pool=[];
 for(let remaining=pool.length;remaining>0&&chosen.length<requested;remaining--){
  const index=random.range(0,remaining);
  chosen.push(pool[index]!);pool[index]=pool[remaining-1]!;
 }
 const base=Math.fround(SCHEMATIC_QUALITY_POINTS[WEAPON_QUALITIES.indexOf(quality)]!);
 const total=chosen.length>1?Math.fround(base*1.25):base,gain=Math.fround(total/chosen.length);
 return chosen.map(([coreDef,project])=>({coreDef,project,gain}));
}
