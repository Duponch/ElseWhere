import {isMedicineRecipe} from './core-bulk-recipes-551.ts';
import {isSurvivalMealRecipe,SURVIVAL_BULK_RECIPE} from './core-bulk-recipes-551.ts';
import {smeltOrDestroyTotal433} from './smelt-or-destroy-content-433.ts';
import {FLAK_HELMET_CRAFTING_SCHEMA_508,FLAK_HELMET_STUFFS_508,flakHelmetMaterial508,flakHelmetProduct508,flakHelmetWork508} from './flak-helmet-crafting-508.ts';
import {PACK_FOAM_REQUIREMENTS_416,PACK_SMOKE_REQUIREMENTS_416,PACK_WORK_CORE_416} from './utility-apparel-content-416.ts';
import {SHELL_PRODUCTION_401,SHELL_RECIPE_MATERIALS_401,SHELL_RECIPE_WORK_401,isShellRecipe401,type ShellRecipe401} from './shell-production-401.ts';
import {ORDNANCE_402,ordnanceProduct402,isOrdnanceRecipe402,type MadeOrdnance402,type OrdnanceRecipe402} from './ordnance-402.ts';
import {FIREARMS_401,firearmProduct401,isFirearmRecipe401,type GunMaterial,type Firearm401,type FirearmRecipe401} from './firearms-401.ts';
import {SHIELD_BELT_396} from './shield-belt-content-396.ts';
import {CORE_DRUGS_395,DRUG_RECIPES_395,DRUG_RECIPE_IDS_395,isDrugRecipe395,type DrugRecipe395} from './core-drugs-395.ts';
import {COOKING_ANIMAL_PRODUCTS_353,cookingUnitValue353,isCookingAnimalProduct353,nutritionQuotaMet353,type CookingAnimalProduct353} from './cooking-ingredients-353.ts';
import {GUNS_FACTS_342,gunProduct342,isGunRecipe342,type GunRecipe342} from './guns-342.ts';
import {isPenoxycylineRecipe337,PENOXYCYLINE_RECIPE_FACTS_337,type PenoxycylineRecipe337} from './penoxycyline-337.ts';
import {isProstheticRecipe273,prostheticProduct273,BIONIC_PRODUCTION_WORK_TICKS_383,PROSTHETIC_PRODUCTION_WORK_TICKS_273,type ProstheticRecipe273} from './prosthetic-content-273.ts';
import {BOW_FACTS_326} from './bows-326.ts';
import {isSmithingRecipe267,smithingMaterials267,smithingMaterialAllowed267,smithingProduct267,smithingWorkTotal267,smithingMaterialFromIngredients267,type SmithingMaterial267,type SmithingRecipe267,type SmithingWorkpiece267} from './smithing-content-267.ts';
import {MORTAR_SHELLS_404} from './mortar-shells-404.ts';
import {structureById} from './structure-navigation.ts';
import {ANIMAL_LEATHER_ITEMS_256} from './animal-items-v256.ts';
import {BURN_APPAREL_INPUTS,BURN_APPAREL_WORK_TICKS,isDisposalRecipe} from './burn-apparel-content.ts';
import {DISPOSAL_INPUTS} from './burn-apparel-rules.ts';
import {PEMMICAN_INPUTS,PEMMICAN_INPUT_UNITS,PEMMICAN_WORK_TICKS,PEMMICAN_OUTPUT_UNITS,isPemmicanRecipe,pemmicanGroupUnits} from './pemmican-content.ts';
import {ART_MATERIALS,isArtRecipe,artWorkTotal,type ArtMaterial,type ArtRecipe} from './art-rules.ts';
import { isSmeltingRecipe,SMELTING_WORK_TICKS,SMELTING_MAX_OUTPUT,SMELTING_WEAPONS,SMELTING_APPAREL_INPUTS267,SMELTING_APPAREL_MAX_OUTPUT267,smeltingProduct } from './smelting-content.ts';
import { CREMATION_INPUTS,CREMATION_WORK_TICKS,isCremationRecipe,type CremationRecipe } from './cremation-content.ts';
import type { WeaponItem } from './equipment-rules.ts';
import { KIBBLE_INPUTS,KIBBLE_INPUT_UNITS,KIBBLE_WORK_TICKS,KIBBLE_OUTPUT_UNITS,isKibbleRecipe } from './fodder-recipes.ts';
import { ANIMAL_MEAT_ITEMS, ANIMAL_CORPSE_ITEMS, ANIMAL_LEATHER_ITEMS, isAnimalMeat } from './biome-items.ts';
import { APPAREL_MATERIALS,CLOTH_MASK_MATERIALS,isApparelMaterial,apparelItemFor, type ApparelItem, type ApparelMaterial } from './apparel-rules.ts';
import { FABRIC_TEXTILES308 } from './textile-apparel-308.ts';
import {SPACER_FABRICS_383} from './special-textiles-383.ts';
import { isStove, isButcherStation } from './food-workstations.ts';
import { ITEM_DEFINITIONS,MECH_CORPSE_ITEMS,type MechCorpseItem,type ItemId } from './items.ts';
import type { CookingBill, CookingTask } from './cooking-types.ts';
import type { Structure, World } from './types.ts';

export const STONE_INPUTS = ['granite-chunk','limestone-chunk','marble-chunk','sandstone-chunk','slate-chunk'] as const;
export type StoneIngredient = typeof STONE_INPUTS[number];
export const TAILORING_RECIPES = ['tribalwear','shirt','pants','duster','parka','tuque','tshirt','jacket','cowboy-hat','bowler-hat','hood','tribal-headdress','cloth-mask','war-veil','robe'] as const;
export type TailoringRecipe = typeof TAILORING_RECIPES[number];
export type TailoringMaterial = ApparelMaterial;
export type UnfinishedApparelItem = 'unfinished-tribalwear'|'unfinished-shirt'|'unfinished-pants'|'unfinished-duster'|'unfinished-parka'|'unfinished-tuque'|'unfinished-tshirt'|'unfinished-jacket'|'unfinished-cowboy-hat'|'unfinished-bowler-hat'|'unfinished-hood'|'unfinished-tribal-headdress'|'unfinished-cloth-mask'|'unfinished-war-veil'|'unfinished-robe';
export type ProductionIngredient = typeof DISPOSAL_INPUTS['burn-drugs'][number]|'chemfuel'| 'smokeleaf-leaves'|'psychoid-leaves'|'yayo'|'unfinished-prosthetic'|SmithingMaterial267|SmithingWorkpiece267|'hops'|'slag-steel-chunk'|ApparelItem|'hay'|'human-corpse'|WeaponItem|'herbal-medicine'|'neutroamine'|MechCorpseItem| ArtMaterial|'unfinished-sculpture'|'steel'|'component'|'advanced-component'|'plasteel'|'uranium'|'gold'|'unfinished-gun'|'unfinished-flak-vest'|'unfinished-flak-pants'|'unfinished-flak-jacket'|'unfinished-flak-helmet'|'unfinished-recon-helmet'|'unfinished-recon-armor'|'unfinished-shield-belt'|'unfinished-firefoam-pack'|'unfinished-smokepop-belt'|'unfinished-marine-armor'|'unfinished-marine-helmet'|'unfinished-component'|CookingAnimalProduct353|'raw-fungus'|'rice'|'berries'|'milk'|'agave-fruit'|'potato'|'corn'|typeof ANIMAL_MEAT_ITEMS[number]|typeof ANIMAL_CORPSE_ITEMS[number]|TailoringMaterial|UnfinishedApparelItem|StoneIngredient;
export const FLAK_REQUIREMENTS={cloth:30,steel:60,component:1,skill:4} as const;
/** Schema 375: Core Apparel_FlakPants costList and Crafting 4 (flak-pants-375.ts). */
export const FLAK_PANTS_REQUIREMENTS={cloth:30,steel:60,component:1,skill:4} as const;
export const FLAK_JACKET_REQUIREMENTS={cloth:50,steel:70,component:1,skill:4} as const;
export const FLAK_HELMET_REQUIREMENTS={steel:40,component:2,plasteel:10,skill:5} as const;
export const RECON_HELMET_REQUIREMENTS={plasteel:30,'advanced-component':1,skill:6} as const;
export const RECON_ARMOR_REQUIREMENTS={plasteel:80,'advanced-component':3,uranium:10,skill:6} as const;
export const MARINE_ARMOR_REQUIREMENTS={plasteel:100,'advanced-component':4,uranium:20,skill:7} as const;
export const MARINE_HELMET_REQUIREMENTS={plasteel:40,'advanced-component':1,skill:7} as const;
const ARMOR_CRAFT = {
  'make-firefoam-pack':{product:'firefoam-pack',workpiece:'unfinished-firefoam-pack',requirements:PACK_FOAM_REQUIREMENTS_416,materials:['steel','component','chemfuel']},
  'make-smokepop-belt':{product:'smokepop-belt',workpiece:'unfinished-smokepop-belt',requirements:PACK_SMOKE_REQUIREMENTS_416,materials:['steel','component','chemfuel']},
  'make-shield-belt':{product:'shield-belt',workpiece:'unfinished-shield-belt',requirements:SHIELD_BELT_396.requirements,materials:['steel','plasteel','component']},
  'make-flak-vest':{product:'flak-vest',workpiece:'unfinished-flak-vest',requirements:FLAK_REQUIREMENTS,materials:['cloth','steel','component']},
  'make-flak-jacket':{product:'flak-jacket',workpiece:'unfinished-flak-jacket',requirements:FLAK_JACKET_REQUIREMENTS,materials:['cloth','steel','component']},
  'make-flak-pants':{product:'flak-pants',workpiece:'unfinished-flak-pants',requirements:FLAK_PANTS_REQUIREMENTS,materials:['cloth','steel','component']},
  'make-flak-helmet':{product:'flak-helmet',workpiece:'unfinished-flak-helmet',requirements:FLAK_HELMET_REQUIREMENTS,materials:['steel','component','plasteel']},
  'make-recon-helmet':{product:'recon-helmet',workpiece:'unfinished-recon-helmet',requirements:RECON_HELMET_REQUIREMENTS,materials:['plasteel','advanced-component']},
  'make-recon-armor':{product:'recon-armor',workpiece:'unfinished-recon-armor',requirements:RECON_ARMOR_REQUIREMENTS,materials:['plasteel','advanced-component','uranium']},
  'make-marine-helmet':{product:'marine-helmet',workpiece:'unfinished-marine-helmet',requirements:MARINE_HELMET_REQUIREMENTS,materials:['plasteel','advanced-component']},
  'make-marine-armor':{product:'marine-armor',workpiece:'unfinished-marine-armor',requirements:MARINE_ARMOR_REQUIREMENTS,materials:['plasteel','advanced-component','uranium']},
} as const;
export type FlakRecipe=keyof typeof ARMOR_CRAFT;
export type ArmorCraftMaterial=typeof ARMOR_CRAFT[FlakRecipe]['materials'][number]|'silver'|'gold';
const ARMOR_WORKPIECES=new Set<unknown>(Object.values(ARMOR_CRAFT).map(entry=>entry.workpiece));
export const isFlakRecipe=(v:unknown):v is FlakRecipe=>typeof v==='string'&&Object.hasOwn(ARMOR_CRAFT,v);
export const isShieldRecipe=(v:unknown)=>v==='make-shield-belt';
export const isMarineRecipe=(v:unknown)=>v==='make-marine-armor'||v==='make-marine-helmet';
export const isArmorWorkpiece=(v:unknown)=>ARMOR_WORKPIECES.has(v);
export const flakMaterials=(recipe:FlakRecipe):readonly ArmorCraftMaterial[]=>ARMOR_CRAFT[recipe].materials;
export const flakRequirements=(recipe:FlakRecipe)=>ARMOR_CRAFT[recipe].requirements;
export const flakWorkpiece=(recipe:FlakRecipe)=>ARMOR_CRAFT[recipe].workpiece;
export type ComponentRecipe='make-component'|'make-advanced-component';
export const isComponentRecipe=(v:unknown):v is ComponentRecipe=>v==='make-component'||v==='make-advanced-component';
export const ADVANCED_COMPONENT_REQUIREMENTS={component:1,steel:20,plasteel:10,gold:3,skill:8} as const;
export type AdvancedComponentMaterial=Exclude<keyof typeof ADVANCED_COMPONENT_REQUIREMENTS,'skill'>;
export type ProductionRecipe = 'smelt-or-destroy'|'make-patchleather' | ShellRecipe401|DrugRecipe395|PenoxycylineRecipe337|ProstheticRecipe273|SmithingRecipe267|'smelt-apparel'|'brew-wort'|'smelt-slag'|import('./burn-apparel-content.ts').DisposalRecipe|'make-pemmican'|'make-kibble'|CremationRecipe|'smelt-weapon'|BiofuelRecipe|'make-medicine'|'make-medicine-bulk'|'smash-mechanoid'|'shred-mechanoid'|ArtRecipe|GunRecipe|FlakRecipe|ComponentRecipe|'simple-meal'|'cook-simple-meal-bulk'|'fine-meal'|'cook-fine-meal-bulk'|'vegetarian-fine-meal'|'cook-vegetarian-fine-meal-bulk'|'carnivore-fine-meal'|'cook-carnivore-fine-meal-bulk'|'lavish-meal'|'cook-lavish-meal-bulk'|'vegetarian-lavish-meal'|'cook-vegetarian-lavish-meal-bulk'|'cook-carnivore-lavish-meal'|'cook-carnivore-lavish-meal-bulk'|'cook-survival-meal'|'cook-survival-meal-bulk'|'make-pemmican-bulk'|'stone-blocks'|TailoringRecipe|'butcher-creature';

