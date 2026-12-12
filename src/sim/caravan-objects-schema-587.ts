/** Schema 587 (CaravanFormingUtility.AllReachableColonyItems): a caravan
 * loads every haulable Item, corpses and unfinished things included
 * (ThingDef.canLoadIntoCaravan is true for every Core def). This leaf module
 * holds only the schema guard, for the record validators. */
export const CARAVAN_OBJECTS_SCHEMA_587=587;
export const caravanObjects587=(version:unknown):boolean=>Number(version)>=CARAVAN_OBJECTS_SCHEMA_587;
/** Owner of a corpse or workpiece record: a caravan member's inventory is
 * admitted from 587, beside the ground and a carrying pawn. */
export const caravanObjectOwnerType587=(type:unknown,version:number):boolean=>type==='ground'||type==='pawn'||caravanObjects587(version)&&type==='inventory';
