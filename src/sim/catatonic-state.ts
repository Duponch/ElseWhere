import type {MedicalRecord} from './injury-types.ts';

/** Schema of the mood drug binges and the catatonic breakdown (Core extreme
 * and major breaks; drug-binges-mood, catatonic-breakdown). Kept free of
 * imports: the medical record validator and evolution read it. */
export const SCHEMA_BINGES_CATATONIA=600;
export const isCatatonicSchema=(version:number):boolean=>Number(version)>=SCHEMA_BINGES_CATATONIA;
/** CatatonicBreakdown HediffComp_Disappears: 100000~300000 ticks. */
export const CATATONIC_MIN_CORE=100000,CATATONIC_MAX_CORE=300000;
/** The longest the condition may still last, in the record's local ticks. */
export const CATATONIC_MAX_LOCAL=CATATONIC_MAX_CORE/10;
/** HediffComp_Disappears at the record's clinical time. True when the
 * condition ended in this interval. */
export function expireCatatonicBreakdown(record:MedicalRecord,toTick:number):boolean {
  if(record.catatonic600===undefined||toTick<record.catatonic600)return false;
  delete record.catatonic600;return true;
}