export type BiofuelRecipe='chemfuel-from-wood'|'chemfuel-from-organics';
export const isBiofuelRecipe=(value:unknown):value is BiofuelRecipe=>value==='chemfuel-from-wood'||value==='chemfuel-from-organics';
export const BIOFUEL_INITIAL_ORGANICS=['raw-fungus','rice','berries','potato','corn','agave-fruit'] as const;
export const BIOFUEL_ORGANIC_INPUTS=[...BIOFUEL_INITIAL_ORGANICS,'hops','milk',...ANIMAL_MEAT_ITEMS] as const;
/** Item nutrition uses hundredths: Core's organic quota is 3.5 nutrition.
 * Each of the thirteen delivered raw foods supplies five hundredths. */
export const BIOFUEL_ORGANIC_NUTRITION=350;
export function biofuelNutrition(parts:readonly {item:string;quantity:number}[]):number {
  return parts.reduce((sum,part)=>sum+((BIOFUEL_ORGANIC_INPUTS as readonly string[]).includes(part.item)?ITEM_DEFINITIONS[part.item as typeof BIOFUEL_ORGANIC_INPUTS[number]].nutrition*part.quantity:0),0);
}
export function validBiofuelIngredients(recipe:ProductionRecipe,parts:readonly {item:string;quantity:number}[]):boolean {
  if(!isBiofuelRecipe(recipe))return true;
  if(!parts.length||parts.some(part=>!Number.isSafeInteger(part.quantity)||part.quantity<=0))return false;
  return recipe==='chemfuel-from-wood'?parts.every(part=>part.item==='wood')&&parts.reduce((sum,part)=>sum+part.quantity,0)===70
    :parts.every(part=>(BIOFUEL_ORGANIC_INPUTS as readonly string[]).includes(part.item))&&biofuelNutrition(parts)===BIOFUEL_ORGANIC_NUTRITION;
}

export const MEDICINE_REQUIREMENTS={'herbal-medicine':1,neutroamine:1,cloth:3} as const;
const MEDICINE_BULK_REQUIREMENTS={'herbal-medicine':4,neutroamine:4,cloth:12} as const;
export const medicineRequirements=(recipe:unknown):Readonly<Record<keyof typeof MEDICINE_REQUIREMENTS,number>>=>recipe==='make-medicine-bulk'?MEDICINE_BULK_REQUIREMENTS:MEDICINE_REQUIREMENTS;
/** Distinct material quotas cannot be replaced by five arbitrary admitted units. */
export function validMedicineIngredients(recipe:ProductionRecipe,parts:readonly {item:string;quantity:number}[]):boolean {
  return !isMedicineRecipe(recipe)||parts.every(part=>Object.hasOwn(MEDICINE_REQUIREMENTS,part.item)&&Number.isSafeInteger(part.quantity)&&part.quantity>0)
    &&(Object.keys(MEDICINE_REQUIREMENTS) as (keyof typeof MEDICINE_REQUIREMENTS)[]).every(item=>parts.reduce((sum,part)=>sum+(part.item===item?part.quantity:0),0)===medicineRequirements(recipe)[item]);
}

/** Local raw foods all provide 0.05 nutrition per unit. Core's mixed fine and
 * lavish meals ask 0.25 and 0.5 from each group; milk is an animal product.
 * Schema 353: eggs and insect jelly are animal products too (their bills admit
 * them from 353 only; an egg counts its own nutrition, cookingUnitValue353). */
export function fineMealIngredientGroup(item:ProductionIngredient):'protein'|'vegetable'|null {
  if(item==='milk'||isAnimalMeat(item)||isCookingAnimalProduct353(item))return 'protein';
  return item==='raw-fungus'||item==='rice'||item==='berries'||item==='potato'||item==='corn'||item==='agave-fruit'?'vegetable':null;
}
/** Core packaged survival meal: 0.3 nutrition in each distinct raw group. */
export function validSurvivalMealIngredients(ingredients:readonly {item:ProductionIngredient;quantity:number}[],recipe:unknown='cook-survival-meal'):boolean {
  return validMixedMealIngredients(ingredients,recipe===SURVIVAL_BULK_RECIPE?24:6);
}
export function validFineMealIngredients(ingredients:readonly {item:ProductionIngredient;quantity:number}[]):boolean {
  return validMixedMealIngredients(ingredients,5);
}
export function validFineMealBulkIngredients(ingredients:readonly {item:ProductionIngredient;quantity:number}[]):boolean {
  return validMixedMealIngredients(ingredients,20);
}
export function validLavishMealIngredients(ingredients:readonly {item:ProductionIngredient;quantity:number}[]):boolean {
  return validMixedMealIngredients(ingredients,10);
}
/** Core's four-portion mixed lavish bill asks 2.0 nutrition from each group. */
export function validLavishMealBulkIngredients(ingredients:readonly {item:ProductionIngredient;quantity:number}[]):boolean {
  return validMixedMealIngredients(ingredients,40);
}
/** One 0.75 nutrition quota: local plants and milk each provide 0.05. */
export function validVegetarianFineMealIngredients(ingredients:readonly {item:ProductionIngredient;quantity:number}[]):boolean {
  return validVegetarianMealIngredients(ingredients,15);
}
/** Core's four-portion vegetarian fine bill asks one 3.0 nutrition quota. */
export function validVegetarianFineMealBulkIngredients(ingredients:readonly {item:ProductionIngredient;quantity:number}[]):boolean {
  return validVegetarianMealIngredients(ingredients,60);
}
/** One 1.25 nutrition quota: raw plants and milk, never meat. */
export function validVegetarianLavishMealIngredients(ingredients:readonly {item:ProductionIngredient;quantity:number}[]):boolean {
  return validVegetarianMealIngredients(ingredients,25);
}
/** Core's four-portion vegetarian lavish bill asks one 5.0 nutrition quota. */
export function validVegetarianLavishMealBulkIngredients(ingredients:readonly {item:ProductionIngredient;quantity:number}[]):boolean {
  return validVegetarianMealIngredients(ingredients,100);
}
function validVegetarianMealIngredients(ingredients:readonly {item:ProductionIngredient;quantity:number}[],required:number):boolean {
  let units=0,largest=0;
  for(const ingredient of ingredients){
    if(!Number.isSafeInteger(ingredient.quantity)||ingredient.quantity<=0||ingredient.item!=='milk'&&!isCookingAnimalProduct353(ingredient.item)&&fineMealIngredientGroup(ingredient.item)!=='vegetable')return false;
    const unit=cookingUnitValue353(ingredient.item);units+=ingredient.quantity*unit;if(unit>largest)largest=unit;
  }
  return nutritionQuotaMet353(units,largest,required);
}
/** One 0.75 nutrition quota: only raw animal meat, never milk or plants. */
export function validCarnivoreFineMealIngredients(ingredients:readonly {item:ProductionIngredient;quantity:number}[]):boolean {
  return validCarnivoreMealIngredients(ingredients,15);
}
/** Core's four-portion carnivore fine bill asks one 3.0 nutrition meat quota. */
export function validCarnivoreFineMealBulkIngredients(ingredients:readonly {item:ProductionIngredient;quantity:number}[]):boolean {
  return validCarnivoreMealIngredients(ingredients,60);
}
/** One 1.25 nutrition quota: only raw animal meat, never milk or plants. */
export function validCarnivoreLavishMealIngredients(ingredients:readonly {item:ProductionIngredient;quantity:number}[]):boolean {
  return validCarnivoreMealIngredients(ingredients,25);
}
/** Core's four-portion carnivore lavish bill asks one 5.0 nutrition meat quota. */
export function validCarnivoreLavishMealBulkIngredients(ingredients:readonly {item:ProductionIngredient;quantity:number}[]):boolean {
  return validCarnivoreMealIngredients(ingredients,100);
}
function validCarnivoreMealIngredients(ingredients:readonly {item:ProductionIngredient;quantity:number}[],required:number):boolean {
  let units=0;
  for(const ingredient of ingredients){
    if(!Number.isSafeInteger(ingredient.quantity)||ingredient.quantity<=0||!isAnimalMeat(ingredient.item))return false;
    units+=ingredient.quantity;
  }
  return units===required;
}
export const mixedMealGroupUnits=(recipe:ProductionRecipe):number=>isPemmicanRecipe(recipe)?pemmicanGroupUnits(recipe):isSurvivalMealRecipe(recipe)?(recipe===SURVIVAL_BULK_RECIPE?24:6):recipe==='fine-meal'?5:recipe==='cook-fine-meal-bulk'?20:recipe==='lavish-meal'?10:recipe==='cook-lavish-meal-bulk'?40:0;
function validMixedMealIngredients(ingredients:readonly {item:ProductionIngredient;quantity:number}[],required:number):boolean {
  let protein=0,vegetable=0,largest=0;
  for(const ingredient of ingredients) {
    if(!Number.isSafeInteger(ingredient.quantity)||ingredient.quantity<=0)return false;
    const group=fineMealIngredientGroup(ingredient.item);
    if(group==='protein'){const unit=cookingUnitValue353(ingredient.item);protein+=ingredient.quantity*unit;if(unit>largest)largest=unit;}
    else if(group==='vegetable')vegetable+=ingredient.quantity;
    else return false;
  }
  return nutritionQuotaMet353(protein,largest,required)&&vegetable===required;
}

