import {BUILDING_MATERIALS,type ConstructionMaterial} from './building-materials.ts';
import {FURNITURE_MATERIALS,FURNITURE_METALS_474,furnitureMetalMaxHp474,isFurnitureMetal474} from './furniture-stats.ts';
import type {ItemId} from './items.ts';

/** Schema 553: the precious and space metals (silver, gold, plasteel,
 * uranium) of the Metallic category, and jade for the Stony buildings, on the
 * thirteen stuffable buildings that only knew wood, steel and stone blocks.
 * Facts of Core 1.6.4871 (costStuffCount, costList, WorkToBuild,
 * MaxHitPoints, Flammability, Beauty). Existing pairs keep their recipes. */
export const STUFF_BUILDINGS_SCHEMA_553=553;
interface StuffBuildingFacts553 {readonly stuff:number;readonly steel:number;readonly components:number;readonly barrel:number;readonly work:number;readonly hp:number;readonly flammability:number;readonly beauty:number;readonly stony:boolean}
const facts=(stuff:number,work:number,hp:number,extra:Partial<StuffBuildingFacts553>={}):StuffBuildingFacts553=>Object.freeze({stuff,work,hp,steel:0,components:0,barrel:0,flammability:1,beauty:0,stony:true,...extra});
export const STUFF_BUILDING_FACTS_553=Object.freeze({
 wall:facts(5,135,300),
 door:facts(25,850,160),
 autodoor:facts(25,1100,160,{steel:40,components:2}),
 fence:facts(1,70,40),
 'fence-gate':facts(25,500,20),
 column:facts(20,750,160,{beauty:5}),
 'pen-marker':facts(30,600,100),
 'spike-trap':facts(45,3200,40,{beauty:-18}),
 'mini-turret':facts(30,1800,100,{steel:70,components:3,flammability:.7,beauty:-20,stony:false}),
 // Default difficulty (classicMortars off): the costListForDifficulty.
 mortar:facts(50,2000,180,{components:6,barrel:1,flammability:.7,beauty:-20,stony:false}),
 'art-bench':facts(75,2500,180,{steel:50,stony:false}),
 'drug-lab':facts(50,3500,120,{steel:75,components:6,stony:false}),
 'egg-box':facts(20,2000,50,{stony:false}),
});
export type StuffBuildingKind553=keyof typeof STUFF_BUILDING_FACTS_553;
export const stuffBuildingKind553=(kind:unknown):kind is StuffBuildingKind553=>typeof kind==='string'&&Object.hasOwn(STUFF_BUILDING_FACTS_553,kind);
export const STUFF_BUILDING_MATERIALS_553=Object.freeze([...FURNITURE_METALS_474,'jade'] as const);
/** Only the new pairs; the column already accepted jade before 553. */
export type StuffBuildingMaterial553=typeof STUFF_BUILDING_MATERIALS_553[number];
/** A plain boolean: a type guard would narrow the material away in the other branch. */
export function additionalStuff553(kind:unknown,material:unknown):boolean {
 if(!stuffBuildingKind553(kind))return false;
 if(isFurnitureMetal474(material))return true;
 return material==='jade'&&kind!=='column'&&STUFF_BUILDING_FACTS_553[kind].stony;
}
export function stuffBuilding553Ingredients(kind:StuffBuildingKind553,material:ConstructionMaterial):readonly {item:ItemId;quantity:number}[] {
 const f=STUFF_BUILDING_FACTS_553[kind],amounts=new Map<ItemId,number>([[material,f.stuff]]);
 if(f.steel)amounts.set('steel',(amounts.get('steel')??0)+f.steel);
 if(f.components)amounts.set('component',f.components);
 if(f.barrel)amounts.set('reinforced-barrel',f.barrel);
 return Object.freeze([...amounts].map(([item,quantity])=>Object.freeze({item,quantity})));
}
export const stuffBuilding553CoreWork=(kind:StuffBuildingKind553,material:ConstructionMaterial):number=>{
 const s=BUILDING_MATERIALS[material];return Math.round(STUFF_BUILDING_FACTS_553[kind].work*s.workFactor+s.workOffset);
};
/** Core MaxHitPoints: float base × stuff factor, multiples of five over 200. */
export function stuffBuilding553MaxHp(kind:StuffBuildingKind553,material:StuffBuildingMaterial553):number {
 const base=STUFF_BUILDING_FACTS_553[kind].hp;
 return material==='jade'?Math.round(base*.5):furnitureMetalMaxHp474(base,material);
}
export const stuffBuilding553Flammability=(kind:StuffBuildingKind553,material:ConstructionMaterial):number=>
 STUFF_BUILDING_FACTS_553[kind].flammability*(Object.hasOwn(FURNITURE_MATERIALS,material)?FURNITURE_MATERIALS[material as keyof typeof FURNITURE_MATERIALS].flammabilityFactor:1);
