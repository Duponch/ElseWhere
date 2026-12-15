/** Schema 619: what Core's Site does to the food a held rescue person carries
 * while nobody comes. The Site ticks its SitePart pawns (WorldObject.DoTick ->
 * ThingOwner.DoTick -> Pawn.Tick), so the inventory rots (CompRottable, every
 * 250 ticks) at the temperature of the Site tile (Thing.AmbientTemperature of
 * a thing held off map) and a thing that rots away is destroyed. Elsewhere
 * keeps the person suspended (note 580) and settles the whole held span when
 * the Site map takes him: one rate per in-game hour, read from the same
 * outdoor temperature as the caravans' provisions. */
import {groupAmbientTemperature256} from './group-provision-age.ts';
import {isPerishable,rotAge,rotRateAtTemperature,ROT_DAYS} from './food-preservation.ts';
import {TICKS_PER_DAY,type MaterialPile,type World} from './types.ts';

export const HELD_ROT_STEP_619=2500;
/** The thermal age of a held food at `tick`, from its suspended age at `heldTick`. */
export function heldRescueRotAge619(root:Pick<World,'tick'|'planet'|'climate'>,tile:number,pile:MaterialPile,heldTick:number,tick:number):number {
 let age=rotAge(pile,heldTick);
 for(let from=heldTick;from<tick;from+=HELD_ROT_STEP_619){
  const to=Math.min(tick,from+HELD_ROT_STEP_619),middle=Math.floor((from+to)/2);
  age+=(to-from)*rotRateAtTemperature(groupAmbientTemperature256(root as World,{tile} as never,middle*10));
 }
 return age;
}
/** A held food whose thermal age reached its shelf life rotted away at the Site. */
export const heldRescueFoodRotted619=(pile:MaterialPile,tick:number):boolean=>isPerishable(pile.item)&&pile.rot!==undefined&&rotAge(pile,tick)>=ROT_DAYS[pile.item]*TICKS_PER_DAY;
