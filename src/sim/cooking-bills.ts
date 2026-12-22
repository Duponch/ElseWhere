import {foggedCell256} from './exploration-state-256.ts';
import {workplaceResourceAt567} from './workplace-plants-567.ts';
import {INGREDIENT_STAGING_SCHEMA_573,coreStagingOrder573,inCoreStagingReach573} from './ingredient-staging-573.ts';
import {isMedicineRecipe} from './core-bulk-recipes-551.ts';
import {BULK_SCHEMA_551,isBulkRecipe551,isSurvivalMealRecipe} from './core-bulk-recipes-551.ts';
import {isNewMetalFlakHelmet503} from './metal-flak-helmet-503.ts';
import {FLAK_HELMET_CRAFTING_SCHEMA_508,FLAK_HELMET_NEW_FILTERS_508} from './flak-helmet-crafting-508.ts';
import {isNewMetalKnife502} from './metal-knife-content-502.ts';
import {isFarmAnimalItem454} from './farm-animals-454.ts';
import {smeltOrDestroyDefault433} from './smelt-or-destroy-content-433.ts';
import {isAlphabeaverItem423} from './alphabeaver-423.ts';
import {isOrbitalTargeter421,isUtilityApparel416,isPackRecipe416} from './utility-apparel-content-416.ts';
import {isShellRecipe401,shellRecipeAvailable401} from './shell-production-401.ts';
import {isNeolithicWeapon403} from './neolithic-weapons-403.ts';
import {isNewGarment402} from './apparel-definitions.ts';
import {isOrdnanceRecipe402} from './ordnance-402.ts';
import {isFirearmRecipe401} from './firearms-401.ts';
import {isDrugRecipe395,drugRecipeInVersion395} from './core-drugs-395.ts';
import {isGun342,isGunRecipe342} from './guns-342.ts';
import {isBlowbackGun340} from './blowback-340.ts';
import {isFlakPantsSchema375} from './flak-pants-375.ts';
import {INSECT_FOOD_SCHEMA,INSECT_MEAT_ITEM} from './insect-food-456.ts';
import {cookingDefaultAllowed353,isCookingAnimalProduct353} from './cooking-ingredients-353.ts';
import {isHatItem353} from './apparel-definitions.ts';
import {isPenoxycyline337,isPenoxycylineRecipe337} from './penoxycyline-337.ts';
import {isSchema289OrLater} from './schema-compatibility-257.ts';
import {isSchema273OrLater,isSchema278OrLater,isSchema283OrLater} from './schema-compatibility-257.ts';
import {validBillWorkerPolicy283} from './bill-worker-rules-283.ts';
import {validBillReservePauseState289} from './bill-pause-rules-289.ts';
import {billStoreCellSet656,supportsCountStore656,validBillStores656} from './bill-stores-656.ts';
import {isApparelCountRecipe278,newApparelCountFilter278,validApparelCountFilter278,countedApparelProducts278} from './apparel-count-278.ts';
import {isProstheticRecipe273,prostheticRecipeAvailable273} from './prosthetic-content-273.ts';
import {isSchema272OrLater,isSchema269OrLater,isSchema270OrLater} from './schema-compatibility-257.ts';
import {isSpearItem272} from './spear-content-272.ts';
import {isLongswordItem270} from './longsword-content-270.ts';
import {isSchema267OrLater} from './schema-compatibility-257.ts';
import {isMaceItem269} from './mace-content-269.ts';
import {isSmithingRecipe267,smithingRecipeAvailable267,smithingInitialMaterial267,isSmithingProduct267,smithingMaterialAt554} from './smithing-content-267.ts';
import {METAL_CRAFTS_SCHEMA_554} from './stuff-volume-554.ts';
import {isFutureEcologyItem256,isHumanButcheryItem422,unavailableEcologyItem} from './cave-products-256.ts';
import {isTextileMaterial308} from './textile-apparel-308.ts';
import {isDisposalRecipe,disposalAvailable,disposalDefaultAllowed} from './burn-apparel-rules.ts';
import {isPemmicanRecipe} from './pemmican-content.ts';
import { storageCells,storageCellAccepts,shelfAt } from './shelf-storage.ts';
import {isArtRecipe,artMaterialAt554,artInitialMaterial554} from './art-rules.ts';
import { isKibbleRecipe } from './fodder-recipes.ts';
import { isSmeltingRecipe,validSmeltFilter } from './smelting-rules.ts';
import {isWiderSmelterInput660} from './smelting-content.ts';
import {SPECIAL_FILTERS_SCHEMA_660,validBillSpecialRefusals660} from './special-filters-660.ts';
import { isCremationRecipe,validCremationFilter } from './cremation-rules.ts';
import { V91_ITEM_IDS,V190_ITEM_IDS, isAnimalMeat } from './biome-items.ts';
import { ITEM_DEFINITIONS,V219_ITEM_IDS,isMechCorpseItem612 } from './items.ts';
import { isFoodWorkstation } from './food-workstations.ts';
import { groundOccupancyAllows } from './occupancy.ts';
import { isTailoring, BIOFUEL_INITIAL_ORGANICS,PRODUCTION_RECIPES,isBiofuelRecipe,isFlakRecipe,isRecipeProduct, type ProductionRecipe } from './production-recipes.ts';
import { canStandAt } from './furniture-travel.ts';
import { footprintCells, footprintContains } from './definitions.ts';
import { isCookingOrder } from './order-types.ts';
import type { CookingBill, BillSettings } from './cooking-types.ts';
import type {StagingGeometryReader} from './staging-validation.ts';
import { SCHEMA_VERSION,type Cell,type MaterialPile,type Structure,type World } from './types.ts';
import {isDevilstrandItem358} from './devilstrand-358.ts';
import {isSpecialTextileMaterial383,isFutureSpecialTextileItem383,isPatchleather403} from './special-textiles-383.ts';

