/** Core 1.6.4871 numeric facts, resolved from AnimalThingBase and Alphabeaver.
 * Product presentation is original; no source XML, prose or assets included. */
export const ALPHABEAVER_IDS_423={Alphabeaver:'alphabeaver'} as const;
export const isAlphabeaverItem423=(item:unknown):boolean=>item==='alphabeaver-meat'||item==='alphabeaver-corpse';
const tool=(power:number,group:string,capacity:string,chanceFactor=1,alwaysUsable=false)=>({power,armorPenetration:-1,cooldownTime:2,chanceFactor,linkedBodyPartsGroup:group,ensureLinkedBodyPartsGroupAlwaysUsable:alwaysUsable,capacities:[capacity],extraMeleeDamages:[]} as const);
export const ALPHABEAVER_DATA_423={alphabeaver:{
 coreDefId:'Alphabeaver',raceDefId:'Alphabeaver',
 race:{hasGenders:true,forceGender:'None',needsRest:true,lifeExpectancy:12,allowedOnCaravan:true,herdAnimal:true,packAnimal:false,predator:false,maxPreyBodySize:99999,petness:0,nuzzleMtbHours:-1,manhunterOnDamageChance:.5,manhunterOnTameFailChance:.1,canBePredatorPrey:true,herdMigrationAllowed:true,waterSeeker:false,waterCellCost:null,disableMating:false,gestationPeriodDays:8.5,mateMtbHours:12,baseBodySize:.45,baseHealthScale:.7,baseHungerRate:3,hasMeat:true,hasCorpse:true,leatherDef:'Leather_Light',specificMeatDef:null,useMeatFrom:null,useLeatherFrom:null,foodType:'DendrovoreAnimal',body:'QuadrupedAnimalWithPawsAndTail',trainability:'None',roamMtbDays:null,canFishForFood:false,flightStartChanceOnJobStart:0,flightSpeedFactor:2.8,canFlyIntoMap:false,canLeaveMapFlying:false,leaveMapOnFleeChance:0,isImmuneToInfections:false,bleedRateFactor:1,litterSizeCurve:[[.5,0],[1,1],[3,1],[3.5,0]],ageGenerationCurve:[],canCrossBreedWith:[],willNeverEat:[]},
 lifeStages:[{defId:'AnimalBaby',minAgeYears:0},{defId:'AnimalJuvenile',minAgeYears:.1},{defId:'AnimalAdult',minAgeYears:.3333}],
 kind:{combatPower:40,ecoSystemWeight:.5,wildGroupSize:'3~9',fixedGender:null},
 stats:{Mass:60,Beauty:0,BeautyOutdoors:0,MaxHitPoints:100,Flammability:.7,Nutrition:0,MaxNutrition:1,MoveSpeed:3.7,ComfyTemperatureMin:-40,ComfyTemperatureMax:40,CarryingCapacity:75,MeatAmount:140,LeatherAmount:40,ArmorRating_Blunt:0,ArmorRating_Sharp:0,ArmorRating_Heat:0,Wildness:.75,FilthRate:8,ToxicResistance:.5,ToxicEnvironmentResistance:0},
 products:[],tools:[tool(7.2,'FrontLeftPaw','Scratch'),tool(7.2,'FrontRightPaw','Scratch'),tool(8.5,'Teeth','Bite',.7),tool(3,'HeadAttackTool','Blunt',.2,true)],deathAction:null,
}} as const;
export const ALPHABEAVER_INITIAL_FACTS_423={Alphabeaver:{defId:'Alphabeaver',species:'alphabeaver',raceDefId:'Alphabeaver',ecoSystemWeight:.5,wildGroupSize:[3,9],comfyMin:-40,comfyMax:40,waterSeeker:false,lifeExpectancy:12,fixedGender:null,forceGender:'None',minGenerationAge:0,maxGenerationAge:999999,allowOldAgeInjuries:true,backstoryCryptosleepCommonality:0,hasGenders:true,needsRest:true,baseBodySize:.45,
 stages:ALPHABEAVER_DATA_423.alphabeaver.lifeStages.map((stage,index)=>({...stage,bodySizeFactor:[.2,.5,1][index]!,foodMaxFactor:[3,1.5,1][index]!,healthScaleFactor:[.25,.6,1][index]!,developmentalStage:'Adult'})),
}} as const;
export const ALPHABEAVER_ITEMS_423={
 'alphabeaver-meat':{label:'Viande d’alphacastor',kind:'food',stackLimit:75,nutrition:5,maxIngest:20,color:0xb96861},
 'alphabeaver-corpse':{label:'Dépouille d’alphacastor',kind:'corpse',stackLimit:1,nutrition:0,maxIngest:0,color:0x887258},
} as const;
export const ALPHABEAVER_ROT_423={'alphabeaver-meat':2,'alphabeaver-corpse':2.5} as const;
export const ALPHABEAVER_MASS_423={'alphabeaver-meat':30,'alphabeaver-corpse':27000} as const;
export const ALPHABEAVER_HP_423={'alphabeaver-meat':60,'alphabeaver-corpse':100} as const;
export const ALPHABEAVER_FLAMMABILITY_423={'alphabeaver-meat':.5,'alphabeaver-corpse':.7} as const;
export const ALPHABEAVER_DETERIORATION_423={'alphabeaver-meat':6,'alphabeaver-corpse':0} as const;
