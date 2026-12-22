import type {AnimalSpeciesId} from './animal-species.ts';
import {ITEM_DEFINITIONS,type ItemId} from './items.ts';
import {TRAITS,type TraitId} from './traits.ts';
import {RESEARCH_PREREQUISITES} from './research-prerequisites.ts';
import type {ResearchProject} from './research.ts';
import {INITIAL_ANIMAL_FACTS_256} from './initial-animal-data-256.ts';
import {tradeCatalogueEntry} from './trade-catalogue.ts';
import type {StructureKind} from './types.ts';

/** What a scenario may name (schema 655). A content that Elsewhere does not
 * have is absent from these lists, so the editor never proposes it and a file
 * holding it is refused. The Core defNames are kept for conditions, needs,
 * health states, incidents, quests and statistics. */

/** HediffDefs with `scenarioCanAdd`; `max` is lethalSeverity × 0.99, or 1. */
export const SCENARIO_HEDIFFS_655=Object.freeze({
 AlcoholHigh:{label:'ivresse',max:1},Hangover:{label:'gueule de bois',max:1},AlcoholTolerance:{label:'tolérance à l’alcool',max:1},AlcoholAddiction:{label:'dépendance à l’alcool',max:1},
 AmbrosiaHigh:{label:'effet de l’ambroisie',max:1},AmbrosiaTolerance:{label:'tolérance à l’ambroisie',max:1},AmbrosiaAddiction:{label:'dépendance à l’ambroisie',max:1},
 GoJuiceHigh:{label:'effet du jus de combat',max:1},GoJuiceTolerance:{label:'tolérance au jus de combat',max:1},GoJuiceAddiction:{label:'dépendance au jus de combat',max:1},
 LuciferiumHigh:{label:'luciférium',max:1},LuciferiumAddiction:{label:'besoin de luciférium',max:1},
 FlakeHigh:{label:'effet de la flake',max:1},PsychiteTeaHigh:{label:'effet du thé psychite',max:1},YayoHigh:{label:'effet du yayo',max:1},PsychiteTolerance:{label:'tolérance à la psychite',max:1},PsychiteAddiction:{label:'dépendance à la psychite',max:1},
 SmokeleafHigh:{label:'effet de la fumette',max:1},SmokeleafTolerance:{label:'tolérance à la fumette',max:1},SmokeleafAddiction:{label:'dépendance à la fumette',max:1},
 WakeUpHigh:{label:'effet du wake-up',max:1},WakeUpTolerance:{label:'tolérance au wake-up',max:1},WakeUpAddiction:{label:'dépendance au wake-up',max:1},
 CryptosleepSickness:{label:'mal du cryptosommeil',max:1},FoodPoisoning:{label:'intoxication alimentaire',max:1},
 ToxicBuildup:{label:'accumulation toxique',max:.99},Malnutrition:{label:'malnutrition',max:.99},Malaria:{label:'paludisme',max:.99},
} as const satisfies Record<string,{label:string;max:number}>);
export type ScenarioHediff655=keyof typeof SCENARIO_HEDIFFS_655;

/** NeedDefs with `major`. */
export const SCENARIO_NEEDS_655=Object.freeze(['Mood','Food','Rest','Joy'] as const);
export type ScenarioNeed655=typeof SCENARIO_NEEDS_655[number];
export const SCENARIO_NEED_LABELS_655:Readonly<Record<ScenarioNeed655,string>>=Object.freeze({Mood:'humeur',Food:'nourriture',Rest:'repos',Joy:'loisirs'});

