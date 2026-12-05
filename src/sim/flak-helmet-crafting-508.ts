import {metalFlakHelmetFacts503,type FlakHelmetMetal503,type MetalFlakHelmetItem503} from './metal-flak-helmet-503.ts';

/** Core Apparel_AdvancedHelmet uses one Metallic stuff plus fixed components
 * and plasteel. The historical recipe keeps its original steel quotas. */
export const FLAK_HELMET_CRAFTING_SCHEMA_508=508;
export const FLAK_HELMET_STUFFS_508=['steel','plasteel','silver','gold','uranium'] as const;
export const FLAK_HELMET_NEW_FILTERS_508=['silver','gold','uranium'] as const;
export const isFlakHelmetStuff508=(item:unknown):item is FlakHelmetMetal503=>typeof item==='string'&&(FLAK_HELMET_STUFFS_508 as readonly string[]).includes(item);
export const flakHelmetProduct508=(material:FlakHelmetMetal503):MetalFlakHelmetItem503=>material==='steel'?'flak-helmet':`${material}-flak-helmet`;
const facts=Object.fromEntries(FLAK_HELMET_STUFFS_508.map(material=>[material,metalFlakHelmetFacts503(flakHelmetProduct508(material))])) as Record<FlakHelmetMetal503,ReturnType<typeof metalFlakHelmetFacts503>>;
const requirements=Object.fromEntries(FLAK_HELMET_STUFFS_508.map(material=>[material,material==='plasteel'?{plasteel:facts[material].units+10,component:2}:{[material]:facts[material].units,component:2,plasteel:10}])) as Record<FlakHelmetMetal503,Readonly<Partial<Record<FlakHelmetMetal503|'component',number>>>>;
export const flakHelmetRequirements508=(material:FlakHelmetMetal503)=>requirements[material];
/** Plasteel is both a possible stuff and a fixed ingredient. Its 50-unit
 * homogeneous recipe is distinguishable from every other recipe's 10 units. */
export function flakHelmetMaterial508(parts:readonly {item:string}[]):FlakHelmetMetal503|undefined {
 if(parts.some(part=>!part||typeof part!=='object'||typeof part.item!=='string'))return;
 const variable=[...new Set(parts.map(part=>part.item).filter(item=>isFlakHelmetStuff508(item)&&item!=='plasteel'))];
 if(variable.length>1)return;
 if(variable.length===1)return variable[0] as FlakHelmetMetal503;
 return parts.some(part=>part.item==='plasteel')?'plasteel':undefined;
}
export const flakHelmetUnits508=(material:FlakHelmetMetal503):number=>facts[material].units+12;
export const flakHelmetWork508=(material:FlakHelmetMetal503):number=>facts[material].workCore*1000;
export function flakHelmetIngredientUnits508(parts:readonly {item:string}[],version:number):number {
 const material=version>=FLAK_HELMET_CRAFTING_SCHEMA_508?flakHelmetMaterial508(parts):'steel';
 return material?flakHelmetUnits508(material):52;
}
export function validFlakHelmetParts508(parts:readonly {item:string;quantity:number}[],version:number):boolean {
 const material=version>=FLAK_HELMET_CRAFTING_SCHEMA_508?flakHelmetMaterial508(parts):'steel';
 if(!material)return false;
 const required=flakHelmetRequirements508(material),entries=Object.entries(required);
 return parts.length>0&&parts.every(part=>Object.hasOwn(required,part.item)&&Number.isSafeInteger(part.quantity)&&part.quantity>0)
  &&entries.every(([item,quantity])=>parts.reduce((sum,part)=>sum+(part.item===item?part.quantity:0),0)===quantity);
}
