import {apparelCoverage} from './armor.ts';
import {roundToInt} from './verse-rand.ts';

/** Additional Apparel_AdvancedHelmet pairs; Core 1.6.4871, no DLC.
 * Source: Apparel_Headgear.xml / ArmorMachineableBase, Items_Resource_Stuff.xml,
 * ThingStuffPair, StatWorker_MarketValue and MaxHitPoints' stat rounding.
 * This module grants nothing and does not widen any persistent catalogue. */
export const METAL_FLAK_HELMET_SCHEMA_503=503;
export const NEW_METAL_FLAK_HELMET_ITEMS_503=['silver-flak-helmet','gold-flak-helmet','uranium-flak-helmet'] as const;
export type NewMetalFlakHelmetItem503=typeof NEW_METAL_FLAK_HELMET_ITEMS_503[number];
export type FlakHelmetMetal503='silver'|'gold'|'steel'|'plasteel'|'uranium';
export type MetalFlakHelmetItem503=NewMetalFlakHelmetItem503|'flak-helmet'|'plasteel-flak-helmet';
export const isNewMetalFlakHelmet503=(value:unknown):value is NewMetalFlakHelmetItem503=>typeof value==='string'&&(NEW_METAL_FLAK_HELMET_ITEMS_503 as readonly string[]).includes(value);
export const isMetalFlakHelmet503=(value:unknown):value is MetalFlakHelmetItem503=>value==='flak-helmet'||value==='plasteel-flak-helmet'||isNewMetalFlakHelmet503(value);
export const metalFlakHelmetMaterial503=(item:MetalFlakHelmetItem503):FlakHelmetMetal503=>item==='flak-helmet'?'steel':item.slice(0,-12) as FlakHelmetMetal503;
export const METAL_FLAK_HELMET_ITEMS_503:readonly MetalFlakHelmetItem503[]=['flak-helmet','plasteel-flak-helmet',...NEW_METAL_FLAK_HELMET_ITEMS_503];
const coreStuff:Readonly<Partial<Record<string,MetalFlakHelmetItem503>>>={Steel:'flak-helmet',Plasteel:'plasteel-flak-helmet',Silver:'silver-flak-helmet',Gold:'gold-flak-helmet',Uranium:'uranium-flak-helmet'};
export function metalFlakHelmetFromCoreStuff503(stuff:unknown):MetalFlakHelmetItem503|undefined {
 return typeof stuff==='string'&&Object.hasOwn(coreStuff,stuff)?coreStuff[stuff]:undefined;
}
const f=Math.fround;
const material={
 silver:{label:'argent',hp:.7,sharp:.72,blunt:.36,heat:.36,work:1,value:1,commonality:.05,volume:.1,color:0xc5cbcd},
 gold:{label:'or',hp:.6,sharp:.72,blunt:.36,heat:.36,work:.9,value:10,commonality:.02,volume:.1,color:0xd5b66f},
 steel:{label:'acier',hp:1,sharp:.9,blunt:.45,heat:.6,work:1,value:1.9,commonality:1,volume:1,color:0x697579},
 plasteel:{label:'plastacier',hp:2.8,sharp:1.14,blunt:.55,heat:.65,work:2.2,value:9,commonality:.05,volume:1,color:0xa0b2b5},
 uranium:{label:'uranium',hp:2.5,sharp:1.08,blunt:.54,heat:.65,work:1.9,value:6,commonality:.05,volume:1,color:0x718c75},
} as const;
/** The five Metallic stuffs precede faction, tag and budget filtering. Linq's
 * float Average accumulates in double, then casts once. Silver/gold helmets
 * are not IsDerpApparel: the wood/stone torso/legs condition is absent. */
