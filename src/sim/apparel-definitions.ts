import {UTILITY_ITEMS_416,UTILITY_APPAREL_416,type UtilityApparel416} from './utility-apparel-content-416.ts';
/** Pure item/coverage/stat definitions. Keep catalogue initialization independent of medical, work and production runtime cycles. */
import {apparelCoverage,type ApparelCoverage,type ArmorRatings} from './armor.ts';
import {SMITHING_APPAREL_DEFINITIONS267,type SmithingApparel267,type ArmorStuff267} from './smithing-apparel-267.ts';
import {METAL_FLAK_HELMET_DEFINITIONS_503,type NewMetalFlakHelmetItem503} from './metal-flak-helmet-503.ts';
import {FABRIC_TEXTILES308,TEXTILE_MATERIALS308,TEXTILE_MATERIAL_FACTS308,TEXTILE_APPAREL_ITEMS308,type TextileApparelItem308,type TextileMaterial308} from './textile-apparel-308.ts';
import {DEVILSTRAND_FABRIC_358} from './devilstrand-358.ts';
import {SPACER_FABRICS_383,SPECIAL_TEXTILE_MATERIALS_383,SPECIAL_TEXTILE_FACTS_383,SPECIAL_APPAREL_ITEMS_383,isSpecialTextileMaterial383,type SpecialApparelItem383,type SpecialTextileMaterial383} from './special-textiles-383.ts';
/** The seven historical materials, then (schema 308) every other Core leather and wool, then (schema 358) devilstrand. */
export const LEGACY_APPAREL_MATERIALS308 = ['cloth', 'light-leather', 'plainleather', 'bluefur', 'camelhide', 'muffalo-wool', 'foxfur'] as const;
const APPAREL_MATERIALS358 = [...LEGACY_APPAREL_MATERIALS308, ...TEXTILE_MATERIALS308, 'devilstrand'] as const;
export const APPAREL_MATERIALS = [...APPAREL_MATERIALS358,...SPECIAL_TEXTILE_MATERIALS_383] as const;
export type ApparelMaterial = typeof APPAREL_MATERIALS[number];
/** Historical families admit every existing material. Tuques are a limited family. */
/** Schema 312: Core Apparel_BasicShirt (T-shirt) and Apparel_Jacket. */
export const GARMENT_FAMILIES312 = ['tshirt', 'jacket'] as const;
export type GarmentFamily312 = typeof GARMENT_FAMILIES312[number];
export const APPAREL_FAMILIES = ['tribalwear', 'shirt', 'pants', 'duster', 'parka', ...GARMENT_FAMILIES312] as const;
/** Schema 353: Core Apparel_CowboyHat and Apparel_BowlerHat, Fabric or Leathery. */
export const HAT_FAMILIES353 = ['cowboy-hat', 'bowler-hat','hood'] as const;
export type HatFamily353 = typeof HAT_FAMILIES353[number];
export type ApparelFamily = typeof APPAREL_FAMILIES[number] | 'tuque' | HatFamily353 | 'cloth-mask' | 'tribal-headdress' | 'war-veil' | 'robe';

export const CLOTH_MASK_MATERIALS = ['cloth','muffalo-wool',...FABRIC_TEXTILES308,'devilstrand',...SPACER_FABRICS_383] as const;
export type TribalHeaddressItem400 = `${typeof CLOTH_MASK_MATERIALS[number]}-tribal-headdress`;
export const TRIBAL_HEADDRESS_ITEMS_400 = Object.freeze(CLOTH_MASK_MATERIALS.map(material=>`${material}-tribal-headdress` as const));
export const isTribalHeaddress400 = (item:unknown):item is TribalHeaddressItem400=>typeof item==='string'&&item.endsWith('-tribal-headdress')&&Object.hasOwn(APPAREL,item);
export type WarVeil402=`${typeof CLOTH_MASK_MATERIALS[number]}-war-veil`;
export type Robe402=`${ApparelMaterial}-robe`;
export const isWarVeil402=(v:unknown):v is WarVeil402=>typeof v==='string'&&v.endsWith('-war-veil')&&Object.hasOwn(APPAREL,v);
export const isNewGarment402=(v:unknown):boolean=>typeof v==='string'&&(v.endsWith('-robe')||v.endsWith('-war-veil'))&&Object.hasOwn(APPAREL,v);
export type ClothMaskItem = `${typeof CLOTH_MASK_MATERIALS[number]}-cloth-mask`;
export const CLOTH_MASK_ITEMS = Object.freeze(CLOTH_MASK_MATERIALS.map(material=>`${material}-cloth-mask` as const));

