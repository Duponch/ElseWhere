export const SLEEP_CLAMOR_SCHEMA_545=545;

function field(pawn:object,key:string,version:number,max:number):boolean {
 if(!(key in pawn))return true;
 const d=Object.getOwnPropertyDescriptor(pawn,key);
 return version>=SLEEP_CLAMOR_SCHEMA_545&&!!d?.enumerable&&Object.hasOwn(d,'value')&&Number.isSafeInteger(d.value)&&d.value>=1&&d.value<=max;
}

const SLEEP_CLAMOR_KEYS_545:readonly string[]=['stepsUntilClamor545','lastSleepClamorCore545'],NO_KEYS:readonly string[]=[];
/** The two optional Pawn fields, for every passive holder's key list (caravan
 * members, lost and departed people, faction leaders). Their values are
 * checked by validSleepClamor545, directly or through the Pawn record shape. */
export const sleepClamorKeys545=(version:number):readonly string[]=>version>=SLEEP_CLAMOR_SCHEMA_545?SLEEP_CLAMOR_KEYS_545:NO_KEYS;

/** Absence is the original zero before the pawn's first physical step. */
export function validSleepClamor545(pawn:unknown,version:number,core:number):boolean {
 return !!pawn&&typeof pawn==='object'&&field(pawn,'stepsUntilClamor545',version,12)&&field(pawn,'lastSleepClamorCore545',version,core);
}
