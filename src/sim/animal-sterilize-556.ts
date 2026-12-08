import type {MedicalRecord} from './injury-types.ts';

/** Schema 556: Core Sterilize (RecipeDef, SurgeryFlesh, Recipe_AddHediff) on
 * animals, given by AnimalThingBase. No ingredient, Medicine 3, work 500,
 * surgeryIgnoreEnvironment: neither the bed nor the room changes the chance,
 * and with no consumed medicine SurgeryOutcomeComp_MedicineQuality reads 1.
 * Success adds the whole-body Sterilized hediff (preventsPregnancy). Then
 * Pawn.Sterile() is true: JobGiver_Mate gives a sterile male nothing,
 * PawnUtility.FertileMateTarget refuses a sterile female, PawnUtility.Mated
 * makes no pregnancy, and CompEggLayer is inactive (no progress, no egg).
 * A pregnancy already under way continues. Medical care only filters
 * medicine (WorkGiver_DoBill), so it never blocks this ingredient-free bill. */
export const STERILIZE_SCHEMA_556=556;
export const STERILIZE_WORK_556=500;
export const STERILIZE_MEDICINE_SKILL_556=3;
export const animalSterile556=(health:Pick<MedicalRecord,'sterilized556'>|undefined):boolean=>health?.sterilized556===true;
