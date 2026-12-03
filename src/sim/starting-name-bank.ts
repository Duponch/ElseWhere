import type {WorldGenerationRandom} from './world-generation-random.ts';

/** Optional data read from the player's installation. It belongs to the
 * chooser and its request, and is never part of a Pawn or saved World. */
export interface StartingNameBank {
 readonly firstMale:readonly string[];readonly firstFemale:readonly string[];
 readonly nickMale:readonly string[];readonly nickFemale:readonly string[];
 readonly nickUnisex:readonly string[];readonly last:readonly string[];
}
export interface StartingNameContext {
 readonly bank:StartingNameBank;
 readonly usedWords:readonly string[];
 readonly usedNicknames:readonly string[];
}
export interface StartingNameTriple {readonly first:string;readonly nick:string;readonly last:string}
const BANK_KEYS=['firstMale','firstFemale','nickMale','nickFemale','nickUnisex','last'] as const;
function record(value:unknown,keys:readonly string[]):value is Record<string,unknown> {
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.getPrototypeOf(value)!==Object.prototype)return false;
 const own=Reflect.ownKeys(value);return own.length===keys.length&&own.every(key=>{
  if(typeof key!=='string'||!keys.includes(key))return false;
  const field=Object.getOwnPropertyDescriptor(value,key)!;
  return field.enumerable&&Object.hasOwn(field,'value');
 });
}
const word=(value:unknown):value is string=>typeof value==='string'&&value.length>0&&value.length<=80&&value.trim()===value&&!/[\u0000-\u001f\u007f-\u009f]/u.test(value);
function words(value:unknown,min:number,max:number):value is readonly string[] {
 if(!Array.isArray(value)||Object.getPrototypeOf(value)!==Array.prototype||value.length<min||value.length>max||Reflect.ownKeys(value).length!==value.length+1)return false;
 for(let i=0;i<value.length;i++){
  const field=Object.getOwnPropertyDescriptor(value,String(i));
  if(!field||!field.enumerable||!Object.hasOwn(field,'value')||!word(field.value))return false;
 }
 return true;
}
export function validStartingNameBank(value:unknown):value is StartingNameBank {
 if(!record(value,BANK_KEYS)||!BANK_KEYS.every(key=>words(value[key],1,10000)))return false;
 const largest=(keys:readonly typeof BANK_KEYS[number][])=>Math.max(...keys.flatMap(key=>(value[key] as string[]).map(name=>name.length)));
 return largest(['firstMale','firstFemale'])+largest(['nickMale','nickFemale','nickUnisex'])+largest(['last'])+6<=80;
}
export function freezeStartingNameBank(value:StartingNameBank):StartingNameBank {
 if(!validStartingNameBank(value))throw Error('Les six listes de noms des candidats sont invalides.');
 return Object.freeze(Object.fromEntries(BANK_KEYS.map(key=>[key,Object.freeze([...value[key]])]))) as unknown as StartingNameBank;
}
export function equalStartingNameBank(a:StartingNameBank,b:StartingNameBank):boolean {
 return BANK_KEYS.every(key=>a[key].length===b[key].length&&a[key].every((value,index)=>value===b[key][index]));
}
export function validStartingNameContext(value:unknown):value is StartingNameContext {
 return record(value,['bank','usedWords','usedNicknames'])&&validStartingNameBank(value.bank)&&words(value.usedWords,0,24)&&words(value.usedNicknames,0,8);
}
export function equalStartingNameContext(a:StartingNameContext|undefined,b:StartingNameContext|undefined):boolean {
 return a===b||!!a&&!!b&&equalStartingNameBank(a.bank,b.bank)
  &&a.usedWords.length===b.usedWords.length&&a.usedWords.every((value,index)=>value===b.usedWords[index])
  &&a.usedNicknames.length===b.usedNicknames.length&&a.usedNicknames.every((value,index)=>value===b.usedNicknames[index]);
}
export function startingNameContext(bank:StartingNameBank,usedWords:readonly string[],usedNicknames:readonly string[]):StartingNameContext {
 const context={bank,usedWords:Object.freeze([...usedWords]),usedNicknames:Object.freeze([...usedNicknames])};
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
export const startingNameLabel=({first,nick,last}:StartingNameTriple):string=>nick===first||nick===last?first+' '+last:first+' « '+nick+' » '+last;