export type GunRecipe='make-revolver'|'make-bolt-action-rifle'|'make-emp-launcher'|'make-pump-shotgun'|'make-autopistol'|'make-machine-pistol'|GunRecipe342|FirearmRecipe401|OrdnanceRecipe402;
export const isGunRecipe=(v:unknown):v is GunRecipe=>v==='make-revolver'||v==='make-bolt-action-rifle'||v==='make-emp-launcher'||v==='make-pump-shotgun'||v==='make-autopistol'||v==='make-machine-pistol'||isGunRecipe342(v)||isFirearmRecipe401(v)||isOrdnanceRecipe402(v);
const firearmRequirement401=(item:Firearm401)=>({steel:0,component:0,...FIREARMS_401[item].parts,skill:FIREARMS_401[item].skill});
export const GUN_MATERIALS=['steel','component','plasteel','advanced-component','cloth','chemfuel'] as const;
const ordnanceRequirement402=(item:MadeOrdnance402)=>({steel:0,component:0,...ORDNANCE_402[item].recipe.parts,skill:ORDNANCE_402[item].recipe.skill});
export const GUN_REQUIREMENTS:Readonly<Record<GunRecipe,Readonly<Partial<Record<GunMaterial,number>>&{steel:number;component:number;skill:number}>>>={ 'make-revolver':{steel:30,component:2,skill:3}, 'make-bolt-action-rifle':{steel:60,component:3,skill:5},'make-emp-launcher':{steel:75,component:8,skill:4},'make-pump-shotgun':{steel:60,component:3,skill:5},'make-autopistol':{steel:30,component:2,skill:4},'make-machine-pistol':{steel:45,component:3,skill:4},
  // Schema 342 (guns-342.ts).
  'make-chain-shotgun':{steel:70,component:5,skill:6},'make-heavy-smg':{steel:75,component:4,skill:5},'make-lmg':{steel:75,component:5,skill:6},'make-assault-rifle':{steel:60,component:7,skill:6},'make-sniper-rifle':{steel:60,component:8,skill:7},
  'make-charge-rifle':firearmRequirement401('charge-rifle'),
  'make-charge-lance':firearmRequirement401('charge-lance'),
  'make-minigun':firearmRequirement401('minigun'),
  'make-frag-grenades':ordnanceRequirement402('frag-grenades'),
  'make-emp-grenades':ordnanceRequirement402('emp-grenades'),
  'make-molotovs':ordnanceRequirement402('molotovs'),
  'make-incendiary-launcher':ordnanceRequirement402('incendiary-launcher'),
  'make-smoke-launcher':ordnanceRequirement402('smoke-launcher'),
} as const;
export const gunQuota=(recipe:GunRecipe,item:string):number=>GUN_REQUIREMENTS[recipe][item as GunMaterial]??0;
const gunItem322=(recipe:GunRecipe)=>isOrdnanceRecipe402(recipe)?ordnanceProduct402(recipe):isFirearmRecipe401(recipe)?firearmProduct401(recipe):isGunRecipe342(recipe)?gunProduct342(recipe):recipe==='make-revolver'?'revolver':recipe==='make-emp-launcher'?'emp-launcher':recipe==='make-pump-shotgun'?'pump-shotgun':recipe==='make-autopistol'?'autopistol':recipe==='make-machine-pistol'?'machine-pistol':'bolt-action-rifle';
function shellRecipe401(recipe:ShellRecipe401){
  const f=SHELL_PRODUCTION_401[recipe];
  const inputs=SHELL_RECIPE_MATERIALS_401.filter(item=>f[item]>0) as readonly ProductionIngredient[];
  return Object.freeze({label:`Fabriquer : ${MORTAR_SHELLS_404[f.output].label}`,station:'machining-table' as const,work:'craft' as const,
    inputs,units:f.steel+f.chemfuel+f.component,workTicks:SHELL_RECIPE_WORK_401,outputUnits:1});
}
function ordnanceRecipe402(item:MadeOrdnance402){
  const {label,recipe}=ORDNANCE_402[item];
  return Object.freeze({label,station:'machining-table' as const,work:'craft' as const,
    inputs:Object.keys(recipe.parts) as readonly ProductionIngredient[],units:Object.values(recipe.parts).reduce((n,q)=>n+q,0),
    workTicks:recipe.workTicks,outputUnits:1});
}
function firearmRecipe401(item:Firearm401){
  const f=FIREARMS_401[item];
  return Object.freeze({label:f.label,station:f.station,work:'craft' as const,inputs:Object.keys(f.parts) as readonly ProductionIngredient[],units:Object.values(f.parts).reduce((n,q)=>n+q,0),workTicks:f.workTicks,outputUnits:1});
}
function coreDrugRecipe395(recipe:DrugRecipe395){
  const def=DRUG_RECIPES_395[recipe];
  const tea=def.product==='psychite-tea';
  return Object.freeze({label:CORE_DRUGS_395[def.product].label+(def.outputUnits===4?' (×4)':''),station:tea?'campfire' as const:'drug-lab' as const,work:tea?'cook' as const:'craft' as const,
    inputs:Object.keys(def.materials) as ProductionIngredient[],units:Object.values(def.materials).reduce((a,b)=>a+b,0),
    workTicks:def.workTicks,outputUnits:def.outputUnits});
}
export const PRODUCTION_RECIPES = Object.freeze({
  'make-simple-prosthetic-heart':Object.freeze({label:'Fabriquer un cœur prothétique',station:'machining-table',work:'craft',inputs:['steel','component'] as readonly ProductionIngredient[],units:29,workTicks:PROSTHETIC_PRODUCTION_WORK_TICKS_273,outputUnits:1}),
  'make-cochlear-implant':Object.freeze({label:'Fabriquer un implant cochléaire',station:'machining-table',work:'craft',inputs:['steel','component'] as readonly ProductionIngredient[],units:24,workTicks:PROSTHETIC_PRODUCTION_WORK_TICKS_273,outputUnits:1}),
  'make-prosthetic-arm':Object.freeze({label:'Fabriquer un bras prothétique',station:'machining-table',work:'craft',inputs:['steel','component'] as readonly ProductionIngredient[],units:44,workTicks:PROSTHETIC_PRODUCTION_WORK_TICKS_273,outputUnits:1}),
  'make-bionic-leg':Object.freeze({label:'Fabriquer une jambe bionique',station:'fabrication-bench',work:'craft',inputs:['plasteel','advanced-component'] as readonly ProductionIngredient[],units:19,workTicks:BIONIC_PRODUCTION_WORK_TICKS_383,outputUnits:1}),
  'make-bionic-eye':Object.freeze({label:'Fabriquer un œil bionique',station:'fabrication-bench',work:'craft',inputs:['plasteel','advanced-component'] as readonly ProductionIngredient[],units:19,workTicks:BIONIC_PRODUCTION_WORK_TICKS_383,outputUnits:1}),
  'make-bionic-heart':Object.freeze({label:'Fabriquer un cœur bionique',station:'fabrication-bench',work:'craft',inputs:['plasteel','advanced-component'] as readonly ProductionIngredient[],units:19,workTicks:BIONIC_PRODUCTION_WORK_TICKS_383,outputUnits:1}),
  'make-bionic-arm':Object.freeze({label:'Fabriquer un bras bionique',station:'fabrication-bench',work:'craft',inputs:['plasteel','advanced-component'] as readonly ProductionIngredient[],units:19,workTicks:BIONIC_PRODUCTION_WORK_TICKS_383,outputUnits:1}),
  'make-bionic-spine':Object.freeze({label:'Fabriquer une colonne bionique',station:'fabrication-bench',work:'craft',inputs:['plasteel','advanced-component'] as readonly ProductionIngredient[],units:19,workTicks:BIONIC_PRODUCTION_WORK_TICKS_383,outputUnits:1}),
  'make-bionic-stomach':Object.freeze({label:'Fabriquer un estomac bionique',station:'fabrication-bench',work:'craft',inputs:['plasteel','advanced-component'] as readonly ProductionIngredient[],units:13,workTicks:BIONIC_PRODUCTION_WORK_TICKS_383,outputUnits:1}),
  'make-bionic-ear':Object.freeze({label:'Fabriquer une oreille bionique',station:'fabrication-bench',work:'craft',inputs:['plasteel','advanced-component'] as readonly ProductionIngredient[],units:13,workTicks:BIONIC_PRODUCTION_WORK_TICKS_383,outputUnits:1}),
  'make-bionic-tongue':Object.freeze({label:'Fabriquer une langue bionique',station:'fabrication-bench',work:'craft',inputs:['plasteel','advanced-component'] as readonly ProductionIngredient[],units:10,workTicks:BIONIC_PRODUCTION_WORK_TICKS_383,outputUnits:1}),
  'make-bionic-jaw':Object.freeze({label:'Fabriquer une mâchoire bionique',station:'fabrication-bench',work:'craft',inputs:['plasteel','advanced-component'] as readonly ProductionIngredient[],units:13,workTicks:BIONIC_PRODUCTION_WORK_TICKS_383,outputUnits:1}),
  'make-prosthetic-leg':Object.freeze({label:'Fabriquer une jambe prothétique',station:'machining-table',work:'craft',inputs:['steel','component'] as readonly ProductionIngredient[],units:44,workTicks:PROSTHETIC_PRODUCTION_WORK_TICKS_273,outputUnits:1}),
  'brew-wort':Object.freeze({label:'Brasser du moût',station:'brewery',work:'cook',inputs:['hops'] as readonly ProductionIngredient[],units:25,workTicks:100,outputUnits:5}),
  'make-pemmican':Object.freeze({label:'Préparer du pemmican',station:'campfire',work:'cook',inputs:PEMMICAN_INPUTS as readonly ProductionIngredient[],units:PEMMICAN_INPUT_UNITS,workTicks:PEMMICAN_WORK_TICKS,outputUnits:PEMMICAN_OUTPUT_UNITS}),
  'make-pemmican-bulk':Object.freeze({label:'Préparer du pemmican x4',station:'campfire',work:'cook',inputs:PEMMICAN_INPUTS as readonly ProductionIngredient[],units:4*PEMMICAN_INPUT_UNITS,workTicks:4*PEMMICAN_WORK_TICKS,outputUnits:4*PEMMICAN_OUTPUT_UNITS}),
  'make-kibble':Object.freeze({label:'Fabriquer des croquettes',station:'butcher-table',work:'cook',inputs:KIBBLE_INPUTS as readonly ProductionIngredient[],units:KIBBLE_INPUT_UNITS,workTicks:KIBBLE_WORK_TICKS,outputUnits:KIBBLE_OUTPUT_UNITS}),
  'make-patchleather':Object.freeze({label:'Fabriquer du cuir rapiécé',station:'tailor-bench',work:'craft',inputs:[...ANIMAL_LEATHER_ITEMS_256.filter(item=>item!=='thrumbofur'),'light-leather','plainleather','bluefur','camelhide','foxfur'] as readonly ProductionIngredient[],units:50,workTicks:90,outputUnits:50}),
  'burn-weapon':Object.freeze({label:'Brûler une arme',station:'campfire',work:'haul',inputs:DISPOSAL_INPUTS['burn-weapon'] as readonly ProductionIngredient[],units:1,workTicks:6,outputUnits:0}),
  'burn-drugs':Object.freeze({label:'Brûler des drogues',station:'campfire',work:'haul',inputs:DISPOSAL_INPUTS['burn-drugs'] as readonly ProductionIngredient[],units:1,workTicks:6,outputUnits:0}),
  'destroy-weapon':Object.freeze({label:'Détruire une arme',station:'electric-smelter',work:'craft',inputs:DISPOSAL_INPUTS['destroy-weapon'] as readonly ProductionIngredient[],units:1,workTicks:40,outputUnits:0}),
  'destroy-apparel':Object.freeze({label:'Détruire un vêtement',station:'electric-smelter',work:'craft',inputs:DISPOSAL_INPUTS['destroy-apparel'] as readonly ProductionIngredient[],units:1,workTicks:40,outputUnits:0}),
  'burn-apparel':Object.freeze({label:'Brûler des vêtements',station:'campfire',work:'haul',inputs:BURN_APPAREL_INPUTS as readonly ProductionIngredient[],units:1,workTicks:BURN_APPAREL_WORK_TICKS,outputUnits:0}),
  'cremate-corpse':Object.freeze({label:'Incinérer une dépouille',station:'electric-crematorium',work:'haul',inputs:CREMATION_INPUTS as readonly ProductionIngredient[],units:1,workTicks:CREMATION_WORK_TICKS,outputUnits:0}),
  'smelt-slag':Object.freeze({label:'Extraire l’acier des scories',station:'electric-smelter',work:'craft',inputs:['slag-steel-chunk'] as readonly ProductionIngredient[],units:1,workTicks:40,outputUnits:15}),
  'make-spear':Object.freeze({label:'Fabriquer une lance',station:'fueled-smithy',work:'craft',inputs:smithingMaterials267('make-spear') as readonly ProductionIngredient[],units:750,workTicks:1200,outputUnits:1}),
  'make-longsword':Object.freeze({label:'Fabriquer une épée longue',station:'fueled-smithy',work:'craft',inputs:smithingMaterials267('make-longsword') as readonly ProductionIngredient[],units:1000,workTicks:1800,outputUnits:1}),
  'make-club':Object.freeze({label:'Fabriquer une massue',station:'crafting-spot',work:'craft',inputs:smithingMaterials267('make-club') as readonly ProductionIngredient[],units:400,workTicks:120,outputUnits:1}),
  'make-gladius':Object.freeze({label:'Fabriquer un glaive',station:'fueled-smithy',work:'craft',inputs:smithingMaterials267('make-gladius') as readonly ProductionIngredient[],units:500,workTicks:1200,outputUnits:1}),
  'make-ikwa':Object.freeze({label:'Fabriquer un ikwa',station:'fueled-smithy',work:'craft',inputs:smithingMaterials267('make-ikwa') as readonly ProductionIngredient[],units:500,workTicks:500,outputUnits:1}),
  'make-war-mask':Object.freeze({label:'Fabriquer un masque de guerre',station:'crafting-spot',work:'craft',inputs:['wood'] as readonly ProductionIngredient[],units:25,workTicks:210,outputUnits:1}),
  'make-breach-axe':Object.freeze({label:'Fabriquer une hache de brèche',station:'fueled-smithy',work:'craft',inputs:smithingMaterials267('make-breach-axe') as readonly ProductionIngredient[],units:500,workTicks:500,outputUnits:1}),
  'make-mace':Object.freeze({label:'Fabriquer une masse',station:'fueled-smithy',work:'craft',inputs:smithingMaterials267('make-mace') as readonly ProductionIngredient[],units:500,workTicks:600,outputUnits:1}),
  'make-short-bow':Object.freeze({label:'Fabriquer un arc court',station:'crafting-spot',work:'craft',inputs:['wood'] as readonly ProductionIngredient[],units:30,workTicks:240,outputUnits:1}),
  'make-recurve-bow':Object.freeze({label:BOW_FACTS_326['recurve-bow'].recipeLabel,station:'crafting-spot',work:'craft',inputs:['wood'] as readonly ProductionIngredient[],units:BOW_FACTS_326['recurve-bow'].units,workTicks:BOW_FACTS_326['recurve-bow'].workTicks,outputUnits:1}),
  'make-greatbow':Object.freeze({label:BOW_FACTS_326.greatbow.recipeLabel,station:'crafting-spot',work:'craft',inputs:['wood'] as readonly ProductionIngredient[],units:BOW_FACTS_326.greatbow.units,workTicks:BOW_FACTS_326.greatbow.workTicks,outputUnits:1}),
  'make-pila':Object.freeze({label:BOW_FACTS_326.pila.recipeLabel,station:'crafting-spot',work:'craft',inputs:['wood'] as readonly ProductionIngredient[],units:70,workTicks:700,outputUnits:1}),
  'make-plasteel-knife':Object.freeze({label:'Fabriquer un couteau en plastacier',station:'fueled-smithy',work:'craft',inputs:smithingMaterials267('make-plasteel-knife') as readonly ProductionIngredient[],units:30,workTicks:396,outputUnits:1}),
  'make-plate-armor':Object.freeze({label:'Fabriquer une armure de plaques',station:'fueled-smithy',work:'craft',inputs:smithingMaterials267('make-plate-armor') as readonly ProductionIngredient[],units:1700,workTicks:3800,outputUnits:1}),
  'make-simple-helmet':Object.freeze({label:'Fabriquer un casque simple',station:'fueled-smithy',work:'craft',inputs:smithingMaterials267('make-simple-helmet') as readonly ProductionIngredient[],units:400,workTicks:320,outputUnits:1}),
  'smelt-or-destroy':Object.freeze({label:'Fondre ou détruire un objet',station:'electric-smelter',work:'craft',inputs:[...DISPOSAL_INPUTS['destroy-weapon'].filter(item=>item!=='elephant-tusk'),...DISPOSAL_INPUTS['destroy-apparel']] as readonly ProductionIngredient[],units:1,workTicks:160,outputUnits:425}),
  'smelt-apparel':Object.freeze({label:'Fondre une armure',station:'electric-smelter',work:'craft',inputs:SMELTING_APPAREL_INPUTS267 as readonly ProductionIngredient[],units:1,workTicks:SMELTING_WORK_TICKS,outputUnits:SMELTING_APPAREL_MAX_OUTPUT267}),
  'smelt-weapon':Object.freeze({label:'Fondre une arme',station:'electric-smelter',work:'craft',inputs:SMELTING_WEAPONS as readonly ProductionIngredient[],units:1,workTicks:SMELTING_WORK_TICKS,outputUnits:SMELTING_MAX_OUTPUT}),
  'chemfuel-from-wood':Object.freeze({label:'Raffiner du biocarburant à partir de bois',station:'biofuel-refinery',work:'craft',inputs:['wood'] as readonly ProductionIngredient[],units:70,workTicks:200,outputUnits:35}),
  'chemfuel-from-organics':Object.freeze({label:'Raffiner du biocarburant à partir de matières organiques',station:'biofuel-refinery',work:'craft',inputs:BIOFUEL_ORGANIC_INPUTS as readonly ProductionIngredient[],units:70,workTicks:250,outputUnits:35}),
  'make-wake-up':coreDrugRecipe395('make-wake-up'),
  'make-wake-up-bulk':coreDrugRecipe395('make-wake-up-bulk'),
  'make-smokeleaf-joint':coreDrugRecipe395('make-smokeleaf-joint'),
  'make-psychite-tea':coreDrugRecipe395('make-psychite-tea'),
  'make-psychite-tea-bulk':coreDrugRecipe395('make-psychite-tea-bulk'),
  'make-smokeleaf-joint-bulk':coreDrugRecipe395('make-smokeleaf-joint-bulk'),
  'make-go-juice':coreDrugRecipe395('make-go-juice'),
  'make-yayo':coreDrugRecipe395('make-yayo'),
  'make-flake':coreDrugRecipe395('make-flake'),
  'make-go-juice-bulk':coreDrugRecipe395('make-go-juice-bulk'),
  'make-yayo-bulk':coreDrugRecipe395('make-yayo-bulk'),
  'make-flake-bulk':coreDrugRecipe395('make-flake-bulk'),
  'make-penoxycyline':Object.freeze({label:PENOXYCYLINE_RECIPE_FACTS_337['make-penoxycyline'].label,station:'drug-lab',work:'craft',inputs:['neutroamine'] as readonly ProductionIngredient[],units:PENOXYCYLINE_RECIPE_FACTS_337['make-penoxycyline'].neutroamine,workTicks:PENOXYCYLINE_RECIPE_FACTS_337['make-penoxycyline'].workTicks,outputUnits:PENOXYCYLINE_RECIPE_FACTS_337['make-penoxycyline'].outputUnits}),
  'make-penoxycyline-bulk':Object.freeze({label:PENOXYCYLINE_RECIPE_FACTS_337['make-penoxycyline-bulk'].label,station:'drug-lab',work:'craft',inputs:['neutroamine'] as readonly ProductionIngredient[],units:PENOXYCYLINE_RECIPE_FACTS_337['make-penoxycyline-bulk'].neutroamine,workTicks:PENOXYCYLINE_RECIPE_FACTS_337['make-penoxycyline-bulk'].workTicks,outputUnits:PENOXYCYLINE_RECIPE_FACTS_337['make-penoxycyline-bulk'].outputUnits}),
  'make-medicine':Object.freeze({label:'Fabriquer des médicaments',station:'drug-lab',work:'craft',inputs:['herbal-medicine','neutroamine','cloth'] as readonly ProductionIngredient[],units:5,workTicks:70,outputUnits:1}),
  'make-medicine-bulk':Object.freeze({label:'Fabriquer des médicaments x4',station:'drug-lab',work:'craft',inputs:['herbal-medicine','neutroamine','cloth'] as readonly ProductionIngredient[],units:20,workTicks:280,outputUnits:4}),
  'small-sculpture':Object.freeze({label:'Petite sculpture',station:'art-bench',work:'art',inputs:ART_MATERIALS as readonly ProductionIngredient[],units:50,workTicks:1800,outputUnits:1}),
  'grand-sculpture':Object.freeze({label:'Sculpture monumentale',station:'art-bench',work:'art',inputs:ART_MATERIALS as readonly ProductionIngredient[],units:400,workTicks:10500,outputUnits:1}),
  'large-sculpture':Object.freeze({label:'Grande sculpture',station:'art-bench',work:'art',inputs:ART_MATERIALS as readonly ProductionIngredient[],units:100,workTicks:3000,outputUnits:1}),
  'make-revolver':Object.freeze({label:'Revolver',station:'machining-table',work:'craft',inputs:['steel','component'] as readonly ProductionIngredient[],units:32,workTicks:400,outputUnits:1}),
  'make-bolt-action-rifle':Object.freeze({label:'Fusil à verrou',station:'machining-table',work:'craft',inputs:['steel','component'] as readonly ProductionIngredient[],units:63,workTicks:1200,outputUnits:1}),
  'make-pump-shotgun':Object.freeze({label:'Fusil à pompe',station:'machining-table',work:'craft',inputs:['steel','component'] as readonly ProductionIngredient[],units:63,workTicks:1200,outputUnits:1}),
  // Schema 340: Core WorkToMake 5000 and 11000.
  'make-autopistol':Object.freeze({label:'Pistolet automatique',station:'machining-table',work:'craft',inputs:['steel','component'] as readonly ProductionIngredient[],units:32,workTicks:500,outputUnits:1}),
  'make-machine-pistol':Object.freeze({label:'Pistolet-mitrailleur',station:'machining-table',work:'craft',inputs:['steel','component'] as readonly ProductionIngredient[],units:48,workTicks:1100,outputUnits:1}),
  // Schema 342: Core WorkToMake 31000, 24000, 34000, 40000 and 45000.
  'make-chain-shotgun':Object.freeze({label:GUNS_FACTS_342['chain-shotgun'].label,station:'machining-table',work:'craft',inputs:['steel','component'] as readonly ProductionIngredient[],units:GUNS_FACTS_342['chain-shotgun'].units,workTicks:GUNS_FACTS_342['chain-shotgun'].workTicks,outputUnits:1}),
  'make-heavy-smg':Object.freeze({label:GUNS_FACTS_342['heavy-smg'].label,station:'machining-table',work:'craft',inputs:['steel','component'] as readonly ProductionIngredient[],units:GUNS_FACTS_342['heavy-smg'].units,workTicks:GUNS_FACTS_342['heavy-smg'].workTicks,outputUnits:1}),
  'make-lmg':Object.freeze({label:GUNS_FACTS_342['lmg'].label,station:'machining-table',work:'craft',inputs:['steel','component'] as readonly ProductionIngredient[],units:GUNS_FACTS_342['lmg'].units,workTicks:GUNS_FACTS_342['lmg'].workTicks,outputUnits:1}),
  'make-assault-rifle':Object.freeze({label:GUNS_FACTS_342['assault-rifle'].label,station:'machining-table',work:'craft',inputs:['steel','component'] as readonly ProductionIngredient[],units:GUNS_FACTS_342['assault-rifle'].units,workTicks:GUNS_FACTS_342['assault-rifle'].workTicks,outputUnits:1}),
  'make-charge-rifle':firearmRecipe401('charge-rifle'),
  'make-charge-lance':firearmRecipe401('charge-lance'),
  'make-minigun':firearmRecipe401('minigun'),
  'make-frag-grenades':ordnanceRecipe402('frag-grenades'),
  'make-emp-grenades':ordnanceRecipe402('emp-grenades'),
  'make-molotovs':ordnanceRecipe402('molotovs'),
  'make-incendiary-launcher':ordnanceRecipe402('incendiary-launcher'),
  'make-smoke-launcher':ordnanceRecipe402('smoke-launcher'),
  'make-shell-high-explosive':shellRecipe401('make-shell-high-explosive'),
  'make-shell-incendiary':shellRecipe401('make-shell-incendiary'),
  'make-shell-emp':shellRecipe401('make-shell-emp'),
  'make-shell-smoke':shellRecipe401('make-shell-smoke'),
  'make-shell-firefoam':shellRecipe401('make-shell-firefoam'),
  'make-sniper-rifle':Object.freeze({label:GUNS_FACTS_342['sniper-rifle'].label,station:'machining-table',work:'craft',inputs:['steel','component'] as readonly ProductionIngredient[],units:GUNS_FACTS_342['sniper-rifle'].units,workTicks:GUNS_FACTS_342['sniper-rifle'].workTicks,outputUnits:1}),
  'make-emp-launcher':Object.freeze({label:'Lanceur EMP',station:'machining-table',work:'craft',inputs:['steel','component'] as readonly ProductionIngredient[],units:83,workTicks:3000,outputUnits:1}),
  'make-flak-vest':Object.freeze({label:'Gilet pare-balles',station:'machining-table',work:'craft',inputs:['cloth','steel','component'] as readonly ProductionIngredient[],units:91,workTicks:900,outputUnits:1}),
  // Schema 375: Core Apparel_FlakPants, WorkToMake 9000.
  'make-flak-jacket':Object.freeze({label:'Veste pare-éclats',station:'machining-table',work:'craft',inputs:['cloth','steel','component'] as readonly ProductionIngredient[],units:121,workTicks:1400,outputUnits:1}),
  'make-flak-pants':Object.freeze({label:'Pantalon pare-balles',station:'machining-table',work:'craft',inputs:['cloth','steel','component'] as readonly ProductionIngredient[],units:91,workTicks:900,outputUnits:1}),
  'make-flak-helmet':Object.freeze({label:'Casque pare-balles',station:'machining-table',work:'craft',inputs:['steel','component','plasteel','silver','gold','uranium'] as readonly ProductionIngredient[],units:52,workTicks:800,outputUnits:1}),
  'make-firefoam-pack':Object.freeze({label:'Sac de mousse anti-incendie',station:'machining-table',work:'craft',inputs:flakMaterials('make-firefoam-pack') as readonly ProductionIngredient[],units:51,workTicks:PACK_WORK_CORE_416/10,outputUnits:1}),
  'make-smokepop-belt':Object.freeze({label:'Ceinture fumigène',station:'machining-table',work:'craft',inputs:flakMaterials('make-smokepop-belt') as readonly ProductionIngredient[],units:61,workTicks:PACK_WORK_CORE_416/10,outputUnits:1}),
  'make-shield-belt':Object.freeze({label:'Ceinture bouclier',station:'machining-table',work:'craft',inputs:flakMaterials('make-shield-belt') as readonly ProductionIngredient[],units:72,workTicks:SHIELD_BELT_396.workTicks,outputUnits:1}),
  'make-marine-armor':Object.freeze({label:'Armure marine',station:'fabrication-bench',work:'craft',inputs:flakMaterials('make-marine-armor') as readonly ProductionIngredient[],units:124,workTicks:6000,outputUnits:1}),
  'make-marine-helmet':Object.freeze({label:'Casque marine',station:'fabrication-bench',work:'craft',inputs:flakMaterials('make-marine-helmet') as readonly ProductionIngredient[],units:41,workTicks:2100,outputUnits:1}),
  'make-recon-armor':Object.freeze({label:'Combinaison de reconnaissance',station:'fabrication-bench',work:'craft',inputs:['plasteel','advanced-component','uranium'] as readonly ProductionIngredient[],units:93,workTicks:4500,outputUnits:1}),
  'make-recon-helmet':Object.freeze({label:'Casque de reconnaissance',station:'fabrication-bench',work:'craft',inputs:['plasteel','advanced-component'] as readonly ProductionIngredient[],units:31,workTicks:1575,outputUnits:1}),
  'make-component':Object.freeze({label:'Composant',station:'fabrication-bench',work:'craft',inputs:['steel'] as readonly ProductionIngredient[],units:12,workTicks:500,outputUnits:1}),
  'make-advanced-component':Object.freeze({label:'Composant avancé',station:'fabrication-bench',work:'craft',inputs:['component','steel','plasteel','gold'] as readonly ProductionIngredient[],units:34,workTicks:1000,outputUnits:1}),
  'smash-mechanoid':Object.freeze({label:'Concasser une carcasse mécanique',station:'crafting-spot',work:'craft',inputs:MECH_CORPSE_ITEMS as readonly ProductionIngredient[],units:1,workTicks:45,outputUnits:23}),
  'shred-mechanoid':Object.freeze({label:'Broyer une carcasse mécanique',station:'machining-table',work:'craft',inputs:MECH_CORPSE_ITEMS as readonly ProductionIngredient[],units:1,workTicks:30,outputUnits:23}),
  'butcher-creature':Object.freeze({label:'Dépecer une créature',station:'butcher-spot',work:'cook',inputs:[...ANIMAL_CORPSE_ITEMS,'human-corpse'] as readonly ProductionIngredient[],units:1,workTicks:45,outputUnits:50}),
  shirt:Object.freeze({label:'Chemise',station:'tailor-bench',work:'craft',inputs:APPAREL_MATERIALS as readonly ProductionIngredient[],units:45,workTicks:270,outputUnits:1}),
  tribalwear:Object.freeze({label:'Tenue tribale',station:'crafting-spot',work:'craft',inputs:APPAREL_MATERIALS as readonly ProductionIngredient[],units:60,workTicks:180,outputUnits:1}),
  pants:Object.freeze({label:'Pantalon',station:'tailor-bench',work:'craft',inputs:APPAREL_MATERIALS as readonly ProductionIngredient[],units:40,workTicks:160,outputUnits:1}),
  duster:Object.freeze({label:'Cache-poussière',station:'tailor-bench',work:'craft',inputs:APPAREL_MATERIALS as readonly ProductionIngredient[],units:80,workTicks:1000,outputUnits:1}),
  // Schema 358 appends devilstrand, a Fabric (cooking-bills gates it on the schema).
  tuque:Object.freeze({label:'Tuque',station:'tailor-bench',work:'craft',inputs:['cloth','muffalo-wool',...FABRIC_TEXTILES308,'devilstrand',...SPACER_FABRICS_383] as readonly ProductionIngredient[],units:20,workTicks:120,outputUnits:1}),
  parka:Object.freeze({label:'Parka',station:'tailor-bench',work:'craft',inputs:APPAREL_MATERIALS as readonly ProductionIngredient[],units:80,workTicks:800,outputUnits:1}),
  // Schema 312: Core BasicShirt 40 stuff / 1600 work, Jacket 70 / 7000.
  tshirt:Object.freeze({label:'T-shirt',station:'tailor-bench',work:'craft',inputs:APPAREL_MATERIALS as readonly ProductionIngredient[],units:40,workTicks:160,outputUnits:1}),
  jacket:Object.freeze({label:'Blouson',station:'tailor-bench',work:'craft',inputs:APPAREL_MATERIALS as readonly ProductionIngredient[],units:70,workTicks:700,outputUnits:1}),
  // Schema 353: Core CowboyHat 25 Fabric/Leathery stuff, BowlerHat 20, both 1800 work.
  'cowboy-hat':Object.freeze({label:'Chapeau de cowboy',station:'tailor-bench',work:'craft',inputs:APPAREL_MATERIALS as readonly ProductionIngredient[],units:25,workTicks:180,outputUnits:1}),
  'war-veil':Object.freeze({label:'Voile de guerre',station:'tailor-bench',work:'craft',inputs:CLOTH_MASK_MATERIALS as readonly ProductionIngredient[],units:20,workTicks:140,outputUnits:1}),
  robe:Object.freeze({label:'Robe',station:'tailor-bench',work:'craft',inputs:APPAREL_MATERIALS as readonly ProductionIngredient[],units:80,workTicks:500,outputUnits:1}),
  'cloth-mask':Object.freeze({label:'Masque en tissu',station:'tailor-bench',work:'craft',inputs:CLOTH_MASK_MATERIALS as readonly ProductionIngredient[],units:10,workTicks:80,outputUnits:1}),
  'tribal-headdress':Object.freeze({label:'Coiffe tribale',station:'tailor-bench',work:'craft',inputs:CLOTH_MASK_MATERIALS as readonly ProductionIngredient[],units:50,workTicks:600,outputUnits:1}),
  'hood':Object.freeze({label:'Capuche',station:'tailor-bench',work:'craft',inputs:APPAREL_MATERIALS as readonly ProductionIngredient[],units:50,workTicks:600,outputUnits:1}),
  'bowler-hat':Object.freeze({label:'Chapeau melon',station:'tailor-bench',work:'craft',inputs:APPAREL_MATERIALS as readonly ProductionIngredient[],units:20,workTicks:180,outputUnits:1}),
  // Neutral recipe work, before station/room/light factors; Core ticks / 10.
  // Schema 353: Core FoodRaw/AnimalProductRaw filters add eggs and insect jelly
  // after the older inputs (cooking-bills gates them on the schema).
  'simple-meal': Object.freeze({label:'Repas simple',station:'campfire',work:'cook',inputs:['raw-fungus','rice','berries','milk',...ANIMAL_MEAT_ITEMS,'potato','corn','agave-fruit',...COOKING_ANIMAL_PRODUCTS_353] as readonly ProductionIngredient[],units:10,workTicks:30,outputUnits:1}),
  'cook-simple-meal-bulk': Object.freeze({label:'Cuisiner des plats simples x4',station:'campfire',work:'cook',inputs:['raw-fungus','rice','berries','milk',...ANIMAL_MEAT_ITEMS,'potato','corn','agave-fruit',...COOKING_ANIMAL_PRODUCTS_353] as readonly ProductionIngredient[],units:40,workTicks:120,outputUnits:4}),
  'cook-survival-meal': Object.freeze({label:'Cuisiner un repas de survie emballé',station:'fueled-stove',work:'cook',inputs:['raw-fungus','rice','berries','milk',...ANIMAL_MEAT_ITEMS,'potato','corn','agave-fruit',...COOKING_ANIMAL_PRODUCTS_353] as readonly ProductionIngredient[],units:12,workTicks:45,outputUnits:1}),
  'cook-survival-meal-bulk': Object.freeze({label:'Cuisiner des repas de survie emballés x4',station:'fueled-stove',work:'cook',inputs:['raw-fungus','rice','berries','milk',...ANIMAL_MEAT_ITEMS,'potato','corn','agave-fruit',...COOKING_ANIMAL_PRODUCTS_353] as readonly ProductionIngredient[],units:48,workTicks:144,outputUnits:4}),
  'fine-meal': Object.freeze({label:'Cuisiner un plat raffiné',station:'fueled-stove',work:'cook',inputs:['raw-fungus','rice','berries','milk',...ANIMAL_MEAT_ITEMS,'potato','corn','agave-fruit',...COOKING_ANIMAL_PRODUCTS_353] as readonly ProductionIngredient[],units:10,workTicks:45,outputUnits:1}),
  'cook-fine-meal-bulk': Object.freeze({label:'Cuisiner des plats raffinés x4',station:'fueled-stove',work:'cook',inputs:['raw-fungus','rice','berries','milk',...ANIMAL_MEAT_ITEMS,'potato','corn','agave-fruit',...COOKING_ANIMAL_PRODUCTS_353] as readonly ProductionIngredient[],units:40,workTicks:180,outputUnits:4}),
  'vegetarian-fine-meal': Object.freeze({label:'Cuisiner un plat raffiné végétarien',station:'fueled-stove',work:'cook',inputs:['raw-fungus','rice','berries','milk','potato','corn','agave-fruit',...COOKING_ANIMAL_PRODUCTS_353] as readonly ProductionIngredient[],units:15,workTicks:45,outputUnits:1}),
  'cook-vegetarian-fine-meal-bulk': Object.freeze({label:'Cuisiner des plats raffinés végétariens x4',station:'fueled-stove',work:'cook',inputs:['raw-fungus','rice','berries','milk','potato','corn','agave-fruit',...COOKING_ANIMAL_PRODUCTS_353] as readonly ProductionIngredient[],units:60,workTicks:180,outputUnits:4}),
  'carnivore-fine-meal': Object.freeze({label:'Cuisiner un plat raffiné carnivore',station:'fueled-stove',work:'cook',inputs:ANIMAL_MEAT_ITEMS as readonly ProductionIngredient[],units:15,workTicks:45,outputUnits:1}),
  'cook-carnivore-fine-meal-bulk': Object.freeze({label:'Cuisiner des plats raffinés carnivores x4',station:'fueled-stove',work:'cook',inputs:ANIMAL_MEAT_ITEMS as readonly ProductionIngredient[],units:60,workTicks:180,outputUnits:4}),
  'lavish-meal': Object.freeze({label:'Cuisiner un plat gastronomique',station:'fueled-stove',work:'cook',inputs:['raw-fungus','rice','berries','milk',...ANIMAL_MEAT_ITEMS,'potato','corn','agave-fruit',...COOKING_ANIMAL_PRODUCTS_353] as readonly ProductionIngredient[],units:20,workTicks:80,outputUnits:1}),
  'cook-lavish-meal-bulk': Object.freeze({label:'Cuisiner des plats gastronomiques x4',station:'fueled-stove',work:'cook',inputs:['raw-fungus','rice','berries','milk',...ANIMAL_MEAT_ITEMS,'potato','corn','agave-fruit',...COOKING_ANIMAL_PRODUCTS_353] as readonly ProductionIngredient[],units:80,workTicks:320,outputUnits:4}),
  'vegetarian-lavish-meal': Object.freeze({label:'Cuisiner un plat gastronomique végétarien',station:'fueled-stove',work:'cook',inputs:['raw-fungus','rice','berries','milk','potato','corn','agave-fruit',...COOKING_ANIMAL_PRODUCTS_353] as readonly ProductionIngredient[],units:25,workTicks:80,outputUnits:1}),
  'cook-vegetarian-lavish-meal-bulk': Object.freeze({label:'Cuisiner des plats gastronomiques végétariens x4',station:'fueled-stove',work:'cook',inputs:['raw-fungus','rice','berries','milk','potato','corn','agave-fruit',...COOKING_ANIMAL_PRODUCTS_353] as readonly ProductionIngredient[],units:100,workTicks:320,outputUnits:4}),
  'cook-carnivore-lavish-meal': Object.freeze({label:'Cuisiner un plat gastronomique carnivore',station:'fueled-stove',work:'cook',inputs:ANIMAL_MEAT_ITEMS as readonly ProductionIngredient[],units:25,workTicks:80,outputUnits:1}),
  'cook-carnivore-lavish-meal-bulk': Object.freeze({label:'Cuisiner des plats gastronomiques carnivores x4',station:'fueled-stove',work:'cook',inputs:ANIMAL_MEAT_ITEMS as readonly ProductionIngredient[],units:100,workTicks:320,outputUnits:4}),
  'stone-blocks': Object.freeze({label:'Blocs de pierre',station:'stonecutter',work:'craft',inputs:STONE_INPUTS as readonly ProductionIngredient[],units:1,workTicks:160,outputUnits:20}),
} as const);
/** Persist integer work units; rounding error is at most 0.00005 neutral ticks
 * per action. A rate change never rewrites previously performed work. */
