import {nativeHumanNameLabel256} from './native-human-identity-256.ts';
import type {Pawn} from './types.ts';

export const MARRIAGE_NAME_SCHEMA_506=506;
const choices=['mans','womans','keep'] as const;
export type MarriageName506=typeof choices[number];

export const marriageNameChoice506=(index:number):MarriageName506=>choices[index]!;
export function validMarriageNameField506(raw:Record<string,unknown>,version:number):boolean {
 const field=Object.getOwnPropertyDescriptor(raw,'marriageName506');
 if(!field)return !('marriageName506' in raw);
 return version>=MARRIAGE_NAME_SCHEMA_506&&field.enumerable===true&&Object.hasOwn(field,'value')
  &&choices.includes(field.value)&&!('mechKind' in raw);
}

function replaceSurname(pawn:Pawn,last:string):void {
 const identity=pawn.nativeHuman!;
 const updated={...identity,name:{...identity.name,last,nickSet:true}};
 const label=nativeHumanNameLabel256(updated);
 if(label.length===0||label.length>80)return;
 pawn.nativeHuman=updated;pawn.name=label;
}

/** Core uses the organizer's choice and ThingID to order same-gender pairs. */
export function applyWeddingSurname506(organizer:Pawn,partner:Pawn):void {
 const choice=organizer.marriageName506;
 if(!choice||choice==='keep')return;
 const first=organizer.nativeHuman,second=partner.nativeHuman;
 // The single names of the local fallback roster and manual renames have no surname.
 if(!first?.name.last||!second?.name.last)return;
 const sameGender=first.gender===second.gender;
 const earlier=(first.sourceThingId382??organizer.id)<(second.sourceThingId382??partner.id);
 const man=(sameGender?earlier:first.gender==='Male')?organizer:partner;
 const woman=(sameGender?!earlier:first.gender==='Female')?organizer:partner;
 const last=(choice==='mans'?man:woman).nativeHuman!.name.last;
 replaceSurname(man,last);replaceSurname(woman,last);
}

export function maybeRestoreBirthSurname506(pawn:Pawn,draw:()=>number):void {
 const identity=pawn.nativeHuman;
 if(!identity?.name.last||identity.birthLastName506===undefined||identity.birthLastName506===identity.name.last)return;
 if(draw()<Math.fround(.6))replaceSurname(pawn,identity.birthLastName506);
}