export const COOK_TICKS=60; // 300 reference work / 10 local ticks × campfire factor 2.
export const INGREDIENT_UNITS=10; // 0.5 nutrition for the supported raw ingredients.
const laterSmeltingGunVersion=(item:unknown):number=>item==='pump-shotgun'?322:isBlowbackGun340(item)?340:isGun342(item)?342:0;

/** Schema 660: every weapon and garment Core can smelt, beyond the first metals. */
const smelterInputAt660=(recipe:ProductionRecipe,item:unknown,version:number):boolean=>version>=SPECIAL_FILTERS_SCHEMA_660||recipe!=='smelt-weapon'&&recipe!=='smelt-apparel'||!isWiderSmelterInput660(item);
const humanButcheryInput=(recipe:ProductionRecipe,item:unknown)=>recipe==='butcher-creature'&&item==='human-corpse';
/** A recipe without its own default filter begins with everything its fixed
 * filter allows: since schema 660 the two smelting bills do so too. */
export function newCookingBill(id:number,recipe:ProductionRecipe='simple-meal',version:number=SCHEMA_VERSION):CookingBill {
  const oldSmelting=recipe==='smelt-weapon'&&version<342;
  const inputs=PRODUCTION_RECIPES[recipe].inputs.filter(i=>smelterInputAt660(recipe,i,version)&&(recipe!=='make-flak-helmet'||version>=FLAK_HELMET_CRAFTING_SCHEMA_508||!(FLAK_HELMET_NEW_FILTERS_508 as readonly string[]).includes(i))&&smithingMaterialAt554(recipe,i,version)&&artMaterialAt554(recipe,i,version)&&(version>=INSECT_FOOD_SCHEMA||i!==INSECT_MEAT_ITEM)&&(version>=422||!humanButcheryInput(recipe,i))&&(version>=416||!isUtilityApparel416(i))&&(version>=408||i!=='psychic-foil-helmet')&&(version>=403||i!=='wood-war-mask'&&!isNeolithicWeapon403(i))&&(version>=402||!isNewGarment402(i))&&(!oldSmelting||laterSmeltingGunVersion(i)<=version)&&(isSchema272OrLater(version)||!isSpearItem272(i))&&(version>=270||!isLongswordItem270(i))&&(version>=269||!isMaceItem269(i))&&(version>=267||!isSmithingProduct267(i))&&!unavailableEcologyItem(i,version)&&(version>=197||!V219_ITEM_IDS.some(future=>future===i))&&(version>=308||!isTailoring(recipe)||!isTextileMaterial308(i))&&(version>=353||!isCookingAnimalProduct353(i)&&!isHatItem353(i))&&(version>=358||!isDevilstrandItem358(i))&&(version>=383||!isTailoring(recipe)||!isSpecialTextileMaterial383(i)));
  return {id,recipe,mode:'times',target:1,suspended:false,filters:Object.fromEntries(inputs.map(i=>[i,recipe==='make-flak-helmet'&&(i==='plasteel'&&version>=FLAK_HELMET_CRAFTING_SCHEMA_508||(FLAK_HELMET_NEW_FILTERS_508 as readonly string[]).includes(i))?false:recipe==='smelt-or-destroy'?smeltOrDestroyDefault433(i):isCremationRecipe(recipe)?i==='human-corpse':isDisposalRecipe(recipe)?disposalDefaultAllowed(recipe,i,version):isSmithingRecipe267(recipe)?smithingInitialMaterial267(i as import('./smithing-content-267.ts').SmithingMaterial267,recipe):isArtRecipe(recipe)&&version>=METAL_CRAFTS_SCHEMA_554?artInitialMaterial554(i):(recipe==='make-kibble'||i!=='human-meat')&&!humanButcheryInput(recipe,i)&&(recipe==='smelt-slag'||!isSmeltingRecipe(recipe)||version>=SPECIAL_FILTERS_SCHEMA_660)&&!isDisposalRecipe(recipe)&&(recipe==='make-kibble'||i!==INSECT_MEAT_ITEM)&&(recipe!=='chemfuel-from-organics'||(BIOFUEL_INITIAL_ORGANICS as readonly string[]).includes(i))&&cookingDefaultAllowed353(i)])),radius:999,destination:isCremationRecipe(recipe)||isDisposalRecipe(recipe)?'drop':'stockpile',
    ...(recipe==='smelt-or-destroy'||recipe==='smelt-weapon'||recipe==='smelt-apparel'||isDisposalRecipe(recipe))?{smeltFilter:{hpMin:0,hpMax:100,qualityMin:'awful',qualityMax:'legendary'}}:{},
    // AllowCorpsesColonist and AllowCorpsesStranger are not allowed by default.
    ...recipe==='butcher-creature'&&version>=SPECIAL_FILTERS_SCHEMA_660?{refused660:{'corpse-colonist':true as const,'corpse-stranger':true as const}}:{},
    ...isCremationRecipe(recipe)?{cremationFilter:{colonists:true,strangers:true,fresh:true,rotting:true,desiccated:true}}:{},
    ...(isSchema278OrLater(version)&&isApparelCountRecipe278(recipe)?{apparelCount:newApparelCountFilter278(version)}:{})};
}
export function validBillSettings(value:unknown,recipe:ProductionRecipe='simple-meal',version:number=SCHEMA_VERSION):value is BillSettings {
  if(recipe==='smelt-or-destroy'&&version<433)return false;
  if(recipe==='grand-sculpture'&&version<427)return false;
  if(isProstheticRecipe273(recipe)&&!prostheticRecipeAvailable273(recipe,version))return false;
  if(isSmithingRecipe267(recipe)&&!smithingRecipeAvailable267(recipe,version)||recipe==='smelt-apparel'&&!isSchema267OrLater(version))return false;
  if(recipe==='brew-wort'&&version<265)return false;
  if(recipe==='smelt-slag'&&version<256)return false;
  if(isDisposalRecipe(recipe)&&!disposalAvailable(recipe,version))return false;
  if(isPemmicanRecipe(recipe)&&version<248||isBulkRecipe551(recipe)&&version<BULK_SCHEMA_551)return false;
  if(isKibbleRecipe(recipe)&&version<227)return false;
  if(isSmeltingRecipe(recipe)&&version<222)return false;
  if(isCremationRecipe(recipe)&&version<225)return false;
  if(isBiofuelRecipe(recipe)&&version<218)return false;
  if(isMedicineRecipe(recipe)&&version<206)return false;
  if(isPenoxycylineRecipe337(recipe)&&!isPenoxycyline337(version))return false;
  if(recipe==='make-recon-armor'&&version<241)return false;
  if(isDrugRecipe395(recipe)&&!drugRecipeInVersion395(recipe,version))return false;
  if(isPackRecipe416(recipe)&&version<416)return false;
  if(recipe==='make-shield-belt'&&version<396)return false;
  if(recipe==='cloth-mask'&&version<394)return false;
  if(recipe==='tuque'&&version<245)return false;
  if((recipe==='tshirt'||recipe==='jacket')&&version<312)return false;
  if((recipe==='hood'||recipe==='make-pila')&&version<399)return false;
  if(recipe==='tribal-headdress'&&version<400)return false;
  if((recipe==='cowboy-hat'||recipe==='bowler-hat')&&version<353)return false;
  if(recipe==='make-emp-launcher'&&version<208)return false;
  if(recipe==='make-pump-shotgun'&&version<322)return false;
  if((recipe==='make-autopistol'||recipe==='make-machine-pistol')&&version<340)return false;
  if(version<403&&recipe==='make-patchleather')return false;
  if(version<402&&(isOrdnanceRecipe402(recipe)||recipe==='war-veil'||recipe==='robe'))return false;
  if(isShellRecipe401(recipe)&&!shellRecipeAvailable401(recipe,version)||isFirearmRecipe401(recipe)&&version<401)return false;
  if(isGunRecipe342(recipe)&&version<342)return false;
  if(version<420&&recipe==='make-flak-jacket')return false;
  if(recipe==='make-flak-pants'&&!isFlakPantsSchema375(version))return false;
  if(!value||typeof value!=='object'||Array.isArray(value))return false;
  const v=value as BillSettings;
  const reservePause=Object.getOwnPropertyDescriptor(value,'reservePause');
  if(!reservePause&&'reservePause'in value)return false;
  if(reservePause&&(!Object.hasOwn(reservePause,'value')||!reservePause.enumerable||!validBillReservePauseState289(reservePause.value,version,recipe)))return false;
  const worker=Object.getOwnPropertyDescriptor(value,'worker');
  if(!worker&&'worker'in value)return false;
  if(worker&&(!isSchema283OrLater(version)||!Object.hasOwn(worker,'value')||!worker.enumerable||!validBillWorkerPolicy283(worker.value)))return false;
  const apparelCount=Object.getOwnPropertyDescriptor(value,'apparelCount');
  if(!apparelCount&&'apparelCount'in value)return false;
  if(apparelCount&&(!isSchema278OrLater(version)||!isApparelCountRecipe278(recipe)||!Object.hasOwn(apparelCount,'value')||!apparelCount.enumerable||!validApparelCountFilter278(apparelCount.value,version)))return false;
  const smelting=recipe==='smelt-or-destroy'||recipe==='smelt-weapon'||recipe==='smelt-apparel'||isDisposalRecipe(recipe);
  const cremation=isCremationRecipe(recipe);
  if(smelting?!Object.hasOwn(v,'smeltFilter')||!validSmeltFilter(v.smeltFilter):Object.hasOwn(v,'smeltFilter'))return false;
  if(cremation?!Object.hasOwn(v,'cremationFilter')||!validCremationFilter(v.cremationFilter):Object.hasOwn(v,'cremationFilter'))return false;
  const biocode='biocodeFilter497'in v?Object.getOwnPropertyDescriptor(v,'biocodeFilter497'):undefined;
  if('biocodeFilter497'in v&&(!biocode||!biocode.enumerable||!Object.hasOwn(biocode,'value')||version<BILL_WEAPON_BIOCODE_SCHEMA_497||!supportsBillWeaponBiocode497(recipe)||!validBillWeaponBiocode497(biocode.value)))return false;
  if(!validBillStores656(v,version)||v.count656&&!supportsCountStore656(recipe))return false;
  const special=Object.getOwnPropertyDescriptor(v,'refused660');
  if('refused660'in v&&(!special||!special.enumerable||!Object.hasOwn(special,'value')||!validBillSpecialRefusals660(special.value,recipe,version)))return false;
  return Object.keys(v).every(k=>['id','recipe','mode','target','suspended','filters','radius','destination',...v.store656?['store656']:[],...v.count656?['count656']:[],...smelting?['smeltFilter']:[],...cremation?['cremationFilter']:[],...apparelCount?['apparelCount']:[],...worker?['worker']:[],...reservePause?['reservePause']:[],...biocode?['biocodeFilter497']:[],...special?['refused660']:[]].includes(k))
    &&(smelting||cremation?['times','forever']:['times','until','forever']).includes(v.mode)&&Number.isSafeInteger(v.target)&&v.target>=0&&v.target<=9999
    &&typeof v.suspended==='boolean'&&!!v.filters&&typeof v.filters==='object'&&!Array.isArray(v.filters)
    &&(recipe!=='smelt-weapon'||version>=342||Object.keys(v.filters).every(i=>laterSmeltingGunVersion(i)<=version))
    &&Object.keys(v.filters).every(i=>smelterInputAt660(recipe,i,version)&&(recipe!=='make-flak-helmet'||version>=FLAK_HELMET_CRAFTING_SCHEMA_508||!(FLAK_HELMET_NEW_FILTERS_508 as readonly string[]).includes(i))&&smithingMaterialAt554(recipe,i,version)&&artMaterialAt554(recipe,i,version)&&(version>=INSECT_FOOD_SCHEMA||i!==INSECT_MEAT_ITEM)&&(version>=422||!humanButcheryInput(recipe,i))&&(version>=416||!isUtilityApparel416(i))&&(version>=408||i!=='psychic-foil-helmet')&&(version>=403||i!=='wood-war-mask'&&!isNeolithicWeapon403(i)&&!isPatchleather403(i))&&(version>=402||!isNewGarment402(i))&&(PRODUCTION_RECIPES[recipe].inputs as readonly string[]).includes(i)&&(isSchema272OrLater(version)||!isSpearItem272(i))&&(isSchema269OrLater(version)||!isMaceItem269(i))&&(isSchema270OrLater(version)||!isLongswordItem270(i))&&(version>=267||!isSmithingProduct267(i))&&(version>=265||i!=='hops')&&!unavailableEcologyItem(i,version)&&(version>=197||!V219_ITEM_IDS.some(future=>future===i))&&(version>=308||!isTailoring(recipe)||!isTextileMaterial308(i))&&(version>=353||!isCookingAnimalProduct353(i)&&!isHatItem353(i))&&(version>=358||!isDevilstrandItem358(i))&&(version>=383||!isTailoring(recipe)||!isSpecialTextileMaterial383(i)))
    // Old filters stay absent after migration and therefore reject new
    // sources. Only a new bill or explicit settings can opt into those inputs.
    &&PRODUCTION_RECIPES[recipe].inputs.every(i=>typeof v.filters[i]==='boolean'||(!smelterInputAt660(recipe,i,659)||!smithingMaterialAt554(recipe,i,553)||!artMaterialAt554(recipe,i,553)||recipe==='make-flak-helmet'&&(FLAK_HELMET_NEW_FILTERS_508 as readonly string[]).includes(i)||isNewMetalKnife502(i)||isNewMetalFlakHelmet503(i)||isFarmAnimalItem454(i)||i==='centipede-burner-corpse'||isMechCorpseItem612(i)||isAlphabeaverItem423(i)||isHumanButcheryItem422(i)||humanButcheryInput(recipe,i)||isOrbitalTargeter421(i)||i==='psychic-foil-helmet'||i==='flak-jacket'||isUtilityApparel416(i)||isPatchleather403(i)||i==='wood-war-mask'||isNeolithicWeapon403(i)||isNewGarment402(i)||isSmithingProduct267(i)||isMaceItem269(i)||isLongswordItem270(i)||isSpearItem272(i)||i==='hops'&&recipe!=='brew-wort'||isFutureEcologyItem256(i)||V219_ITEM_IDS.some(future=>future===i)||isTailoring(recipe)&&isTextileMaterial308(i)||isCookingAnimalProduct353(i)||isHatItem353(i)||isDevilstrandItem358(i)||isFutureSpecialTextileItem383(i)||isTailoring(recipe)&&isSpecialTextileMaterial383(i)||recipe==='smelt-weapon'&&laterSmeltingGunVersion(i)>0||(['milk','muffalo-wool'].includes(i)?version<120:['hare-meat','potato','corn',...V91_ITEM_IDS,...V190_ITEM_IDS].includes(i)))&&v.filters[i]===undefined)
    &&Number.isFinite(v.radius)&&v.radius>=0&&v.radius<=999&&(cremation||isDisposalRecipe(recipe)?v.destination==='drop':['stockpile','drop'].includes(v.destination));
}
/** Reference resource counter includes stored items and current task cargo.
 * Loose meals outside storage do not satisfy a target-count bill. */
