import {ANIMAL_CORE_DATA_382} from './animal-missing-core-382.ts';

/** Core 1.6 numeric Cow/Sheep facts resolved through AnimalThingBase.
 * Original labels and artwork; no source XML, prose, textures or meshes. */
export const FARM_ANIMAL_IDS_454={Cow:'cow',Sheep:'sheep'} as const;
export type FarmAnimal454=typeof FARM_ANIMAL_IDS_454[keyof typeof FARM_ANIMAL_IDS_454];
export const isFarmAnimal454=(value:unknown):value is FarmAnimal454=>value==='cow'||value==='sheep';
export const isFarmAnimalItem454=(value:unknown):boolean=>typeof value==='string'&&(value==='cow-meat'||value==='cow-corpse'||value==='sheep-meat'||value==='sheep-corpse'||value==='sheep-wool'||value.startsWith('sheep-wool-'));
const base=ANIMAL_CORE_DATA_382.goat;
const tool=(power:number,seconds:number,group:string,capacities:readonly string[],chanceFactor=1,alwaysUsable=false)=>({power,armorPenetration:-1,cooldownTime:seconds,chanceFactor,linkedBodyPartsGroup:group,ensureLinkedBodyPartsGroupAlwaysUsable:alwaysUsable,capacities,extraMeleeDamages:[]} as const);
const stages=(juvenile:number)=>[{defId:'AnimalBaby',minAgeYears:0},{defId:'AnimalJuvenile',minAgeYears:juvenile},{defId:'AnimalAdult',minAgeYears:.3333}] as const;
export const FARM_ANIMAL_DATA_454={
 cow:{...base,coreDefId:'Cow',raceDefId:'Cow',race:{...base.race,lifeExpectancy:22,baseBodySize:2.4,baseHealthScale:1.5,baseHungerRate:.535,roamMtbDays:2,gestationPeriodDays:6.66},lifeStages:stages(.2),kind:{combatPower:75,ecoSystemWeight:1.1,wildGroupSize:'3~7',fixedGender:null},stats:{...base.stats,MoveSpeed:3.2,ComfyTemperatureMin:-10,FilthRate:16},products:[{classId:'CompProperties_Milkable',milkIntervalDays:1,milkAmount:14,milkDef:'Milk',milkFemaleOnly:true}],tools:[tool(8.8,2.6,'Teeth',['Bite'],.7),tool(7,2,'HeadAttackTool',['Blunt'],.2,true),tool(8,2,'FrontLeftLeg',['Blunt','Poke']),tool(8,2,'FrontRightLeg',['Blunt','Poke'])]},
 sheep:{...base,coreDefId:'Sheep',raceDefId:'Sheep',race:{...base.race,gestationPeriodDays:5.661,roamMtbDays:5,litterSizeCurve:[[.5,0],[1,1],[1.7,1],[2,0]]},lifeStages:stages(.25),kind:{combatPower:55,ecoSystemWeight:.5,wildGroupSize:1,fixedGender:null},stats:{...base.stats,MoveSpeed:4.8,ComfyTemperatureMax:45},products:[{classId:'CompProperties_Shearable',shearIntervalDays:10,woolAmount:45,woolDef:'WoolSheep'}],tools:[tool(14,2.9,'HeadAttackTool',['Blunt'],1,true),tool(6,2,'FrontLeftLeg',['Blunt','Poke']),tool(6,2,'FrontRightLeg',['Blunt','Poke']),tool(8,2,'Teeth',['Bite'],.5)]},
} as const;
function initial<D extends keyof typeof FARM_ANIMAL_IDS_454>(defId:D){
 const species=FARM_ANIMAL_IDS_454[defId],fact=FARM_ANIMAL_DATA_454[species];
 return {defId,species,raceDefId:defId,ecoSystemWeight:fact.kind.ecoSystemWeight,wildGroupSize:species==='cow'?[3,7] as const:[1,1] as const,comfyMin:fact.stats.ComfyTemperatureMin,comfyMax:fact.stats.ComfyTemperatureMax,waterSeeker:false,lifeExpectancy:fact.race.lifeExpectancy,fixedGender:null,forceGender:'None',minGenerationAge:0,maxGenerationAge:999999,allowOldAgeInjuries:true,backstoryCryptosleepCommonality:0,hasGenders:true,needsRest:true,baseBodySize:fact.race.baseBodySize,stages:fact.lifeStages.map((row,index)=>({...row,bodySizeFactor:[.2,.5,1][index]!,foodMaxFactor:[3,1.5,1][index]!,healthScaleFactor:[.25,.6,1][index]!,developmentalStage:'Adult'}))} as const;
}
export const FARM_ANIMAL_INITIAL_454={Cow:initial('Cow'),Sheep:initial('Sheep')} as const;
export const FARM_ANIMAL_VALUES_454={
 cow:{coreDefId:'Cow',baseMarketValue:300,body:'QuadrupedAnimalWithHooves',healthyManipulation:1,lifeStages:FARM_ANIMAL_DATA_454.cow.lifeStages.map(s=>({definition:s.defId,minAgeYears:s.minAgeYears}))},
 sheep:{coreDefId:'Sheep',baseMarketValue:210,body:'QuadrupedAnimalWithHooves',healthyManipulation:1,lifeStages:FARM_ANIMAL_DATA_454.sheep.lifeStages.map(s=>({definition:s.defId,minAgeYears:s.minAgeYears}))},
} as const;
export const FARM_ANIMAL_PRODUCTS_454={cow:{kind:'milk',item:'milk',quantity:14,days:1,work:40,rank:-.9,femaleOnly:true},sheep:{kind:'shear',item:'sheep-wool',quantity:45,days:10,work:170,rank:-.85,femaleOnly:false}} as const;
export const FARM_ANIMAL_TRADE_454={cow:{tags:['AnimalCommon','AnimalFarm'],wildness:0},sheep:{tags:['AnimalCommon','AnimalFarm'],wildness:0}} as const;
export const FARM_ANIMAL_ITEMS_454={
 'cow-meat':{label:'Bœuf',kind:'food',stackLimit:75,nutrition:5,maxIngest:20,color:0xb96861},
 'cow-corpse':{label:'Dépouille de vache',kind:'corpse',stackLimit:1,nutrition:0,maxIngest:0,color:0xc2b7a3},
 'sheep-meat':{label:'Viande de mouton',kind:'food',stackLimit:75,nutrition:5,maxIngest:20,color:0xb96861},
 'sheep-corpse':{label:'Dépouille de mouton',kind:'corpse',stackLimit:1,nutrition:0,maxIngest:0,color:0xd9cfaf},
 'sheep-wool':{label:'Laine de mouton',kind:'textile',stackLimit:100,nutrition:0,maxIngest:0,color:0xd9cfaf},
} as const;
export const FARM_ANIMAL_MASS_454={'cow-meat':30,'sheep-meat':30,'sheep-wool':28} as const;
export const FARM_ANIMAL_ROT_454={'cow-meat':2,'cow-corpse':2.5,'sheep-meat':2,'sheep-corpse':2.5} as const;
export const FARM_ANIMAL_HP_454={'cow-meat':60,'sheep-meat':60,'sheep-wool':90} as const;
export const FARM_ANIMAL_FLAMMABILITY_454={'cow-meat':.5,'sheep-meat':.5,'sheep-wool':.4} as const;
export const FARM_ANIMAL_DETERIORATION_454={'cow-meat':6,'sheep-meat':6,'sheep-wool':3.4} as const;
