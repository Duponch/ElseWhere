import {startPlan655} from './scenario-start-655.ts';
import {drawStartingPossessions501,type StartingPossessionDef501,type StartingPossessionRange501,type StartingPossessionInput501,type StartingPossession501,type StartingPossessionResult501} from './starting-possessions-501.ts';
import {CORE_BACKSTORIES_370,CORE_BACKSTORY_LIST_370} from './core-backstories-370.ts';
import {CORE_SOLID_BACKSTORY_FACT_LIST_487,CORE_SOLID_BACKSTORY_FACTS_487,isCoreSolidBackstoryId487} from './core-solid-backstory-facts-487.ts';
import {TRAITS,type CoreTraitDefName} from './traits.ts';
import type {StartingChemical447} from './starting-addictions-447.ts';
import type {StartingBirthRandom447} from './starting-bio-traits-447.ts';
import type {ClassicScenarioSelection436} from './classic-start-436.ts';
import type {ItemId} from './items.ts';
import type {Pawn} from './types.ts';
import {isExtraStartingPossession507} from './starting-loose-content-507.ts';
import {STARTING_LOOSE_APPAREL_SCHEMA_512,isStartingLooseApparel512} from './starting-loose-apparel-512.ts';
import {STARTING_BOOK_SCHEMA_513,startingBookItem513} from './starting-books-513.ts';
import {STARTING_PACKED_SCHEMA_514,isStartingPackedPossession514} from './starting-packed-content-514.ts';

/** Existing, fixed-definition items only. A mapping does not perform MakeThing,
 * quality, food ingredients or owner transfer. Stuff, books, fertilized eggs
 * and minified furniture deliberately have no materialization mapping here. */
export const STARTING_POSSESSION_ITEMS_501:Readonly<Partial<Record<string,ItemId>>>=Object.freeze({
 Beer:'beer',Ambrosia:'ambrosia',GoJuice:'go-juice',Luciferium:'luciferium',Penoxycyline:'penoxycyline',
 Flake:'flake',PsychiteTea:'psychite-tea',Yayo:'yayo',SmokeleafJoint:'smokeleaf-joint',WakeUp:'wake-up',
 Heart:'heart',Kidney:'kidney',ThrumboHorn:'thrumbo-horn',ElephantTusk:'elephant-tusk',
 MealSurvivalPack:'survival-meal',MealNutrientPaste:'nutrient-paste-meal',MealFine:'fine-meal',
 MealFine_Veg:'vegetarian-fine-meal',MealFine_Meat:'carnivore-fine-meal',MealLavish:'lavish-meal',
 Kibble:'kibble',Chocolate:'chocolate',Milk:'milk',InsectJelly:'insect-jelly',Skull:'skull',
 MedicineHerbal:'herbal-medicine',MedicineIndustrial:'medicine',MedicineUltratech:'glitterworld-medicine',
 ComponentIndustrial:'component',Neutroamine:'neutroamine',Chemfuel:'chemfuel',RawPotatoes:'potato',
 RawFungus:'raw-fungus',RawAgave:'agave-fruit',RawCorn:'corn',RawBerries:'berries',Hay:'hay',RawHops:'hops',PsychoidLeaves:'psychoid-leaves',
 Shell_HighExplosive:'shell-high-explosive',Shell_Incendiary:'shell-incendiary',Shell_EMP:'shell-emp',Shell_Smoke:'shell-smoke',Shell_Firefoam:'shell-firefoam',
 Silver:'silver',Gold:'gold',Plasteel:'plasteel',WoodLog:'wood',Jade:'jade',Cloth:'cloth',
 WoolSheep:'sheep-wool',WoolAlpaca:'alpaca-wool',WoolMegasloth:'megasloth-wool',WoolMuffalo:'muffalo-wool',WoolBison:'bison-wool',
 Leather_Wolf:'wolf-leather',Leather_Panthera:'panthera-fur',Leather_Bluefur:'bluefur',Leather_Bear:'bear-leather',Leather_GuineaPig:'guinea-pig-fur',
 Apparel_PsychicFoilHelmet:'psychic-foil-helmet',BlocksMarble:'marble-blocks',
 Gun_Revolver:'revolver',Gun_Autopistol:'autopistol',Gun_BoltActionRifle:'bolt-action-rifle',Gun_PumpShotgun:'pump-shotgun',Gun_SniperRifle:'sniper-rifle',
 Weapon_GrenadeMolotov:'molotovs',Bow_Short:'short-bow',Pila:'pila',Dye:'dye',
 Meat_Bison:'bison-meat',Meat_Pig:'pig-meat',Meat_Thrumbo:'thrumbo-meat',Meat_Human:'human-meat',
} as const satisfies Record<string,ItemId>);

