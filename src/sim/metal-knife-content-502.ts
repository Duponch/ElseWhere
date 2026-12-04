import {MACE_DEFINITIONS_269} from './mace-content-269.ts';

export const METAL_KNIFE_SCHEMA_502=502;
/** Metallic only. Jade is a historical scenario object, never a generation material. */
export const METAL_KNIFE_MATERIALS_502=['silver','gold','steel','plasteel','uranium'] as const;
export type MetalKnifeMaterial502=typeof METAL_KNIFE_MATERIALS_502[number];
export type MetalKnifeItem502=`${MetalKnifeMaterial502}-knife`;
export const NEW_METAL_KNIFE_ITEMS_502=['steel-knife','uranium-knife','silver-knife','gold-knife'] as const;
export type NewMetalKnifeItem502=typeof NEW_METAL_KNIFE_ITEMS_502[number];
const sharp={silver:.85,gold:.75,steel:1,plasteel:1.1,uranium:1.1} as const;
export const isNewMetalKnife502=(value:unknown):value is NewMetalKnifeItem502=>typeof value==='string'&&(NEW_METAL_KNIFE_ITEMS_502 as readonly string[]).includes(value);
export const isMetalKnife502=(value:unknown):value is MetalKnifeItem502=>value==='plasteel-knife'||isNewMetalKnife502(value);
export const metalKnifeMaterial502=(item:MetalKnifeItem502):MetalKnifeMaterial502=>item.slice(0,-6) as MetalKnifeMaterial502;
const coreStuff:Readonly<Record<string,MetalKnifeItem502>>={Steel:'steel-knife',Plasteel:'plasteel-knife',Uranium:'uranium-knife',Silver:'silver-knife',Gold:'gold-knife'};
export const metalKnifeFromCoreStuff502=(value:unknown):MetalKnifeItem502|undefined=>typeof value==='string'&&Object.hasOwn(coreStuff,value)?coreStuff[value]:undefined;
const knifeFacts502=Object.freeze(Object.fromEntries(METAL_KNIFE_MATERIALS_502.map(material=>{
 const common=MACE_DEFINITIONS_269[material];
 return [material,Object.freeze({...common,material,sharpMultiplier:sharp[material],units:material==='silver'||material==='gold'?300:30,workTicks:common.workTicks*.3})];
}))) as Readonly<Record<MetalKnifeMaterial502,Readonly<{label:string;color:number;hitPoints:number;material:MetalKnifeMaterial502;units:number;workTicks:number;price:number;bluntMultiplier:number;sharpMultiplier:number;cooldownMultiplier:number;flammability:number}>>>;
export const metalKnifeFacts502=(item:MetalKnifeItem502)=>knifeFacts502[metalKnifeMaterial502(item)];
/** Raw normal value, before the ordinary quality/condition/five-unit rounding. */
export const metalKnifeBaseValue502=(item:MetalKnifeItem502):number=>{
 const facts=metalKnifeFacts502(item);return facts.units*facts.price+facts.workTicks*10*.0036;
};
export const METAL_KNIFE_ITEM_DEFINITIONS_502=Object.freeze(Object.fromEntries(NEW_METAL_KNIFE_ITEMS_502.map(item=>{
 const facts=metalKnifeFacts502(item);
 return [item,Object.freeze({label:`Couteau en ${facts.label}`,kind:'weapon' as const,stackLimit:1 as const,nutrition:0 as const,maxIngest:0 as const,color:facts.color})];
}))) as Readonly<Record<NewMetalKnifeItem502,Readonly<{label:string;kind:'weapon';stackLimit:1;nutrition:0;maxIngest:0;color:number}>>>;
