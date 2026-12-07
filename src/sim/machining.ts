import {isMedicineRecipe} from './core-bulk-recipes-551.ts';
import {isSurvivalMealRecipe} from './core-bulk-recipes-551.ts';
import {isPackRecipe416} from './utility-apparel-content-416.ts';
import {validFlakHelmetParts508} from './flak-helmet-crafting-508.ts';
import {isNeolithicWeaponRecipe403} from './neolithic-weapons-403.ts';
import {isShellRecipe401,shellRecipeAvailable401,SHELL_PRODUCTION_401,SHELL_RECIPE_SKILL_401} from './shell-production-401.ts';
import {ORDNANCE_402,ordnanceProduct402,isOrdnanceRecipe402} from './ordnance-402.ts';
import {FIREARMS_401,firearmProduct401,isFirearmRecipe401} from './firearms-401.ts';
import {campaignAuthority} from './secondary-site-context.ts';
import {DRUG_RECIPES_395,isDrugRecipe395,drugRecipeInVersion395,type DrugRecipe395} from './core-drugs-395.ts';
import {isPenoxycylineRecipe337} from './penoxycyline-337.ts';
import {penoxycylineProductionUnlocked337} from './research.ts';
import {isBowRecipe326,bowRecipeUnlocked326} from './bows-326.ts';
import {isBlowbackRecipe340,blowbackUnlocked340} from './blowback-340.ts';
import {isGunRecipe342,gunRecipeUnlocked342} from './guns-342.ts';
import {isFlakPantsSchema375} from './flak-pants-375.ts';
import {isSchema273OrLater} from './schema-compatibility-257.ts';
import {isBionicRecipe383,isProstheticRecipe273,prostheticRecipeAvailable273,prostheticRequirements383,PROSTHETIC_MATERIALS_383} from './prosthetic-content-273.ts';
import {smithingSkillRequired267,smithingRecipeAvailable267,isSmithingRecipe267} from './smithing-content-267.ts';
import {isSchema267OrLater} from './schema-compatibility-257.ts';
import {isDisposalRecipe,disposalAvailable} from './burn-apparel-rules.ts';
import { bionicsUnlocked383,prostheticsUnlocked273,longBladesUnlocked270,smithingUnlocked,plateArmorUnlocked,pemmicanUnlocked,clothingUnlocked,biofuelRefiningUnlocked,microelectronicsUnlocked,medicineProductionUnlocked,intellectualSkill,machiningUnlocked,packagedSurvivalMealsUnlocked,advancedFabricationUnlocked,fabricationUnlocked,flakArmorUnlocked,gunsmithingUnlocked,reconArmorUnlocked,marineArmorUnlocked,researchUnlocked } from './research.ts';
import { isSmeltingRecipe } from './smelting-rules.ts';
import { isKibbleRecipe } from './fodder-recipes.ts';
import { isCremationRecipe } from './cremation-content.ts';
import { effectiveSkillLevel } from './work-types.ts';
import { pawnBody } from './health-rules.ts';
import { learnSkill,type SkillRecord } from './skills.ts';
import { craftingSkill } from './crafting-quality.ts';
import { isBiofuelRecipe,ADVANCED_COMPONENT_REQUIREMENTS,flakMaterials,flakRequirements,isMarineRecipe,GUN_REQUIREMENTS,GUN_MATERIALS,gunQuota,isFlakRecipe,isGunRecipe,type ProductionRecipe } from './production-recipes.ts';
import type { Pawn,World } from './types.ts';

