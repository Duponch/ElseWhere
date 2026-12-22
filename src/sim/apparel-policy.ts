import {isOrbitalTargeter421,isUtilityApparel416} from './utility-apparel-content-416.ts';
import {maxShieldEnergy396} from './shield-belt-content-396.ts';
import {apparelMaximum525,validApparelMaximum525} from './apparel-durability-525.ts';
import { apparelCompatible } from './armor.ts';
import {GARMENT_ITEMS312,isGarmentItem312,HAT_ITEMS353,isHatItem353,HOOD_ITEMS_399,isHood399,TRIBAL_HEADDRESS_ITEMS_400,isTribalHeaddress400,isNewGarment402} from './apparel-definitions.ts';
import {CORE_STARTING_APPAREL_256,isCoreStartingApparel256} from './starting-gear-256.ts';
import { APPAREL, isApparelFamily, APPAREL_MATERIALS, APPAREL_MATERIAL_DEFINITIONS, type ApparelFamily, type ApparelItem, type ApparelMaterial, type ApparelState } from './apparel-rules.ts';
import { WEAPON_QUALITIES, type WeaponQuality } from './equipment-rules.ts';
import {ARMOR_STUFFS267,ARMOR_STUFF_DEFINITIONS267,SMITHING_APPAREL_ITEMS267,isSmithingApparel267,type ArmorStuff267} from './smithing-apparel-267.ts';
import {FABRIC_TEXTILES308,TEXTILE_APPAREL_ITEMS308,TEXTILE_MATERIALS308,isTextileApparelItem308,isTextileMaterial308} from './textile-apparel-308.ts';
import {DEVILSTRAND_APPAREL_ITEMS_358,isDevilstrandApparel358} from './devilstrand-358.ts';
import {SPECIAL_APPAREL_ITEMS_383,SPECIAL_TEXTILE_MATERIALS_383,isHumanLeather422,isPatchleather403,isSpecialApparel383,isSpecialTextileMaterial383} from './special-textiles-383.ts';
import {isFarmAnimalItem454} from './farm-animals-454.ts';
import {isNewMetalFlakHelmet503,METAL_FLAK_HELMET_SCHEMA_503} from './metal-flak-helmet-503.ts';

export type ApparelPolicyMaterial=ApparelMaterial|ArmorStuff267;
export const APPAREL_POLICY_MATERIALS267:readonly ApparelPolicyMaterial[]=Object.freeze([...APPAREL_MATERIALS,...ARMOR_STUFFS267]);
export const apparelPolicyMaterialLabel267=(material:ApparelPolicyMaterial):string=>Object.hasOwn(ARMOR_STUFF_DEFINITIONS267,material)?ARMOR_STUFF_DEFINITIONS267[material as ArmorStuff267].label:APPAREL_MATERIAL_DEFINITIONS[material as ApparelMaterial].label;

export type ApparelTemperatureNeed='neutral'|'cold'|'heat';
export interface ApparelPolicy {
  readonly id:number;
  readonly label:string;
  readonly allowedItems:readonly ApparelItem[];
  readonly allowedMaterials:readonly ApparelPolicyMaterial[];
  readonly minQuality:WeaponQuality;
  readonly maxQuality:WeaponQuality;
  readonly minHitPointsPercent:number;
  readonly maxHitPointsPercent:number;
  /** Schema 374: Core SpecialThingFilterDef AllowDeadmansApparel ("allow
   * tainted apparel", allowedByDefault): absent when allowed, false when the
   * policy refuses apparel worn by someone who died in it. */
  readonly taintedAllowed374?:false;
}
/** Small integration boundary: callers project world piles into these values. */
export interface ApparelPolicyGarment {
  readonly id:number;
  readonly item:ApparelItem;
  readonly apparel:ApparelState;
}
export interface ApparelPolicyCandidate extends ApparelPolicyGarment {
  readonly stored:boolean;
  readonly reachable:boolean;
  readonly reserved:boolean;
  readonly burning?:boolean;
}
export type ApparelReplacementChoice=
  |Readonly<{action:'remove';wornId:number;reason:'policy'}>
  |Readonly<{action:'wear';candidateId:number;replaceIds:readonly number[];gain:number}>;