export function countedMeals(world:World):number {return countedProducts(world);}
// Lazy initialization also keeps recipe/unfinished-work imports cycle-safe.
const COUNTED_PRODUCTS=new Map<ProductionRecipe,ReadonlySet<string>>();
/** Schema 569: Core RecipeWorkerCounter.CountProducts. A product that is
 * not a resource of the counter (weapon, apparel, prosthesis, book, corpse,
 * chunk: `resourceReadoutPriority` Uncounted) counts every thing of its kind
 * on the map outside the fog (`listerThings.ThingsOfDef`) plus what pawns
 * carry; only a resource counts the storage alone (`resourceCounter`).
 * Equipped and worn things stay out, the Core default (`includeEquipped`). */
export const BILL_COUNT_ON_MAP_SCHEMA_569=569;
const NON_RESOURCE_KINDS_569:ReadonlySet<string>=new Set(['corpse','mech-corpse','chunk','weapon','apparel','unfinished','book','prosthesis']);
export const countsOnWholeMap569=(world:Pick<World,'schemaVersion'>,pile:Pick<MaterialPile,'kind'>):boolean=>world.schemaVersion>=BILL_COUNT_ON_MAP_SCHEMA_569&&NON_RESOURCE_KINDS_569.has(pile.kind);

export function countedProducts(world:World,bill?:CookingBill):number {
  if(bill&&Object.hasOwn(bill,'apparelCount'))return countedApparelProducts278(world,bill);
  const recipe=bill?.recipe??'simple-meal';
  // RecipeWorkerCounter.CountProducts with an included group: its stored
  // things alone, without what people carry.
  const group=bill?.count656?billStoreCellSet656(world,bill.count656):undefined;
  if(isArtRecipe(recipe)&&group)return world.packed.filter(p=>p.building.kind===recipe&&p.owner.type==='ground'&&group.has(p.owner.z*world.width+p.owner.x)).length;
  if(isArtRecipe(recipe))return world.structures.filter(s=>s.kind===recipe).length+world.packed.filter(p=>p.building.kind===recipe&&p.owner.type!=='inventory').length;
  let products=COUNTED_PRODUCTS.get(recipe);
  if(!products){products=new Set(Object.keys(ITEM_DEFINITIONS).filter(item=>recipe==='butcher-creature'?isAnimalMeat(item):isRecipeProduct(recipe,item as keyof typeof ITEM_DEFINITIONS)));COUNTED_PRODUCTS.set(recipe,products);}
  if(group)return world.piles.reduce((n,p)=>products.has(p.item)&&p.owner.type==='ground'&&group.has(p.owner.z*world.width+p.owner.x)?n+p.quantity:n,0);
  const stored=new Map(storageCells(world).map(z=>[z.z*world.width+z.x,z] as const));
  const meal=isPemmicanRecipe(recipe)||isKibbleRecipe(recipe)||isSurvivalMealRecipe(recipe)||recipe==='fine-meal'||recipe==='cook-fine-meal-bulk'||recipe==='vegetarian-fine-meal'||recipe==='cook-vegetarian-fine-meal-bulk'||recipe==='carnivore-fine-meal'||recipe==='cook-carnivore-fine-meal-bulk'||recipe==='lavish-meal'||recipe==='cook-lavish-meal-bulk'||recipe==='vegetarian-lavish-meal'||recipe==='cook-vegetarian-lavish-meal-bulk'||recipe==='cook-carnivore-lavish-meal'||recipe==='cook-carnivore-lavish-meal-bulk';
  return world.piles.reduce((n,p)=>{
    if(!products.has(p.item))return n;
    if(recipe==='make-flak-helmet'&&world.schemaVersion<FLAK_HELMET_CRAFTING_SCHEMA_508&&p.item!=='flak-helmet')return n;
    if(p.owner.type==='pawn'&&bill?.recipe!=='butcher-creature'||(isFlakRecipe(recipe)||isSmithingRecipe267(recipe))&&p.owner.type==='apparel')return n+p.quantity;
    if(p.owner.type!=='ground')return n;
    if(countsOnWholeMap569(world,p))return foggedCell256(world,p.owner.z*world.width+p.owner.x)?n:n+p.quantity;
    const zone=stored.get(p.owner.z*world.width+p.owner.x);
    return zone&&(!meal||storageCellAccepts(world,zone,p.item))?n+p.quantity:n;
  },0);
}
export function billWanted(world:World,bill:CookingBill,alreadyAdmitted=false):boolean {
  // Existing reserved orders keep their historical target/suspension checks;
  // only the new automatic memory is prospective to later admissions.
  if(!alreadyAdmitted&&isSchema289OrLater(world.schemaVersion)&&bill.mode==='until'&&bill.reservePause?.enabled&&bill.reservePause.paused)return false;
  return !bill.suspended&&(bill.mode==='forever'||bill.mode==='times'&&bill.target>0||bill.mode==='until'&&countedProducts(world,bill)<bill.target);
}
export function cookingSpot(station:Structure):Cell {
  const [dx,dz]=[[0,-1],[-1,0],[0,1],[1,0]][station.orientation]!;
  return {x:station.x+dx!,z:station.z+dz!};
}
export function cookingCellReserved(world:World,cell:Cell):boolean {
  if(world.pawns.some(p=>p.research&&p.research.spot.x===cell.x&&p.research.spot.z===cell.z))return true;
  for(const p of world.pawns)for(const order of p.orders?.queue??[])if(isCookingOrder(order)&&(order.cooking.spot.x===cell.x&&order.cooking.spot.z===cell.z||order.cooking.ingredients.some(i=>i.stage!=='placed'&&i.cell.x===cell.x&&i.cell.z===cell.z)))return true;
  return world.pawns.some(p=>p.cooking&&(p.cooking.spot.x===cell.x&&p.cooking.spot.z===cell.z
    ||p.cooking.ingredients.some(i=>i.stage!=='placed'&&i.cell.x===cell.x&&i.cell.z===cell.z)));
}
export function cookingPlaceFree(world:World,cell:Cell,geometry?:StagingGeometryReader):boolean {
  return (world.schemaVersion<22||canStandAt(world,cell))&&cell.x>=0&&cell.z>=0&&cell.x<world.width&&cell.z<world.height
    &&!['water','rock'].includes(world.tiles[cell.z*world.width+cell.x]!.terrain)
    &&!workplaceResourceAt567(world,cell,geometry)
    &&![...world.jobs,...world.structures].some(s=>(s.kind==='wall'||s.kind==='cooler'||s.kind==='table')&&footprintCells(s).some(c=>c.x===cell.x&&c.z===cell.z));
}

