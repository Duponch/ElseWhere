import {hashCombineInt} from './verse-rand.ts';
import {monoThingIdHash481} from './raid-water-plan-481.ts';
import {dotNetTrim} from './verse-text.ts';
import {drawStartingShuffledName,type StartingNameBank,type StartingNameContext,type StartingNameTriple} from './starting-name-bank.ts';
import type {StartingBirthRandom447} from './starting-bio-traits-447.ts';
import {startingWorldNameUsed491} from './starting-world-names-491.ts';

export const STARTING_SOLID_NAMES_VERSION=490;
export const STARTING_NAME_GENDERS_490=['male','female','either'] as const;
export type StartingSolidNamePools490=Readonly<Record<typeof STARTING_NAME_GENDERS_490[number],readonly StartingNameTriple[]>>;
export interface StartingNameState490 {
 readonly preferredNames:readonly string[];
 /** Pool indices, never another copy of the installation's names. A birth
  * captures its input permutation; the next birth owns its returned state. */
 readonly order:Readonly<Record<typeof STARTING_NAME_GENDERS_490[number],readonly number[]>>;
}
const freezeState=(preferredNames:readonly string[],order:StartingNameState490['order']):StartingNameState490=>Object.freeze({preferredNames,order:Object.freeze(order)});
export function freezeStartingNameState490(state:StartingNameState490):StartingNameState490 {
 if(Object.isFrozen(state)&&Object.isFrozen(state.preferredNames)&&Object.isFrozen(state.order)&&STARTING_NAME_GENDERS_490.every(gender=>Object.isFrozen(state.order[gender])))return state;
 return freezeState(Object.freeze([...state.preferredNames]),Object.fromEntries(STARTING_NAME_GENDERS_490.map(gender=>[gender,Object.freeze([...state.order[gender]])])) as unknown as StartingNameState490['order']);
}
export function initialStartingNameState490(bank:StartingNameBank,preferredNames:readonly string[]=[]):StartingNameState490 {
 return freezeState(Object.freeze([...preferredNames]),Object.fromEntries(STARTING_NAME_GENDERS_490.map(gender=>[gender,Object.freeze(Array.from({length:bank.solidNames490?.[gender].length??0},(_,index)=>index))])) as unknown as StartingNameState490['order']);
}
export function equalStartingNameState490(a:StartingNameState490|undefined,b:StartingNameState490|undefined):boolean {
 return a===b||!!a&&!!b&&a.preferredNames.length===b.preferredNames.length&&a.preferredNames.every((name,index)=>name===b.preferredNames[index])
  &&STARTING_NAME_GENDERS_490.every(gender=>a.order[gender].length===b.order[gender].length&&a.order[gender].every((index,at)=>index===b.order[gender][at]));
}
/** Equality is case sensitive. A single-name owner and a triple nickname
 * both reject a solid proposal, but shuffled nickname retries use triples. */
export function startingSolidNameUsed490(name:StartingNameTriple,context:StartingNameContext):boolean {
 return context.usedNicknames.includes(name.nick)||context.usedSingleNames490?.includes(name.nick)===true
  ||context.usedFullNames487?.some(([first,last])=>first===name.first&&last===name.last)===true
  ||startingWorldNameUsed491(name,context.worldNames491);
}
export const canonicalStartingName490=(name:StartingNameTriple):string=>`${name.first} '${name.nick}' ${name.last}`;
export function resolveStartingName490(firstValue:string|undefined,nickValue:string|undefined,lastValue:string|undefined):StartingNameTriple|undefined {
 const first=dotNetTrim(firstValue??''),last=dotNetTrim(lastValue??''),given=dotNetTrim(nickValue??'');
 if(!first&&!last&&!given)return;
 const nick=given||(last===''?first:first===''?last:(hashCombineInt(monoThingIdHash481(first),monoThingIdHash481(last))&1)===1?first:last);
 return Object.freeze({first,nick,last});
}
/** Preferred names are explicit chooser inputs. Keep their raw spelling for
 * the biography comparison; this parser is only the name-only branch. */
export function parseStartingPreferredName490(raw:string,preserveNickSet=false):StartingNameTriple|undefined {
 if(dotNetTrim(raw).length===0)return;
 let opening=-1,closing=-1;
 for(let index=0;index<raw.length-1;index++){
  if(raw[index]===' '&&raw[index+1]==="'"&&opening===-1)opening=index;
  if(raw[index]==="'"&&raw[index+1]===' ')closing=index;
 }
 if(opening===-1||closing===-1){
  if(!raw.includes(' '))return resolveStartingName490(undefined,raw,undefined);
  const parts=raw.split(' ');
  // Core trims a two-part surname; its longer unquoted surname retains the
  // spaces assembled after trimming only the first word.
  const first=dotNetTrim(parts[0]!),last=parts.length===2?dotNetTrim(parts[1]!):parts.slice(1).join(' ');
  if(!first&&!last)return;
  const nick=last===''?first:first===''?last:(hashCombineInt(monoThingIdHash481(first),monoThingIdHash481(last))&1)===1?first:last;
  return Object.freeze({first,nick,last,...preserveNickSet?{nickSet515:false}:{}});
 }
 if(closing<opening+2)return;
 const name=resolveStartingName490(raw.slice(0,opening),raw.slice(opening+2,closing),closing<raw.length-2?raw.slice(closing+2):'');
 return name&&preserveNickSet&&!dotNetTrim(raw.slice(opening+2,closing))?Object.freeze({...name,nickSet515:false}):name;
}
export function shuffleStartingNames490<T>(rows:T[],random:Pick<StartingBirthRandom447,'integer'>):void {
 for(let last=rows.length-1;last>0;last--){const at=random.integer(0,last+1),value=rows[last]!;rows[last]=rows[at]!;rows[at]=value;}
}
export function drawStartingHumanName490(random:StartingBirthRandom447,sex:'male'|'female',context:StartingNameContext,fixedLastName?:string):{name:StartingNameTriple;state:StartingNameState490} {
 const state=context.nameState490,pools=context.bank.solidNames490;
 if(!state||!pools)throw Error('The actual installed solid-name scope is missing.');
 if(random.value()<.5){
  const either=pools.either,specific=pools[sex],f=Math.fround;
  const chance=f(f(f(either.length)+f(.1))/f(f(either.length+specific.length)+f(.1)));
  const gender=random.value()<chance?'either':sex,pool=pools[gender];
  if(pool.length){
   if(random.value()<.5){
    const preferred=[...state.preferredNames];shuffleStartingNames490(preferred,random);
    for(const raw of preferred){
     const name=parseStartingPreferredName490(raw,true);
     if(name&&(fixedLastName===undefined||name.last===fixedLastName)&&pool.some(row=>row.first===name.first&&row.nick===name.nick&&row.last===name.last)&&!startingSolidNameUsed490(name,context))return {name,state};
    }
   }
   const order=[...state.order[gender]];shuffleStartingNames490(order,random);
   const next=freezeState(state.preferredNames,{...state.order,[gender]:Object.freeze(order)});
   for(const index of order){const name=pool[index]!;if((fixedLastName===undefined||name.last===fixedLastName)&&!startingSolidNameUsed490(name,context))return {name,state:next};}
   return {name:drawStartingShuffledName(random,sex,context,fixedLastName),state:next};
  }
 }
 return {name:drawStartingShuffledName(random,sex,context,fixedLastName),state};
}
