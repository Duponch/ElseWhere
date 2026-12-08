import {CLUB_STUFF_403,isNeolithicWeaponRecipe403,neolithicWeaponFamily403,neolithicWeaponMaterials403,neolithicWeaponWork403,neolithicWeaponUnits403,type NeolithicWeaponRecipe403,type NeolithicWeapon403,type ClubStuff403} from './neolithic-weapons-403.ts';
import {BREACH_AXE_MATERIALS_402,breachAxeWorkTicks402,type BreachAxe402,type BreachAxeMaterial402} from './breach-axe-402.ts';
import {isSchema272OrLater} from './schema-compatibility-257.ts';
/** Pure Core smithing catalogue. No item/runtime imports: items and recipes
 * consume this authority without forming a production initialization cycle. */
import {SPEAR_MATERIALS_272,spearItem272,spearUnits272,spearWorkTicks272,type SpearItem272} from './spear-content-272.ts';
import {LONGSWORD_MATERIALS_270,longswordItem270,longswordUnits270,longswordWorkTicks270,type LongswordItem270} from './longsword-content-270.ts';
import {MACE_MATERIALS_269,maceItem269,maceUnits269,maceWorkTicks269,type MaceItem269} from './mace-content-269.ts';
import {METAL_CRAFTS_SCHEMA_554} from './stuff-volume-554.ts';
import type {MetalKnifeItem502} from './metal-knife-content-502.ts';
import {SHORT_BOW_SKILL_316,SHORT_BOW_UNITS_316,SHORT_BOW_WORK_TICKS_316} from './short-bow-316.ts';
import {isBowRecipe326,bowProduct326,bowRecipeFacts326,type Bow326,type BowRecipe326} from './bows-326.ts';
export const SMITHING_MATERIALS_267=['wood','steel','plasteel','uranium','silver','gold'] as const;
type ClassicStuff=typeof SMITHING_MATERIALS_267[number];
export type SmithingMaterial267=ClubStuff403;
export type SmithingMetal267=Exclude<ClassicStuff,'wood'>;
export type SmithingRecipe267=NeolithicWeaponRecipe403|'make-war-mask'|'make-plate-armor'|'make-simple-helmet'|'make-plasteel-knife'|'make-mace'|'make-breach-axe'|'make-longsword'|'make-spear'|'make-short-bow'|BowRecipe326;
export type SmithingProduct267=`${ClassicStuff}-plate-armor`|`${SmithingMetal267}-simple-helmet`;
export type SmithingOutput267=NeolithicWeapon403|SmithingProduct267|'wood-war-mask'|MetalKnifeItem502|MaceItem269|BreachAxe402|LongswordItem270|SpearItem272|'short-bow'|Bow326;
export type SmithingWorkpiece267='unfinished-neolithic-weapon'|'unfinished-war-mask'|'unfinished-plate-armor'|'unfinished-simple-helmet'|'unfinished-knife'|'unfinished-mace'|'unfinished-breach-axe'|'unfinished-longsword'|'unfinished-spear'|'unfinished-bow';
const metals=SMITHING_MATERIALS_267.filter((m):m is SmithingMetal267=>m!=='wood');
export const SMITHING_PRODUCTS_267:readonly SmithingProduct267[]=Object.freeze([
 ...SMITHING_MATERIALS_267.map(m=>`${m}-plate-armor` as const),...metals.map(m=>`${m}-simple-helmet` as const),
]);
export const isSmithingRecipe267=(v:unknown):v is SmithingRecipe267=>isNeolithicWeaponRecipe403(v)||v==='make-war-mask'||v==='make-plate-armor'||v==='make-simple-helmet'||v==='make-plasteel-knife'||v==='make-mace'||v==='make-breach-axe'||v==='make-longsword'||v==='make-spear'||v==='make-short-bow'||isBowRecipe326(v);
export const isSmithingWeaponRecipe267=(v:unknown):v is NeolithicWeaponRecipe403|'make-plasteel-knife'|'make-mace'|'make-breach-axe'|'make-longsword'|'make-spear'|'make-short-bow'|BowRecipe326=>isNeolithicWeaponRecipe403(v)||v==='make-plasteel-knife'||v==='make-mace'||v==='make-breach-axe'||v==='make-longsword'||v==='make-spear'||v==='make-short-bow'||isBowRecipe326(v);
export const smithingSkillRequired267=(recipe:SmithingRecipe267):number=>isBowRecipe326(recipe)?bowRecipeFacts326(recipe).skill:recipe==='make-short-bow'?SHORT_BOW_SKILL_316:recipe==='make-spear'?4:recipe==='make-longsword'?5:recipe==='make-mace'||recipe==='make-breach-axe'||recipe==='make-gladius'||recipe==='make-ikwa'?3:recipe==='make-plate-armor'?7:0;
/** The knife's existing product predates V268; only its manufacture is new. */
export const smithingRecipeAvailable267=(recipe:SmithingRecipe267,version:number):boolean=>recipe==='make-war-mask'||isNeolithicWeaponRecipe403(recipe)?version>=403:recipe==='make-breach-axe'?version>=402:isBowRecipe326(recipe)?version>=326:recipe==='make-short-bow'?version>=316:recipe==='make-spear'?isSchema272OrLater(version):recipe==='make-longsword'?(version===270||version===271||isSchema272OrLater(version)):recipe==='make-mace'?version===269||(version===270||version===271||isSchema272OrLater(version)):recipe==='make-plasteel-knife'?version===268||version===269||(version===270||version===271||isSchema272OrLater(version)):version===267||version===268||version===269||(version===270||version===271||isSchema272OrLater(version));
/** Schema 554: Core MeleeWeapon_Knife takes any Metallic stuff; before, only
 * the represented plasteel route existed and older records keep it. */
