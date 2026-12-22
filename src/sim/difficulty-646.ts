/** Schema 646: the six difficulties of Core and Custom (DifficultyDefs.xml,
 * DifficultyDef, Difficulty), rewritten for Elsewhere. A preset is never
 * stored: its values are read from this table, so a game keeps the preset's
 * name and Core values. A custom difficulty stores its whole value record in
 * the game profile, as Core's Storyteller.difficulty does. Fields that belong
 * only to Core's expansions (Biotech children, wastepacks, fishing,
 * Ideology conversion, Anomaly) are left out. */
export const DIFFICULTY_SCHEMA_646=646;
export const isDifficultySchema646=(version:unknown):boolean=>Number(version)>=DIFFICULTY_SCHEMA_646;

export type PresetDifficultyId646='peaceful'|'community-builder'|'adventure-story'|'strive-to-survive'|'blood-and-dust'|'losing-is-fun';
export type DifficultyId646=PresetDifficultyId646|'custom';
/** The DifficultyDefs of Core in their file order (Peaceful, Easy, Medium, Rough, Hard, Extreme, Custom). */
export const DIFFICULTY_IDS_646:readonly DifficultyId646[]=Object.freeze(['peaceful','community-builder','adventure-story','strive-to-survive','blood-and-dust','losing-is-fun','custom']);
/** The three difficulties admitted before schema 646 (Easy, Medium, Rough). */
export const LEGACY_DIFFICULTY_IDS_646:readonly DifficultyId646[]=Object.freeze(['community-builder','adventure-story','strive-to-survive']);
export const isDifficultyId646=(v:unknown):v is DifficultyId646=>typeof v==='string'&&(DIFFICULTY_IDS_646 as readonly string[]).includes(v);
/** Core defName of each difficulty. */
export const CORE_DIFFICULTY_DEF_646:Readonly<Record<DifficultyId646,string>>=Object.freeze({peaceful:'Peaceful','community-builder':'Easy','adventure-story':'Medium','strive-to-survive':'Rough','blood-and-dust':'Hard','losing-is-fun':'Extreme',custom:'Custom'});

/** Core Difficulty fields applied or kept by Elsewhere (no expansion field). */
export interface CoreDifficulty646 {
  threatScale:number;allowBigThreats:boolean;allowIntroThreats:boolean;allowCaveHives:boolean;peacefulTemples:boolean;allowViolentQuests:boolean;predatorsHuntHumanlikes:boolean;
  scariaRotChance:number;colonistMoodOffset:number;tradePriceFactorLoss:number;cropYieldFactor:number;mineYieldFactor:number;butcherYieldFactor:number;researchSpeedFactor:number;
  diseaseIntervalFactor:number;enemyReproductionRateFactor:number;playerPawnInfectionChanceFactor:number;manhunterChanceOnDamageFactor:number;deepDrillInfestationChanceFactor:number;
  nomadicMineableResourcesFactor:number;foodPoisonChanceFactor:number;maintenanceCostFactor:number;enemyDeathOnDownedChanceFactor:number;adaptationGrowthRateFactorOverZero:number;
  adaptationEffectFactor:number;questRewardValueFactor:number;raidLootPointsFactor:number;allowTraps:boolean;allowTurrets:boolean;allowMortars:boolean;classicMortars:boolean;
  allowExtremeWeatherIncidents:boolean;fixedWealthMode:boolean;fixedWealthTimeFactor:number;friendlyFireChanceFactor:number;allowInstantKillChance:number;
  minThreatPointsRangeCeiling:number;adultAgingRate:number;unwaveringPrisoners:boolean;
}
export type DifficultyField646=keyof CoreDifficulty646;
/** DifficultyDef's own defaults, then Difficulty.CopyFrom's fixed values
 * (fixedWealthTimeFactor 1, friendlyFireChanceFactor .4, allowInstantKillChance 1). */