const qualities=WEAPON_QUALITIES as readonly WeaponQuality[];
export const DEFAULT_APPAREL_POLICY:ApparelPolicy=Object.freeze({
  id:1,label:'Tout vêtement',allowedItems:Object.freeze((Object.keys(APPAREL) as ApparelItem[]).filter(item=>!isCoreStartingApparel256(item)&&!isSmithingApparel267(item))),allowedMaterials:APPAREL_MATERIALS,
  minQuality:'awful',maxQuality:'legendary',minHitPointsPercent:0,maxHitPointsPercent:1,
});
export const TEXTILE_APPAREL_POLICY:ApparelPolicy=Object.freeze({
  ...DEFAULT_APPAREL_POLICY,id:2,label:'Tenue entretenue',minHitPointsPercent:.51,
});
export interface ApparelPolicyRegistry {apparelPolicies:ApparelPolicy[];nextApparelPolicyId:number}
const clonePolicy=(policy:ApparelPolicy):ApparelPolicy=>({...policy,allowedItems:[...policy.allowedItems],allowedMaterials:[...policy.allowedMaterials]});
// The pre-V90 migration requests the old catalogue via includeWool=false.
// It must not acquire later V141 headgear before its own strict validation.
/** From schema 374 a new world's « Tenue entretenue » refuses clothes taken
 * from the dead, like Core's starting Worker, Soldier and Nudist outfits
 * (OutfitDatabase); « Tout vêtement », like Core's Anything, allows them. */
export const createDefaultApparelPolicyRegistry=(includeWool=true,includeHelmet=includeWool,includePredators=true,includeTuque=includeHelmet,includeCoreStartingGear=false,includeSmithing=false,includeTextiles308=true,includeGarments312=includeTextiles308,includeHats353=includeGarments312,includeDevilstrand358=includeHats353,maintainedRefusesTainted374=false,includeSpecialTextiles383=false,includeMarineArmor=false,includeClothMasks=false,includeShieldBelts=false,includeHoods=false,includeTribalHeaddresses=false,includeNewGarments402=false,includeCatalogue403=false,includeFoilHelmet408=false,includeUtilities416=false,includeFlakJacket420=false,includeOrbitalTargeters421=false,includeHumanLeather422=false,includeMetalFlakHelmets503=false):ApparelPolicyRegistry=>({apparelPolicies:[DEFAULT_APPAREL_POLICY,TEXTILE_APPAREL_POLICY].map(policy=>{
  const copy=clonePolicy(policy);
  return {...copy,...maintainedRefusesTainted374&&policy.id===TEXTILE_APPAREL_POLICY.id?{taintedAllowed374:false as const}:{},allowedItems:[...copy.allowedItems.filter(item=>(includeMetalFlakHelmets503||!isNewMetalFlakHelmet503(item))&&(includeOrbitalTargeters421||!isOrbitalTargeter421(item))&&(includeFlakJacket420||item!=='flak-jacket')&&(includeUtilities416||!isUtilityApparel416(item))&&(includeFoilHelmet408||item!=='psychic-foil-helmet')&&(includeNewGarments402||!isNewGarment402(item))&&(includeShieldBelts||item!=='shield-belt')&&(includeClothMasks||APPAREL[item].family!=='cloth-mask')&&(includeMarineArmor||item!=='marine-armor'&&item!=='marine-helmet')&&(includeTuque||APPAREL[item].family!=='tuque')&&(includePredators||APPAREL[item].material!=='foxfur')&&(includeWool||APPAREL[item].material!=='muffalo-wool')&&(includeHelmet||item!=='flak-helmet'&&item!=='recon-helmet'&&item!=='recon-armor')&&!isTextileApparelItem308(item)&&!isGarmentItem312(item)&&!isHatItem353(item)&&!isHood399(item)&&!isTribalHeaddress400(item)&&!isDevilstrandApparel358(item)&&!isSpecialApparel383(item)),...includeCoreStartingGear?CORE_STARTING_APPAREL_256:[],...includeSmithing?SMITHING_APPAREL_ITEMS267.filter(item=>includeCatalogue403||item!=='wood-war-mask'):[],...includeTextiles308?TEXTILE_APPAREL_ITEMS308:[],...includeGarments312?GARMENT_ITEMS312.filter(i=>!isDevilstrandApparel358(i)):[],...includeHoods?HOOD_ITEMS_399:[],...includeTribalHeaddresses?TRIBAL_HEADDRESS_ITEMS_400:[],...includeHats353?HAT_ITEMS353.filter(i=>!isDevilstrandApparel358(i)):[],...includeDevilstrand358?DEVILSTRAND_APPAREL_ITEMS_358:[],...includeSpecialTextiles383?SPECIAL_APPAREL_ITEMS_383.filter(i=>(includeCatalogue403||!isPatchleather403(i))&&(includeHumanLeather422||!isHumanLeather422(i))):[]],
    allowedMaterials:[...copy.allowedMaterials.filter(material=>(includeWool||material!=='muffalo-wool')&&(includePredators||material!=='foxfur')&&!isTextileMaterial308(material)&&material!=='devilstrand'&&!isSpecialTextileMaterial383(material)),...includeSmithing?ARMOR_STUFFS267:[],...includeTextiles308?TEXTILE_MATERIALS308:[],...includeDevilstrand358?['devilstrand' as const]:[],...includeSpecialTextiles383?SPECIAL_TEXTILE_MATERIALS_383.filter(m=>(includeCatalogue403||m!=='patchleather')&&(includeHumanLeather422||!isHumanLeather422(m))):[]]};
}),nextApparelPolicyId:3});

