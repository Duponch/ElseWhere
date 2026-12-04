import type {MaterialPile} from './types.ts';

export const WEAPON_BIOCODING_SCHEMA_495=495;
/** Core keeps the last full label even after its actual pawn is discarded. */
export interface WeaponBiocode495 {pawnId:number|null;label:string}
const weapons=new Set([
 'revolver','autopistol','machine-pistol','incendiary-launcher','smoke-launcher','emp-launcher',
 'bolt-action-rifle','pump-shotgun','chain-shotgun','heavy-smg','lmg','assault-rifle','sniper-rifle',
 'minigun','charge-rifle','charge-lance','triple-rocket-launcher','doomsday-rocket-launcher',
]);
export const weaponCanBeBiocoded495=(item:unknown):boolean=>typeof item==='string'&&weapons.has(item);
const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype;
export function validWeaponBiocode495(value:unknown,version:number,item:unknown,nextId=Infinity):value is WeaponBiocode495 {
 if(version<WEAPON_BIOCODING_SCHEMA_495||!weaponCanBeBiocoded495(item)||!plain(value)||Reflect.ownKeys(value).length!==2)return false;
 for(const key of ['pawnId','label']){const field=Object.getOwnPropertyDescriptor(value,key);if(!field?.enumerable||!Object.hasOwn(field,'value'))return false;}
 return (value.pawnId===null||Number.isSafeInteger(value.pawnId)&&Number(value.pawnId)>0&&Number(value.pawnId)<nextId)
  &&typeof value.label==='string'&&value.label.length>0&&value.label.length<=180&&value.label.trim()===value.label&&!/[\u0000-\u001f\u007f-\u009f]/u.test(value.label);
}
export function validWeaponBiocodeField495(weapon:object,version:number,item:unknown,nextId?:number):boolean {
 if(!('biocode495' in weapon))return true;
 const field=Object.getOwnPropertyDescriptor(weapon,'biocode495');
 return !!field?.enumerable&&Object.hasOwn(field,'value')&&validWeaponBiocode495(field.value,version,item,nextId);
}
export function weaponBiocodeRefusal495(pile:Pick<MaterialPile,'weapon'>,pawnId:number):string|undefined {
 const code=pile.weapon?.biocode495;
 return code&&code.pawnId!==pawnId?`Cette arme est liée à ${code.label}.`:undefined;
}
