import type {StartingBirthRandom447} from './starting-bio-traits-447.ts';

export const STARTING_LOOSE_POSSESSIONS_SCHEMA_501=501;

/** Mechanical snapshot in the installed ThingDef order, including inherited
 * possessionCount fields. Do not remove unsupported definitions from the pool. */
export interface StartingPossessionDef501 {
 readonly def:string;
 readonly stackLimit:number;
 readonly possessionCount?:number;
 readonly drug?:{readonly chemical:string;readonly generateCommonality:number;readonly needLevelOffset:number};
 /** False retains the real draw and reports the materialization blocker. */
 readonly represented:boolean;
}
export interface StartingPossessionRange501 {readonly def:string;readonly min:number;readonly max:number}
export interface StartingPossessionInput501 {
 readonly noPossessions?:boolean;
 readonly subhuman?:boolean;
 /** Actual accepted hediff order. Null means the addiction has no Need. */
 readonly addictions:readonly {readonly chemical:string;readonly fallPerDay:number|null}[];
 readonly adulthood:readonly StartingPossessionRange501[];
 /** Actual trait order; suppressed traits supply nothing. */
 readonly traits:readonly {readonly suppressed?:boolean;readonly possessions:readonly StartingPossessionRange501[]}[];
}
export interface StartingPossession501 {readonly def:string;readonly count:number}
export interface StartingPossessionResult501 {
 readonly possessions:StartingPossession501[];
 readonly unrepresented:StartingPossession501[];
}
const f=Math.fround;

/** One Core 1.6.4871 GeneratePossessions pass, without DLC. This produces
 * Def/count receipts, not inventory or Things. The caller owns the distinction
 * between AddNewPawn's two passes and regeneration's one pass, and the later
 * 875 MakeThing/stuff/quality/book/minification sequence. No ThingId or cell is
 * allocated here. A missing definition refuses before consuming the stream. */
export function drawStartingPossessions501(input:StartingPossessionInput501,catalogue:readonly StartingPossessionDef501[],random:StartingBirthRandom447):StartingPossessionResult501 {
 const possessions:StartingPossession501[]=[],unrepresented:StartingPossession501[]=[];
 if(input.noPossessions||input.subhuman)return {possessions,unrepresented};
 const definitions=new Map<string,StartingPossessionDef501>();
 for(const definition of catalogue){
  if(!definition.def||definitions.has(definition.def)||!Number.isSafeInteger(definition.stackLimit)||definition.stackLimit<1
   ||typeof definition.represented!=='boolean'
   ||definition.possessionCount!==undefined&&(!Number.isSafeInteger(definition.possessionCount)||definition.possessionCount<0)
   ||definition.drug&&(!definition.drug.chemical||!Number.isFinite(definition.drug.generateCommonality)||definition.drug.generateCommonality<0
    ||!Number.isFinite(definition.drug.needLevelOffset)||definition.drug.needLevelOffset<=0))throw Error('Invalid starting possession catalogue');
  definitions.set(definition.def,definition);
 }
 for(const range of [...input.adulthood,...input.traits.flatMap(trait=>trait.possessions)]){
  if(!definitions.has(range.def)||!Number.isSafeInteger(range.min)||!Number.isSafeInteger(range.max)||range.min>range.max
   ||range.min< -2147483648||range.max>=2147483647)throw Error('Missing starting possession definition or native count range');
 }
 for(const addiction of input.addictions)if(!addiction.chemical||addiction.fallPerDay!==null&&(!Number.isFinite(addiction.fallPerDay)||addiction.fallPerDay<0))throw Error('Invalid starting possession addiction need');
 const add=(definition:StartingPossessionDef501,count:number)=>{
  const receipt={def:definition.def,count};possessions.push(receipt);
  if(!definition.represented)unrepresented.push({...receipt});
 };
 for(const addiction of input.addictions){
  if(possessions.length>=2)return {possessions,unrepresented};
  // Where(...) remains an IEnumerable in Core. Its weighted reservoir reads
  // n-1 floats after the first positive weight, even for later zero weights.
  let selected:StartingPossessionDef501|undefined,total=0;
  for(const definition of catalogue){
   if(definition.drug?.chemical!==addiction.chemical)continue;
   const weight=f(definition.drug.generateCommonality);
   if(total===0){if(weight>0){selected=definition;total=weight;}continue;}
   const next=f(total+weight);
   if(random.float(0,next)>=total)selected=definition;
   total=next;
  }
  if(selected&&addiction.fallPerDay!==null){
   const amount=f(f(f(addiction.fallPerDay)*random.float(25,35))/f(selected.drug!.needLevelOffset));
   // RoundRandom reads Value even when amount is integral. Addiction amounts
   // are not clamped to stackLimit (unlike story and trait possessions).
   add(selected,Math.trunc(amount)+(random.value()<f(amount%1)?1:0));
  }
 }
 const addRanges=(ranges:readonly StartingPossessionRange501[])=>{
  for(const range of ranges){
   if(possessions.length>=2)return;
   const definition=definitions.get(range.def)!;
   const count=range.max<=range.min?range.min:random.integer(range.min,range.max+1);
   add(definition,Math.min(definition.stackLimit,Math.max(1,count)));
  }
 };
 if(possessions.length>=2)return {possessions,unrepresented};
 if(random.value()<.25)addRanges(input.adulthood);
 if(possessions.length>=2)return {possessions,unrepresented};
 if(random.value()<.25){
  for(const trait of input.traits){
   if(possessions.length>=2)return {possessions,unrepresented};
   if(!trait.suppressed)addRanges(trait.possessions);
  }
 }
 if(possessions.length<2&&random.value()<.06){
  const pool=catalogue.filter(definition=>(definition.possessionCount??0)>0);
  if(pool.length){const definition=pool[random.integer(0,pool.length)]!;add(definition,Math.min(definition.stackLimit,definition.possessionCount!));}
 }
 return {possessions,unrepresented};
}
