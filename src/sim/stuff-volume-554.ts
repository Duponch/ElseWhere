/** Schema 554: the five-metal knife, the four metal sculptures and the Core
 * small-volume rule for silver and gold building costs. */
export const METAL_CRAFTS_SCHEMA_554=554;

/** Core ThingDef.VolumePerUnit is 0.1 for smallVolume stuff (silver, gold) and
 * 1 otherwise; CostListCalculator asks RoundToInt(CostStuffCount/VolumePerUnit),
 * at least one, and StatWorker_MarketValue prices the same count. */
export const isSmallVolumeStuff554=(item:unknown):item is 'silver'|'gold'=>item==='silver'||item==='gold';
export const stuffCount554=(material:unknown,count:number):number=>isSmallVolumeStuff554(material)?Math.max(1,count*10):count;