export const PRODUCTION_WORK_SCALE=10000;
export const productionWorkTotal=(recipe:ProductionRecipe):number=>isSmithingRecipe267(recipe)?smithingWorkTotal267(recipe,'plasteel'):PRODUCTION_RECIPES[recipe].workTicks*PRODUCTION_WORK_SCALE;
export const legacyProductionTicks=(recipe:ProductionRecipe):number=>recipe==='simple-meal'?60:200;
export const taskRecipe=(task:CookingTask):ProductionRecipe=>(task.recipe??'simple-meal') as ProductionRecipe;
export const taskWork=(task:CookingTask,station?:Pick<Structure,'kind'>)=>billWork({recipe:taskRecipe(task)},station);
export const isTailoring=(recipe:unknown):recipe is TailoringRecipe=>typeof recipe==='string'&&TAILORING_RECIPES.includes(recipe as TailoringRecipe);
export const unfinishedItem=(recipe:TailoringRecipe):UnfinishedApparelItem=>({tribalwear:'unfinished-tribalwear',shirt:'unfinished-shirt',pants:'unfinished-pants',duster:'unfinished-duster',parka:'unfinished-parka',tuque:'unfinished-tuque',tshirt:'unfinished-tshirt',jacket:'unfinished-jacket','cowboy-hat':'unfinished-cowboy-hat','bowler-hat':'unfinished-bowler-hat',hood:'unfinished-hood','tribal-headdress':'unfinished-tribal-headdress','cloth-mask':'unfinished-cloth-mask','war-veil':'unfinished-war-veil',robe:'unfinished-robe'} as const)[recipe];
export const stationRecipe=(station:Pick<Structure,'kind'>):ProductionRecipe|null=>station.kind==='fueled-smithy'||station.kind==='electric-smithy'?'make-plate-armor':station.kind==='brewery'?'brew-wort':station.kind==='electric-crematorium'?'cremate-corpse':station.kind==='electric-smelter'?'smelt-weapon':station.kind==='biofuel-refinery'?'chemfuel-from-wood':station.kind==='drug-lab'?'make-medicine':station.kind==='art-bench'?'small-sculpture':station.kind==='machining-table'?'make-revolver':station.kind==='fabrication-bench'?'make-component':isButcherStation(station.kind)?'butcher-creature':station.kind==='tailor-bench'||station.kind==='electric-tailor-bench'?'shirt':station.kind==='crafting-spot'?'tribalwear':station.kind==='campfire'||isStove(station.kind)?'simple-meal':station.kind==='stonecutter'?'stone-blocks':null;
/** The electrical bench remains a physical work surface without power. Its
 * power state changes the work factor in WorkEnvironment instead of
 * invalidating an already reserved bill or unfinished garment. */