function drugProductionUnlocked395(world:Pick<World,'research'|'schemaVersion'>,recipe:DrugRecipe395):boolean {
  if(!drugRecipeInVersion395(recipe,world.schemaVersion))return false;
  const definition=DRUG_RECIPES_395[recipe];
  return !('project' in definition)||researchUnlocked(world,definition.project);
}
export const productionResearchUnlocked=(world:Pick<World,'schemaVersion'|'research'|'worldFactions'>,recipe:ProductionRecipe):boolean=>recipe==='smelt-or-destroy'?world.schemaVersion>=433:recipe==='grand-sculpture'?world.schemaVersion>=427:isPackRecipe416(recipe)?world.schemaVersion>=416&&researchUnlocked(world,recipe==='make-firefoam-pack'?'firefoam':'smokepop-belt'):recipe==='make-patchleather'?world.schemaVersion>=403:isOrdnanceRecipe402(recipe)?world.schemaVersion>=402&&researchUnlocked(world,ORDNANCE_402[ordnanceProduct402(recipe)].recipe.research):isShellRecipe401(recipe)?shellRecipeAvailable401(recipe,world.schemaVersion)&&researchUnlocked(world,SHELL_PRODUCTION_401[recipe].research):isDrugRecipe395(recipe)?drugProductionUnlocked395(world,recipe):isPenoxycylineRecipe337(recipe)?penoxycylineProductionUnlocked337(world):isProstheticRecipe273(recipe)?prostheticRecipeAvailable273(recipe,world.schemaVersion)&&(isBionicRecipe383(recipe)?bionicsUnlocked383(world):prostheticsUnlocked273(world)):isSmithingRecipe267(recipe)?smithingRecipeAvailable267(recipe,world.schemaVersion)&&(isBowRecipe326(recipe)?bowRecipeUnlocked326(world,recipe):recipe==='make-war-mask'?tribalRecipePrerequisite(world):recipe==='make-plasteel-knife'||recipe==='make-club'||recipe==='make-short-bow'||((recipe==='make-longsword'||recipe==='make-spear')?longBladesUnlocked270(world):recipe==='make-plate-armor'?plateArmorUnlocked(world):smithingUnlocked(world))):recipe==='smelt-apparel'?isSchema267OrLater(world.schemaVersion):recipe==='brew-wort'?world.schemaVersion>=265:recipe==='smelt-slag'?world.schemaVersion>=256:isDisposalRecipe(recipe)?disposalAvailable(recipe,world.schemaVersion):recipe==='make-pemmican'?pemmicanUnlocked(world):(recipe==='war-veil'||recipe==='robe')?world.schemaVersion>=402:recipe==='cloth-mask'?world.schemaVersion>=394&&clothingUnlocked(world):recipe==='tuque'?world.schemaVersion>=245&&clothingUnlocked(world):recipe==='tshirt'||recipe==='jacket'?world.schemaVersion>=312&&clothingUnlocked(world):recipe==='tribal-headdress'?world.schemaVersion>=400&&tribalRecipePrerequisite(world):recipe==='hood'?world.schemaVersion>=399&&clothingUnlocked(world):recipe==='cowboy-hat'||recipe==='bowler-hat'?world.schemaVersion>=353&&clothingUnlocked(world):isKibbleRecipe(recipe)?world.schemaVersion>=227:isCremationRecipe(recipe)?world.schemaVersion>=225:isSmeltingRecipe(recipe)?world.schemaVersion>=222:isBiofuelRecipe(recipe)?world.schemaVersion>=218&&biofuelRefiningUnlocked(world):recipe==='make-emp-launcher'?world.schemaVersion>=208&&microelectronicsUnlocked(world):isMedicineRecipe(recipe)?world.schemaVersion>=206&&medicineProductionUnlocked(world):recipe==='smash-mechanoid'?world.schemaVersion>=194:recipe==='shred-mechanoid'?world.schemaVersion>=194&&machiningUnlocked(world):isSurvivalMealRecipe(recipe)?world.schemaVersion>=188&&packagedSurvivalMealsUnlocked(world):recipe==='make-component'?fabricationUnlocked(world):recipe==='make-advanced-component'?advancedFabricationUnlocked(world):recipe==='make-recon-armor'?world.schemaVersion>=241&&reconArmorUnlocked(world):recipe==='make-recon-helmet'?reconArmorUnlocked(world):isFirearmRecipe401(recipe)?world.schemaVersion>=401&&researchUnlocked(world,FIREARMS_401[firearmProduct401(recipe)].research):isGunRecipe342(recipe)?gunRecipeUnlocked342(world,recipe):isBlowbackRecipe340(recipe)?blowbackUnlocked340(world):isGunRecipe(recipe)?(recipe!=='make-pump-shotgun'||world.schemaVersion>=322)&&gunsmithingUnlocked(world):recipe==='make-flak-jacket'?world.schemaVersion>=420&&flakArmorUnlocked(world):recipe==='make-flak-pants'?isFlakPantsSchema375(world.schemaVersion)&&flakArmorUnlocked(world):isMarineRecipe(recipe)?marineArmorUnlocked(world):recipe==='make-shield-belt'?researchUnlocked(world,'shield-belts'):isFlakRecipe(recipe)?flakArmorUnlocked(world):true;
export const productionWorkerQualified=(pawn:Pawn,recipe:ProductionRecipe):boolean=>isShellRecipe401(recipe)?effectiveSkillLevel(pawn,'crafting',craftingSkill(pawn).level)>=SHELL_RECIPE_SKILL_401:recipe==='tribal-headdress'?effectiveSkillLevel(pawn,'crafting',pawn.skills.crafting?.level??0)>=4:recipe==='make-psychite-tea'||recipe==='make-psychite-tea-bulk'?effectiveSkillLevel(pawn,'cooking',pawn.skills.cooking?.level??0)>=2:isProstheticRecipe273(recipe)?effectiveSkillLevel(pawn,'crafting',craftingSkill(pawn).level)>=prostheticRequirements383(recipe).skill:isSmithingRecipe267(recipe)?effectiveSkillLevel(pawn,'crafting',craftingSkill(pawn).level)>=smithingSkillRequired267(recipe):isMedicineRecipe(recipe)?effectiveSkillLevel(pawn,'crafting',craftingSkill(pawn).level)>=4&&effectiveSkillLevel(pawn,'intellectual',intellectualSkill(pawn).level)>=4:recipe==='fine-meal'||recipe==='cook-fine-meal-bulk'||recipe==='vegetarian-fine-meal'||recipe==='cook-vegetarian-fine-meal-bulk'||recipe==='carnivore-fine-meal'||recipe==='cook-carnivore-fine-meal-bulk'?(pawn.skills.cooking?.level??0)>=6:isSurvivalMealRecipe(recipe)||recipe==='lavish-meal'||recipe==='cook-lavish-meal-bulk'||recipe==='vegetarian-lavish-meal'||recipe==='cook-vegetarian-lavish-meal-bulk'||recipe==='cook-carnivore-lavish-meal'||recipe==='cook-carnivore-lavish-meal-bulk'?(pawn.skills.cooking?.level??0)>=8:recipe==='make-component'||recipe==='make-advanced-component'?craftingSkill(pawn).level>=ADVANCED_COMPONENT_REQUIREMENTS.skill:isGunRecipe(recipe)?craftingSkill(pawn).level>=GUN_REQUIREMENTS[recipe].skill:isFlakRecipe(recipe)?craftingSkill(pawn).level>=flakRequirements(recipe).skill:true;
/** Core DrugSynthesisSpeed; delivered WorkSpeedGlobal modifiers are neutral.
 * Room, light and temperature belong to the production environment. */