const DEFAULTS:CoreDifficulty646={threatScale:1,allowBigThreats:true,allowIntroThreats:true,allowCaveHives:true,peacefulTemples:false,allowViolentQuests:true,predatorsHuntHumanlikes:true,
  scariaRotChance:0,colonistMoodOffset:0,tradePriceFactorLoss:0,cropYieldFactor:1,mineYieldFactor:1,butcherYieldFactor:1,researchSpeedFactor:1,
  diseaseIntervalFactor:1,enemyReproductionRateFactor:1,playerPawnInfectionChanceFactor:1,manhunterChanceOnDamageFactor:1,deepDrillInfestationChanceFactor:1,
  nomadicMineableResourcesFactor:1,foodPoisonChanceFactor:1,maintenanceCostFactor:1,enemyDeathOnDownedChanceFactor:1,adaptationGrowthRateFactorOverZero:1,
  adaptationEffectFactor:1,questRewardValueFactor:1,raidLootPointsFactor:1,allowTraps:true,allowTurrets:true,allowMortars:true,classicMortars:false,
  allowExtremeWeatherIncidents:true,fixedWealthMode:false,fixedWealthTimeFactor:1,friendlyFireChanceFactor:.4,allowInstantKillChance:1,
  minThreatPointsRangeCeiling:70,adultAgingRate:1,unwaveringPrisoners:true};
const preset=(values:Partial<CoreDifficulty646>):Readonly<CoreDifficulty646>=>Object.freeze({...DEFAULTS,...values});
/** Every value written in Difficulties.xml (Core 1.6.4871); the others are DifficultyDef's defaults. */
export const CORE_DIFFICULTIES_646:Readonly<Record<PresetDifficultyId646,Readonly<CoreDifficulty646>>>=Object.freeze({
  peaceful:preset({threatScale:.1,allowBigThreats:false,allowIntroThreats:false,peacefulTemples:true,allowCaveHives:false,allowViolentQuests:false,predatorsHuntHumanlikes:false,
    colonistMoodOffset:10,cropYieldFactor:1.2,mineYieldFactor:1.2,researchSpeedFactor:1.2,diseaseIntervalFactor:3,enemyReproductionRateFactor:.1,playerPawnInfectionChanceFactor:.3,
    manhunterChanceOnDamageFactor:.25,deepDrillInfestationChanceFactor:0,nomadicMineableResourcesFactor:1,foodPoisonChanceFactor:.3,maintenanceCostFactor:1,
    enemyDeathOnDownedChanceFactor:.5,adaptationGrowthRateFactorOverZero:0,scariaRotChance:0,allowExtremeWeatherIncidents:false,minThreatPointsRangeCeiling:45}),
  'community-builder':preset({threatScale:.3,predatorsHuntHumanlikes:false,colonistMoodOffset:10,cropYieldFactor:1.2,mineYieldFactor:1.2,researchSpeedFactor:1.2,
    diseaseIntervalFactor:2.5,enemyReproductionRateFactor:.15,playerPawnInfectionChanceFactor:.5,deepDrillInfestationChanceFactor:.25,nomadicMineableResourcesFactor:.75,
    foodPoisonChanceFactor:.5,maintenanceCostFactor:1,enemyDeathOnDownedChanceFactor:.9,adaptationGrowthRateFactorOverZero:.25,scariaRotChance:0,
    allowExtremeWeatherIncidents:false,minThreatPointsRangeCeiling:45}),
  'adventure-story':preset({threatScale:.6,colonistMoodOffset:5,cropYieldFactor:1,mineYieldFactor:1,researchSpeedFactor:1,diseaseIntervalFactor:1.5,enemyReproductionRateFactor:.5,
    playerPawnInfectionChanceFactor:.75,deepDrillInfestationChanceFactor:.75,nomadicMineableResourcesFactor:.5,foodPoisonChanceFactor:.75,maintenanceCostFactor:1,
    enemyDeathOnDownedChanceFactor:1,adaptationGrowthRateFactorOverZero:.75,scariaRotChance:.333}),
  'strive-to-survive':preset({threatScale:1,adaptationEffectFactor:.9,colonistMoodOffset:0,cropYieldFactor:1,mineYieldFactor:1,researchSpeedFactor:1,diseaseIntervalFactor:1,
    enemyReproductionRateFactor:1,deepDrillInfestationChanceFactor:1,nomadicMineableResourcesFactor:.5,foodPoisonChanceFactor:1,maintenanceCostFactor:1,
    enemyDeathOnDownedChanceFactor:1,adaptationGrowthRateFactorOverZero:1,scariaRotChance:.6}),
  'blood-and-dust':preset({threatScale:1.55,adaptationEffectFactor:.7,colonistMoodOffset:-5,tradePriceFactorLoss:.1,cropYieldFactor:.95,mineYieldFactor:.95,butcherYieldFactor:.9,
    researchSpeedFactor:.95,diseaseIntervalFactor:.95,enemyReproductionRateFactor:1,deepDrillInfestationChanceFactor:1.1,nomadicMineableResourcesFactor:.5,foodPoisonChanceFactor:1.1,
    maintenanceCostFactor:1,enemyDeathOnDownedChanceFactor:1,adaptationGrowthRateFactorOverZero:1,scariaRotChance:.742}),
  'losing-is-fun':preset({threatScale:2.2,adaptationEffectFactor:.4,colonistMoodOffset:-10,tradePriceFactorLoss:.2,cropYieldFactor:.8,mineYieldFactor:.8,butcherYieldFactor:.8,
    researchSpeedFactor:.9,diseaseIntervalFactor:.9,enemyReproductionRateFactor:1,playerPawnInfectionChanceFactor:1.1,deepDrillInfestationChanceFactor:1.3,
    nomadicMineableResourcesFactor:.5,foodPoisonChanceFactor:1.2,maintenanceCostFactor:1,enemyDeathOnDownedChanceFactor:1,adaptationGrowthRateFactorOverZero:1,scariaRotChance:.818}),
});