/** GameConditionDefs with `canBePermanent`. */
export const SCENARIO_CONDITIONS_655=Object.freeze(['SolarFlare','Eclipse','PsychicDrone','PsychicSoothe','ToxicFallout','VolcanicWinter','Flashstorm','ClimateCycle','Aurora'] as const);
export type ScenarioCondition655=typeof SCENARIO_CONDITIONS_655[number];
export const SCENARIO_CONDITION_LABELS_655:Readonly<Record<ScenarioCondition655,readonly [label:string,description:string]>>=Object.freeze({
 SolarFlare:['éruption solaire','aucun appareil électrique ne fonctionne'],Eclipse:['éclipse','le soleil est caché, il fait nuit en permanence'],
 PsychicDrone:['onde psychique','un bourdonnement lointain, trop diffus pour peser sur quelqu’un'],PsychicSoothe:['apaisement psychique','un murmure lointain, trop diffus pour apaiser quelqu’un'],
 ToxicFallout:['retombées toxiques','rester dehors empoisonne peu à peu'],VolcanicWinter:['hiver volcanique','moins de lumière et des températures plus basses'],
 Flashstorm:['orage éclair','la foudre tombe sans répit au même endroit'],ClimateCycle:['cycle climatique','la température varie de 20 °C sur un cycle de quatre ans'],
 Aurora:['aurore','des lueurs colorent le ciel de nuit'],
});

/** Incidents the colony map can receive in Elsewhere. `create`: the scenario
 * can also trigger it on a date (Core offers every IncidentDef). */
export const SCENARIO_INCIDENT_FACTS_655=Object.freeze({
 ResourcePodCrash:{label:'Capsules de ressources',create:true},PsychicSoothe:{label:'Apaisement psychique',create:true},SelfTame:{label:'Animal qui se laisse apprivoiser',create:true},
 AmbrosiaSprout:{label:'Pousses d’ambroisie',create:true},FarmAnimalsWanderIn:{label:'Animaux de ferme égarés',create:true},WandererJoin:{label:'Vagabond qui rejoint',create:true},
 RefugeePodCrash:{label:'Capsule de réfugié',create:true},ThrumboPasses:{label:'Passage de thrumbos',create:true},RansomDemand:{label:'Demande de rançon',create:true},
 MeteoriteImpact:{label:'Météorite',create:true},HerdMigration:{label:'Migration d’un troupeau',create:true},WildManWandersIn:{label:'Personne sauvage',create:true},
 PsychicDrone:{label:'Onde psychique',create:true},ToxicFallout:{label:'Retombées toxiques',create:true},VolcanicWinter:{label:'Hiver volcanique',create:true},
 HeatWave:{label:'Vague de chaleur',create:true},ColdSnap:{label:'Coup de froid',create:true},Flashstorm:{label:'Orage éclair',create:true},ShortCircuit:{label:'Court-circuit',create:true},
 CropBlight:{label:'Maladie des cultures',create:true},Alphabeavers:{label:'Alpha-castors',create:true},ShipChunkDrop:{label:'Chute de débris de vaisseau',create:true},
 OrbitalTraderArrival:{label:'Vaisseau marchand en orbite',create:true},TraderCaravanArrival:{label:'Caravane marchande',create:true},VisitorGroup:{label:'Visiteurs',create:true},TravelerGroup:{label:'Voyageurs de passage',create:true},
 RaidEnemy:{label:'Raid ennemi',create:true},Infestation:{label:'Infestation',create:true},ManhunterPack:{label:'Meute enragée',create:true},DefoliatorShipPartCrash:{label:'Fragment défoliant',create:true},
 PsychicEmanatorShipPartCrash:{label:'Fragment psychique',create:true},AnimalInsanityMass:{label:'Rage collective d’animaux',create:true},AnimalInsanitySingle:{label:'Animal enragé',create:true},
 Eclipse:{label:'Éclipse',create:true},SolarFlare:{label:'Éruption solaire',create:true},Aurora:{label:'Aurore',create:true},
 Disease_Flu:{label:'Grippe',create:true},Disease_Plague:{label:'Peste',create:true},Disease_Malaria:{label:'Paludisme',create:true},Disease_SleepingSickness:{label:'Maladie du sommeil',create:true},
 Disease_FibrousMechanites:{label:'Mécanites fibreux',create:true},Disease_SensoryMechanites:{label:'Mécanites sensoriels',create:true},Disease_GutWorms:{label:'Vers intestinaux',create:true},
 Disease_MuscleParasites:{label:'Parasites musculaires',create:true},Disease_AnimalFlu:{label:'Grippe animale',create:true},Disease_AnimalPlague:{label:'Peste animale',create:true},Disease_OrganDecay:{label:'Dégénérescence d’organe',create:true},
} as const satisfies Record<string,{label:string;create:boolean}>);
export type ScenarioIncident655=keyof typeof SCENARIO_INCIDENT_FACTS_655;
export const SCENARIO_INCIDENTS_655:readonly ScenarioIncident655[]=Object.freeze(Object.keys(SCENARIO_INCIDENT_FACTS_655) as ScenarioIncident655[]);