export interface ApparelMaterialDefinition {
  readonly label: string;
  readonly color: number;
  readonly armor: ArmorRatings;
  readonly coldInsulation: number;
  readonly heatInsulation: number;
}
export const APPAREL_MATERIAL_DEFINITIONS: Readonly<Record<ApparelMaterial, ApparelMaterialDefinition>> = Object.freeze({
  cloth: Object.freeze({label:'tissu',color:0xd8c8a2,armor:Object.freeze({sharp:.36,blunt:0,heat:.18}),coldInsulation:18,heatInsulation:18}),
  'light-leather': Object.freeze({label:'cuir léger',color:0xad8a61,armor:Object.freeze({sharp:.54,blunt:.14,heat:1.5}),coldInsulation:12,heatInsulation:12}),
  plainleather:Object.freeze({label:'cuir ordinaire',color:0xa88b63,armor:Object.freeze({sharp:.81,blunt:.24,heat:1.5}),coldInsulation:16,heatInsulation:16}),
  bluefur:Object.freeze({label:'fourrure bleue',color:0x839ac5,armor:Object.freeze({sharp:.81,blunt:.24,heat:1.5}),coldInsulation:20,heatInsulation:16}),
  camelhide:Object.freeze({label:'cuir de chameau',color:0xc3a375,armor:Object.freeze({sharp:.81,blunt:.24,heat:1.5}),coldInsulation:16,heatInsulation:24}),
  'muffalo-wool':Object.freeze({label:'laine de mufalo',color:0xb3c0ba,armor:Object.freeze({sharp:.36,blunt:0,heat:1.1}),coldInsulation:28,heatInsulation:12}),
  foxfur:Object.freeze({label:'fourrure de renard',color:0xb26422,armor:Object.freeze({sharp:.81,blunt:.21,heat:1.5}),coldInsulation:20,heatInsulation:16}),
  ...Object.fromEntries(TEXTILE_MATERIALS308.map(m=>{const f=TEXTILE_MATERIAL_FACTS308[m];return [m,Object.freeze({label:f.label,color:f.color,armor:f.armor,coldInsulation:f.coldInsulation,heatInsulation:f.heatInsulation})];})) as Record<TextileMaterial308,ApparelMaterialDefinition>,
  // Schema 358: Core DevilstrandCloth stuff powers and colour.
  devilstrand:Object.freeze({label:'soie du diable',color:DEVILSTRAND_FABRIC_358.color,armor:DEVILSTRAND_FABRIC_358.armor,coldInsulation:DEVILSTRAND_FABRIC_358.coldInsulation,heatInsulation:DEVILSTRAND_FABRIC_358.heatInsulation}),
  synthread:SPECIAL_TEXTILE_FACTS_383.synthread,hyperweave:SPECIAL_TEXTILE_FACTS_383.hyperweave,thrumbofur:SPECIAL_TEXTILE_FACTS_383.thrumbofur,patchleather:SPECIAL_TEXTILE_FACTS_383.patchleather,
  humanleather:SPECIAL_TEXTILE_FACTS_383.humanleather,
});