/** StorytellerUI.DrawCustomLeft/Right: each slider's range and precision, each checkbox. */
export interface DifficultySlider646 {kind:'slider';min:number;max:number;precision:number;style:'percent'|'integer'|'offset';reciprocal?:number}
export interface DifficultyCheckbox646 {kind:'checkbox';invert?:true}
export type DifficultyControl646=DifficultySlider646|DifficultyCheckbox646;
const pct=(min:number,max:number):DifficultySlider646=>({kind:'slider',min,max,precision:.01,style:'percent'});
const box:DifficultyCheckbox646={kind:'checkbox'};
/** The Custom panel of Core, section by section, without the expansion lines. */
export const CUSTOM_DIFFICULTY_SECTIONS_646:readonly {id:string;label:string;fields:readonly [DifficultyField646,DifficultyControl646][]}[]=Object.freeze([
  {id:'threats',label:'Menaces',fields:[['threatScale',pct(0,5)],['allowBigThreats',box],['allowViolentQuests',box],['allowIntroThreats',box],['predatorsHuntHumanlikes',box],['allowExtremeWeatherIncidents',box]]},
  {id:'economy',label:'Économie',fields:[['cropYieldFactor',pct(0,5)],['mineYieldFactor',pct(0,5)],['butcherYieldFactor',pct(0,5)],['researchSpeedFactor',pct(0,5)],['questRewardValueFactor',pct(0,5)],
    ['raidLootPointsFactor',pct(0,5)],['tradePriceFactorLoss',pct(0,.5)],['maintenanceCostFactor',pct(.01,1)],['scariaRotChance',pct(0,1)],['enemyDeathOnDownedChanceFactor',pct(0,1)],['nomadicMineableResourcesFactor',pct(0,2)]]},
  {id:'aging',label:'Vieillissement',fields:[['adultAgingRate',{kind:'slider',min:1,max:6,precision:1,style:'integer'}]]},
  {id:'general',label:'Général',fields:[['colonistMoodOffset',{kind:'slider',min:-20,max:20,precision:1,style:'offset'}],['foodPoisonChanceFactor',pct(0,5)],['manhunterChanceOnDamageFactor',pct(0,5)],
    ['playerPawnInfectionChanceFactor',pct(0,5)],['diseaseIntervalFactor',{kind:'slider',min:0,max:5,precision:.01,style:'percent',reciprocal:100}],['enemyReproductionRateFactor',pct(0,5)],
    ['deepDrillInfestationChanceFactor',pct(0,5)],['friendlyFireChanceFactor',pct(0,1)],['allowInstantKillChance',pct(0,1)],['peacefulTemples',{kind:'checkbox',invert:true}],['allowCaveHives',box],['unwaveringPrisoners',box]]},
  {id:'tools',label:'Outils du joueur',fields:[['allowTraps',box],['allowTurrets',box],['allowMortars',box],['classicMortars',box]]},
  {id:'adaptation',label:'Adaptation',fields:[['adaptationGrowthRateFactorOverZero',pct(0,1)],['adaptationEffectFactor',pct(0,1)],['fixedWealthMode',box],['fixedWealthTimeFactor',{kind:'slider',min:1,max:20,precision:1,style:'integer'}]]},
]);
const BOOLEAN_FIELDS=new Set<DifficultyField646>(Object.entries(DEFAULTS).filter(([,v])=>typeof v==='boolean').map(([k])=>k as DifficultyField646));
export const DIFFICULTY_FIELDS_646:readonly DifficultyField646[]=Object.freeze(Object.keys(DEFAULTS) as DifficultyField646[]);
/** StorytellerUI.Reciprocal: the disease frequency the slider shows (x 10 of the cutoff for none). */
export function reciprocal646(value:number,cutoff:number):number {
  const limit=cutoff*10;
  if(Math.abs(value)<.01)return limit;
  if(value>=.99*limit)return 0;
  return 1/value;
}
/** Bounds a stored custom value may take: the slider range, or what Difficulty
 * itself enforces (maintenanceCostFactor >= .01, minThreatPointsRangeCeiling >= 35,
 * the disease interval up to its reciprocal cutoff). */
