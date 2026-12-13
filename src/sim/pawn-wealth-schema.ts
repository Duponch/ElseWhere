/** Save format: colony wealth samples carry the pawns' MarketValue
 * (pawn-market-value.ts; colony-economy-save.ts admits pawnsKnown above zero)
 * from this schema. Kept apart so the save validator imports no pricing code. */
export const PAWN_WEALTH_SCHEMA=603;
export const isPawnWealthSchema=(version:unknown):boolean=>Number(version)>=PAWN_WEALTH_SCHEMA;