export const productionStationUsable=(station:Structure):boolean=>(station.kind!=='electric-smithy'&&station.kind!=='electric-crematorium'&&station.kind!=='electric-smelter'&&station.kind!=='machining-table'&&station.kind!=='fabrication-bench'&&station.kind!=='biofuel-refinery')||station.power?.on===true;
/** Core's bill work types: the smithy, machining table and fabrication bench
 * are Smithing, the tailor benches Tailoring, the other crafting stations
 * (crafting spot, stonecutter, smelter, refinery, drug lab) Crafting. */
const smithingStation=(kind:Structure['kind']):boolean=>kind==='fueled-smithy'||kind==='electric-smithy'||kind==='machining-table'||kind==='fabrication-bench';
const tailoringStation=(kind:Structure['kind']):boolean=>kind==='tailor-bench'||kind==='electric-tailor-bench';
const craftingWork=(kind:Structure['kind']):'craft'|'smith'|'tailor'=>smithingStation(kind)?'smith':tailoringStation(kind)?'tailor':'craft';
export const stationWork=(station:Pick<Structure,'kind'>):'cook'|'craft'|'smith'|'tailor'|'art'|'haul'=>station.kind==='brewery'?'cook':station.kind==='electric-crematorium'?'haul':station.kind==='art-bench'?'art':station.kind==='campfire'||isStove(station.kind)||isButcherStation(station.kind)?'cook':craftingWork(station.kind);
/** A shared recipe takes its bill giver's work type at the actual station. */
export const billWork=(bill:Pick<CookingBill,'recipe'>,station?:Pick<Structure,'kind'>):'cook'|'craft'|'smith'|'tailor'|'art'|'haul'=>{const recipe=PRODUCTION_RECIPES[bill.recipe];return recipe.work==='craft'?craftingWork(station?.kind??recipe.station):recipe.work;};
export function admittedIngredient(bill:CookingBill,item:ItemId,version=Number.MAX_SAFE_INTEGER):item is ProductionIngredient {
  return PRODUCTION_RECIPES[bill.recipe].inputs.includes(item as ProductionIngredient)&&(bill.filters[item as ProductionIngredient]===true||bill.recipe==='make-flak-helmet'&&version>=FLAK_HELMET_CRAFTING_SCHEMA_508&&(item==='component'||item==='plasteel'));
}
export const blockFor=(chunk:StoneIngredient):ItemId=>chunk.replace('-chunk','-blocks') as ItemId;
/** Zero output is a real recipe result, with no sentinel item or allocation. */
export const recipeHasProducts=(recipe:ProductionRecipe):boolean=>!isCremationRecipe(recipe)&&!isDisposalRecipe(recipe);
export function tailoringMaterialFromIngredients(ingredients:readonly {item:ProductionIngredient}[]):TailoringMaterial|undefined {
  const found=new Set(ingredients.map(i=>i.item).filter((item):item is TailoringMaterial=>isApparelMaterial(item)));
  return found.size===1?[...found][0]:undefined;
}
export const tailoringMaterialAllowed=(recipe:TailoringRecipe,material:TailoringMaterial):boolean=>PRODUCTION_RECIPES[recipe].inputs.includes(material);
export function recipeProduct(recipe:ProductionRecipe,ingredients:readonly {item:ProductionIngredient}[],material?:TailoringMaterial):ItemId {
  if(!recipeHasProducts(recipe))throw new RangeError('Destructive recipe has no products');
  if(isSmithingRecipe267(recipe)){const m=ingredients[0]?.item;if(!smithingMaterialAllowed267(recipe,m)||ingredients.some(i=>i.item!==m))throw Error('Smithing product requires homogeneous material');return smithingProduct267(recipe,m);}
  if(isProstheticRecipe273(recipe))return prostheticProduct273(recipe);
  if(recipe==='make-patchleather')return 'patchleather';
  if(recipe==='brew-wort')return 'wort';
  if(isPemmicanRecipe(recipe))return 'pemmican';
  if(isKibbleRecipe(recipe))return 'kibble';
  if(recipe==='smelt-slag')return 'steel';
  if(isSmeltingRecipe(recipe))return smeltingProduct(ingredients[0]!.item as WeaponItem);
  if(isShellRecipe401(recipe))return SHELL_PRODUCTION_401[recipe].output;
  if(isBiofuelRecipe(recipe))return 'chemfuel';
  if(isMedicineRecipe(recipe))return 'medicine';
  if(isPenoxycylineRecipe337(recipe))return 'penoxycyline';
  if(isDrugRecipe395(recipe))return DRUG_RECIPES_395[recipe].product;
  if(isArtRecipe(recipe))throw new RangeError('Sculptures are whole furniture products');
  if(isGunRecipe(recipe))return gunItem322(recipe);
  if(recipe==='make-flak-helmet'){
    const stuff=flakHelmetMaterial508(ingredients);
    if(stuff)return flakHelmetProduct508(stuff);
  }
  if(isFlakRecipe(recipe))return ARMOR_CRAFT[recipe].product;
  if(recipe==='smash-mechanoid'||recipe==='shred-mechanoid')return 'steel';
  if(recipe==='make-component')return 'component';
  if(recipe==='make-advanced-component')return 'advanced-component';
  if(isTailoring(recipe)){const resolved=material??tailoringMaterialFromIngredients(ingredients);if(!resolved||!tailoringMaterialAllowed(recipe,resolved))throw new RangeError('Tailoring product requires one material admitted by the recipe');return apparelItemFor(recipe,resolved);}
  return isSurvivalMealRecipe(recipe)?'survival-meal':recipe==='butcher-creature'?((ingredients[0]?.item??'hare-corpse').replace('-corpse','-meat') as ItemId):recipe==='simple-meal'||recipe==='cook-simple-meal-bulk'?'simple-meal':recipe==='fine-meal'||recipe==='cook-fine-meal-bulk'?'fine-meal':recipe==='vegetarian-fine-meal'||recipe==='cook-vegetarian-fine-meal-bulk'?'vegetarian-fine-meal':recipe==='carnivore-fine-meal'||recipe==='cook-carnivore-fine-meal-bulk'?'carnivore-fine-meal':recipe==='lavish-meal'||recipe==='cook-lavish-meal-bulk'?'lavish-meal':recipe==='vegetarian-lavish-meal'||recipe==='cook-vegetarian-lavish-meal-bulk'?'vegetarian-lavish-meal':recipe==='cook-carnivore-lavish-meal'||recipe==='cook-carnivore-lavish-meal-bulk'?'carnivore-lavish-meal':blockFor(ingredients[0]!.item as StoneIngredient);
}
export function isRecipeProduct(recipe:ProductionRecipe,item:ItemId):boolean {
  if(!recipeHasProducts(recipe))return false;
  if(isSmithingRecipe267(recipe))return smithingMaterials267(recipe).some(m=>item===smithingProduct267(recipe,m));
  if(isProstheticRecipe273(recipe))return item===prostheticProduct273(recipe);
  if(recipe==='make-patchleather')return item==='patchleather';
  if(recipe==='brew-wort')return item==='wort';
  if(isPemmicanRecipe(recipe))return item==='pemmican';
  if(isKibbleRecipe(recipe))return item==='kibble';
  if(recipe==='smelt-slag')return item==='steel';
  if(isSmeltingRecipe(recipe))return ['steel','plasteel','uranium','silver','gold'].includes(item);
  if(isShellRecipe401(recipe))return item===SHELL_PRODUCTION_401[recipe].output;
  if(isBiofuelRecipe(recipe))return item==='chemfuel';
  if(isMedicineRecipe(recipe))return item==='medicine';
  if(isPenoxycylineRecipe337(recipe))return item==='penoxycyline';
  if(isDrugRecipe395(recipe))return item===DRUG_RECIPES_395[recipe].product;
  if(isArtRecipe(recipe))return false;
  if(isGunRecipe(recipe))return item===gunItem322(recipe);
  if(recipe==='make-flak-helmet')return FLAK_HELMET_STUFFS_508.some(stuff=>item===flakHelmetProduct508(stuff));
  if(isFlakRecipe(recipe))return item===(ARMOR_CRAFT[recipe].product);
  if(recipe==='smash-mechanoid'||recipe==='shred-mechanoid')return item==='steel';
  if(recipe==='make-component')return item==='component';
  if(recipe==='make-advanced-component')return item==='advanced-component';
  if(isTailoring(recipe))return PRODUCTION_RECIPES[recipe].inputs.some(material=>isApparelMaterial(material)&&item===apparelItemFor(recipe,material));
  return isSurvivalMealRecipe(recipe)?item==='survival-meal':recipe==='butcher-creature'?(isAnimalMeat(item)||(ANIMAL_LEATHER_ITEMS as readonly string[]).includes(item)):recipe==='simple-meal'||recipe==='cook-simple-meal-bulk'?item==='simple-meal':recipe==='fine-meal'||recipe==='cook-fine-meal-bulk'?item==='fine-meal':recipe==='vegetarian-fine-meal'||recipe==='cook-vegetarian-fine-meal-bulk'?item==='vegetarian-fine-meal':recipe==='carnivore-fine-meal'||recipe==='cook-carnivore-fine-meal-bulk'?item==='carnivore-fine-meal':recipe==='lavish-meal'||recipe==='cook-lavish-meal-bulk'?item==='lavish-meal':recipe==='vegetarian-lavish-meal'||recipe==='cook-vegetarian-lavish-meal-bulk'?item==='vegetarian-lavish-meal':recipe==='cook-carnivore-lavish-meal'||recipe==='cook-carnivore-lavish-meal-bulk'?item==='carnivore-lavish-meal':ITEM_DEFINITIONS[item].kind==='blocks';
}
export function tailoringProduct(recipe:TailoringRecipe,material:TailoringMaterial):ApparelItem { return apparelItemFor(recipe,material); }

