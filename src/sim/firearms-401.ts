import type {BlowbackRanged340} from './blowback-340.ts';

/** Core 1.6.4871 RangedIndustrial and RangedSpacer, including inherited
 * projectile defaults. Times in Core ticks, mass in grams. */
export const FIREARM_ITEMS_401=['charge-rifle','charge-lance','minigun'] as const;
export type Firearm401=typeof FIREARM_ITEMS_401[number];
export type FirearmRecipe401=`make-${Firearm401}`;
export type FirearmResearch401='charged-shot'|'multibarrel-weapons';
export type GunMaterial='steel'|'component'|'plasteel'|'advanced-component'|'cloth'|'chemfuel';
export interface GunRequirement {readonly parts:Readonly<Partial<Record<GunMaterial,number>>>;readonly skill:number}
export interface FirearmFacts401 extends GunRequirement {
 readonly label:string;
 readonly research:FirearmResearch401;
 readonly station:'machining-table'|'fabrication-bench';
 readonly workTicks:number;
 readonly massGrams:number;
 readonly baseValue:number;
 readonly color:number;
 readonly ranged:BlowbackRanged340;
}
export const FIREARMS_401:Readonly<Record<Firearm401,FirearmFacts401>>={
 'charge-rifle':{label:'Fusil à charge',research:'charged-shot',station:'fabrication-bench',
  parts:{plasteel:50,'advanced-component':2},skill:7,workTicks:4500,massGrams:4600,baseValue:50*9+2*200+45000*.0036,color:0x6e8f8a,
  ranged:{damage:16,armorPenetration:.35,accuracy:[.55,.64,.55,.45],range:27.9,warmupCoreTicks:60,cooldownCoreTicks:120,projectileTilesPerCoreTick:.7,stoppingPower:.5,burst:{shots:3,ticksBetween:12}}},
 'charge-lance':{label:'Lance à charge',research:'charged-shot',station:'fabrication-bench',
  parts:{plasteel:60,'advanced-component':3},skill:9,workTicks:6000,massGrams:8000,baseValue:60*9+3*200+60000*.0036,color:0x6a7f89,
  ranged:{damage:30,armorPenetration:30*.015,accuracy:[.65,.85,.85,.75],range:32.9,warmupCoreTicks:102,cooldownCoreTicks:162,projectileTilesPerCoreTick:1.2,stoppingPower:1.5}},
 minigun:{label:'Mitrailleuse rotative',research:'multibarrel-weapons',station:'machining-table',
  parts:{steel:160,component:20},skill:7,workTicks:6000,massGrams:10000,baseValue:160*1.9+20*32+60000*.0036,color:0x616c60,
  ranged:{damage:10,armorPenetration:10*.015,accuracy:[.2,.25,.25,.18],range:30.9,warmupCoreTicks:150,cooldownCoreTicks:90,projectileTilesPerCoreTick:.7,stoppingPower:.5,burst:{shots:25,ticksBetween:5}}},
};
export const isFirearm401=(item:unknown):item is Firearm401=>typeof item==='string'&&Object.hasOwn(FIREARMS_401,item);
export const isFirearmRecipe401=(recipe:unknown):recipe is FirearmRecipe401=>typeof recipe==='string'&&recipe.startsWith('make-')&&isFirearm401(recipe.slice(5));
export const firearmProduct401=(recipe:FirearmRecipe401):Firearm401=>recipe.slice(5) as Firearm401;
export const MINIGUN_MOVE_OFFSET_401=-.25;