function numericBounds(field:DifficultyField646):[number,number] {
  if(field==='minThreatPointsRangeCeiling')return [35,10000];
  if(field==='diseaseIntervalFactor')return [0,1000];
  for(const section of CUSTOM_DIFFICULTY_SECTIONS_646)for(const [name,control] of section.fields)if(name===field&&control.kind==='slider')return [control.min,control.max];
  return [0,10];
}
/** A stored custom difficulty: exactly the Core fields, each within its range. */
export function validCustomDifficulty646(value:unknown):value is CoreDifficulty646 {
  if(typeof value!=='object'||value===null||Array.isArray(value)||Object.getPrototypeOf(value)!==Object.prototype)return false;
  const record=value as Record<string,unknown>,keys=Reflect.ownKeys(record);
  if(keys.length!==DIFFICULTY_FIELDS_646.length||keys.some(k=>typeof k!=='string'||!(DIFFICULTY_FIELDS_646 as readonly string[]).includes(k)))return false;
  for(const field of DIFFICULTY_FIELDS_646){
    const d=Object.getOwnPropertyDescriptor(record,field);if(!d?.enumerable||!Object.hasOwn(d,'value'))return false;
    const v=d.value;
    if(BOOLEAN_FIELDS.has(field)){if(typeof v!=='boolean')return false;continue;}
    const [min,max]=numericBounds(field);
    if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)return false;
  }
  return true;
}
/** Difficulty.CopyFrom: a fresh mutable copy of a preset's values. */
export const copyDifficulty646=(id:PresetDifficultyId646):CoreDifficulty646=>({...CORE_DIFFICULTIES_646[id]});
/** StorytellerUI: choosing Custom starts from Rough's values (DifficultyDefOf.Rough). */
export const customStartingValues646=():CoreDifficulty646=>copyDifficulty646('strive-to-survive');
/** GenMath.RoundTo of a slider's precision, then the slider's range. */
export function customSliderValue646(field:DifficultyField646,raw:number):number {
  const [min,max]=numericBounds(field);let precision=.01;
  for(const section of CUSTOM_DIFFICULTY_SECTIONS_646)for(const [name,control] of section.fields)if(name===field&&control.kind==='slider')precision=control.precision;
  const rounded=Math.round(raw/precision)*precision;
  return Math.min(max,Math.max(min,Number(rounded.toFixed(4))));
}

