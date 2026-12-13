/** Schema 595: human corpses travel in caravans as in Core 1.6.4871
 * (CaravanFormingUtility.AllReachableColonyItems, Caravan.Notify_MemberDied,
 * CaravanInventoryUtility.GiveThing, StatPart_GearAndInventoryMass). */
export const SCHEMA_595=595;
export const caravanHumanCorpses595=(version:unknown):boolean=>Number(version)>=SCHEMA_595;