/** Installed Core 1.6.4871: DirectoryInfo.GetFiles order as used by
 * DirectXmlLoader, then definition order inside each file, with ThingDef XML
 * inheritance resolved. Only mechanical identities, limits and counts are
 * recorded. Rows without possessionCount cannot enter the random pool.
 * The 71 XML candidates gain Meat_Human from ThingDefGenerator_Meat, producing
 * 72 random candidates. Other generated meat rows are story/trait metadata.
 * All nine CompProperties_Drug definitions have generateCommonality=1 and
 * needLevelOffset=.9. Their relative order is retained without tech filtering.
 */
const rows:readonly (readonly [def:string,stackLimit:number,possessionCount?:number,chemical?:string])[]=[
 ['TextBook',1,1],['Schematic',1,1],['Novel',1,1],
 ['Beer',25,6,'Alcohol'],['Ambrosia',150,0,'Ambrosia'],['GoJuice',150,0,'GoJuice'],['Luciferium',150,0,'Luciferium'],
 ['Penoxycyline',150,10],['Flake',150,0,'Psychite'],['PsychiteTea',150,0,'Psychite'],['Yayo',150,0,'Psychite'],
 ['SmokeleafJoint',150,5,'Smokeleaf'],['WakeUp',150,0,'WakeUp'],
 ['Heart',1],['Kidney',1],['Urn',1,1],['PlantPot',1],['SunLamp',1],['GameOfUrBoard',1],['Telescope',1,1],
 ['ThrumboHorn',10],['ElephantTusk',10,1],['MealSurvivalPack',10],['MealNutrientPaste',10],['MealFine',10],
 ['MealFine_Veg',10,2],['MealFine_Meat',10,2],['MealLavish',10],['Kibble',75],['Chocolate',75,10],['Milk',75],['InsectJelly',75,10],['Skull',25,1],
 ['EggChickenFertilized',75,1],['EggCobraFertilized',75,1],['EggIguanaFertilized',75,1],['EggTortoiseFertilized',75,1],
 ['EggCassowaryFertilized',75,1],['EggEmuFertilized',75,1],['EggOstrichFertilized',75,1],['EggTurkeyFertilized',75,1],['EggDuckFertilized',75,1],['EggGooseFertilized',75,1],
 ['MedicineHerbal',25,4],['MedicineIndustrial',25,3],['MedicineUltratech',25,2],['ComponentIndustrial',50,2],['Neutroamine',150,10],['Chemfuel',150,20],
 ['RawPotatoes',75,10],['RawFungus',75,10],['RawAgave',75,10],['RawCorn',75,10],['RawBerries',75,10],['Hay',200],['RawHops',75,10],['PsychoidLeaves',75,10],
 ['Shell_HighExplosive',25,1],['Shell_Incendiary',25,1],['Shell_EMP',25,1],['Shell_Smoke',25,2],['Shell_Firefoam',25,2],
 ['Silver',500,40],['Gold',500,5],['Plasteel',75],['WoodLog',75],['Jade',75],['Cloth',75],
 ['WoolSheep',100,30],['WoolAlpaca',100,30],['WoolMegasloth',100,30],['WoolMuffalo',100,30],['WoolBison',100,30],
 ['Leather_Wolf',75,20],['Leather_Panthera',75,20],['Leather_Bluefur',75,20],['Leather_Bear',75,20],['Leather_GuineaPig',75,20],
 ['Apparel_CowboyHat',1,1],['Apparel_BowlerHat',1,1],['Apparel_PsychicFoilHelmet',1],['Apparel_ClothMask',1,1],
 ['Apparel_Duster',1,1],['Apparel_Jacket',1,1],['Apparel_PlateArmor',1,1],['Apparel_Cape',1,1],['Apparel_Robe',1,1],['BlocksMarble',75],
 ['MeleeWeapon_Mace',1,1],['MeleeWeapon_Gladius',1,1],['MeleeWeapon_LongSword',1,1],['MeleeWeapon_Knife',1],['MeleeWeapon_Spear',1],
 ['Gun_Revolver',1,1],['Gun_Autopistol',1],['Gun_BoltActionRifle',1],['Gun_PumpShotgun',1,1],['Gun_SniperRifle',1,1],
 ['Weapon_GrenadeMolotov',1,1],['Bow_Short',1,1],['Pila',1],['Dye',75,25],
 ['Meat_Human',75,5],['Meat_Bison',75],['Meat_Pig',75],['Meat_Thrumbo',75],
];
export const CORE_STARTING_POSSESSION_DEFS_501:readonly StartingPossessionDef501[]=Object.freeze(rows.map(([def,stackLimit,possessionCount,chemical])=>Object.freeze({
 def,stackLimit,...possessionCount?{possessionCount}:{},represented:Object.hasOwn(STARTING_POSSESSION_ITEMS_501,def)||isExtraStartingPossession507(def)||isStartingLooseApparel512(def),
 ...chemical?{drug:Object.freeze({chemical,generateCommonality:1,needLevelOffset:.9})}:{},
})));
export const CORE_RANDOM_POSSESSION_DEFS_501=Object.freeze(CORE_STARTING_POSSESSION_DEFS_501.filter(definition=>(definition.possessionCount??0)>0));
/** Cape and its backstory possession require Royalty or Biotech in Core's
 * installed XML. Historical pools stay readable, prospective Core omits it. */
