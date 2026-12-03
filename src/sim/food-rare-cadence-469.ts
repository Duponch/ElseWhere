import {isPerishable,ROT_DAYS,rotAge} from './food-preservation.ts';
import {TICKS_PER_DAY,type MaterialPile} from './types.ts';

/** TickList.BucketOf uses Thing.GetHashCode, which is the native thing ID. */
export const rareFoodBucket469=(id:number):number=>Math.abs(id)%250;
export const rareFoodDue469=(id:number,core:number):boolean=>core%250===rareFoodBucket469(id);
export function lastRareFoodCore469(id:number,core:number):number|undefined {
  const last=core-(core%250-rareFoodBucket469(id)+250)%250;
  return last<0?undefined:last;
}
/** Historical analytical exposure remains the reader contract. Its terminal
 * state may wait only until the FIRST real Rare deadline after crossing. The
 * pre-expiry anchor is retained, so validation never invents thermal history. */
export function pendingRareFoodExpiry469(pile:MaterialPile,tick:number,core:number):boolean {
  if(pile.kind==='corpse'||pile.egg||!pile.rot||!isPerishable(pile.item))return false;
  const limit=ROT_DAYS[pile.item]*TICKS_PER_DAY;
  if(pile.rot.progress>=limit||rotAge(pile,tick)<limit)return false;
  const last=lastRareFoodCore469(pile.id,core);
  return last===undefined||rotAge(pile,Math.floor(last/10))<limit;
}
