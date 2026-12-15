/** Schema 580: the possessions of a person held by a rescue Site. Elsewhere
 * keeps a person held by a Site suspended from heldAtCore (needs, health and
 * possessions frozen, as every held world person since schema 259), so the
 * captive's food is frozen with him and resumes on the real Site map.
 * Declared adaptation: in Core the Site ticks its SitePart pawns
 * (WorldObject.DoTick -> ThingOwner.DoTick), so their inventory rots at the
 * Site tile's temperature (TickRare) and their hunger is reset to 0.8. Kept
 * apart from the gear generator so that save validation does not import the
 * birth graph. */
import {TICKS_PER_DAY,type MaterialPile} from './types.ts';
import {isPerishable,rotAge,ROT_DAYS} from './food-preservation.ts';
import {BIRTH_GEAR_SCHEMA_580} from './trader-kinds-575.ts';

/** Schema 619 (a behaviour change for every save): Core's SitePart.SitePartTickInterval and ImportantPawnComp.CompTick set the food need of every pawn a Site holds to 0.8 at each interval, whatever else is ticked. Elsewhere keeps the person suspended and applies that level (percent of the need) when the Site map takes him. */
export const HELD_FOOD_LEVEL_619=80;
export const prisonerJoinerGear580=(version:unknown):boolean=>Number(version)>=BIRTH_GEAR_SCHEMA_580;
/** Freeze every held food at the holder's frontier. */
export function suspendHeldRescueFood580(items:readonly MaterialPile[],heldTick:number):void {
 for(const pile of items)if(pile.rot&&isPerishable(pile.item))pile.rot={progress:pile.rot.progress,atTick:heldTick,rate:0};
}
/** At the real transfer onto the Site map, the suspended food age resumes
 * from the holder's frontier; the map's own rot rules then apply. */
export function resumeHeldRescueFood580(items:readonly MaterialPile[],heldTick:number,tick:number,ageAt:(pile:MaterialPile)=>number=pile=>rotAge(pile,heldTick)):void {
 for(const pile of items)if(pile.rot?.rate===0&&isPerishable(pile.item))pile.rot={progress:ageAt(pile),atTick:tick};
}
/** Strict held-possession rules from schema 580: a captive (Core Slave, no
 * weaponTags) never holds a weapon, and every held food is suspended exactly
 * at the holder's frontier. Below 580 nothing new is refused. */
export function heldRescueItemErrors580(kind:string,items:readonly unknown[],heldTick:number,version:number):string[] {
 if(!prisonerJoinerGear580(version))return [];
 const errors:string[]=[];
 for(const raw of items){
  if(!raw||typeof raw!=='object')continue;
  const pile=raw as Partial<MaterialPile>,owner=pile.owner as {type?:unknown}|undefined;
  if(kind==='prisoner-joiner'&&owner?.type==='equipment')errors.push('Rescue prisoner holds a weapon (Core Slave has no weaponTags).');
  if(typeof pile.item!=='string'||!isPerishable(pile.item as MaterialPile['item']))continue;
  const rot=pile.rot as unknown as Record<string,unknown>|undefined,limit=ROT_DAYS[pile.item as keyof typeof ROT_DAYS]*TICKS_PER_DAY;
  if(!rot||typeof rot!=='object'||Object.keys(rot).length!==3||rot.rate!==0||rot.atTick!==heldTick||typeof rot.progress!=='number'||!Number.isFinite(rot.progress)||rot.progress<0||rot.progress>=limit)
   errors.push('Held rescue food age is not suspended at its holder.');
 }
 return errors;
}