export function validApparelPolicy(policy:ApparelPolicy,version=Number.MAX_SAFE_INTEGER):boolean {
  return !!policy&&Number.isSafeInteger(policy.id)&&policy.id>0&&typeof policy.label==='string'&&policy.label.length>0
    &&Array.isArray(policy.allowedItems)&&new Set(policy.allowedItems).size===policy.allowedItems.length&&policy.allowedItems.every(i=>Object.hasOwn(APPAREL,i)&&(version>=METAL_FLAK_HELMET_SCHEMA_503||!isNewMetalFlakHelmet503(i))&&(version>=422||!isHumanLeather422(i))&&(version>=421||!isOrbitalTargeter421(i))&&(version>=420||i!=='flak-jacket')&&(version>=416||!isUtilityApparel416(i))&&(version>=408||i!=='psychic-foil-helmet')&&(version>=403||i!=='wood-war-mask'&&!isPatchleather403(i))&&(version>=402||!isNewGarment402(i))&&(version>=399||!isHood399(i))&&(version>=400||!isTribalHeaddress400(i))&&(version>=396||i!=='shield-belt')&&(version>=394||!(i as ApparelItem).endsWith('-cloth-mask'))&&(version>=393||i!=='marine-armor'&&i!=='marine-helmet')&&(version>=267||!isSmithingApparel267(i))&&(version>=308||!isTextileApparelItem308(i))&&(version>=312||!isGarmentItem312(i))&&(version>=353||!isHatItem353(i))&&(version>=358||!isDevilstrandApparel358(i))&&(version>=383||!isSpecialApparel383(i)))
    &&Array.isArray(policy.allowedMaterials)&&new Set(policy.allowedMaterials).size===policy.allowedMaterials.length&&policy.allowedMaterials.every(m=>APPAREL_POLICY_MATERIALS267.includes(m)&&(version>=422||!isHumanLeather422(m))&&(version>=403||m!=='patchleather')&&(version>=267||!(ARMOR_STUFFS267 as readonly string[]).includes(m))&&(version>=308||!isTextileMaterial308(m))&&(version>=358||m!=='devilstrand')&&(version>=383||!isSpecialTextileMaterial383(m)))
    &&qualities.includes(policy.minQuality)&&qualities.includes(policy.maxQuality)&&qualities.indexOf(policy.minQuality)<=qualities.indexOf(policy.maxQuality)
    &&Number.isFinite(policy.minHitPointsPercent)&&Number.isFinite(policy.maxHitPointsPercent)&&policy.minHitPointsPercent>=0&&policy.maxHitPointsPercent<=1&&policy.minHitPointsPercent<=policy.maxHitPointsPercent
    &&(!Object.hasOwn(policy,'taintedAllowed374')||version>=374&&policy.taintedAllowed374===false);
}
export function apparelPolicyAllows(policy:ApparelPolicy,garment:ApparelPolicyGarment):boolean {
  return validApparelPolicy(policy)&&policyAllows(policy,garment);
}
/** The same answer for a policy already checked: one check covers a whole choice. */
function policyAllows(policy:ApparelPolicy,garment:ApparelPolicyGarment):boolean {
  if(!garment||!Object.hasOwn(APPAREL,garment.item)||!validApparelMaximum525(garment.item,garment.apparel,Number.MAX_SAFE_INTEGER))return false;
  const definition=APPAREL[garment.item],quality=qualities.indexOf(garment.apparel.quality),percent=garment.apparel.hitPoints/apparelMaximum525(garment.item,garment.apparel);
  const material=definition.stuff??garment.apparel.material??definition.material;
  // Schema 374: SpecialThingFilterWorker_DeadmansApparel matches apparel WornByCorpse.
  if(policy.taintedAllowed374===false&&garment.apparel.corpseWear284===true)return false;
  return policy.allowedItems.includes(garment.item)&&(material===undefined||policy.allowedMaterials.includes(material))
    &&quality>=qualities.indexOf(policy.minQuality)&&quality<=qualities.indexOf(policy.maxQuality)&&percent>=policy.minHitPointsPercent&&percent<=policy.maxHitPointsPercent;
}

