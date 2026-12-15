/** Schema 630: the openable ancient holders. The cryptosleep casket (300 ticks,
 * one interaction cell) and the hermetic crate (100 ticks, touched from any free
 * side) share the "Ouvrir" order, its pawn field (openCasket) and its command, so
 * every busy check, reservation and queue entry of the casket order serves both. */
import {ancientCasketHasContents256,ancientCasketInteraction256,isAncientCasket256,ANCIENT_CASKET_OPEN_CORE_256,type AncientCasket256} from './ancient-casket-state-256.ts';
import {ancientCrateHasContents630,ancientCrateWorkCell630,isAncientCrate630,ANCIENT_CRATE_OPEN_CORE_630,type AncientCrate630} from './ancient-crate-630.ts';
import type {Cell,Structure,World} from './types.ts';

export type AncientOpenTarget630=AncientCasket256|AncientCrate630;
export const isAncientOpenTarget630=(s:unknown):s is AncientOpenTarget630=>isAncientCasket256(s)||isAncientCrate630(s);
export const ancientOpenTarget630=(w:Pick<World,'structures'>,id:number):AncientOpenTarget630|undefined=>w.structures.find((s):s is AncientOpenTarget630=>s.id===id&&isAncientOpenTarget630(s));
export const ancientOpenHasContents630=(s:AncientOpenTarget630):boolean=>isAncientCasket256(s)?ancientCasketHasContents256(s.casket):ancientCrateHasContents630(s);
/** Core ticks of work before the holder opens: Building_Casket.OpenTicks (300) or Building_Crate.OpenTicks (100). */
export const ancientOpenCore630=(s:AncientOpenTarget630):number=>isAncientCasket256(s)?ANCIENT_CASKET_OPEN_CORE_256:ANCIENT_CRATE_OPEN_CORE_630;
/** The cell a colonist works from. A crate has none of its own: the colonist uses the free side nearest to where it stands. */
export const ancientOpenCell630=(w:World,s:AncientOpenTarget630,from:Cell):Cell|null=>isAncientCasket256(s)?ancientCasketInteraction256(s):ancientCrateWorkCell630(w,s as Structure,from);
/** Whether the colonist is working from a valid cell of the holder right now. */
export const ancientOpenInContact630=(w:World,s:AncientOpenTarget630,p:Cell):boolean=>{
  if(isAncientCasket256(s)){const c=ancientCasketInteraction256(s);return c.x===p.x&&c.z===p.z;}
  const c=ancientCrateWorkCell630(w,s as Structure,p);return !!c&&c.x===p.x&&c.z===p.z;
};