interface ApparelFamilyDefinition {
  readonly label: string;
  readonly hitPoints: number;
  readonly equipTicks: number;
  readonly coverage: ApparelCoverage;
  readonly armorFactor: number;
  readonly coldFactor: number;
  readonly heatFactor: number;
}
export const APPAREL_FAMILY_DEFINITIONS: Readonly<Record<ApparelFamily, ApparelFamilyDefinition>> = Object.freeze({
  tribalwear: Object.freeze({label:'Tenue tribale',hitPoints:100,equipTicks:9,coverage:apparelCoverage(['skin'],['torso','legs']),armorFactor:.2,coldFactor:.55,heatFactor:.55}),
  shirt: Object.freeze({label:'Chemise',hitPoints:100,equipTicks:9,coverage:apparelCoverage(['skin'],['torso','neck','shoulders','arms']),armorFactor:.2,coldFactor:.26,heatFactor:.1}),
  pants: Object.freeze({label:'Pantalon',hitPoints:100,equipTicks:12,coverage:apparelCoverage(['skin'],['legs']),armorFactor:.2,coldFactor:.2,heatFactor:.08}),
  duster: Object.freeze({label:'Cache-poussière',hitPoints:200,equipTicks:18,coverage:apparelCoverage(['shell'],['torso','neck','shoulders','arms','legs']),armorFactor:.3,coldFactor:.6,heatFactor:.85}),
  // Core48 equip ticks are quantized to50 Core ticks by our 10-Core step.
  'cloth-mask':Object.freeze({label:'Masque',hitPoints:40,equipTicks:6,coverage:apparelCoverage(['headgear'],['mouth']),armorFactor:.2,coldFactor:.02,heatFactor:.02}),
  tuque:Object.freeze({label:'Tuque',hitPoints:80,equipTicks:5,coverage:apparelCoverage(['headgear'],['upper-head']),armorFactor:.2,coldFactor:.5,heatFactor:0}),
  parka: Object.freeze({label:'Parka',hitPoints:180,equipTicks:18,coverage:apparelCoverage(['shell'],['torso','neck','shoulders','arms']),armorFactor:.2,coldFactor:2,heatFactor:0}),
  // Core BasicShirt: OnSkin, Torso and Shoulders; Jacket: Shell, Torso, Neck,
  // Shoulders, Arms. EquipDelay 1.5 s = 90 Core ticks.
  tshirt: Object.freeze({label:'T-shirt',hitPoints:100,equipTicks:9,coverage:apparelCoverage(['skin'],['torso','shoulders']),armorFactor:.2,coldFactor:.22,heatFactor:.1}),
  jacket: Object.freeze({label:'Blouson',hitPoints:160,equipTicks:9,coverage:apparelCoverage(['shell'],['torso','neck','shoulders','arms']),armorFactor:.3,coldFactor:.8,heatFactor:.3}),
  // Schema 353, Core CowboyHat: 80 HP, UpperHead, Overhead, armor x0.2, cold
  // x0.10, heat x0.50; BowlerHat inherits it with heat x0.40. EquipDelay 0.8 s
  // (48 Core ticks) is quantized like the tuque's.
  'cowboy-hat':Object.freeze({label:'Chapeau de cowboy',hitPoints:80,equipTicks:5,coverage:apparelCoverage(['headgear'],['upper-head']),armorFactor:.2,coldFactor:.1,heatFactor:.5}),
  'bowler-hat':Object.freeze({label:'Chapeau melon',hitPoints:80,equipTicks:5,coverage:apparelCoverage(['headgear'],['upper-head']),armorFactor:.2,coldFactor:.1,heatFactor:.4}),
  'war-veil':Object.freeze({label:'Voile de guerre',hitPoints:80,equipTicks:9,coverage:apparelCoverage(['headgear'],['full-head']),armorFactor:.2,coldFactor:.05,heatFactor:.05}),
  robe:Object.freeze({label:'Robe',hitPoints:100,equipTicks:9,coverage:apparelCoverage(['shell'],['torso','shoulders','arms','legs']),armorFactor:.2,coldFactor:.8,heatFactor:.25}),
  'tribal-headdress':Object.freeze({label:'Coiffe tribale',hitPoints:100,equipTicks:9,coverage:apparelCoverage(['headgear'],['upper-head']),armorFactor:.2,coldFactor:.1,heatFactor:.15}),
  hood:Object.freeze({label:'Capuche',hitPoints:80,equipTicks:5,coverage:apparelCoverage(['headgear'],['upper-head']),armorFactor:.2,coldFactor:.1,heatFactor:.25}),
});

