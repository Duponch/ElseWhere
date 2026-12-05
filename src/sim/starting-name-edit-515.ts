import {nativeHumanNameLabel256,type NativeHumanIdentity256} from './native-human-identity-256.ts';

/** Creation's three inputs, after CharacterCardUtility's empty-nick fallback. */
export interface StartingNameEdit515 {readonly first:string;readonly nick:string;readonly last:string;readonly nickSet:boolean}
const part=(value:unknown,max:number):value is string=>typeof value==='string'&&value.length<=max&&value.trim()===value&&/^[\p{L}0-9 '\-.]*$/u.test(value);
export function validStartingNameEdit515(value:unknown):value is StartingNameEdit515 {
 if(!value||typeof value!=='object'||Object.getPrototypeOf(value)!==Object.prototype||Reflect.ownKeys(value).length!==4)return false;
 for(const key of ['first','nick','last','nickSet']){const field=Object.getOwnPropertyDescriptor(value,key);if(!field?.enumerable||!Object.hasOwn(field,'value'))return false;}
 const name=value as StartingNameEdit515;
 return part(name.first,12)&&part(name.nick,16)&&part(name.last,12)&&typeof name.nickSet==='boolean'&&!!(name.first||name.nick||name.last)
  &&(name.nickSet?!!name.nick:!name.first&&name.nick===name.last);
}
export function startingNameEdit515(first:string,nick:string,last:string):StartingNameEdit515 {
 first=first.trim();nick=nick.trim()||first;last=last.trim();
 const name={first,nick:nick||last,last,nickSet:!!nick};
 if(!validStartingNameEdit515(name))throw Error('Prénom et nom : 12 caractères ; surnom : 16. Utilisez des lettres, chiffres, espaces, apostrophes, points ou tirets.');
 return Object.freeze(name);
}
export const equalStartingNameEdit515=(a:StartingNameEdit515|undefined,b:StartingNameEdit515|undefined):boolean=>a===b||!!a&&!!b&&a.first===b.first&&a.nick===b.nick&&a.last===b.last&&a.nickSet===b.nickSet;
export function applyStartingNameEdit515(pawn:{name:string;nativeHuman?:NativeHumanIdentity256},name:StartingNameEdit515):void {
 if(!validStartingNameEdit515(name)||!pawn.nativeHuman?.startingName496)throw Error('Le nom complet exige la personne native du départ.');
 pawn.nativeHuman={...pawn.nativeHuman,name:{...name}};
 pawn.name=nativeHumanNameLabel256(pawn.nativeHuman);
}
