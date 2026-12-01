/** Core1.6.4871 rev590 Prosthetics: independent clinical and production facts.
 * No item/runtime import, so physiology and manufacturing share no cycle. */
import {ARCHOTECH_PARTS_411,ARCHOTECH_ITEM_DEFS_411,type ArchotechPart411} from './archotech-parts-411.ts';
import {isMedicalRecipe405,MEDICAL_ITEMS_405,MEDICAL_PARTS_405,MEDICAL_RECIPES_405,type MedicalPart405} from './medical-parts-405.ts';

export const PROSTHETIC_ITEMS_273=['prosthetic-arm','prosthetic-leg'] as const;
export const BIONIC_ITEMS_383=['bionic-leg','bionic-eye','bionic-heart','bionic-arm','bionic-spine','bionic-stomach','bionic-ear','bionic-tongue','bionic-jaw'] as const;
export type BionicItem383=typeof BIONIC_ITEMS_383[number];
export type ProstheticItem273=typeof PROSTHETIC_ITEMS_273[number]|BionicItem383|MedicalPart405|ArchotechPart411;
export const PROSTHETIC_RECIPES_273=['make-prosthetic-arm','make-prosthetic-leg'] as const;
export const BIONIC_RECIPES_383=['make-bionic-leg','make-bionic-eye','make-bionic-heart','make-bionic-arm','make-bionic-spine','make-bionic-stomach','make-bionic-ear','make-bionic-tongue','make-bionic-jaw'] as const;
export type BionicRecipe383=typeof BIONIC_RECIPES_383[number];
export type ProstheticRecipe273=typeof PROSTHETIC_RECIPES_273[number]|BionicRecipe383|typeof MEDICAL_RECIPES_405[number];
export const PROSTHETIC_RESEARCH_COST_273=600;
export const PROSTHETIC_REQUIREMENTS_273=Object.freeze({steel:40,component:4,skill:5});
export const PROSTHETIC_PRODUCTION_WORK_TICKS_273=1500;
export const BIONIC_PRODUCTION_WORK_TICKS_383=2600;
export const BIONIC_RESEARCH_COST_383=2000;
export const PROSTHETIC_MATERIALS_383=['steel','component','plasteel','advanced-component'] as const;
export type ProstheticMaterial383=typeof PROSTHETIC_MATERIALS_383[number];
const SIMPLE_REQUIREMENTS=Object.freeze({...PROSTHETIC_REQUIREMENTS_273,plasteel:0,'advanced-component':0});
const HEART_REQUIREMENTS=Object.freeze({...SIMPLE_REQUIREMENTS,steel:25});
const COCHLEAR_REQUIREMENTS=Object.freeze({...SIMPLE_REQUIREMENTS,steel:20});
const BIONIC_REQUIREMENTS=Object.freeze({steel:0,component:0,plasteel:15,'advanced-component':4,skill:8});
const BIONIC_SMALL_REQUIREMENTS=Object.freeze({steel:0,component:0,plasteel:10,'advanced-component':3,skill:8});
const BIONIC_TONGUE_REQUIREMENTS=Object.freeze({steel:0,component:0,plasteel:8,'advanced-component':2,skill:8});
const bionicItems=new Set<unknown>(BIONIC_ITEMS_383),bionicRecipes=new Set<unknown>(BIONIC_RECIPES_383),industrialRecipes=new Set<unknown>([...PROSTHETIC_RECIPES_273,...BIONIC_RECIPES_383,...MEDICAL_RECIPES_405]);
export const isBionicItem383=(v:unknown):v is BionicItem383=>bionicItems.has(v);
export const isBionicRecipe383=(v:unknown):v is BionicRecipe383=>bionicRecipes.has(v);
export const prostheticRequirements383=(recipe:ProstheticRecipe273)=>recipe==='make-simple-prosthetic-heart'?HEART_REQUIREMENTS:recipe==='make-cochlear-implant'?COCHLEAR_REQUIREMENTS:recipe==='make-bionic-tongue'?BIONIC_TONGUE_REQUIREMENTS:recipe==='make-bionic-stomach'||recipe==='make-bionic-ear'||recipe==='make-bionic-jaw'?BIONIC_SMALL_REQUIREMENTS:isBionicRecipe383(recipe)?BIONIC_REQUIREMENTS:SIMPLE_REQUIREMENTS;
export const bionicRecipe383=(item:BionicItem383):BionicRecipe383=>`make-${item}`;
export const prostheticWorkTicks383=(recipe:ProstheticRecipe273)=>isBionicRecipe383(recipe)?BIONIC_PRODUCTION_WORK_TICKS_383:PROSTHETIC_PRODUCTION_WORK_TICKS_273;
export const prostheticRecipeAvailable273=(recipe:unknown,version:number):recipe is ProstheticRecipe273=>
 isProstheticRecipe273(recipe)&&version>=(isMedicalRecipe405(recipe)?405:isBionicRecipe383(recipe)?383:273);