export const ingredientWithinReach=(cell:Cell,spot:Cell,station?:Structure,recipe?:ProductionRecipe,version=0):boolean=>(recipe==='grand-sculpture'?Math.max(Math.abs(cell.x-spot.x),Math.abs(cell.z-spot.z))<=1:station&&isFoodWorkstation(station.kind)?footprintContains(station,cell):Math.abs(cell.x-spot.x)+Math.abs(cell.z-spot.z)<=1)
  ||version>=INGREDIENT_STAGING_SCHEMA_573&&inCoreStagingReach573(cell,spot,station);
/** Schema 573: the farther drop cells of Core's bill worker, beyond the
 * historical staging ring. The worker still drops from the work spot; a pile
 * lying there is not taken as already placed, only a carried one lands there. */
export function ingredientDropExtended573(world:World,cell:Cell,spot:Cell,station:Structure|undefined,geometry?:StagingGeometryReader,version:number=world.schemaVersion):boolean {
  if(version<INGREDIENT_STAGING_SCHEMA_573||cell.x===spot.x&&cell.z===spot.z||!inCoreStagingReach573(cell,spot,station))return false;
  if(cell.x<0||cell.z<0||cell.x>=world.width||cell.z>=world.height||['water','rock'].includes(world.tiles[cell.z*world.width+cell.x]!.terrain))return false;
  if(geometry?.shelfAt?geometry.shelfAt(cell):shelfAt(world,cell))return false;
  return !workplaceResourceAt567(world,cell,geometry)&&(geometry?geometry.groundAllows(cell):groundOccupancyAllows(world,cell));
}
/** A drop cell for a carried ingredient: the historical ring, then Core's. */
export function ingredientDropFree573(world:World,cell:Cell,spot:Cell,recipe:ProductionRecipe,station?:Structure,geometry?:StagingGeometryReader,version:number=world.schemaVersion):boolean {
  return ingredientPlaceFree(world,cell,spot,recipe,station,geometry)||ingredientDropExtended573(world,cell,spot,station,geometry,version);
}
/** The drop cell for a carried ingredient or a new workpiece. The historical
 * cells are judged first by their historical rule, so an uncrowded bench is
 * unchanged; from 573, when they are all taken, Core's farther cells follow,
 * so a crowded bench never stalls the bill. */