export function medicineProductionSpeed(pawn:Pawn):number {
  const c=pawnBody(pawn).capacities;
  return Math.max(.1,(.3+.0875*effectiveSkillLevel(pawn,'intellectual',intellectualSkill(pawn).level))*(.4+.6*Math.min(1,c.sight))*c.manipulation);
}
/** Core GeneralLaborSpeed, with the delivered WorkSpeedGlobal neutral.
 * Environment factors remain owned by the station, with no skill or XP. */
export function biofuelProductionSpeed(pawn:Pawn):number {
  const c=pawnBody(pawn).capacities;
  return Math.max(.1,c.manipulation*(.5+.5*Math.min(1,c.sight)));
}
/** Completion-only learning, projected before the physical producer commits. */
export function completedMedicineSkill(pawn:Pawn,workTicks:number):SkillRecord {
  const skill={...intellectualSkill(pawn)},worker={...pawn,skills:{...pawn.skills,intellectual:skill}};
  learnSkill(skill,workTicks*1000,worker);return skill;
}
/** Exact inputs for machining; the historic recipes retain their pooled units. */
export function validGunIngredients(recipe:ProductionRecipe,parts:readonly {item:string;quantity:number}[]):boolean {
  if(!isGunRecipe(recipe))return true;
  return parts.every(p=>gunQuota(recipe,p.item)>0)&&GUN_MATERIALS.every(item=>parts.reduce((n,p)=>n+(p.item===item?p.quantity:0),0)===gunQuota(recipe,item));
}
export function validFlakIngredients(recipe:ProductionRecipe,parts:readonly {item:string;quantity:number}[],version=Number.MAX_SAFE_INTEGER):boolean {
  if(!isFlakRecipe(recipe))return true;
  if(recipe==='make-flak-helmet')return validFlakHelmetParts508(parts,version);
  const materials=flakMaterials(recipe),required:Partial<Record<string,number>>=flakRequirements(recipe);
  return parts.every(part=>materials.some(item=>part.item===item))
    &&materials.every(item=>parts.reduce((sum,part)=>sum+(part.item===item?part.quantity:0),0)===required[item]);
}
export function validAdvancedComponentIngredients(recipe:ProductionRecipe,parts:readonly {item:string;quantity:number}[]):boolean {
  if(recipe!=='make-advanced-component')return true;
  return parts.every(p=>p.item==='component'||p.item==='steel'||p.item==='plasteel'||p.item==='gold')
    &&(['component','steel','plasteel','gold'] as const).every(item=>parts.reduce((n,p)=>n+(p.item===item?p.quantity:0),0)===ADVANCED_COMPONENT_REQUIREMENTS[item]);
}