/** French labels and short descriptions adapted from Core's DifficultyDefs. */
/** The storytellers of Storytellers.xml a game can have, in their list order. */
export const STORYTELLER_IDS_646=['cassandra','phoebe','randy'] as const;
export type StorytellerId646=typeof STORYTELLER_IDS_646[number];
export const STORYTELLER_NAMES_646:Readonly<Record<StorytellerId646,string>>={cassandra:'Cassandra Classique',phoebe:'Phoebe Amicale',randy:'Randy Aléatoire'};
export const DIFFICULTY_LABELS_646:Readonly<Record<DifficultyId646,string>>=Object.freeze({
  peaceful:'Paisible','community-builder':'Bâtisseur de communauté','adventure-story':'Récit d’aventure','strive-to-survive':'Lutte pour la survie',
  'blood-and-dust':'De sang et de poussière','losing-is-fun':'Perdre est amusant',custom:'Personnalisé',
});
export const DIFFICULTY_DESCRIPTIONS_646:Readonly<Record<DifficultyId646,string>>=Object.freeze({
  peaceful:'Bâtir sans grande menace directe. Maladies, crises et animaux enragés restent possibles. Pour apprendre sans pression ou simplement construire.',
  'community-builder':'Bâtir une communauté avec un goût de danger : les menaces arrivent, affaiblies. Pour débuter ou soigner une colonie parfaite.',
  'adventure-story':'De la place pour grandir, sur une planète qui reste dangereuse. Pour un premier essai d’un joueur de stratégie expérimenté.',
  'strive-to-survive':'Survivre sur une planète rude : triomphes et tragédies. Pour les joueurs expérimentés.',
  'blood-and-dust':'Une survie brutale : même en jouant bien, des gens mourront. Il faut prévoir les menaces et saisir chaque avantage.',
  'losing-is-fun':'Un réglage volontairement injuste : d’énormes menaces s’abattent jusqu’à la chute de la colonie.',
  custom:'Définir soi-même chaque réglage, à partir des valeurs de Lutte pour la survie ou d’un autre niveau.',
});
/** French labels of the Custom panel's lines. */
export const DIFFICULTY_FIELD_LABELS_646:Readonly<Record<DifficultyField646,string>>=Object.freeze({
  threatScale:'Échelle des menaces',allowBigThreats:'Grandes menaces',allowIntroThreats:'Menaces d’introduction',allowCaveHives:'Ruches d’insectes dans les grottes',
  peacefulTemples:'Temples anciens gardés',allowViolentQuests:'Quêtes violentes',predatorsHuntHumanlikes:'Prédateurs qui chassent les humains',scariaRotChance:'Pourriture des scariés',
  colonistMoodOffset:'Humeur des colons',tradePriceFactorLoss:'Perte au commerce',cropYieldFactor:'Rendement des cultures',mineYieldFactor:'Rendement du minage',
  butcherYieldFactor:'Rendement de la boucherie',researchSpeedFactor:'Vitesse de recherche',diseaseIntervalFactor:'Fréquence des maladies',enemyReproductionRateFactor:'Reproduction des ennemis',
  playerPawnInfectionChanceFactor:'Risque d’infection des colons',manhunterChanceOnDamageFactor:'Animaux enragés par les blessures',deepDrillInfestationChanceFactor:'Infestations des foreuses',
  nomadicMineableResourcesFactor:'Ressources minables des cartes temporaires',foodPoisonChanceFactor:'Intoxications alimentaires',maintenanceCostFactor:'Coût d’entretien',
  enemyDeathOnDownedChanceFactor:'Mort des ennemis à terre',adaptationGrowthRateFactorOverZero:'Croissance de l’adaptation',adaptationEffectFactor:'Effet de l’adaptation',
  questRewardValueFactor:'Valeur des récompenses de quête',raidLootPointsFactor:'Butin des raids',allowTraps:'Pièges',allowTurrets:'Tourelles',allowMortars:'Mortiers',
  classicMortars:'Mortiers classiques',allowExtremeWeatherIncidents:'Météo extrême',fixedWealthMode:'Richesse fixe',fixedWealthTimeFactor:'Facteur de temps de la richesse fixe',
  friendlyFireChanceFactor:'Tirs amis',allowInstantKillChance:'Morts instantanées',minThreatPointsRangeCeiling:'Plafond des points minimaux',adultAgingRate:'Vieillissement des adultes',
  unwaveringPrisoners:'Prisonniers inébranlables',
});
