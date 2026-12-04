import {NEW_METAL_KNIFE_ITEMS_502,metalKnifeFacts502,type NewMetalKnifeItem502} from './metal-knife-content-502.ts';

export type MetalKnifeTool502=`${NewMetalKnifeItem502}-${'handle'|'blade'|'point'}`;
/** Capture material in the stance: dropping or replacing the knife cannot change recovery. */
const tools=Object.freeze(Object.fromEntries(NEW_METAL_KNIFE_ITEMS_502.flatMap(item=>{
 const facts=metalKnifeFacts502(item);
 return (['handle','blade','point'] as const).map(part=>{
  const blunt=part==='handle',base=blunt?9:part==='blade'?12:13;
  return [`${item}-${part}`,Object.freeze({id:`${item}-${part}` as MetalKnifeTool502,damage:base*(blunt?facts.bluntMultiplier:facts.sharpMultiplier),kind:blunt?'blunt' as const:part==='blade'?'cut' as const:'stab' as const,cooldownCore:Math.round((part==='blade'?90:120)*facts.cooldownMultiplier)})];
 });
}))) as Readonly<Record<MetalKnifeTool502,Readonly<{id:MetalKnifeTool502;damage:number;kind:'blunt'|'cut'|'stab';cooldownCore:number}>>>;
export const METAL_KNIFE_TOOL_IDS_502=Object.freeze(Object.keys(tools) as MetalKnifeTool502[]);
export const isMetalKnifeTool502=(value:unknown):value is MetalKnifeTool502=>typeof value==='string'&&Object.hasOwn(tools,value);
export const metalKnifeTool502=(id:MetalKnifeTool502)=>tools[id];