/** Separate material quotas are preserved from pickup through the physical workpiece. */
export function validProstheticIngredients273(recipe:unknown,parts:readonly {item:string;quantity:number}[]):boolean {
 if(!isProstheticRecipe273(recipe))return true;
 const required=prostheticRequirements383(recipe);return parts.length>0&&parts.every(p=>PROSTHETIC_MATERIALS_383.some(item=>item===p.item&&required[item]>0)&&Number.isSafeInteger(p.quantity)&&p.quantity>0)&&PROSTHETIC_MATERIALS_383.every(item=>parts.reduce((n,p)=>n+(p.item===item?p.quantity:0),0)===required[item]);
}

/** Core gates registering a recipe when adding/copying a bill. Starting and
 * resuming work on an existing bill use the ordinary owner and recipe rules. */
export function existingProductionAllowed(world:Parameters<typeof productionResearchUnlocked>[0],recipe:ProductionRecipe):boolean {
 if(recipe==='smelt-or-destroy')return world.schemaVersion>=433;
 if(recipe==='grand-sculpture'&&world.schemaVersion<427)return false;
 // WorkGiver_DoBill.StartOrResumeBillJob checks the existing bill, actual
 // worker and ingredients. RecipeDef.AvailableNow belongs to ITab_Bills
 // add/paste. Keep pre-433 admissions for strict historical readers.
 if(world.schemaVersion>=433)return true;
 return (world.schemaVersion>=388&&!isMarineRecipe(recipe)&&recipe!=='tribal-headdress'&&!isFirearmRecipe401(recipe)&&!isShellRecipe401(recipe)&&!isOrdnanceRecipe402(recipe)&&recipe!=='make-breach-axe'&&recipe!=='make-war-mask'&&!isNeolithicWeaponRecipe403(recipe)&&!isDisposalRecipe(recipe)&&recipe!=='make-patchleather')||productionResearchUnlocked(world,recipe);
}

/** Core RecipeDef.AvailableNow requires the player's Tribal recipe tag. */
function tribalRecipePrerequisite(world:Pick<World,'worldFactions'>):boolean {
 const registry=world.worldFactions??campaignAuthority(world as World).worldFactions;
 return registry?.factions.find(f=>f.id===registry.playerFactionId)?.def==='PlayerTribe';
}