export interface ApparelDefinition {
  readonly label: string;
  readonly hitPoints: number;
  readonly equipTicks: number;
  readonly color: number;
  readonly coverage: ApparelCoverage;
  readonly ratings: ArmorRatings;
  readonly moveOffset: number;
  readonly family?: ApparelFamily;
  readonly material?: ApparelMaterial;
  /** Finite armor Stuff; never a material admitted by textile recipes. */
  readonly stuff?: ArmorStuff267;
  readonly coldInsulation: number;
  readonly heatInsulation: number;
}
const textileDefinition = (family: ApparelFamily, material: ApparelMaterial): ApparelDefinition => {
  const garment=APPAREL_FAMILY_DEFINITIONS[family],stuff=APPAREL_MATERIAL_DEFINITIONS[material];
  // Core MaxHitPoints has roundToFiveOver=200. Preserve the historical
  // existing material maxima; new stuff uses that native stat rule.
  const nativeHp=isSpecialTextileMaterial383(material)?Math.fround(Math.fround(garment.hitPoints)*Math.fround(SPECIAL_TEXTILE_FACTS_383[material].hitPointsFactor)):undefined;
  const hp=nativeHp===undefined?Math.round(garment.hitPoints*((TEXTILE_MATERIALS308 as readonly string[]).includes(material)?TEXTILE_MATERIAL_FACTS308[material as TextileMaterial308].hitPointsFactor:material==='devilstrand'?DEVILSTRAND_FABRIC_358.stuffFactors.maxHitPoints:['plainleather','bluefur','camelhide'].includes(material)?1.3:1)):nativeHp>200?Math.round(Math.fround(nativeHp/5))*5:Math.round(nativeHp);
  return Object.freeze({
    label:`${garment.label} en ${stuff.label}`,
    hitPoints:hp,equipTicks:garment.equipTicks,color:stuff.color,coverage:garment.coverage,
    ratings:Object.freeze({sharp:stuff.armor.sharp*garment.armorFactor,blunt:stuff.armor.blunt*garment.armorFactor,heat:stuff.armor.heat*garment.armorFactor}),
    moveOffset:0,family,material,coldInsulation:stuff.coldInsulation*garment.coldFactor,heatInsulation:stuff.heatInsulation*garment.heatFactor,
  });
};

/** Schema 358: the devilstrand tribal wear, shirt, pants, duster, parka and
 * tuque (Fabric, so the tuque too); its T-shirt, jacket and hats come below
 * with every other material's. */