export const CORE_STARTING_POSSESSION_DEFS_512=Object.freeze(CORE_STARTING_POSSESSION_DEFS_501.filter(definition=>definition.def!=='Apparel_Cape'));
export const CORE_STARTING_POSSESSION_DEFS_513=Object.freeze(CORE_STARTING_POSSESSION_DEFS_512.map(definition=>startingBookItem513(definition.def)?Object.freeze({...definition,represented:true}):definition));
export const CORE_STARTING_POSSESSION_DEFS_514=Object.freeze(CORE_STARTING_POSSESSION_DEFS_513.map(definition=>isStartingPackedPossession514(definition.def)?Object.freeze({...definition,represented:true}):definition));
const byDef=new Map(CORE_STARTING_POSSESSION_DEFS_501.map(definition=>[definition.def,definition]));

const range=(def:string,min=1,max=min):StartingPossessionRange501=>Object.freeze({def,min,max});
/** Active Core TraitDef degreeDatas, in each degree's declared item order.
 * MayRequire Royalty equipment is excluded; no prose or display labels. */
const traitRows:readonly {readonly def:CoreTraitDefName;readonly degree:number;readonly possessions:readonly StartingPossessionRange501[]}[]=[
 {def:'PsychicSensitivity',degree:2,possessions:[range('Apparel_PsychicFoilHelmet')]},
 {def:'PsychicSensitivity',degree:1,possessions:[range('Apparel_PsychicFoilHelmet')]},
 {def:'ShootingAccuracy',degree:1,possessions:[range('Gun_BoltActionRifle')]},
 {def:'ShootingAccuracy',degree:-1,possessions:[range('Gun_Autopistol')]},
 {def:'Immunity',degree:-1,possessions:[range('MedicineIndustrial',2,5),range('Penoxycyline',5,10)]},
 {def:'Bloodlust',degree:0,possessions:[range('MeleeWeapon_LongSword')]},
 {def:'Psychopath',degree:0,possessions:[range('Skull'),range('Heart')]},
 {def:'Cannibal',degree:0,possessions:[range('Meat_Human',30,60)]},
 {def:'TooSmart',degree:0,possessions:[range('Schematic')]},
 {def:'Brawler',degree:0,possessions:[range('MeleeWeapon_Knife')]},
 {def:'NightOwl',degree:0,possessions:[range('WakeUp',5,10)]},
 {def:'Greedy',degree:0,possessions:[range('Gold',10,20)]},
 {def:'Pyromaniac',degree:0,possessions:[range('Weapon_GrenadeMolotov'),range('Chemfuel',10,20)]},
 {def:'FastLearner',degree:0,possessions:[range('TextBook')]},
 {def:'Undergrounder',degree:0,possessions:[range('RawFungus',30,60)]},
 {def:'TorturedArtist',degree:0,possessions:[range('Dye',10,20)]},
 {def:'Gourmand',degree:0,possessions:[range('MealFine',1,3)]},
];
export const CORE_TRAIT_POSSESSIONS_501=Object.freeze(traitRows.map(row=>Object.freeze({...row,possessions:Object.freeze(row.possessions)})));

