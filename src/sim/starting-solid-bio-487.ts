import {CORE_SOLID_BACKSTORY_FACTS_487} from './core-solid-backstory-facts-487.ts';
import {startingBioWorkWeight447,type StartingBirthRandom447} from './starting-bio-traits-447.ts';
import type {ClassicScenarioSelection436} from './classic-start-436.ts';
import type {StartingNameContext,StartingSolidBio487} from './starting-name-bank.ts';

/** The two Core player kinds each have one category filter, no required
 * surname/work tags and no faction-leader flag. The chooser has no preferred
 * names setting. It still consumes the chance to consult that empty list. */
export function drawStartingSolidBio487(random:StartingBirthRandom447,scenario:ClassicScenarioSelection436,sex:'male'|'female',context:StartingNameContext):StartingSolidBio487|undefined {
 const pool=context.bank.solidBios487;
 if(!pool?.length||random.value()>=.25)return;
 const category=scenario==='lost-tribe'?'Tribal':'Offworld';
 const choose=()=>{
  void random.value();
  let chosen:StartingSolidBio487|undefined,total=0;
  for(let i=0;i<20;i++){
   const bio=pool[random.integer(0,pool.length)]!;
   if(bio.gender!=='either'&&bio.gender!==sex)continue;
   const child=CORE_SOLID_BACKSTORY_FACTS_487[bio.childhood],adult=CORE_SOLID_BACKSTORY_FACTS_487[bio.adulthood];
   if(!child.categories.includes(category)&&!adult.categories.includes(category))continue;
   if(context.usedNicknames.includes(bio.name.nick)||context.usedFullNames487?.some(([first,last])=>first===bio.name.first&&last===bio.name.last))continue;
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
