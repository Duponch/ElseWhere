import {BACKGROUND_ADULT_MIN_TICKS,backgroundSkillRefusal,backgroundTagRefusal,type BackgroundWorkTag,type ColonistBackground} from './colonist-backgrounds.ts';
import {backstoryFilterMatches370,workTagsOverlapOnAnyWorkType370,type BackstoryFilter370} from './core-backstory-draw-370.ts';
import {CORE_BACKSTORY_LIST_370,type CoreBackstory370,type CoreBackstorySlot370} from './core-backstories-370.ts';
import {coreBackstoryDisallows370,coreBackstoryForcedTraits370} from './core-backstory-traits-370.ts';
import {CORE_TRAIT_DEFS,CORE_TRAIT_DEF_NAMES,TRAITS,traitDefCommonality,traitDefsConflict,type CoreTraitDefName,type TraitId} from './traits.ts';
import type {WorldGenerationRandom} from './world-generation-random.ts';

/** Core-only shuffled biographies and starter traits on one caller-owned
 * Verse counter stream. The named, solid biographies remain outside our
 * catalogue; this is explicitly the shuffled branch, not its global frontier. */
export type StartingBirthRandom447=Pick<WorldGenerationRandom,'value'|'integer'|'float'>;
const f=Math.fround;
function weighted<T>(values:readonly T[],weight:(value:T)=>number,random:StartingBirthRandom447):T|undefined {
 let total=0;for(const value of values)total=f(total+f(weight(value)));
 if(total<=0)return undefined;
 if(values.length===1)return values[0];
 let left=f(total*random.value());
 for(const value of values){const w=f(weight(value));if(w<=0)continue;left=f(left-w);if(left<=0)return value;}
 return values.findLast(value=>weight(value)>0);
}
export function startingBioWorkWeight447(disables:readonly BackgroundWorkTag[]):number {
 let weight=1;
 for(const [tag,factor] of [['manual-dumb',.5],['violent',.6],['social',.7],['intellectual',.4],['firefighting',.8]] as const)
  if(disables.includes(tag))weight=f(weight*f(factor));
 return weight;
}
function fillSlot(random:StartingBirthRandom447,slot:CoreBackstorySlot370,filters:readonly BackstoryFilter370[],childhood?:CoreBackstory370,requireAdult=false):CoreBackstory370 {
 const filter=weighted(filters,value=>value.commonality,random);
 if(!filter)throw Error('Missing starting backstory category');
 const stories=CORE_BACKSTORY_LIST_370.filter(story=>backstoryFilterMatches370(filter,story));
 const adults=requireAdult?stories.filter(story=>story.slot==='adulthood'):[];
 const pool=stories.filter(story=>story.slot===slot&&(!requireAdult||adults.some(adult=>!workTagsOverlapOnAnyWorkType370(adult.requires,story.disables))));
 let selected:CoreBackstory370|undefined,total=0;
 // TakeRandom(20) is an integer draw WITH replacement. Its IEnumerable
 // consumer uses reservoir selection, interleaved with those integer draws.
 for(let index=0;pool.length&&index<20;index++){
  const story=pool[random.integer(0,pool.length)]!;
  if(slot==='adulthood'&&childhood&&workTagsOverlapOnAnyWorkType370(story.requires,childhood.disables))continue;
  const weight=startingBioWorkWeight447(story.disables);
  if(!selected){if(weight>0){selected=story;total=weight;}continue;}
  const next=f(total+weight);if(random.float(0,next)>=total)selected=story;total=next;
 }
 if(selected)return selected;
 const fallback=CORE_BACKSTORY_LIST_370.filter(story=>story.slot===slot);
 return fallback[random.integer(0,fallback.length)]!;
}
export function drawStartingShuffledBackground447(random:StartingBirthRandom447,biologicalTicks:number,filters:readonly BackstoryFilter370[]):ColonistBackground {
 const adult=biologicalTicks>=BACKGROUND_ADULT_MIN_TICKS;
 const childhood=fillSlot(random,'childhood',filters,undefined,adult);
 const adulthood=adult?fillSlot(random,'adulthood',filters,childhood):undefined;
 return {childhood:childhood.id as ColonistBackground['childhood'],...adulthood?{adulthood:adulthood.id as NonNullable<ColonistBackground['adulthood']>}:{}};
}
export function drawStartingTraits447(random:StartingBirthRandom447,sex:'male'|'female',ageYears:number,background:ColonistBackground):TraitId[] {
 const traits=coreBackstoryForcedTraits370(background,447),count=Math.min(3,random.integer(1,4));
 const choose=(defs:readonly CoreTraitDefName[])=>weighted(defs,def=>traitDefCommonality(def,sex),random);
 for(const age of [7,10,13]){
  if(age>ageYears||traits.length>=count)break;
  // GenerateTraitsFor(1): ++attempt < 501 permits exactly 500 proposals.
  for(let attempt=0;attempt<500;attempt++){
   const def=choose(CORE_TRAIT_DEF_NAMES);if(!def)break;
   const held=traits.map(id=>TRAITS[id].def),data=CORE_TRAIT_DEFS[def];
   if(held.includes(def)||held.some(other=>traitDefsConflict(other,def)))continue;
   const pawn={background,traits};
   if(data.requiredWorkTags.some(tag=>backgroundTagRefusal(pawn,tag)!==undefined))continue;
   if(def==='TorturedArtist'&&backgroundSkillRefusal(pawn,'artistic')!==undefined)continue;
   // RandomTraitDegree uses the degree commonalities, all one in Core XML.
   // A singleton bypasses Rand entirely; multi-degree defs use a FLOAT draw.
   const id=weighted(data.degrees,()=>1,random)!;
   if(coreBackstoryDisallows370(background,id)||35+TRAITS[id].breakOffset>50)continue;
   traits.push(id);break;
  }
 }
 if(!traits.some(id=>CORE_TRAIT_DEFS[TRAITS[id].def].sexuality)){
  let noTrait=0;
  for(const def of CORE_TRAIT_DEF_NAMES)if(!CORE_TRAIT_DEFS[def].sexuality&&!traits.some(id=>TRAITS[id].def===def))noTrait=f(noTrait+f(traitDefCommonality(def,sex)));
  const options:[TraitId|undefined,number][]=[[undefined,noTrait],['gay',traitDefCommonality('Gay',sex)],['bisexual',traitDefCommonality('Bisexual',sex)],['asexual',traitDefCommonality('Asexual',sex)]];
  const selected=weighted(options,option=>option[1],random)?.[0];
  if(selected){
   // RandomTraitDegree bypasses Rand entirely for a singleton degree.
   const degrees=CORE_TRAIT_DEFS[TRAITS[selected].def].degrees;
   traits.push(weighted(degrees,()=>1,random)!);
  }
 }
 return traits;
}