/** QuestScriptDefs of Core that Elsewhere offers by itself. */
export const SCENARIO_QUEST_LABELS_655=Object.freeze({
 ThreatReward_Raid_Joiner:'Réfugié poursuivi',OpportunitySite_BanditCamp:'Camp de bandits',OpportunitySite_DownedRefugee:'Réfugié à terre',OpportunitySite_ItemStash:'Cache d’objets',
 OpportunitySite_PeaceTalks:'Pourparlers de paix',OpportunitySite_PrisonerWillingToJoin:'Prisonnier prêt à rejoindre',TradeRequest:'Demande d’échange',
} as const);
export type ScenarioQuest655=keyof typeof SCENARIO_QUEST_LABELS_655;
export const SCENARIO_QUESTS_655:readonly ScenarioQuest655[]=Object.freeze(Object.keys(SCENARIO_QUEST_LABELS_655) as ScenarioQuest655[]);

/** StatDefs with `scenarioRandomizable` that have one place in the simulation
 * where the factor applies (scenario-stats-655.ts). */
export const SCENARIO_STAT_LABELS_655=Object.freeze({
 MoveSpeed:'vitesse de déplacement',WorkSpeedGlobal:'vitesse de travail générale',MiningSpeed:'vitesse de minage',ConstructionSpeed:'vitesse de construction',ResearchSpeed:'vitesse de recherche',
 GlobalLearningFactor:'vitesse d’apprentissage',RestRateMultiplier:'efficacité du repos',MentalBreakThreshold:'seuil de crise mentale',PsychicSensitivity:'sensibilité psychique',
} as const);
export type ScenarioStat655=keyof typeof SCENARIO_STAT_LABELS_655;
export const SCENARIO_STATS_655:readonly ScenarioStat655[]=Object.freeze(Object.keys(SCENARIO_STAT_LABELS_655) as ScenarioStat655[]);

/** Buildings of the Architect's build categories (BuildableByPlayer), in its
 * order; a test compares them with the interface's own list. */
