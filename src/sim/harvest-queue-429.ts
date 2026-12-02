import type {Job,Resource,World} from './types.ts';
import {closedResourceIdentityLookup} from './resource-mutation-journal.ts';
import {terrainJournalReadOwner} from './terrain-read-scope.ts';

type ResourceLookup429=Pick<ReadonlyMap<number,Resource>,'get'>;

const resourceIndices=new WeakMap<Resource[],{length:number;byId:Map<number,Resource>}>();
/** Resources retain identity/position while alive; structural writers replace
 * the resource array. Constructor pushes are detected by the length guard. */
export function harvestResourcesById429(world:World):ResourceLookup429 {
 const owner=terrainJournalReadOwner(),read=owner?closedResourceIdentityLookup(world.resources,owner):undefined;
 if(read)return {get:read};
 let entry=resourceIndices.get(world.resources);
 if(!entry||entry.length!==world.resources.length){const byId=new Map<number,Resource>();for(const r of world.resources)byId.set(r.id,r);entry={length:world.resources.length,byId};resourceIndices.set(world.resources,entry);}return entry.byId;
}

/** JobDriver_PlantWork keeps one owner and extracts successive real targets.
 * Missing/despawned references may persist until that extraction, as in Core.
 * No queue element is an additional active Job or a player order. */
export function validHarvestQueueShape429(raw:Record<string,unknown>,version:number,nextId:number):boolean {
 const field=Object.getOwnPropertyDescriptor(raw,'harvestQueue429');
 if(!field)return true;
 if(version<429||!field.enumerable||!Object.hasOwn(field,'value')||raw.kind!=='harvest'||raw.status!=='active'||!Number.isSafeInteger(raw.reservedBy)||raw.flowerPotId!==undefined||raw.tree!==undefined||raw.clearance!==undefined)return false;
 const queue=field.value;
 if(!Array.isArray(queue)||Object.getPrototypeOf(queue)!==Array.prototype||queue.length<1||queue.length>39||Reflect.ownKeys(queue).length!==queue.length+1)return false;
 const seen=new Set<number>();
 for(let i=0;i<queue.length;i++){
  const d=Object.getOwnPropertyDescriptor(queue,i);
  if(!d?.enumerable||!Object.hasOwn(d,'value')||!Number.isSafeInteger(d.value)||d.value<1||d.value>=nextId||seen.has(d.value))return false;
  seen.add(d.value);
 }
 return true;
}

/** Same synchronous reservation view as ordinary active plant jobs. */
export function harvestQueueResources429(world:World,job:Job,byId?:ResourceLookup429):Resource[] {
 if(!job.harvestQueue429||job.reservedBy===null)return [];
 const resources=byId??harvestResourcesById429(world);
 return job.harvestQueue429.flatMap(id=>{const r=resources.get(id);return r?[r]:[];});
}

/** Called inside the consumer's existing jobs walk. No second jobs pass or
 * intermediate ID set, including when the colony owns no Harvest batch. */
export function addHarvestJobQueueCells429(world:World,job:Job,cells:Set<number>):void {
 if(job.reservedBy===null||!job.harvestQueue429)return;
 const resources=harvestResourcesById429(world);
 for(const id of job.harvestQueue429){const r=resources.get(id);if(r)cells.add(r.z*world.width+r.x);}
}