const labDrugRecipes395=DRUG_RECIPE_IDS_395.filter(recipe=>DRUG_RECIPES_395[recipe].product!=='psychite-tea');
export const stationRecipes=(station:Pick<Structure,'kind'>):readonly ProductionRecipe[]=>station.kind==='fueled-smithy'||station.kind==='electric-smithy'?['make-plate-armor','make-simple-helmet','make-plasteel-knife','make-mace','make-club','make-gladius','make-ikwa','make-breach-axe','make-longsword','make-spear','make-short-bow','make-recurve-bow','make-greatbow','make-pila']:station.kind==='brewery'?['brew-wort']:station.kind==='electric-crematorium'?['cremate-corpse','burn-apparel','burn-weapon','burn-drugs']:station.kind==='electric-smelter'?['smelt-or-destroy','smelt-weapon','smelt-slag','smelt-apparel','destroy-weapon','destroy-apparel']:station.kind==='biofuel-refinery'?['chemfuel-from-wood','chemfuel-from-organics']:station.kind==='art-bench'?['small-sculpture','large-sculpture','grand-sculpture']:station.kind==='drug-lab'?['make-medicine','make-medicine-bulk','make-penoxycyline','make-penoxycyline-bulk',...labDrugRecipes395]:station.kind==='machining-table'?['make-prosthetic-arm','make-prosthetic-leg','make-simple-prosthetic-heart','make-cochlear-implant','make-revolver','make-autopistol','make-machine-pistol','make-bolt-action-rifle','make-pump-shotgun','make-chain-shotgun','make-heavy-smg','make-lmg','make-assault-rifle','make-sniper-rifle','make-minigun','make-frag-grenades','make-molotovs','make-emp-grenades','make-incendiary-launcher','make-smoke-launcher','make-shell-high-explosive','make-shell-incendiary','make-shell-emp','make-shell-smoke','make-shell-firefoam','make-emp-launcher','make-flak-vest','make-flak-jacket','make-flak-pants','make-flak-helmet','make-shield-belt','make-firefoam-pack','make-smokepop-belt','shred-mechanoid','make-simple-helmet']:station.kind==='fabrication-bench'?['make-component','make-advanced-component','make-charge-rifle','make-charge-lance','make-recon-helmet','make-recon-armor','make-marine-helmet','make-marine-armor','make-bionic-leg','make-bionic-eye','make-bionic-heart','make-bionic-arm','make-bionic-spine','make-bionic-stomach','make-bionic-ear','make-bionic-tongue','make-bionic-jaw']:(station.kind==='tailor-bench'||station.kind==='electric-tailor-bench')?['make-patchleather','make-war-mask','shirt','pants','duster','parka','tribalwear','tuque','tshirt','jacket','cowboy-hat','bowler-hat','hood','tribal-headdress','cloth-mask','war-veil','robe']:station.kind==='crafting-spot'?['make-war-mask','make-club','make-smokeleaf-joint','make-smokeleaf-joint-bulk','tribalwear','tribal-headdress','war-veil','smash-mechanoid','make-plasteel-knife','make-short-bow','make-recurve-bow','make-greatbow','make-pila']:isStove(station.kind)?['make-psychite-tea','make-psychite-tea-bulk','make-pemmican','make-pemmican-bulk','simple-meal','cook-simple-meal-bulk','fine-meal','cook-fine-meal-bulk','vegetarian-fine-meal','cook-vegetarian-fine-meal-bulk','carnivore-fine-meal','cook-carnivore-fine-meal-bulk','lavish-meal','cook-lavish-meal-bulk','vegetarian-lavish-meal','cook-vegetarian-lavish-meal-bulk','cook-carnivore-lavish-meal','cook-carnivore-lavish-meal-bulk','cook-survival-meal','cook-survival-meal-bulk']:station.kind==='campfire'?['make-psychite-tea','make-psychite-tea-bulk','burn-apparel','burn-weapon','burn-drugs','make-pemmican','make-pemmican-bulk','simple-meal','cook-simple-meal-bulk']:isButcherStation(station.kind)?['butcher-creature','make-kibble']:stationRecipe(station)?[stationRecipe(station)!]:[];
export const stationAccepts=(station:Pick<Structure,'kind'>,recipe:ProductionRecipe):boolean=>stationRecipes(station).includes(recipe);

/** Snapshot-only display total; the authoritative workpiece owns its material. */
export function productionTaskTotal(world:World,task:CookingTask):number {
  if(task.recipe==='smelt-or-destroy')return smeltOrDestroyTotal433(task.ingredients[0]?.item??'');
  if(task.recipe==='make-flak-helmet'&&world.schemaVersion>=FLAK_HELMET_CRAFTING_SCHEMA_508){const parts=world.piles.find(p=>p.id===task.ingredients[0]?.pileId)?.flakWork?.parts??task.ingredients,material=flakHelmetMaterial508(parts);if(material)return flakHelmetWork508(material);}
  if(isSmithingRecipe267(task.recipe)){const u=world.piles.find(p=>p.id===task.ingredients[0]?.pileId)?.smithingWork,m=u?.material??smithingMaterialFromIngredients267(task.recipe,task.ingredients);if(m)return smithingWorkTotal267(task.recipe,m);}
  if(isArtRecipe(task.recipe)){const work=world.piles.find(p=>p.id===task.ingredients[0]?.pileId)?.artWork;if(work)return artWorkTotal(work.recipe,work.material);}
  return productionWorkTotal(taskRecipe(task));
}