export const DEVILSTRAND_BASE_APPAREL_358=['devilstrand-tribalwear','devilstrand-shirt','devilstrand-pants','devilstrand-duster','devilstrand-parka','devilstrand-tuque'] as const;
export type DevilstrandBaseApparel358=typeof DEVILSTRAND_BASE_APPAREL_358[number];
type DevilstrandItemDefinition358={readonly label:string;readonly kind:'apparel';readonly stackLimit:1;readonly nutrition:0;readonly maxIngest:0;readonly color:number};
/** Every material's T-shirt and jacket (schema 312), in catalogue order. */
export type GarmentItem312=`${typeof APPAREL_MATERIALS358[number]}-${GarmentFamily312}`;
export const GARMENT_ITEMS312:readonly GarmentItem312[]=Object.freeze(APPAREL_MATERIALS358.flatMap(m=>GARMENT_FAMILIES312.map(f=>`${m}-${f}` as GarmentItem312)));
export const isGarmentItem312=(value:unknown):value is GarmentItem312=>typeof value==='string'&&(GARMENT_ITEMS312 as readonly string[]).includes(value);
/** Every material's cowboy and bowler hat (schema 353), in catalogue order. */
export type HatItem353=`${typeof APPAREL_MATERIALS358[number]}-${HatFamily353}`;
export type HoodItem399=`${ApparelMaterial}-hood`;
export const HOOD_ITEMS_399=Object.freeze(APPAREL_MATERIALS.map(material=>`${material}-hood` as const));
export const isHood399=(item:unknown):item is HoodItem399=>typeof item==='string'&&item.endsWith('-hood')&&Object.hasOwn(APPAREL,item);
export const HAT_ITEMS353:readonly HatItem353[]=Object.freeze(APPAREL_MATERIALS358.flatMap(m=>HAT_FAMILIES353.filter(f=>f!=='hood').map(f=>`${m}-${f}` as HatItem353)));
const HAT_SET353=new Set<unknown>(HAT_ITEMS353);
export const isHatItem353=(value:unknown):value is HatItem353=>HAT_SET353.has(value);
/** Core SocialImpact offsets while worn: cowboy +0.10, bowler +0.15. */
export const HAT_SOCIAL_IMPACT353:Readonly<Record<HatFamily353,number>>=Object.freeze({'cowboy-hat':.1,'bowler-hat':.15,hood:.2});
export type ApparelItem=`${ApparelMaterial}-${Exclude<ApparelFamily,'tuque'|'cloth-mask'|'tribal-headdress'|'war-veil'>}`|'cloth-tuque'|'muffalo-wool-tuque'|TextileApparelItem308|DevilstrandBaseApparel358|SpecialApparelItem383|'flak-vest'|'flak-helmet'|'recon-helmet'|'shield-belt'|'marine-armor'|'marine-helmet'|'psychic-foil-helmet'|'recon-armor'|'flak-pants'|'flak-jacket'|'plasteel-flak-helmet'|NewMetalFlakHelmetItem503|SmithingApparel267|ClothMaskItem|TribalHeaddressItem400|WarVeil402|UtilityApparel416;
/** Existing cloth ids stay canonical so old saves and reservations retain identity. */
export const APPAREL:Readonly<Record<ApparelItem,ApparelDefinition>> = Object.freeze({
  ...SMITHING_APPAREL_DEFINITIONS267,
  ...METAL_FLAK_HELMET_DEFINITIONS_503,
  ...Object.fromEntries(APPAREL_MATERIALS.map(m=>[`${m}-robe`,textileDefinition('robe',m)])) as Record<Robe402,ApparelDefinition>,
  ...Object.fromEntries(CLOTH_MASK_MATERIALS.map(m=>[`${m}-war-veil`,textileDefinition('war-veil',m)])) as Record<WarVeil402,ApparelDefinition>,
  'foxfur-tribalwear': textileDefinition('tribalwear','foxfur'),
  'foxfur-shirt': textileDefinition('shirt','foxfur'),
  'foxfur-pants': textileDefinition('pants','foxfur'),
  'foxfur-duster': textileDefinition('duster','foxfur'),
  'foxfur-parka': textileDefinition('parka','foxfur'),
  'cloth-tribalwear': textileDefinition('tribalwear','cloth'),
  'plainleather-tribalwear': textileDefinition('tribalwear','plainleather'),
  'plainleather-shirt': textileDefinition('shirt','plainleather'),
  'plainleather-pants': textileDefinition('pants','plainleather'),
  'plainleather-duster': textileDefinition('duster','plainleather'),
  'plainleather-parka': textileDefinition('parka','plainleather'),
  'bluefur-tribalwear': textileDefinition('tribalwear','bluefur'),
  'bluefur-shirt': textileDefinition('shirt','bluefur'),
  'bluefur-pants': textileDefinition('pants','bluefur'),
  'bluefur-duster': textileDefinition('duster','bluefur'),
  'bluefur-parka': textileDefinition('parka','bluefur'),
  'camelhide-tribalwear': textileDefinition('tribalwear','camelhide'),
  'camelhide-shirt': textileDefinition('shirt','camelhide'),
  'camelhide-pants': textileDefinition('pants','camelhide'),
  'camelhide-duster': textileDefinition('duster','camelhide'),
  'camelhide-parka': textileDefinition('parka','camelhide'),
  'muffalo-wool-tribalwear': textileDefinition('tribalwear','muffalo-wool'),
  'muffalo-wool-shirt': textileDefinition('shirt','muffalo-wool'),
  'muffalo-wool-pants': textileDefinition('pants','muffalo-wool'),
  'muffalo-wool-duster': textileDefinition('duster','muffalo-wool'),
  'muffalo-wool-parka': textileDefinition('parka','muffalo-wool'),
  'cloth-shirt': textileDefinition('shirt','cloth'),
  'light-leather-tribalwear': textileDefinition('tribalwear','light-leather'),
  'light-leather-shirt': textileDefinition('shirt','light-leather'),
  'cloth-pants': textileDefinition('pants','cloth'),
  'light-leather-pants': textileDefinition('pants','light-leather'),
  'cloth-duster': textileDefinition('duster','cloth'),
  'light-leather-duster': textileDefinition('duster','light-leather'),
  'cloth-tuque':textileDefinition('tuque','cloth'),
  'muffalo-wool-tuque':textileDefinition('tuque','muffalo-wool'),
  'cloth-parka': textileDefinition('parka','cloth'),
  'light-leather-parka': textileDefinition('parka','light-leather'),
  'flak-vest': Object.freeze({label:'Gilet pare-balles',hitPoints:200,equipTicks:30,color:0x626d65,coverage:apparelCoverage(['middle'],['torso','neck']),ratings:Object.freeze({sharp:1,blunt:.36,heat:.27}),moveOffset:-.12,coldInsulation:1,heatInsulation:0}),
  'flak-jacket':Object.freeze({label:'Veste pare-éclats',family:'jacket',hitPoints:200,equipTicks:30,color:0x707070,coverage:apparelCoverage(['shell'],['torso','neck','shoulders','arms']),ratings:Object.freeze({sharp:.55,blunt:.08,heat:.10}),moveOffset:-.12,coldInsulation:14.4,heatInsulation:3}),
  'flak-pants':Object.freeze({label:'Pantalon pare-balles',hitPoints:200,equipTicks:30,color:0x707070,coverage:apparelCoverage(['skin','middle'],['legs']),ratings:Object.freeze({sharp:.55,blunt:.08,heat:.10}),moveOffset:-.12,coldInsulation:3.5,heatInsulation:1}),
  // 120 * Plasteel2.8, then MaxHitPoints round-to-five above200 =335.
  'plasteel-flak-helmet':Object.freeze({label:'Casque pare-balles en plastacier',hitPoints:335,equipTicks:9,color:0xa0b2b5,coverage:apparelCoverage(['headgear'],['upper-head']),ratings:Object.freeze({sharp:Math.fround(Math.fround(1.14)*Math.fround(.7)),blunt:Math.fround(Math.fround(.55)*Math.fround(.7)),heat:Math.fround(Math.fround(.65)*Math.fround(.7))}),moveOffset:0,coldInsulation:Math.fround(Math.fround(3)*Math.fround(.15)),heatInsulation:0}),
  // Core 1.6 Apparel_AdvancedHelmet, made from steel as the local fixed
  // metallic stuff: Steel armor .90/.45/.60 times the helmet's .70 factor.
  'flak-helmet': Object.freeze({label:'Casque pare-balles',hitPoints:120,equipTicks:9,color:0x697579,coverage:apparelCoverage(['headgear'],['upper-head']),ratings:Object.freeze({sharp:.63,blunt:.315,heat:.42}),moveOffset:0,coldInsulation:.45,heatInsulation:0}),
  // Core 1.6 Apparel_ArmorHelmetRecon: FullHead, Overhead, fixed ratings.
  ...Object.fromEntries(UTILITY_ITEMS_416.map(item=>{
    const def=UTILITY_APPAREL_416[item];
    return [item,Object.freeze({label:def.label,hitPoints:def.hp,equipTicks:def.equip,color:def.color,coverage:apparelCoverage(['belt'],['waist']),ratings:Object.freeze({sharp:0,blunt:0,heat:0}),moveOffset:0,coldInsulation:0,heatInsulation:0})];
  })) as Record<UtilityApparel416,ApparelDefinition>,
  'shield-belt':Object.freeze({label:'Ceinture bouclier',hitPoints:100,equipTicks:12,color:0x757b70,coverage:apparelCoverage(['belt'],['waist']),ratings:Object.freeze({sharp:0,blunt:0,heat:0}),moveOffset:0,coldInsulation:0,heatInsulation:0}),
  'marine-armor':Object.freeze({label:'Armure marine',hitPoints:340,equipTicks:84,color:0x7e8d79,coverage:apparelCoverage(['middle','shell'],['torso','neck','shoulders','arms','legs']),ratings:Object.freeze({sharp:1.06,blunt:.45,heat:.54}),moveOffset:-.25,coldInsulation:68,heatInsulation:10}),
  // Core Apparel_Headgear, Apparel_PsychicFoilHelmet (HatBase).
  'psychic-foil-helmet':Object.freeze({label:'Casque à feuille psychique',hitPoints:80,equipTicks:9,color:0x9ca5a8,coverage:apparelCoverage(['headgear'],['upper-head']),ratings:Object.freeze({sharp:.09,blunt:.09,heat:.27}),moveOffset:0,coldInsulation:2,heatInsulation:1}),
  'marine-helmet':Object.freeze({label:'Casque marine',hitPoints:150,equipTicks:24,color:0x7e8d79,coverage:apparelCoverage(['headgear'],['full-head']),ratings:Object.freeze({sharp:1.06,blunt:.45,heat:.54}),moveOffset:0,coldInsulation:4,heatInsulation:2}),
  'recon-armor':Object.freeze({label:'Combinaison de reconnaissance',hitPoints:280,equipTicks:66,color:0x879da4,coverage:apparelCoverage(['middle','shell'],['torso','neck','shoulders','arms','legs']),ratings:Object.freeze({sharp:.92,blunt:.4,heat:.46}),moveOffset:0,coldInsulation:64,heatInsulation:9}),
  'recon-helmet': Object.freeze({label:'Casque de reconnaissance',hitPoints:120,equipTicks:12,color:0x879da4,coverage:apparelCoverage(['headgear'],['full-head']),ratings:Object.freeze({sharp:.92,blunt:.4,heat:.46}),moveOffset:0,coldInsulation:4,heatInsulation:2}),
  ...Object.fromEntries(TEXTILE_APPAREL_ITEMS308.map(item=>{const i=item.lastIndexOf('-');return [item,textileDefinition(item.slice(i+1) as ApparelFamily,item.slice(0,i) as ApparelMaterial)];})) as Record<TextileApparelItem308,ApparelDefinition>,
  ...Object.fromEntries(GARMENT_ITEMS312.map(item=>{const i=item.lastIndexOf('-');return [item,textileDefinition(item.slice(i+1) as ApparelFamily,item.slice(0,i) as ApparelMaterial)];})) as Record<GarmentItem312,ApparelDefinition>,
  // The family is the two-word suffix: split on the material, not the last dash.
  ...Object.fromEntries(CLOTH_MASK_MATERIALS.map(material=>[`${material}-cloth-mask`,textileDefinition('cloth-mask',material)])) as Record<ClothMaskItem,ApparelDefinition>,
  ...Object.fromEntries(HAT_ITEMS353.map(item=>{const family=HAT_FAMILIES353.find(f=>item.endsWith(`-${f}`))!;return [item,textileDefinition(family,item.slice(0,-family.length-1) as ApparelMaterial)];})) as Record<HatItem353,ApparelDefinition>,
  ...Object.fromEntries(CLOTH_MASK_MATERIALS.map(material=>[`${material}-tribal-headdress`,textileDefinition('tribal-headdress',material)])) as Record<TribalHeaddressItem400,ApparelDefinition>,
  ...Object.fromEntries(APPAREL_MATERIALS.map(material=>[`${material}-hood`,textileDefinition('hood',material)])) as Record<HoodItem399,ApparelDefinition>,
  // Schema 358: the devilstrand garments of the families listed per material.
  ...Object.fromEntries(DEVILSTRAND_BASE_APPAREL_358.map(item=>[item,textileDefinition(item.slice(12) as ApparelFamily,'devilstrand')])) as Record<DevilstrandBaseApparel358,ApparelDefinition>,
  ...Object.fromEntries(SPECIAL_APPAREL_ITEMS_383.map(item=>{const i=item.indexOf('-');return [item,textileDefinition(item.slice(i+1) as ApparelFamily,item.slice(0,i) as SpecialTextileMaterial383)];})) as Record<SpecialApparelItem383,ApparelDefinition>,
});
type GarmentItemDefinition312={readonly label:string;readonly kind:'apparel';readonly stackLimit:1;readonly nutrition:0;readonly maxIngest:0;readonly color:number};
export const GARMENT_ITEM_DEFINITIONS312=Object.freeze(Object.fromEntries(GARMENT_ITEMS312.map(item=>[item,Object.freeze({label:APPAREL[item].label,kind:'apparel' as const,stackLimit:1 as const,nutrition:0 as const,maxIngest:0 as const,color:APPAREL[item].color})]))) as Readonly<Record<GarmentItem312,GarmentItemDefinition312>>;
type HatItemDefinition353={readonly label:string;readonly kind:'apparel';readonly stackLimit:1;readonly nutrition:0;readonly maxIngest:0;readonly color:number};
export const GARMENT_ITEMS_402=Object.fromEntries(Object.keys(APPAREL).filter(isNewGarment402).map(key=>{
  const item=key as Robe402|WarVeil402|UtilityApparel416;
  return [item,{label:APPAREL[item].label,kind:'apparel',stackLimit:1,nutrition:0,maxIngest:0,color:APPAREL[item].color}];
})) as Record<Robe402|WarVeil402,HatItemDefinition353>;
export const CLOTH_MASK_ITEM_DEFINITIONS=Object.freeze(Object.fromEntries(CLOTH_MASK_ITEMS.map(item=>[item,Object.freeze({label:APPAREL[item].label,kind:'apparel' as const,stackLimit:1 as const,nutrition:0 as const,maxIngest:0 as const,color:APPAREL[item].color})]))) as Readonly<Record<ClothMaskItem,HatItemDefinition353>>;
export const HAT_ITEM_DEFINITIONS353=Object.freeze(Object.fromEntries(HAT_ITEMS353.map(item=>[item,Object.freeze({label:APPAREL[item].label,kind:'apparel' as const,stackLimit:1 as const,nutrition:0 as const,maxIngest:0 as const,color:APPAREL[item].color})]))) as Readonly<Record<HatItem353,HatItemDefinition353>>;
export const TRIBAL_HEADDRESS_ITEM_DEFINITIONS_400=Object.freeze(Object.fromEntries(TRIBAL_HEADDRESS_ITEMS_400.map(item=>[item,Object.freeze({label:APPAREL[item].label,kind:'apparel',stackLimit:1,nutrition:0,maxIngest:0,color:APPAREL[item].color})]))) as Readonly<Record<TribalHeaddressItem400,HatItemDefinition353>>;
export const HOOD_ITEM_DEFINITIONS_399=Object.freeze(Object.fromEntries(HOOD_ITEMS_399.map(item=>[item,{label:APPAREL[item].label,kind:'apparel',stackLimit:1,nutrition:0,maxIngest:0,color:APPAREL[item].color}]))) as Readonly<Record<HoodItem399,HatItemDefinition353>>;
export const DEVILSTRAND_APPAREL_ITEM_DEFINITIONS358=Object.freeze(Object.fromEntries(DEVILSTRAND_BASE_APPAREL_358.map(item=>[item,Object.freeze({label:APPAREL[item].label,kind:'apparel' as const,stackLimit:1 as const,nutrition:0 as const,maxIngest:0 as const,color:APPAREL[item].color})]))) as Readonly<Record<DevilstrandBaseApparel358,DevilstrandItemDefinition358>>;
export const SPECIAL_APPAREL_ITEM_DEFINITIONS_383=Object.freeze(Object.fromEntries(SPECIAL_APPAREL_ITEMS_383.map(item=>[item,Object.freeze({label:APPAREL[item].label,kind:'apparel' as const,stackLimit:1 as const,nutrition:0 as const,maxIngest:0 as const,color:APPAREL[item].color})]))) as Readonly<Record<SpecialApparelItem383,GarmentItemDefinition312>>;
