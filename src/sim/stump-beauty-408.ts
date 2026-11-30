import {DEAD_STUMP_FACTS_382,isDeadStump382} from './native-special-plants-382.ts';
import {captureResourceJournal,readResourceJournal,resourceMembershipUnchanged,type ResourceJournalCursor} from './resource-mutation-journal.ts';
import {terrainJournalReadOwner} from './terrain-read-scope.ts';
import type {Resource,World} from './types.ts';

export const stumpBeauty408=(p:Resource):number=>isDeadStump382(p.species)?DEAD_STUMP_FACTS_382[p.species].beauty:0;
const caches=new WeakMap<World,{owner:object;cursor:ResourceJournalCursor;stumps:Set<Resource>}>();

/** Core Thing.GetBeauty falls back to Beauty outdoors when the def has
 * no BeautyOutdoors override. Membership follows the plant write journal. */
export function beautyStumps408(world:World):Iterable<Resource> {
  if(world.schemaVersion<408)return [];
  const owner=terrainJournalReadOwner(),list=world.resources;
  if(!owner)return list.filter(stumpBeauty408);
  const prior=caches.get(world);
  if(prior&&prior.owner===owner&&resourceMembershipUnchanged(list,prior.cursor))return prior.stumps;
  const changes=prior&&prior.owner===owner?readResourceJournal(list,prior.cursor):undefined;
  if(changes?.membershipEdits&&prior){
    for(const edit of changes.membershipEdits){
      for(const p of edit.removed)prior.stumps.delete(p);
      for(const p of edit.appended)if(stumpBeauty408(p))prior.stumps.add(p);
    }
    prior.cursor=changes.cursor;
    return prior.stumps;
  }
  const stumps=new Set(list.filter(stumpBeauty408));
  caches.set(world,{owner,cursor:captureResourceJournal(list),stumps});
  return stumps;
}
