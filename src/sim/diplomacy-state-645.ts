import {isCaravanTraderKind332,type CaravanTraderKind332} from './trader-caravans-332.ts';

/** Schema 645: diplomacy and goodwill as in Core 1.6 (Faction.cs,
 * FactionDialogMaker.RequestTraderOption, FactionGiftUtility). Facts and
 * constants read from the decompiled code; nothing copied. */
export const DIPLOMACY_SCHEMA_645=645;
export const isDiplomacy645=(version:unknown):boolean=>Number(version)>=DIPLOMACY_SCHEMA_645;

/** Faction.CheckReachNaturalGoodwill: outside natural ±50, one step every
 * 3,000,000 ticks (50 days), at most 10 goodwill toward the range. */
export const NATURAL_GOODWILL_RANGE_645=50;
export const NATURAL_GOODWILL_INTERVAL_CORE_645=3000000;
export const NATURAL_GOODWILL_STEP_645=10;
/** Faction.GetGoodwillGainForExit: healthy +12, faction leader +40, plus one
 * per tend by the player up to 10; a friendly exit needs at least 4. */
export const EXIT_HEALTHY_GAIN_645=12;
export const EXIT_LEADER_GAIN_645=40;
export const EXIT_TEND_CAP_645=10;
export const FRIENDLY_EXIT_MIN_GAIN_645=4;
/** RequestTraderOption: -15 goodwill, a caravan queued 120,000 ticks later
 * (retried for 240,000 ticks), and a new request after 240,000 ticks. */
export const TRADER_REQUEST_COST_645=-15;
export const TRADER_REQUEST_DELAY_CORE_645=120000;
export const TRADER_REQUEST_RETRY_CORE_645=240000;
export const TRADER_REQUEST_COOLDOWN_CORE_645=240000;
/** IncidentQueue retries a queued incident on one tick in 833. */
export const QUEUED_INCIDENT_RETRY_PERIOD_645=833;

export interface QueuedTrader645 {fireCore:number;traderKind:CaravanTraderKind332;mapId:number}
/** Per-faction state, on the actual faction instance. Each member is absent
 * by default: no timer, no request ever made, nothing queued. */
export interface FactionDiplomacy645 {naturalSinceCore?:number;lastTraderRequestCore?:number;queuedTrader?:QueuedTrader645}

/** Save shape of FactionDiplomacy645 (refused below schema 645). */
export function validFactionDiplomacy645(value:unknown,version:number,coreNow:number,player:boolean):boolean {
 if(!isDiplomacy645(version)||player||!value||typeof value!=='object'||Array.isArray(value)||Object.getPrototypeOf(value)!==Object.prototype)return false;
 const v=value as Record<string,unknown>,keys=Object.keys(v);
 if(!keys.length||keys.some(k=>!['naturalSinceCore','lastTraderRequestCore','queuedTrader'].includes(k)))return false;
 const core=(x:unknown)=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=0&&x<=coreNow;
 if('naturalSinceCore'in v&&!core(v.naturalSinceCore))return false;
 if('lastTraderRequestCore'in v&&!core(v.lastTraderRequestCore))return false;
 if('queuedTrader'in v){
  const q=v.queuedTrader as Record<string,unknown>;
  if(!q||typeof q!=='object'||Array.isArray(q)||Object.keys(q).length!==3||!isCaravanTraderKind332(q.traderKind)||typeof q.mapId!=='number'||!Number.isSafeInteger(q.mapId)||q.mapId<0
   ||typeof q.fireCore!=='number'||!Number.isSafeInteger(q.fireCore)||q.fireCore<0||q.fireCore>coreNow+TRADER_REQUEST_DELAY_CORE_645)return false;
 }
 return true;
}
