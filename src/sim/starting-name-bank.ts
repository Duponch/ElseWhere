import type {WorldGenerationRandom} from './world-generation-random.ts';
import {CORE_SOLID_BACKSTORY_FACTS_487,isCoreSolidBackstoryId487,type CoreSolidBackstoryId487} from './core-solid-backstory-facts-487.ts';

/** Optional data read from the player's installation. It belongs to the
 * chooser and its request, and is never part of a Pawn or saved World. */
export interface StartingNameBank {
 readonly firstMale:readonly string[];readonly firstFemale:readonly string[];
 readonly nickMale:readonly string[];readonly nickFemale:readonly string[];
 readonly nickUnisex:readonly string[];readonly last:readonly string[];
 readonly solidBios487?:readonly StartingSolidBio487[];
}
export interface StartingNameContext {
 readonly bank:StartingNameBank;
 readonly usedWords:readonly string[];
 readonly usedNicknames:readonly string[];
 readonly usedFullNames487?:readonly (readonly [string,string])[];
}
export interface StartingNameTriple {readonly first:string;readonly nick:string;readonly last:string}
export interface StartingSolidBio487 {
 readonly childhood:CoreSolidBackstoryId487;readonly adulthood:CoreSolidBackstoryId487;
 readonly gender:'male'|'female'|'either';readonly rare:boolean;readonly pirateKing:boolean;
 readonly name:StartingNameTriple;
}
const BANK_KEYS=['firstMale','firstFemale','nickMale','nickFemale','nickUnisex','last'] as const;
function record(value:unknown,keys:readonly string[],optional:readonly string[]=[]):value is Record<string,unknown> {
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.getPrototypeOf(value)!==Object.prototype)return false;
 return keys.every(key=>Object.hasOwn(value,key))&&Reflect.ownKeys(value).every(key=>{
  if(typeof key!=='string'||!keys.includes(key)&&!optional.includes(key))return false;
  const field=Object.getOwnPropertyDescriptor(value,key)!;
  return field.enumerable&&Object.hasOwn(field,'value');
 });
}
const word=(value:unknown):value is string=>typeof value==='string'&&value.length>0&&value.length<=80&&value.trim()===value&&!/[\u0000-\u001f\u007f-\u009f]/u.test(value);
const namePart=(value:unknown):value is string=>value===''||word(value);
function solidName(value:unknown):value is StartingNameTriple {
 return record(value,['first','nick','last'])&&namePart(value.first)&&word(value.nick)&&namePart(value.last)
  &&word(startingNameLabel({first:value.first,nick:value.nick,last:value.last}));
}
function dense(value:unknown,min:number,max:number,entry:(row:unknown)=>boolean):boolean {
 if(!Array.isArray(value)||Object.getPrototypeOf(value)!==Array.prototype||value.length<min||value.length>max||Reflect.ownKeys(value).length!==value.length+1)return false;
 for(let i=0;i<value.length;i++){
  const field=Object.getOwnPropertyDescriptor(value,String(i));
  if(!field||!field.enumerable||!Object.hasOwn(field,'value')||!entry(field.value))return false;
 }
 return true;
}
function solidBio(value:unknown):value is StartingSolidBio487 {
 return record(value,['childhood','adulthood','gender','rare','pirateKing','name'])&&isCoreSolidBackstoryId487(value.childhood)&&isCoreSolidBackstoryId487(value.adulthood)
  &&CORE_SOLID_BACKSTORY_FACTS_487[value.childhood].solidBioRoles.includes('childhood')&&CORE_SOLID_BACKSTORY_FACTS_487[value.adulthood].solidBioRoles.includes('adulthood')
  &&(value.gender==='male'||value.gender==='female'||value.gender==='either')&&typeof value.rare==='boolean'&&typeof value.pirateKing==='boolean'&&solidName(value.name);
}
function words(value:unknown,min:number,max:number):value is readonly string[] {
 if(!Array.isArray(value)||Object.getPrototypeOf(value)!==Array.prototype||value.length<min||value.length>max||Reflect.ownKeys(value).length!==value.length+1)return false;
 for(let i=0;i<value.length;i++){
  const field=Object.getOwnPropertyDescriptor(value,String(i));
  if(!field||!field.enumerable||!Object.hasOwn(field,'value')||!word(field.value))return false;
 }
 return true;
}
export function validStartingNameBank(value:unknown):value is StartingNameBank {
 if(!record(value,BANK_KEYS,['solidBios487'])||!BANK_KEYS.every(key=>words(value[key],1,10000))
  ||Object.hasOwn(value,'solidBios487')&&!dense(value.solidBios487,1,308,solidBio))return false;
 const largest=(keys:readonly typeof BANK_KEYS[number][])=>Math.max(...keys.flatMap(key=>(value[key] as string[]).map(name=>name.length)));
 return largest(['firstMale','firstFemale'])+largest(['nickMale','nickFemale','nickUnisex'])+largest(['last'])+6<=80;
}
export function freezeStartingNameBank(value:StartingNameBank):StartingNameBank {
 if(!validStartingNameBank(value))throw Error('Les six listes de noms des candidats sont invalides.');
 return Object.freeze({...Object.fromEntries(BANK_KEYS.map(key=>[key,Object.freeze([...value[key]])])),
  ...value.solidBios487?{solidBios487:Object.freeze(value.solidBios487.map(bio=>Object.freeze({...bio,name:Object.freeze({...bio.name})})))}:{},
 }) as unknown as StartingNameBank;
}
export function equalStartingNameBank(a:StartingNameBank,b:StartingNameBank):boolean {
 return a===b||BANK_KEYS.every(key=>a[key].length===b[key].length&&a[key].every((value,index)=>value===b[key][index]))
  &&a.solidBios487?.length===b.solidBios487?.length&&(!a.solidBios487||a.solidBios487.every((bio,index)=>{
   const other=b.solidBios487![index]!;
   return bio.childhood===other.childhood&&bio.adulthood===other.adulthood&&bio.gender===other.gender&&bio.rare===other.rare&&bio.pirateKing===other.pirateKing
    &&bio.name.first===other.name.first&&bio.name.nick===other.name.nick&&bio.name.last===other.name.last;
  }));
}
export function validStartingNameContext(value:unknown):value is StartingNameContext {
 return record(value,['bank','usedWords','usedNicknames'],['usedFullNames487'])&&validStartingNameBank(value.bank)&&words(value.usedWords,0,24)&&words(value.usedNicknames,0,8)
  &&(value.bank.solidBios487!==undefined?dense(value.usedFullNames487,0,8,pair=>dense(pair,2,2,namePart)):!Object.hasOwn(value,'usedFullNames487'));
}
export function equalStartingNameContext(a:StartingNameContext|undefined,b:StartingNameContext|undefined):boolean {
 return a===b||!!a&&!!b&&equalStartingNameBank(a.bank,b.bank)
  &&a.usedWords.length===b.usedWords.length&&a.usedWords.every((value,index)=>value===b.usedWords[index])
  &&a.usedNicknames.length===b.usedNicknames.length&&a.usedNicknames.every((value,index)=>value===b.usedNicknames[index])
  &&a.usedFullNames487?.length===b.usedFullNames487?.length&&(!a.usedFullNames487||a.usedFullNames487.every(([first,last],i)=>first===b.usedFullNames487![i]![0]&&last===b.usedFullNames487![i]![1]));
}
export function startingNameContext(bank:StartingNameBank,usedWords:readonly string[],usedNicknames:readonly string[],usedFullNames:readonly (readonly [string,string])[]=[]):StartingNameContext {
 const context={bank,usedWords:Object.freeze([...usedWords]),usedNicknames:Object.freeze([...usedNicknames]),
  ...bank.solidBios487?{usedFullNames487:Object.freeze(usedFullNames.map(pair=>Object.freeze([...pair] as [string,string])))}:{},
 };
 if(!validStartingNameContext(context))throw Error('Le contexte des noms des candidats est invalide.');
 return Object.freeze(context);
}
/** The shuffled HumanStandard branch of Core's NameBank/NameTriple. Solid
 * biographies and solid player names need their own represented catalogues.
 * The caller enters this branch directly, with no fabricated solid draws. */
export function drawStartingShuffledName(random:Pick<WorldGenerationRandom,'value'|'integer'>,sex:'male'|'female',context:StartingNameContext):StartingNameTriple {
 const {bank,usedWords,usedNicknames}=context;
 const pick=(names:readonly string[])=>{
  let selected='';
  for(let attempt=0;attempt<=50;attempt++){
   selected=names[random.integer(0,names.length)]!;
   if(!usedWords.includes(selected))return selected;
  }
  return selected;
 };
 const first=pick(sex==='male'?bank.firstMale:bank.firstFemale),last=pick(bank.last);
 let nick='';
 for(let attempt=0;attempt<50;attempt++){
  if(random.value()<Math.fround(.15))nick=pick(random.value()<Math.fround(.8)?bank.nickUnisex:sex==='male'?bank.nickMale:bank.nickFemale);
  else nick=random.value()<.5?first:last;
  if(!usedNicknames.includes(nick))break;
 }
 return {first,nick,last};
}
export const startingNameLabel=({first,nick,last}:StartingNameTriple):string=>nick===first||nick===last?[first,last].filter(Boolean).join(' '):[first,'« '+nick+' »',last].filter(Boolean).join(' ');
