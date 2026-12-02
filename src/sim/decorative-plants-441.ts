import {captureResourceJournal,readResourceJournal,resourceMembershipUnchanged,type ResourceJournalCursor} from './resource-mutation-journal.ts';
import {terrainJournalReadOwner,terrainReadScope} from './terrain-read-scope.ts';
import type {World,Resource} from './types.ts';
const emptyCosts:ReadonlyMap<number,number>=new Map(),emptyPlants:readonly Resource[]=[];
interface Capture441 {owner?:object;scope?:number;cursor:ResourceJournalCursor;width:number;roses:Set<Resource>;costs:ReadonlyMap<number,number>}
const captures=new WeakMap<World,Capture441>();
/** Both memberships follow existing resource writers; returned path maps are
 * immutable captures, so a later sow/cut cannot change a running search. */
function capture(w:World):Pick<Capture441,'roses'|'costs'> {
 const owner=terrainJournalReadOwner(),scope=owner?undefined:terrainReadScope(),list=w.resources,prior=captures.get(w);
 // Mutable callers always re-observe their map on a new synchronous call.
 // Within that call the existing membership journal sees actual sow/cut edits.
 const matching=prior?.width===w.width&&(owner?prior.owner===owner:scope!==undefined&&prior.scope===scope)?prior:undefined;
 if(matching&&resourceMembershipUnchanged(list,matching.cursor))return matching;
 const changes=matching?readResourceJournal(list,matching.cursor):undefined;
 if(changes?.membershipEdits&&prior){
  let costs:Map<number,number>|undefined;
  for(const edit of changes.membershipEdits){
   for(const p of edit.removed){prior.roses.delete(p);if(p.kind==='strawberry')(costs??=new Map(prior.costs)).delete(p.z*w.width+p.x);}
   for(const p of edit.appended){if(p.kind==='rose')prior.roses.add(p);if(p.kind==='strawberry')(costs??=new Map(prior.costs)).set(p.z*w.width+p.x,467);}
  }
  if(costs)prior.costs=costs;prior.cursor=changes.cursor;return prior;
 }
 const roses=new Set<Resource>(),costs=new Map<number,number>();
 for(const p of list){if(p.kind==='rose')roses.add(p);if(p.kind==='strawberry')costs.set(p.z*w.width+p.x,467);}
 if(!owner&&scope===undefined)return {roses,costs};
 const next={owner,scope,cursor:captureResourceJournal(list),width:w.width,roses,costs};captures.set(w,next);return next;
}
export const rosePlants441=(w:World):Iterable<Resource>=>w.schemaVersion<441?emptyPlants:capture(w).roses;
/** Plant_Strawberry.pathCost=14 Core ticks, pathCostIgnoreRepeat=false. */
export const plantPathCosts441=(w:World):ReadonlyMap<number,number>=>w.schemaVersion<441?emptyCosts:capture(w).costs;
