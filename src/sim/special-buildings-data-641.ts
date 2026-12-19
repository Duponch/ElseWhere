/* Schema 641: the special buildings of Core 1.6 (Buildings_Special.xml),
 * acquired as quest rewards (thingSetMakerTags RewardStandardCore) and
 * bought by exotic traders (tradeTags ExoticBuilding), never built: none has
 * a designation category or a research prerequisite. Facts read in the defs
 * and in ThoughtWorker_PsychicEmanatorSoothe, CompPowerPlant, CompGlower and
 * CompSpawner. Dependency-free data, read by the tables at module load. */

export const SPECIAL_BUILDINGS_SCHEMA_641=641;
export type SpecialBuildingKind641='psychic-emanator'|'vanometric-power-cell'|'infinite-chemreactor';
export const SPECIAL_BUILDING_KINDS_641:readonly SpecialBuildingKind641[]=Object.freeze(['psychic-emanator','vanometric-power-cell','infinite-chemreactor']);
export const isSpecialBuilding641=(kind:unknown):kind is SpecialBuildingKind641=>kind==='psychic-emanator'||kind==='vanometric-power-cell'||kind==='infinite-chemreactor';

export interface SpecialBuildingFacts641 {
 /** Thing size in cells (the emanator's 2 x 2 is only its drawSize). */
 width:number;depth:number;
 marketValue:number;maxHitPoints:number;flammability:number;beauty:number;massGrams:number;
 /** costList: steel and ComponentSpacer (advanced components). */
 steel:number;advancedComponents:number;
 /** WorkToBuild when the def states it (installing uses the minified work, not this). */
 workCore:number;
 fillPercent:number;pathCost:number;impassable:boolean;rotatable:boolean;
 /** CompPowerTrader basePowerConsumption, or the CompPowerPlant output (negative consumption). */
 powerWatts:number;producesPower:boolean;flickable:boolean;breakdownable:boolean;
 label:string;
}
export const SPECIAL_BUILDINGS_641:Readonly<Record<SpecialBuildingKind641,Readonly<SpecialBuildingFacts641>>>=Object.freeze({
 'psychic-emanator':Object.freeze({width:1,depth:1,marketValue:1300,maxHitPoints:100,flammability:0,beauty:0,massGrams:15000,steel:50,advancedComponents:6,workCore:2000,
  fillPercent:.2,pathCost:30,impassable:false,rotatable:false,powerWatts:200,producesPower:false,flickable:true,breakdownable:true,label:'Émetteur psychique'}),
 // No WorkToBuild statBase: the stat's default applies; it is never built.
 'vanometric-power-cell':Object.freeze({width:1,depth:2,marketValue:1200,maxHitPoints:200,flammability:0,beauty:0,massGrams:15000,steel:100,advancedComponents:6,workCore:0,
  fillPercent:.4,pathCost:42,impassable:false,rotatable:true,powerWatts:1000,producesPower:true,flickable:false,breakdownable:false,label:'Cellule d’énergie vanométrique'}),
 'infinite-chemreactor':Object.freeze({width:2,depth:2,marketValue:1500,maxHitPoints:200,flammability:1,beauty:-10,massGrams:35000,steel:200,advancedComponents:6,workCore:8000,
  fillPercent:1,pathCost:0,impassable:true,rotatable:false,powerWatts:300,producesPower:false,flickable:true,breakdownable:true,label:'Chimioréacteur infini'}),
});

/** ThoughtWorker_PsychicEmanatorSoothe.Radius and PsychicEmanatorSoothe's baseMoodEffect. */
export const PSYCHIC_EMANATOR_RADIUS_641=15;
export const PSYCHIC_EMANATOR_MOOD_641=5;
/** VanometricPowerCell CompGlower: radius 3, colour (227, 233, 168). */
export const VANOMETRIC_GLOW_641=Object.freeze({radius:3,red:227,green:233,blue:168});
/** InfiniteChemreactor CompProperties_Spawner: 75 chemfuel every 600 000 Core
 * ticks (10 days), counted only while powered (requiresPower). */
export const CHEMREACTOR_SPAWN_641=Object.freeze({item:'chemfuel' as const,count:75,intervalCore:600_000});
/** The countdown a chemreactor starts with when it is spawned (CompSpawner.PostSpawnSetup, not after a load). */
export const newChemreactorCountdown641=():number=>CHEMREACTOR_SPAWN_641.intervalCore;


/** The ThingDefs of Core tagged RewardStandardCore, their MarketValue and
 * whether one stack holds a single thing (stackLimit 1). */
interface RewardCoreDef641 {readonly def:string;readonly value:number;readonly single:boolean;readonly kind?:SpecialBuildingKind641}
export const REWARD_STANDARD_CORE_DEFS_641:readonly RewardCoreDef641[]=Object.freeze(([
 {def:'Luciferium',value:70,single:false},{def:'ArchotechEye',value:2800,single:true},{def:'ArchotechArm',value:2800,single:true},{def:'ArchotechLeg',value:2800,single:true},
 {def:'PsychicEmanator',value:1300,single:true,kind:'psychic-emanator'},{def:'VanometricPowerCell',value:1200,single:true,kind:'vanometric-power-cell'},{def:'InfiniteChemreactor',value:1500,single:true,kind:'infinite-chemreactor'},
 {def:'MechSerumHealer',value:1300,single:true},{def:'TechprofSubpersonaCore',value:1000,single:true},{def:'MedicineUltratech',value:50,single:false},
 {def:'ComponentSpacer',value:200,single:false},{def:'ReinforcedBarrel',value:600,single:false},{def:'Shell_AntigrainWarhead',value:1200,single:false},{def:'Hyperweave',value:9,single:false},
] as RewardCoreDef641[]).map(d=>Object.freeze(d)));
/** Weight of Reward_ItemsStandard's RewardStandardCore option (3), and the
 * other weights that generate without an extension, as ai-core-reward-559
 * counts them: 5 + 2.5 + 1 + 1.5 (books) + 1.5 (quality) + 0.5 (raw); the
 * tribal option adds 10. */
export const REWARD_CORE_OPTION_WEIGHT_641=3,REWARD_OTHER_WEIGHTS_641=12,REWARD_TRIBAL_WEIGHT_641=10;
/** ThingSetMaker_MarketValue's minSingleItemMarketValuePct of the option. */
export const REWARD_MIN_SINGLE_VALUE_PCT_641=.15;
/** Chance that Reward_ItemsStandard takes the RewardStandardCore option,
 * once the persona core option was not taken (its own draw comes first). */
export const rewardCoreOptionChance641=(version:number,tribalMaker:boolean):number=>version<SPECIAL_BUILDINGS_SCHEMA_641?0:
 REWARD_CORE_OPTION_WEIGHT_641/(REWARD_CORE_OPTION_WEIGHT_641+REWARD_OTHER_WEIGHTS_641+(tribalMaker?REWARD_TRIBAL_WEIGHT_641:0));
/** The RewardStandardCore defs ThingSetMakerByTotalStatUtility keeps for a
 * total value: a single thing worth between 15 % of the total and the total,
 * a stackable one whose single unit fits. Read in Core's def order. */
export const rewardCoreCandidates641=(total:number)=>REWARD_STANDARD_CORE_DEFS_641.filter(d=>d.value<=total&&(!d.single||d.value>=REWARD_MIN_SINGLE_VALUE_PCT_641*total));