export function findDropCell573(world:World,station:Structure|undefined,spot:Cell,historical:readonly Cell[],historicalOk:(c:Cell)=>boolean,extendedOk:(c:Cell)=>boolean):Cell|undefined {
  const near=historical.find(historicalOk);
  if(near||world.schemaVersion<INGREDIENT_STAGING_SCHEMA_573)return near;
  const seen=new Set(historical.map(c=>c.z*world.width+c.x));
  return coreStagingOrder573(station,spot,world.width,world.height).find(c=>!seen.has(c.z*world.width+c.x)&&extendedOk(c));
}
/** New food benches stage on their three physical surface cells. Historical
 * stations keep their existing adjacent staging and continuation unchanged. */
export function ingredientPlaceFree(world:World,cell:Cell,spot:Cell,recipe:ProductionRecipe,station?:Structure,geometry?:StagingGeometryReader):boolean {
  if(geometry?.shelfAt?geometry.shelfAt(cell):shelfAt(world,cell))return false;
  // The 400-unit recipe needs at least six ordinary 75-unit stacks. Its
  // complete neighbouring ring is actual staging space, including diagonals;
  // every pile is still carried to and checked at that physical cell.
  if(recipe==='grand-sculpture')return world.schemaVersion>=427&&(cell.x!==spot.x||cell.z!==spot.z)&&ingredientWithinReach(cell,spot,station,recipe)
    &&cell.x>=0&&cell.z>=0&&cell.x<world.width&&cell.z<world.height
    &&!['water','rock'].includes(world.tiles[cell.z*world.width+cell.x]!.terrain)
    &&!workplaceResourceAt567(world,cell,geometry)&&(geometry?geometry.groundAllows(cell):groundOccupancyAllows(world,cell));
  if(station&&isFoodWorkstation(station.kind))return ingredientWithinReach(cell,spot,station)
    &&cell.x>=0&&cell.z>=0&&cell.x<world.width&&cell.z<world.height
    &&!['water','rock'].includes(world.tiles[cell.z*world.width+cell.x]!.terrain)
    &&!workplaceResourceAt567(world,cell,geometry)&&(geometry?geometry.groundAllows(cell):groundOccupancyAllows(world,cell));
  if(isPemmicanRecipe(recipe)||isSurvivalMealRecipe(recipe)||recipe==='simple-meal'||recipe==='cook-simple-meal-bulk'||recipe==='fine-meal'||recipe==='cook-fine-meal-bulk'||recipe==='vegetarian-fine-meal'||recipe==='cook-vegetarian-fine-meal-bulk'||recipe==='carnivore-fine-meal'||recipe==='cook-carnivore-fine-meal-bulk'||recipe==='lavish-meal'||recipe==='cook-lavish-meal-bulk'||recipe==='vegetarian-lavish-meal'||recipe==='cook-vegetarian-lavish-meal-bulk'||recipe==='cook-carnivore-lavish-meal'||recipe==='cook-carnivore-lavish-meal-bulk')return cookingPlaceFree(world,cell,geometry);
  return (cell.x!==spot.x||cell.z!==spot.z)&&Math.abs(cell.x-spot.x)+Math.abs(cell.z-spot.z)<=1
    &&cell.x>=0&&cell.z>=0&&cell.x<world.width&&cell.z<world.height
    &&!['water','rock'].includes(world.tiles[cell.z*world.width+cell.x]!.terrain)
    &&!workplaceResourceAt567(world,cell,geometry)&&(geometry?geometry.groundAllows(cell):groundOccupancyAllows(world,cell));
}
/** An advanced component's unfinished body can rest on the nearby fabrication
 * surface. Ordinary ingredients and historical workpieces keep their reach. */
export function componentWorkpiecePlaceFree(world:World,cell:Cell,spot:Cell,recipe:ProductionRecipe,station?:Structure,geometry?:StagingGeometryReader):boolean {
  if(ingredientPlaceFree(world,cell,spot,recipe,station,geometry))return true;
  return recipe==='make-advanced-component'&&station?.kind==='fabrication-bench'
    &&Math.abs(cell.x-spot.x)+Math.abs(cell.z-spot.z)<=2
    &&footprintCells(station).some(c=>c.x===cell.x&&c.z===cell.z)
    &&cell.x>=0&&cell.z>=0&&cell.x<world.width&&cell.z<world.height
    &&!['water','rock'].includes(world.tiles[cell.z*world.width+cell.x]!.terrain)
    &&!workplaceResourceAt567(world,cell,geometry)&&(geometry?geometry.groundAllows(cell):groundOccupancyAllows(world,cell));
}
import {BILL_WEAPON_BIOCODE_SCHEMA_497,supportsBillWeaponBiocode497,validBillWeaponBiocode497} from './bill-weapon-biocode-497.ts';
