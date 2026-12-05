export const SLEEP_CLAMOR_SCHEMA_545=545;

function field(pawn:object,key:string,version:number,max:number):boolean {
 if(!(key in pawn))return true;
 const d=Object.getOwnPropertyDescriptor(pawn,key);
 return version>=SLEEP_CLAMOR_SCHEMA_545&&!!d?.enumerable&&Object.hasOwn(d,'value')&&Number.isSafeInteger(d.value)&&d.value>=1&&d.value<=max;
}

/** Absence is the original zero before the pawn's first physical step. */
export function validSleepClamor545(pawn:unknown,version:number,core:number):boolean {
 return !!pawn&&typeof pawn==='object'&&field(pawn,'stepsUntilClamor545',version,12)&&field(pawn,'lastSleepClamorCore545',version,core);
}