/** Piecewise durability utility keeps damaged garments useful while strongly
 * preferring sound replacements. Inputs outside [0,1] are clamped. */
export function apparelHitPointsUtility(percent:number):number {
  const p=Math.max(0,Math.min(1,percent)),points:[[number,number],[number,number]][]=[[[0,0],[.2,.1]],[[.2,.1],[.5,.6]],[[.5,.6],[.7,.85]],[[.7,.85],[1,1]]];
  const segment=points.find(([[x],[x2]])=>p>=x&&p<=x2)??points[points.length-1]!;
  const [[x,y],[x2,y2]]=segment;return y+(y2-y)*(p-x)/(x2-x);
}
const qualityUtility=(quality:WeaponQuality)=>[.55,.75,1,1.16,1.32,1.5,1.8][qualities.indexOf(quality)]!;
/** `tainted351`: schema 351, the wearer can get DeadMansApparel. Core
 * JobGiver_OptimizeApparel then scores worn-by-corpse apparel score − 0.5,
 * times 0.1 when still positive. */
export function apparelPolicyScore(garment:ApparelPolicyGarment,need:ApparelTemperatureNeed='neutral',tainted351=false):number {
  const d=APPAREL[garment.item],hp=apparelHitPointsUtility(garment.apparel.hitPoints/apparelMaximum525(garment.item,garment.apparel)),protection=d.ratings.sharp*.45+d.ratings.blunt*.25+d.ratings.heat*.1;
  const thermal=need==='cold'?d.coldInsulation*.02:need==='heat'?d.heatInsulation*.02:0;
  const score=(1+protection+thermal+(garment.item==='shield-belt'?.25*maxShieldEnergy396(garment.apparel.quality):0))*qualityUtility(garment.apparel.quality)*hp;
  if(!tainted351||garment.apparel.corpseWear284!==true)return score;
  const lowered=score-.5;return lowered>0?lowered*.1:lowered;
}

/** Chooses one deterministic action. Stable ids resolve equal scores; callers
 * reserve and execute the returned action transactionally in the world. */
