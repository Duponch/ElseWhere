/** Schema 619 (behaviour only, no format): what a human corpse carried by a
 * caravan holds is a candidate of IncidentWorker_CaravanDemand.
 * Core lists ThingOwnerUtility.GetAllThingsRecursively(pawn, allowUnreal:
 * false) for every pawn of the caravan. A Corpse is not a "real" holder of
 * its inner pawn, but it still hands its child holders over: the dead
 * person's apparel, equipment and inventory trackers, whose things are listed
 * like any other. Here those things live in `humanCorpse.carried595.items`. */
import type {MaterialPile} from './types.ts';

/** The things a carried dead person holds, among a caravan's possessions. */
export const carriedCorpseContents619=(items:readonly MaterialPile[]):{corpse:MaterialPile;items:readonly MaterialPile[]}[]=>
 items.flatMap(corpse=>corpse.humanCorpse?.carried595?.items.length?[{corpse,items:corpse.humanCorpse.carried595.items}]:[]);

/** A demanded pile that is not a caravan possession itself but a thing held by
 * a carried corpse's dead person. */
export function demandedInCorpse619(items:readonly MaterialPile[],id:number):{corpse:MaterialPile;item:MaterialPile}|undefined {
 for(const corpse of items){const item=corpse.humanCorpse?.carried595?.items.find(q=>q.id===id);if(item)return {corpse,item};}
}
/** Any pile of a caravan by identity, including what its carried corpses hold. */
export const findCaravanPile619=(items:readonly MaterialPile[],id:number):MaterialPile|undefined=>
 items.find(p=>p.id===id)??demandedInCorpse619(items,id)?.item;
