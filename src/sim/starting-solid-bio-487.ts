import {tribalStart655} from './scenario-start-655.ts';
import {canonicalStartingName490,shuffleStartingNames490,startingSolidNameUsed490} from './starting-solid-name-490.ts';
import {CORE_SOLID_BACKSTORY_FACTS_487} from './core-solid-backstory-facts-487.ts';
import {startingBioWorkWeight447,type StartingBirthRandom447} from './starting-bio-traits-447.ts';
import type {ClassicScenarioSelection436} from './classic-start-436.ts';
import type {StartingNameContext,StartingSolidBio487} from './starting-name-bank.ts';
import type {BackstoryFilter370} from './core-backstory-draw-370.ts';
import type {BackgroundWorkTag} from './colonist-backgrounds.ts';

export interface SolidBioRequest523 {readonly factionLeader?:true;readonly requiredWorkTags?:readonly BackgroundWorkTag[]}

/** The two Core player kinds each have one category filter, no required
 * surname/work tags and no faction-leader flag. New scopes capture explicit
 * preferences; historical contexts keep their empty-list chance draw. */
export function drawStartingSolidBio487(random:StartingBirthRandom447,scenario:ClassicScenarioSelection436,sex:'male'|'female',context:StartingNameContext,fixedLastName?:string,filters?:readonly BackstoryFilter370[],request?:SolidBioRequest523):StartingSolidBio487|undefined {
 const pool=context.bank.solidBios487;
 if(!pool?.length){if(request?.factionLeader)random.value();return;}
 if(random.value()>=.25&&!request?.factionLeader)return;
 const defaultCategory=tribalStart655(scenario)?'Tribal':'Offworld';
 const useable=(bio:StartingSolidBio487,categories:readonly string[])=>{
  if(bio.gender!=='either'&&bio.gender!==sex||fixedLastName!==undefined&&fixedLastName.length>0&&bio.name.last!==fixedLastName)return false;
  if(request?.factionLeader&&!bio.pirateKing)return false;
  const child=CORE_SOLID_BACKSTORY_FACTS_487[bio.childhood],adult=CORE_SOLID_BACKSTORY_FACTS_487[bio.adulthood];
  if(!categories.some(category=>child.categories.includes(category)||adult.categories.includes(category)))return false;
  if(request?.requiredWorkTags?.some(tag=>child.disables.includes(tag)||adult.disables.includes(tag)))return false;
  return !startingSolidNameUsed490(bio.name,context);
 };
 const choose=()=>{
  let filter=filters?.[0];
  if(filters&&filters.length>1){
   let total=0;for(const entry of filters)total=Math.fround(total+Math.fround(entry.commonality));
   let remaining=Math.fround(random.value()*total);
   for(const entry of filters){remaining=Math.fround(remaining-Math.fround(entry.commonality));if(remaining<=0){filter=entry;break;}}
  }
  const categories=filter?.categories??[defaultCategory];
  const prefer=random.value()<.5;
  if(prefer&&context.nameState490){
   const names=[...context.nameState490.preferredNames];shuffleStartingNames490(names,random);
   for(const name of names)for(const bio of pool)if(name===canonicalStartingName490(bio.name)&&useable(bio,categories))return bio;
  }
  let chosen:StartingSolidBio487|undefined,total=0;
  for(let i=0;i<20;i++){
   const bio=pool[random.integer(0,pool.length)]!;
   if(!useable(bio,categories))continue;
   const child=CORE_SOLID_BACKSTORY_FACTS_487[bio.childhood],adult=CORE_SOLID_BACKSTORY_FACTS_487[bio.adulthood];
   const weight=startingBioWorkWeight447([...child.disables,...adult.disables]);
   const next=Math.fround(total+weight);
   if(!chosen||random.float(0,next)>=total)chosen=bio;
   total=next;
  }
  return chosen;
 };
 const drawn=choose();
 return drawn?.rare&&random.value()<.5?choose():drawn;
}