export function chooseApparelReplacement(policy:ApparelPolicy,worn:readonly ApparelPolicyGarment[],candidates:readonly ApparelPolicyCandidate[],need:ApparelTemperatureNeed='neutral',minimumGain=.05,tainted351=false):ApparelReplacementChoice|null {
  if(!validApparelPolicy(policy)||!Number.isFinite(minimumGain)||minimumGain<0)throw new RangeError('Invalid apparel replacement request');
  const all=[...worn,...candidates],ids=new Set<number>();for(const g of all){
    const definition=APPAREL[g.item],material=g.apparel.material??definition?.material;
    if(!Number.isSafeInteger(g.id)||g.id<=0||ids.has(g.id)||!definition||!validApparelMaximum525(g.item,g.apparel,Number.MAX_SAFE_INTEGER)||!Number.isSafeInteger(g.apparel.hitPoints)||g.apparel.hitPoints<=0||g.apparel.hitPoints>apparelMaximum525(g.item,g.apparel)||!qualities.includes(g.apparel.quality)||material!==definition.material)throw new RangeError('Invalid apparel garment');
    ids.add(g.id);
  }
  const remove=[...worn].filter(g=>!g.apparel.forced&&!policyAllows(policy,g)).sort((a,b)=>a.id-b.id)[0];
  if(remove)return {action:'remove',wornId:remove.id,reason:'policy'};
  const choices:{candidateId:number;replaceIds:number[];gain:number;score:number}[]=[];
  for(const candidate of candidates){
    if(!candidate.stored||!candidate.reachable||candidate.reserved||candidate.burning||candidate.apparel.forbidden||!policyAllows(policy,candidate))continue;
    const conflicts=worn.filter(g=>!apparelCompatible(APPAREL[g.item].coverage,APPAREL[candidate.item].coverage));
    if(conflicts.some(g=>g.apparel.forced))continue;
    const score=apparelPolicyScore(candidate,need,tainted351),gain=score-conflicts.reduce((n,g)=>n+apparelPolicyScore(g,need,tainted351),0);
    if(gain>=minimumGain)choices.push({candidateId:candidate.id,replaceIds:conflicts.map(g=>g.id).sort((a,b)=>a-b),gain,score});
  }
  choices.sort((a,b)=>b.gain-a.gain||b.score-a.score||a.candidateId-b.candidateId);
  const choice=choices[0];return choice?{action:'wear',candidateId:choice.candidateId,replaceIds:choice.replaceIds,gain:choice.gain}:null;
}

/** Convenience constructor for adapters that already know family and material. */
export const policyAllowsFamily=(policy:ApparelPolicy,family:ApparelFamily,material:ApparelMaterial):boolean=>isApparelFamily(family)&&policy.allowedItems.some(i=>APPAREL[i].family===family&&APPAREL[i].material===material)&&policy.allowedMaterials.includes(material);

/** Migration 307 -> 308. A policy that allowed the plain leather (or muffalo
 * wool) variant of a garment also allows the new leathers (or wools) of that
 * garment, as Core filters do by stuff category; same for the material list.
 * Nothing else changes and no garment is given. */
export function extendApparelPolicies308(policies:unknown):void {
  if(!Array.isArray(policies))return;
  const wools=FABRIC_TEXTILES308;
  for(const policy of policies){
    if(!policy||typeof policy!=='object'||!Array.isArray(policy.allowedItems)||!Array.isArray(policy.allowedMaterials))continue;
    const items:string[]=policy.allowedItems,materials:string[]=policy.allowedMaterials,add=(list:string[],value:string)=>{if(!list.includes(value))list.push(value);};
    // Same order as a fresh policy: catalogue order of the new garments.
    const allowLeather=new Set(['tribalwear','shirt','pants','duster','parka'].filter(f=>items.includes(`plainleather-${f}`)));
    const allowWool=new Set(['tribalwear','shirt','pants','duster','parka','tuque'].filter(f=>items.includes(`muffalo-wool-${f}`)));
    for(const item of TEXTILE_APPAREL_ITEMS308){
      if(isFarmAnimalItem454(item))continue;
      const cut=item.lastIndexOf('-'),material=item.slice(0,cut),family=item.slice(cut+1);
      if((wools as readonly string[]).includes(material)?allowWool.has(family):allowLeather.has(family))add(items,item);
    }
    for(const m of TEXTILE_MATERIALS308)if(!isFarmAnimalItem454(m)&&((wools as readonly string[]).includes(m)?materials.includes('muffalo-wool'):materials.includes('plainleather')))add(materials,m);
  }
}
/** Migration 311 -> 312: a policy that allowed a material's button-down shirt
 * also allows its T-shirt, and one that allowed its duster also allows its
 * jacket, in the order of a fresh policy. No garment is given. */
export function extendApparelPolicies312(policies:unknown):void {
  if(!Array.isArray(policies))return;
  for(const policy of policies){
    if(!policy||typeof policy!=='object'||!Array.isArray(policy.allowedItems))continue;
    const items:string[]=policy.allowedItems;
    for(const item of GARMENT_ITEMS312){
      const cut=item.lastIndexOf('-'),material=item.slice(0,cut),family=item.slice(cut+1);
      if(items.includes(`${material}-${family==='tshirt'?'shirt':'duster'}`)&&!items.includes(item))items.push(item);
    }
  }
}
