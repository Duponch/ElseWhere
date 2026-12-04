import type {StartingNameTriple} from './starting-name-bank.ts';
import type {Pawn} from './types.ts';

/** A transient generation receipt. Native triples keep their fields. The
 * original Elsewhere leader constructor owns one undivided display name. */
export type StartingWorldName491={readonly ownerId:number;readonly kind:'single';readonly value:string}
 |{readonly ownerId:number;readonly kind:'triple';readonly name:StartingNameTriple};
const plain=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype;
const word=(value:unknown,empty=false):value is string=>typeof value==='string'&&(empty||value.length>0)&&value.length<=80&&value.trim()===value&&!/[\u0000-\u001f\u007f-\u009f]/u.test(value);
const fields=(value:Record<string,unknown>,keys:readonly string[])=>Reflect.ownKeys(value).length===keys.length&&keys.every(key=>{
 const field=Object.getOwnPropertyDescriptor(value,key);return !!field?.enumerable&&Object.hasOwn(field,'value');
});
export function validStartingWorldNames491(value:unknown):value is readonly StartingWorldName491[] {
 if(!Array.isArray(value)||Object.getPrototypeOf(value)!==Array.prototype||value.length>128||Reflect.ownKeys(value).length!==value.length+1)return false;
 const ids=new Set<number>();
 for(let index=0;index<value.length;index++){
  const field=Object.getOwnPropertyDescriptor(value,String(index));if(!field?.enumerable||!Object.hasOwn(field,'value'))return false;
  const row:unknown=field.value;
  if(!plain(row))return false;
  const kind=Object.getOwnPropertyDescriptor(row,'kind')?.value;
  if(kind==='single'){if(!fields(row,['ownerId','kind','value'])||!word(row.value))return false;}
  else if(kind==='triple'){
   if(!fields(row,['ownerId','kind','name'])||!plain(row.name)||!fields(row.name,['first','nick','last'])||!word(row.name.first,true)||!word(row.name.nick)||!word(row.name.last,true))return false;
  }else return false;
  if(!Number.isSafeInteger(row.ownerId)||Number(row.ownerId)<1||ids.has(Number(row.ownerId)))return false;
  ids.add(Number(row.ownerId));
 }
 return true;
}
export function freezeStartingWorldNames491(value:readonly StartingWorldName491[]):readonly StartingWorldName491[] {
 if(!validStartingWorldNames491(value))throw Error('Le registre des noms du monde est invalide.');
 if(Object.isFrozen(value)&&value.every(row=>Object.isFrozen(row)&&(row.kind==='single'||Object.isFrozen(row.name))))return value;
 return Object.freeze(value.map(row=>Object.freeze(row.kind==='single'?{...row}:{...row,name:Object.freeze({...row.name})})));
}
export function equalStartingWorldNames491(a:readonly StartingWorldName491[]|undefined,b:readonly StartingWorldName491[]|undefined):boolean {
 return a===b||!!a&&!!b&&a.length===b.length&&a.every((row,index)=>{
  const other=b[index]!;
  if(row.ownerId!==other.ownerId)return false;
  if(row.kind==='single')return other.kind==='single'&&row.value===other.value;
  return other.kind==='triple'&&row.name.first===other.name.first&&row.name.nick===other.name.nick&&row.name.last===other.name.last;
 });
}
/** The prepared world currently owns only its faction leaders. Read the
 * actual typed identity when it exists; never split an original label. */
export function captureStartingWorldNames491(people:readonly Pawn[]):readonly StartingWorldName491[] {
 return freezeStartingWorldNames491(people.map(p=>p.nativeHuman?{ownerId:p.id,kind:'triple' as const,name:{first:p.nativeHuman.name.first,nick:p.nativeHuman.name.nick,last:p.nativeHuman.name.last}}:
  {ownerId:p.id,kind:'single' as const,value:p.name}));
}
export const startingWorldWordUsed491=(word:string,names:readonly StartingWorldName491[]|undefined):boolean=>names?.some(row=>row.kind==='single'?row.value===word:row.name.first===word||row.name.nick===word||row.name.last===word)===true;
export const startingWorldNickUsed491=(nick:string,names:readonly StartingWorldName491[]|undefined):boolean=>names?.some(row=>row.kind==='triple'&&row.name.nick===nick)===true;
export const startingWorldNameUsed491=(name:StartingNameTriple,names:readonly StartingWorldName491[]|undefined):boolean=>names?.some(row=>row.kind==='single'?row.value===name.nick:row.name.nick===name.nick||row.name.first===name.first&&row.name.last===name.last)===true;