export const SCENARIO_BUILDINGS_655:readonly StructureKind[]=Object.freeze([
 'wall','door','autodoor','ornate-door','fence','fence-gate','animal-flap',
 'crafting-spot','butcher-spot','butcher-table','fueled-stove','electric-stove','nutrient-paste-dispenser','hopper','stonecutter','brewery','electric-smelter',
 'tailor-bench','electric-tailor-bench','fueled-smithy','electric-smithy','machining-table','fabrication-bench','research-bench','hi-tech-research-bench','fermenting-barrel',
 'art-bench','drug-lab','biofuel-refinery','electric-crematorium','hydroponics-basin','deep-drill',
 'sleeping-spot','double-sleeping-spot','bed','double-bed','royal-bed','hospital-bed','bedroll','double-bedroll','animal-sleeping-spot','animal-sleeping-box',
 'animal-bed','shelf','small-shelf','bookcase','small-bookcase','end-table','dresser','table','table-square','table-long','table-large','stool','dining-chair','armchair','couch',
 'flower-pot','torch-lamp','wall-torch','standing-lamp','wall-lamp','flood-light','sun-lamp',
 'power-conduit','hidden-conduit','waterproof-conduit','power-switch','battery','wood-generator','chemfuel-generator','wind-turbine','solar-generator','watermill-generator','geothermal-generator',
 'sandbags','barricade','spike-trap','ied-high-explosive','ied-incendiary','ied-emp','ied-smoke','ied-firefoam','ied-antigrain','mini-turret','autocannon-turret',
 'uranium-slug-turret','mortar','foam-turret','rocket-swarm-turret',
 'marriage-spot','party-spot','caravan-packing-spot','grave','cryptosleep-casket','egg-box','pen-marker','firefoam-popper','orbital-beacon','comms-console','pod-launcher',
 'transport-pod','moisture-pump','ground-scanner','long-range-scanner','multi-analyzer','vitals-monitor','tool-cabinet',
 'horseshoes','hoopstone-ring','game-of-ur-board','chess-table','poker-table','billiards-table','tube-television','flatscreen-television',
 'ship-beam','ship-cryptosleep-casket','ship-computer','ship-reactor','ship-engine','ship-sensors',
 'campfire','passive-cooler','heater','cooler','vent',
] as StructureKind[]);

/** Insects are never tamed: Core's PossibleAnimals keeps the animals the
 * player's faction can own. */
const WILD_ONLY:ReadonlySet<string>=new Set(['megascarab','spelopede','megaspider']);
const EXCLUDED_KINDS:ReadonlySet<string>=new Set(['corpse','mech-corpse','unfinished','plant','book']);

export interface ScenarioCatalog655 {
 /** Items a start can deliver; `single` have a stack limit of one. */
 readonly items:ReadonlySet<string>;readonly single:ReadonlySet<string>;
 /** Items Core can scatter on the map. */
 readonly scatter:ReadonlySet<string>;
 readonly animals:ReadonlySet<string>;readonly research:ReadonlySet<string>;readonly traits:ReadonlySet<string>;readonly buildings:ReadonlySet<string>;
 readonly itemList:readonly ItemId[];readonly animalList:readonly AnimalSpeciesId[];readonly researchList:readonly ResearchProject[];readonly traitList:readonly TraitId[];
}
let built:ScenarioCatalog655|undefined;
/** Built at first use, so the module can be imported from anywhere. */
export function scenarioCatalog655():ScenarioCatalog655 {
 if(built)return built;
 const itemList=(Object.keys(ITEM_DEFINITIONS) as ItemId[]).filter(id=>!EXCLUDED_KINDS.has(ITEM_DEFINITIONS[id].kind)&&id!=='legacy-chunk');
 const animalList=[...new Set(Object.values(INITIAL_ANIMAL_FACTS_256).map(fact=>fact.species))].filter(species=>!WILD_ONLY.has(species));
 const researchList=(Object.keys(RESEARCH_PREREQUISITES) as ResearchProject[]);
 const traitList=(Object.keys(TRAITS) as TraitId[]).filter(id=>TRAITS[id].def!==undefined);
 return built=Object.freeze({
  itemList:Object.freeze(itemList),animalList:Object.freeze(animalList),researchList:Object.freeze(researchList),traitList:Object.freeze(traitList),
  items:new Set<string>(itemList),single:new Set<string>(itemList.filter(id=>ITEM_DEFINITIONS[id].stackLimit===1)),scatter:new Set<string>(itemList),
  animals:new Set<string>(animalList),research:new Set<string>(researchList),traits:new Set<string>(traitList),buildings:new Set<string>(SCENARIO_BUILDINGS_655),
 });
}
/** BaseMarketValue used by the random quantities (ScenPart_ThingCount). */
export const scenarioItemValue655=(item:ItemId|'ship-chunk'):number=>item==='ship-chunk'?100:tradeCatalogueEntry(item,655)?.baseMarketValue??20;