export const PROSTHETIC_DEFINITIONS_273=Object.freeze({
 ...MEDICAL_PARTS_405,
 ...ARCHOTECH_PARTS_411,
 'prosthetic-arm':Object.freeze({label:'Bras prothétique',sites:['left-shoulder','right-shoulder'] as const,efficiency:.5,work:2500,medicineSkill:4,ingredient:'prosthetic-arm' as const,massGrams:5000,hitPoints:50,flammability:.7}),
 'prosthetic-leg':Object.freeze({label:'Jambe prothétique',sites:['left-leg','right-leg'] as const,efficiency:.85,work:2500,medicineSkill:4,ingredient:'prosthetic-leg' as const,massGrams:8000,hitPoints:50,flammability:.7}),
 'bionic-leg':Object.freeze({label:'Jambe bionique',sites:['left-leg','right-leg'] as const,efficiency:1.25,work:2500,medicineSkill:5,ingredient:'bionic-leg' as const,massGrams:8000,hitPoints:50,flammability:.7}),
 'bionic-eye':Object.freeze({label:'Œil bionique',sites:['left-eye','right-eye'] as const,efficiency:1.25,work:2500,medicineSkill:5,ingredient:'bionic-eye' as const,massGrams:300,hitPoints:50,flammability:.7}),
 'bionic-heart':Object.freeze({label:'Cœur bionique',sites:['heart'] as const,efficiency:1.25,work:2500,medicineSkill:5,ingredient:'bionic-heart' as const,massGrams:1000,hitPoints:50,flammability:.7}),
 'bionic-arm':Object.freeze({label:'Bras bionique',sites:['left-shoulder','right-shoulder'] as const,efficiency:1.25,work:2500,medicineSkill:5,ingredient:'bionic-arm' as const,massGrams:5000,hitPoints:50,flammability:.7}),
 'bionic-spine':Object.freeze({label:'Colonne bionique',sites:['spine'] as const,efficiency:1,work:2500,medicineSkill:5,ingredient:'bionic-spine' as const,massGrams:2000,hitPoints:50,flammability:.7}),
 'bionic-stomach':Object.freeze({label:'Estomac bionique',sites:['stomach'] as const,efficiency:1.25,work:2500,medicineSkill:5,ingredient:'bionic-stomach' as const,massGrams:2000,hitPoints:50,flammability:.7}),
 'bionic-ear':Object.freeze({label:'Oreille bionique',sites:['left-ear','right-ear'] as const,efficiency:1.25,work:2500,medicineSkill:5,ingredient:'bionic-ear' as const,massGrams:1000,hitPoints:50,flammability:.7}),
 'bionic-tongue':Object.freeze({label:'Langue bionique',sites:['tongue'] as const,efficiency:1,work:2500,medicineSkill:5,ingredient:'bionic-tongue' as const,massGrams:1000,hitPoints:50,flammability:.7}),
 'bionic-jaw':Object.freeze({label:'Mâchoire bionique',sites:['jaw'] as const,efficiency:1.25,work:2500,medicineSkill:5,ingredient:'bionic-jaw' as const,massGrams:1500,hitPoints:50,flammability:.7}),
});
export const isProstheticItem273=(v:unknown):v is ProstheticItem273=>typeof v==='string'&&Object.hasOwn(PROSTHETIC_DEFINITIONS_273,v);
export const isProstheticRecipe273=(v:unknown):v is ProstheticRecipe273=>industrialRecipes.has(v);
export const prostheticProduct273=(recipe:ProstheticRecipe273):ProstheticItem273=>recipe.slice(5) as ProstheticItem273;
const MEDICAL_ITEM_DEFS_405=Object.fromEntries(MEDICAL_ITEMS_405.map(id=>[id,{
 label:MEDICAL_PARTS_405[id].label,kind:'prosthesis' as const,stackLimit:1,nutrition:0,maxIngest:0,color:id==='death-acidifier'?0xbda976:0xb4b4ad,
}])) as Record<MedicalPart405,{label:string;kind:'prosthesis';stackLimit:number;nutrition:number;maxIngest:number;color:number}>;
export const PROSTHETIC_ITEM_DEFINITIONS_273=Object.freeze({
 ...MEDICAL_ITEM_DEFS_405,
 ...ARCHOTECH_ITEM_DEFS_411,
 'prosthetic-arm':Object.freeze({label:'Bras prothétique',kind:'prosthesis' as const,stackLimit:1,nutrition:0,maxIngest:0,color:0xbfc5bc}),
 'prosthetic-leg':Object.freeze({label:'Jambe prothétique',kind:'prosthesis' as const,stackLimit:1,nutrition:0,maxIngest:0,color:0xb1bcb4}),
 'bionic-leg':Object.freeze({label:'Jambe bionique',kind:'prosthesis' as const,stackLimit:1,nutrition:0,maxIngest:0,color:0xbda976}),
 'bionic-eye':Object.freeze({label:'Œil bionique',kind:'prosthesis' as const,stackLimit:1,nutrition:0,maxIngest:0,color:0xbda976}),
 'bionic-heart':Object.freeze({label:'Cœur bionique',kind:'prosthesis' as const,stackLimit:1,nutrition:0,maxIngest:0,color:0xbda976}),
 'bionic-arm':Object.freeze({label:'Bras bionique',kind:'prosthesis' as const,stackLimit:1,nutrition:0,maxIngest:0,color:0xbda976}),
 'bionic-spine':Object.freeze({label:'Colonne bionique',kind:'prosthesis' as const,stackLimit:1,nutrition:0,maxIngest:0,color:0xbda976}),
 'bionic-stomach':Object.freeze({label:'Estomac bionique',kind:'prosthesis' as const,stackLimit:1,nutrition:0,maxIngest:0,color:0xbda976}),
 'bionic-ear':Object.freeze({label:'Oreille bionique',kind:'prosthesis' as const,stackLimit:1,nutrition:0,maxIngest:0,color:0xbda976}),
 'bionic-tongue':Object.freeze({label:'Langue bionique',kind:'prosthesis' as const,stackLimit:1,nutrition:0,maxIngest:0,color:0xbda976}),
 'bionic-jaw':Object.freeze({label:'Mâchoire bionique',kind:'prosthesis' as const,stackLimit:1,nutrition:0,maxIngest:0,color:0xbda976}),
});