export type StartingPossessionChemical501=StartingChemical447|'luciferium';
/** NeedDef.fallPerDay=.5 default; Core Drugs overrides only these three. */
export const STARTING_POSSESSION_NEEDS_501=Object.freeze({
 alcohol:{chemical:'Alcohol',fallPerDay:.5},ambrosia:{chemical:'Ambrosia',fallPerDay:.5},
 'go-juice':{chemical:'GoJuice',fallPerDay:.333},luciferium:{chemical:'Luciferium',fallPerDay:.15},
 psychite:{chemical:'Psychite',fallPerDay:.5},smokeleaf:{chemical:'Smokeleaf',fallPerDay:.5},'wake-up':{chemical:'WakeUp',fallPerDay:.333},
} as const);

function storyPossessions(id:string|undefined):readonly StartingPossessionRange501[] {
 if(id===undefined)return [];
 if(isCoreSolidBackstoryId487(id))return CORE_SOLID_BACKSTORY_FACTS_487[id].possessions;
 const story=CORE_BACKSTORIES_370[id as keyof typeof CORE_BACKSTORIES_370];
 if(!story)throw Error('Missing starting possession backstory metadata');
 return story.possessions.map(([def,count])=>range(def,count));
}
function addictionRecord(pawn:Pick<Pawn,'health'>,chemical:StartingPossessionChemical501){
 return chemical==='alcohol'?pawn.health?.alcohol?.addiction:chemical==='ambrosia'?pawn.health?.ambrosia382?.addiction:pawn.health?.drugs395?.addictions?.[chemical];
}
/** A new receipt from the original pawn and its caller-owned accepted hediff
 * order. Core-only births have no suppressed traits. NoPossessions is the
 * Naked Brutality scenario part, and does not erase the separate inventory. */
export function drawPawnStartingPossessions501(pawn:Pick<Pawn,'health'|'background'|'traits'>,scenario:ClassicScenarioSelection436,addictions:readonly StartingPossessionChemical501[],random:StartingBirthRandom447,version=501):StartingPossessionResult501 {
 const catalogue=version>=STARTING_PACKED_SCHEMA_514?CORE_STARTING_POSSESSION_DEFS_514:version>=STARTING_BOOK_SCHEMA_513?CORE_STARTING_POSSESSION_DEFS_513:version>=STARTING_LOOSE_APPAREL_SCHEMA_512?CORE_STARTING_POSSESSION_DEFS_512:CORE_STARTING_POSSESSION_DEFS_501;
 if(startPlan655(scenario).noPossessions)return drawStartingPossessions501({noPossessions:true,addictions:[],adulthood:[],traits:[]},catalogue,random);
 const present=(Object.keys(STARTING_POSSESSION_NEEDS_501) as StartingPossessionChemical501[]).filter(chemical=>!!addictionRecord(pawn,chemical));
 if(new Set(addictions).size!==addictions.length||present.length!==addictions.length||addictions.some(chemical=>!present.includes(chemical)))throw Error('Starting possessions lost their accepted addiction order');
 const input:StartingPossessionInput501={
  addictions:addictions.map(chemical=>{const need=STARTING_POSSESSION_NEEDS_501[chemical];return {chemical:need.chemical,fallPerDay:addictionRecord(pawn,chemical)?.need===undefined?null:need.fallPerDay};}),
  adulthood:storyPossessions(pawn.background?.adulthood).filter(row=>version<STARTING_LOOSE_APPAREL_SCHEMA_512||row.def!=='Apparel_Cape'),
  traits:(pawn.traits??[]).map(id=>{const trait=TRAITS[id];if(!trait)throw Error('Missing starting possession trait metadata');return {possessions:CORE_TRAIT_POSSESSIONS_501.find(row=>row.def===trait.def&&row.degree===trait.degree)?.possessions??[]};}),
 };
 return drawStartingPossessions501(input,catalogue,random);
}

