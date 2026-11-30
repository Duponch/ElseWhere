/** Core 1.6.4871 drug and recipe facts. Ingestion ticks are Core ticks / 10. */
export const CORE_DRUGS_395 = {
  'go-juice': {
    label:'Go-juice', source:'GoJuice', chemical:'go-juice', market:53, grams:100, color:0x86b8ba,
    joy:40, ingestTicks:8, seatRadius:0, high:.5, highDecay:.75, rest:.4, tolerance:0,
    addictiveness:.026, addictionGain:.2, overdoseChance:.005, mood:5,
  },
  yayo: {
    label:'Yayo', source:'Yayo', chemical:'psychite', market:21, grams:50, color:0xe1d9c6,
    joy:80, ingestTicks:15, seatRadius:8, high:.75, highDecay:1.5, rest:.4, tolerance:.04,
    addictiveness:.01, addictionGain:.2, overdoseChance:.01, mood:35,
  },
  flake: {
    label:'Flake', source:'Flake', chemical:'psychite', market:14, grams:50, color:0xccbd9c,
    joy:70, ingestTicks:65, seatRadius:8, high:.75, highDecay:3, rest:.2, tolerance:.04,
    addictiveness:.05, addictionGain:.3, overdoseChance:.015, mood:35,
  },
} as const;
export type CoreDrug395 = keyof typeof CORE_DRUGS_395;
export type DrugIntake395={item:CoreDrug395;reason:'ordered'|'joy'|'scheduled'|'addiction'};
export const CORE_DRUG_ITEMS_395 = Object.keys(CORE_DRUGS_395) as CoreDrug395[];
export const isCoreDrug395 = (item:unknown):item is CoreDrug395=>typeof item==='string'&&Object.hasOwn(CORE_DRUGS_395,item);

export function validDrugIntake395(value:unknown,version:number,forced:boolean):value is DrugIntake395 {
  if(version<395||!value||typeof value!=='object'||Object.getPrototypeOf(value)!==Object.prototype||Object.keys(value).length!==2)return false;
  const v=value as DrugIntake395;
  return isCoreDrug395(v.item)&&(forced?v.reason==='ordered':v.reason==='joy'||v.reason==='scheduled'||v.reason==='addiction');
}

export const DRUG_RESEARCH_395 = {
  'psychite-refining':{key:'psychiteRefining',label:'Raffinage de psychite',points:400},
  'go-juice-production':{key:'goJuiceProduction',label:'Production de go-juice',points:1000},
} as const;
export type DrugResearch395 = keyof typeof DRUG_RESEARCH_395;
export const isDrugResearch395 = (project:unknown):project is DrugResearch395=>typeof project==='string'&&Object.hasOwn(DRUG_RESEARCH_395,project);

const singleRecipes = {
  'make-go-juice':{product:'go-juice',project:'go-juice-production',materials:{neutroamine:2,yayo:1},workTicks:60,outputUnits:1},
  'make-yayo':{product:'yayo',project:'psychite-refining',materials:{'psychoid-leaves':8},workTicks:35,outputUnits:1},
  'make-flake':{product:'flake',project:'psychite-refining',materials:{'psychoid-leaves':4},workTicks:25,outputUnits:1},
} as const;
const bulkDrugRecipe=(recipe:keyof typeof singleRecipes)=>{
  const single=singleRecipes[recipe];
  const materials=Object.fromEntries(Object.entries(single.materials).map(([item,count])=>[item,count*4]));
  return {...single,materials,workTicks:single.workTicks*4,outputUnits:4};
};
export const DRUG_RECIPES_395={
  ...singleRecipes,
  'make-go-juice-bulk':bulkDrugRecipe('make-go-juice'),
  'make-yayo-bulk':bulkDrugRecipe('make-yayo'),
  'make-flake-bulk':bulkDrugRecipe('make-flake'),
} as const;
export type DrugRecipe395 = keyof typeof DRUG_RECIPES_395;
export const DRUG_RECIPE_IDS_395 = Object.keys(DRUG_RECIPES_395) as DrugRecipe395[];
export const isDrugRecipe395 = (recipe:unknown):recipe is DrugRecipe395=>typeof recipe==='string'&&Object.hasOwn(DRUG_RECIPES_395,recipe);
export const drugIngredients395 = (recipe:DrugRecipe395):Readonly<Partial<Record<'neutroamine'|'yayo'|'psychoid-leaves',number>>>=>DRUG_RECIPES_395[recipe].materials;

export function validDrugIngredients395(recipe:unknown,parts:readonly {item:string;quantity:number}[],partial=false):boolean {
  if(!isDrugRecipe395(recipe))return true;
  const quotas=drugIngredients395(recipe) as Readonly<Record<string,number|undefined>>;
  if(!parts.length||parts.some(p=>!Object.hasOwn(quotas,p.item)||!Number.isSafeInteger(p.quantity)||p.quantity<1))return false;
  return Object.entries(quotas).every(([item,wanted])=>{
    const count=parts.reduce((n,p)=>n+(p.item===item?p.quantity:0),0);
    return partial?count<=wanted!:count===wanted;
  });
}
