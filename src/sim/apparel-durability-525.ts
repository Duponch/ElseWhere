import {APPAREL,type ApparelItem} from './apparel-definitions.ts';

export const NATIVE_APPAREL_DURABILITY_SCHEMA_525=525;
export interface ApparelMaximum525 {readonly maximum525?:number}
const correctedMaterials=new Set(['plainleather','bluefur','camelhide','dog-leather','bear-leather','panthera-fur','pig-leather','wolf-leather','devilstrand']);
/** These historical products missed MaxHitPoints' roundToFiveOver=200.
 * Retain the existing catalogue for old Things and record native maxima at
 * actual manufacture or import. Other families already have their Core max. */
export function nativeApparelMaximum525(item:ApparelItem):number|undefined {
 const definition=APPAREL[item];
 if(!definition.material||!correctedMaterials.has(definition.material))return;
 return definition.family==='parka'?235:definition.family==='jacket'?210:undefined;
}
export function apparelBirthDurability525(item:ApparelItem,version:number):{hitPoints:number;maximum525?:number} {
 const maximum=version>=NATIVE_APPAREL_DURABILITY_SCHEMA_525?nativeApparelMaximum525(item):undefined;
 return maximum===undefined?{hitPoints:APPAREL[item].hitPoints}:{hitPoints:maximum,maximum525:maximum};
}
/** The absence of a birth receipt retains the old Thing's denominator. */
export function apparelMaximum525(item:ApparelItem,state:object|undefined):number {
 return (state as ApparelMaximum525|undefined)?.maximum525??APPAREL[item].hitPoints;
}
export function validApparelMaximum525(item:ApparelItem,state:object,version:number):boolean {
 const field=Object.getOwnPropertyDescriptor(state,'maximum525');
 if(!field)return !('maximum525'in state);
 return version>=NATIVE_APPAREL_DURABILITY_SCHEMA_525&&field.enumerable===true&&Object.hasOwn(field,'value')
  &&field.value!==undefined&&field.value===nativeApparelMaximum525(item);
}