export const smithingMaterialAt554=(recipe:unknown,material:unknown,version:number):boolean=>recipe!=='make-plasteel-knife'||version>=METAL_CRAFTS_SCHEMA_554||material==='plasteel';
export const isSmithingMaterial267=(v:unknown):v is SmithingMaterial267=>typeof v==='string'&&(CLUB_STUFF_403 as readonly string[]).includes(v);
export const isSmithingProduct267=(v:unknown):v is SmithingProduct267=>typeof v==='string'&&(SMITHING_PRODUCTS_267 as readonly string[]).includes(v);
export const isSmithingWorkpiece267=(v:unknown):v is SmithingWorkpiece267=>v==='unfinished-neolithic-weapon'||v==='unfinished-war-mask'||v==='unfinished-bow'||v==='unfinished-plate-armor'||v==='unfinished-simple-helmet'||v==='unfinished-knife'||v==='unfinished-mace'||v==='unfinished-breach-axe'||v==='unfinished-longsword'||v==='unfinished-spear';
export const smithingMaterials267=(recipe:SmithingRecipe267):readonly SmithingMaterial267[]=>isNeolithicWeaponRecipe403(recipe)?neolithicWeaponMaterials403(recipe):recipe==='make-war-mask'?['wood']:recipe==='make-breach-axe'?BREACH_AXE_MATERIALS_402:recipe==='make-short-bow'||isBowRecipe326(recipe)?['wood']:recipe==='make-spear'?SPEAR_MATERIALS_272:recipe==='make-longsword'?LONGSWORD_MATERIALS_270:recipe==='make-mace'?MACE_MATERIALS_269:recipe==='make-plate-armor'?SMITHING_MATERIALS_267:metals;
export const smithingMaterialAllowed267=(recipe:SmithingRecipe267,material:unknown):material is SmithingMaterial267=>isSmithingMaterial267(material)&&(isNeolithicWeaponRecipe403(recipe)?neolithicWeaponMaterials403(recipe).includes(material):!SMITHING_MATERIALS_267.some(m=>m===material)?false:recipe==='make-war-mask'||recipe==='make-short-bow'||isBowRecipe326(recipe)?material==='wood':recipe==='make-spear'||recipe==='make-longsword'||recipe==='make-mace'||recipe==='make-plate-armor'||material!=='wood');
export const smithingInitialMaterial267=(material:SmithingMaterial267,recipe?:SmithingRecipe267):boolean=>recipe==='make-club'?material!=='gold'&&material!=='silver':recipe==='make-war-mask'||recipe==='make-short-bow'||isBowRecipe326(recipe)?material==='wood':recipe==='make-spear'||recipe==='make-mace'||recipe==='make-breach-axe'||recipe==='make-longsword'||recipe==='make-gladius'||recipe==='make-ikwa'||recipe==='make-plasteel-knife'?material==='steel'||material==='plasteel'||material==='uranium':material==='wood'||material==='steel';
export const smithingWorkpiece267=(recipe:SmithingRecipe267):SmithingWorkpiece267=>isNeolithicWeaponRecipe403(recipe)?'unfinished-neolithic-weapon':recipe==='make-war-mask'?'unfinished-war-mask':recipe==='make-short-bow'||isBowRecipe326(recipe)?'unfinished-bow':recipe==='make-spear'?'unfinished-spear':recipe==='make-longsword'?'unfinished-longsword':recipe==='make-mace'?'unfinished-mace':recipe==='make-breach-axe'?'unfinished-breach-axe':recipe==='make-plasteel-knife'?'unfinished-knife':recipe==='make-plate-armor'?'unfinished-plate-armor':'unfinished-simple-helmet';
export const smithingUnits267=(recipe:SmithingRecipe267,material:SmithingMaterial267):number=>isNeolithicWeaponRecipe403(recipe)?neolithicWeaponUnits403(recipe,material):recipe==='make-war-mask'?25:isBowRecipe326(recipe)?bowRecipeFacts326(recipe).units:recipe==='make-short-bow'?SHORT_BOW_UNITS_316:recipe==='make-spear'?spearUnits272(material as ClassicStuff):recipe==='make-longsword'?longswordUnits270(material as ClassicStuff):recipe==='make-mace'||recipe==='make-breach-axe'?maceUnits269(material as ClassicStuff):(recipe==='make-plasteel-knife'?30:recipe==='make-plate-armor'?170:40)*(material==='silver'||material==='gold'?10:1);
export const smithingStackLimit267=(material:SmithingMaterial267):number=>material==='silver'||material==='gold'?500:75;
/** All these material-adjusted Core work totals already round to five. */
export const smithingWorkTicks267=(recipe:SmithingRecipe267,material:SmithingMaterial267):number=>isNeolithicWeaponRecipe403(recipe)?neolithicWeaponWork403(recipe,material):recipe==='make-war-mask'?210:isBowRecipe326(recipe)?bowRecipeFacts326(recipe).workTicks:recipe==='make-short-bow'?SHORT_BOW_WORK_TICKS_316:recipe==='make-spear'?spearWorkTicks272(material as ClassicStuff):recipe==='make-longsword'?longswordWorkTicks270(material as ClassicStuff):recipe==='make-mace'?maceWorkTicks269(material as ClassicStuff):recipe==='make-breach-axe'?breachAxeWorkTicks402(material as BreachAxeMaterial402):(recipe==='make-plasteel-knife'?180:recipe==='make-plate-armor'?3800:320)*({wood:.7,steel:1,plasteel:2.2,uranium:1.9,silver:1,gold:.9}[material as ClassicStuff]);
export const smithingWorkTotal267=(recipe:SmithingRecipe267,material:SmithingMaterial267):number=>Math.round(smithingWorkTicks267(recipe,material)*10000);
export function smithingProduct267(recipe:SmithingRecipe267,material:SmithingMaterial267):SmithingOutput267 {
 if(!smithingMaterialAllowed267(recipe,material))throw Error('Invalid smithing material');
 if(isNeolithicWeaponRecipe403(recipe))return `${material}-${neolithicWeaponFamily403(recipe)}` as NeolithicWeapon403;
 if(recipe==='make-war-mask')return 'wood-war-mask';
 if(recipe==='make-spear')return spearItem272(material as ClassicStuff);
 if(recipe==='make-longsword')return longswordItem270(material as ClassicStuff);
 if(recipe==='make-mace')return maceItem269(material as ClassicStuff);
 if(recipe==='make-breach-axe')return `${material as BreachAxeMaterial402}-breach-axe`;
 if(recipe==='make-plasteel-knife')return `${material as SmithingMetal267}-knife`;
 if(recipe==='make-short-bow')return 'short-bow';
 if(isBowRecipe326(recipe))return bowProduct326(recipe);
 return `${material}-${recipe==='make-plate-armor'?'plate-armor':'simple-helmet'}` as SmithingProduct267;
}
export function smithingMaterialFromIngredients267(recipe:SmithingRecipe267,parts:readonly {item:string;quantity:number}[]):SmithingMaterial267|undefined {
 const material=parts[0]?.item;if(!smithingMaterialAllowed267(recipe,material)||!parts.length)return;
 return parts.every(p=>p.item===material&&Number.isSafeInteger(p.quantity)&&p.quantity>0)&&parts.reduce((n,p)=>n+p.quantity,0)===smithingUnits267(recipe,material)?material:undefined;
}
