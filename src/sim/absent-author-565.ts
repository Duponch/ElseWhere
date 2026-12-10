import type {MaterialPile,World} from './types.ts';
import type {CookingBill} from './cooking-types.ts';

/** Schema 565. RimWorld keeps an author by name (CompArt) or by a reference
 * that may point to a pawn away in a caravan, on another map or discarded
 * (UnfinishedThing.Creator): the work stays valid without its author here. */
export const ABSENT_AUTHOR_SCHEMA_565=565;
export function authorAccepted565(world:World,authorId:number,version:number):boolean {
 if(world.pawns.some(p=>p.id===authorId))return true;
 return version>=ABSENT_AUTHOR_SCHEMA_565&&Number.isSafeInteger(authorId)&&authorId>=1&&authorId<world.nextId;
}
type BoundWork={authorId:number;billId?:number};
const WORK_FIELDS=['unfinished','artWork','prostheticWork273','gunWork','smithingWork','flakWork','componentWork'] as const;
function boundWork(pile:MaterialPile):BoundWork|undefined {
 for(const field of WORK_FIELDS){const work=(pile as unknown as Record<string,BoundWork|undefined>)[field];if(work)return work;}
 return undefined;
}
/** Bill_ProductionWithUft.BoundWorker: a bill forgets its unfinished thing
 * when the creator is gone, destroyed, downed, held by another faction or
 * not spawned on this map. The thing keeps its creator, who alone may resume
 * it later (WorkGiver_DoBill.ClosestUnfinishedThingForBill). */
export function releaseUnavailableBoundWork565(world:World,bill:CookingBill):void {
 if(world.schemaVersion<ABSENT_AUTHOR_SCHEMA_565)return;
 for(const pile of world.piles){
  const work=boundWork(pile);if(!work||work.billId!==bill.id)continue;
  const author=world.pawns.find(p=>p.id===work.authorId);
  if(!author||author.state==='dead'||author.state==='downed'||author.prisoner||author.visitor)delete work.billId;
 }
}
