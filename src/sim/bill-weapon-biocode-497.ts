import type {MaterialPile} from './types.ts';

export const BILL_WEAPON_BIOCODE_SCHEMA_497=497;
export type BillWeaponBiocode497='coded-only'|'uncoded-only'|'neither';

export function supportsBillWeaponBiocode497(recipe:unknown):boolean {
 return recipe==='smelt-or-destroy'||recipe==='smelt-weapon'||recipe==='destroy-weapon'||recipe==='burn-weapon';
}
export function validBillWeaponBiocode497(value:unknown):value is BillWeaponBiocode497 {
 return value==='coded-only'||value==='uncoded-only'||value==='neither';
}
export function billWeaponBiocode497(coded:boolean,uncoded:boolean):BillWeaponBiocode497|undefined {
 if(coded)return uncoded?undefined:'coded-only';
 return uncoded?'uncoded-only':'neither';
}
/** Ordinary ThingDef, hit point and quality filters keep their own checks. */
export function billAllowsWeaponBiocode497(filter:BillWeaponBiocode497|undefined,pile:MaterialPile):boolean {
 if(filter===undefined||pile.kind!=='weapon')return true;
 if(filter==='neither')return false;
 return (filter==='coded-only')===(pile.weapon?.biocode495!==undefined);
}
