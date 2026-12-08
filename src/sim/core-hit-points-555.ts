/** Core MaxHitPoints (StatDef): roundValue with Mathf.Round (midpoint to even)
 * and roundToFiveOver 200. Before schema 555 some stuffed buildings kept a
 * plain round above 200 (a stone door at 272 instead of 270); their saves still
 * validate with those values and migration 554 bounds any damage beyond the new
 * maximum. */
export const CORE_HIT_POINTS_SCHEMA_555=555;
const even=(value:number):number=>{const lower=Math.floor(value);return value-lower===.5?lower+lower%2:Math.round(value);};
/** Base × Stuff factor. Values of 200 or less keep the historical round. */
export function stuffedHitPoints555(base:number,factor:number,version:number):number {
  const raw=base*factor;
  if(version<CORE_HIT_POINTS_SCHEMA_555||!(raw>200))return Math.round(raw);
  return even(Math.fround(Math.fround(Math.fround(base)*Math.fround(factor))/5))*5;
}
/** An integer table value (already per material) above 200, on the Core quantum. */
export const roundedFive555=(hp:number,version:number):number=>version>=CORE_HIT_POINTS_SCHEMA_555&&hp>200?even(hp/5)*5:hp;