const metalOrder=['silver','gold','steel','plasteel','uranium'] as const;
const average=f(metalOrder.reduce((sum,key)=>sum+f(material[key].commonality),0)/metalOrder.length);
export const FLAK_HELMET_PAIR_MULTIPLIER_503=f(f(1/metalOrder.length)/average);
const itemForMaterial=(stuff:FlakHelmetMetal503):MetalFlakHelmetItem503=>stuff==='steel'?'flak-helmet':`${stuff}-flak-helmet`;
export function metalFlakHelmetFacts503(item:MetalFlakHelmetItem503){
 const stuff=metalFlakHelmetMaterial503(item),s=material[stuff],rawHp=f(f(120)*f(s.hp)),workCore=f(f(8000)*f(s.work));
 const units=roundToInt(f(f(40)/f(s.volume)));
 const rawBaseValue=f(f(f(f(2*32)+f(10*9))+f(units*f(s.value)))+f(workCore*f(.0036)));
 return Object.freeze({
  item,stuff,label:`Casque pare-balles en ${s.label}`,color:s.color,
  hitPoints:rawHp>200?roundToInt(f(rawHp/5))*5:roundToInt(rawHp),
  ratings:Object.freeze({sharp:f(f(s.sharp)*f(.7)),blunt:f(f(s.blunt)*f(.7)),heat:f(f(s.heat)*f(.7))}),
  coverage:apparelCoverage(['headgear'],['upper-head']),equipTicks:9,moveOffset:0,
  coldInsulation:f(f(3)*f(.15)),heatInsulation:0,massGrams:1200,
  units,workCore,workTicks:workCore/10,rawBaseValue,
  price:rawBaseValue>200?roundToInt(f(rawBaseValue/5))*5:rawBaseValue,
  commonality:f(f(FLAK_HELMET_PAIR_MULTIPLIER_503*f(1))*f(s.commonality)),
 });
}
export const METAL_FLAK_HELMET_DEFINITIONS_503=Object.freeze(Object.fromEntries(NEW_METAL_FLAK_HELMET_ITEMS_503.map(item=>[item,metalFlakHelmetFacts503(item)]))) as Readonly<Record<NewMetalFlakHelmetItem503,ReturnType<typeof metalFlakHelmetFacts503>>>;
export const METAL_FLAK_HELMET_ITEM_DEFINITIONS_503=Object.freeze(Object.fromEntries(NEW_METAL_FLAK_HELMET_ITEMS_503.map(item=>{
 const facts=METAL_FLAK_HELMET_DEFINITIONS_503[item];
 return [item,Object.freeze({label:facts.label,kind:'apparel' as const,stackLimit:1 as const,nutrition:0 as const,maxIngest:0 as const,color:facts.color})];
}))) as Readonly<Record<NewMetalFlakHelmetItem503,Readonly<{label:string;kind:'apparel';stackLimit:1;nutrition:0;maxIngest:0;color:number}>>>;
/** Stable descending abstract price, before a PawnKind's money/tag gate. */
export const CORE_FLAK_HELMET_PAIRS_503=Object.freeze(metalOrder.map(stuff=>metalFlakHelmetFacts503(itemForMaterial(stuff))).sort((a,b)=>b.price-a.price));
export function metalFlakHelmetRecipe503(item:NewMetalFlakHelmetItem503){
 const facts=METAL_FLAK_HELMET_DEFINITIONS_503[item];
 return Object.freeze({
  coreDef:'Apparel_AdvancedHelmet' as const,coreRecipe:'Make_Apparel_AdvancedHelmet' as const,
  station:'machining-table' as const,research:'flak-armor' as const,crafting:5,displayPriority:205,
  coreWorkpiece:'UnfinishedMetallicTechArmor' as const,workCore:facts.workCore,workTicks:facts.workTicks,
  ingredients:Object.freeze([{item:facts.stuff,quantity:facts.units},{item:'component' as const,quantity:2},{item:'plasteel' as const,quantity:10}].map(row=>Object.freeze(row))),
  /** ArmorMachineableBase's fresh bill filter excludes these stuffs; a player
   * can explicitly admit them. Generation does not consult the bill filter. */
  stuffAllowedByDefaultBill:false,
 });
}
/** Use the already resident flak mesh/cargo geometry and its normal per-piece
 * tint path. No new mesh, buffer or shared renderer mutation belongs here. */
export const METAL_FLAK_HELMET_RENDER_ALIAS_503=Object.freeze(Object.fromEntries(NEW_METAL_FLAK_HELMET_ITEMS_503.map(item=>[item,'flak-helmet' as const]))) as Readonly<Record<NewMetalFlakHelmetItem503,'flak-helmet'>>;
