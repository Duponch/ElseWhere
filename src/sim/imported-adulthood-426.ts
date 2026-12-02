import {CORE_BACKSTORIES_370,isCoreBackstoryId370,type CoreBackstoryId370} from './core-backstories-370.ts';
import {BACKGROUND_ADULT_MIN_TICKS} from './colonist-backgrounds.ts';

/** A source adulthood loaded by Pawn_StoryTracker.ExposeData before the
 * generator's twenty-year threshold. This receipt never grants a story to a
 * newly generated pawn, and remains bound to that exact existing definition.
 * biologicalTicks is floor of the serialized Core age, independent of any
 * provisional age clamp used while the native identity is being admitted. */
export interface ImportedAdulthood426 {def:CoreBackstoryId370;biologicalTicks:number}
export function validImportedAdulthood426(value:unknown,adulthood:unknown,version:number,currentAge:number):value is ImportedAdulthood426 {
  if(version<426||!value||typeof value!=='object'||Array.isArray(value)||Object.getPrototypeOf(value)!==Object.prototype)return false;
  const p=value as ImportedAdulthood426;
  return Reflect.ownKeys(value).length===2&&Object.hasOwn(value,'def')&&Object.hasOwn(value,'biologicalTicks')
    &&p.def===adulthood&&isCoreBackstoryId370(p.def)&&CORE_BACKSTORIES_370[p.def].slot==='adulthood'
    &&Number.isSafeInteger(p.biologicalTicks)&&p.biologicalTicks>=0&&p.biologicalTicks<BACKGROUND_ADULT_MIN_TICKS
    &&Number.isSafeInteger(currentAge)&&p.biologicalTicks<=currentAge;
}