/** Possible Core count intervals, kept separate so fixed counts are never
 * widened across gaps. This validates a receipt, not its birth provenance. */
const allowedCounts=new Map<string,readonly [number,number][]>();
function allow(def:string,min:number,max:number):void {
 const definition=byDef.get(def);if(!definition)throw Error('Incomplete Core starting possession catalogue: '+def);
 const clamp=(n:number)=>Math.min(definition.stackLimit,Math.max(1,n));
 allowedCounts.set(def,[...allowedCounts.get(def)??[],[clamp(min),clamp(max)]]);
}
for(const definition of CORE_STARTING_POSSESSION_DEFS_501)if(definition.possessionCount)allow(definition.def,definition.possessionCount,definition.possessionCount);
for(const story of CORE_BACKSTORY_LIST_370)for(const [def,count] of story.possessions)allow(def,count,count);
for(const story of CORE_SOLID_BACKSTORY_FACT_LIST_487)for(const possession of story.possessions)allow(possession.def,possession.min,possession.max);
for(const trait of CORE_TRAIT_POSSESSIONS_501)for(const possession of trait.possessions)allow(possession.def,possession.min,possession.max);
for(const definition of CORE_STARTING_POSSESSION_DEFS_501)if(definition.drug){
 const need=Object.values(STARTING_POSSESSION_NEEDS_501).find(need=>need.chemical===definition.drug!.chemical)!;
 const amount=(days:number)=>Math.fround(Math.fround(Math.fround(need.fallPerDay)*days)/Math.fround(definition.drug!.needLevelOffset));
 // The current Core addiction counts fit their native stack limits. They are
 // not clamped by GeneratePossessions itself: .5 →13..20, .333 →9..13, .15 →4..6.
 allowedCounts.set(definition.def,[...allowedCounts.get(definition.def)??[],[Math.floor(amount(25)),Math.ceil(amount(35))]]);
}
export function validStartingPossessionsReceipt501(value:unknown):value is StartingPossession501[] {
 if(!Array.isArray(value)||Object.getPrototypeOf(value)!==Array.prototype||value.length>2||Reflect.ownKeys(value).length!==value.length+1)return false;
 for(let index=0;index<value.length;index++){
  const field=Object.getOwnPropertyDescriptor(value,String(index));if(!field?.enumerable||!Object.hasOwn(field,'value'))return false;
  const row=field.value;
  if(!row||typeof row!=='object'||Object.getPrototypeOf(row)!==Object.prototype||Reflect.ownKeys(row).length!==2)return false;
  const def=Object.getOwnPropertyDescriptor(row,'def'),count=Object.getOwnPropertyDescriptor(row,'count');
  if(!def?.enumerable||!Object.hasOwn(def,'value')||typeof def.value!=='string'||!count?.enumerable||!Object.hasOwn(count,'value')||!Number.isSafeInteger(count.value)
   ||!allowedCounts.get(def.value)?.some(([min,max])=>count.value>=min&&count.value<=max))return false;
 }
 return true;
}
