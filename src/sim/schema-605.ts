/** Schema 605: carried human corpses are eaten on the road as in Core 1.6.4871
 * (ThingDefGenerator_Corpses, CaravanPawnsNeedsUtility, Corpse.Destroy). */
export const SCHEMA_605=605;
export const caravanHumanCorpseMeals605=(version:unknown):boolean=>Number(version)>=SCHEMA_605;
