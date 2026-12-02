import type {Job,Resource,World} from './types.ts';

const resourceIndices=new WeakMap<Resource[],{length:number;byId:Map<number,Resource>}>();
/** Resources retain identity/position while alive; structural writers replace
 * the resource array. Constructor pushes are detected by the length guard. */
export function harvestResourcesById429(world:World):ReadonlyMap<number,Resource> {
 let entry=resourceIndices.get(world.resources);
 if(!entry||entry.length!==world.resources.length){entry={length:world.resources.length,byId:new Map(world.resources.map(r=>[r.id,r]))};resourceIndices.set(world.resources,entry);}return entry.byId;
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
export function harvestQueueResources429(world:World,job:Job,byId?:ReadonlyMap<number,Resource>):Resource[] {
 if(!job.harvestQueue429||job.reservedBy===null)return [];
 const resources=byId??harvestResourcesById429(world);
 return job.harvestQueue429.flatMap(id=>{const r=resources.get(id);return r?[r]:[];});
}

export function addHarvestQueueCells429(world:World,cells:Set<number>):void {
 let ids:Set<number>|undefined;
 for(const j of world.jobs)if(j.reservedBy!==null&&j.harvestQueue429)for(const id of j.harvestQueue429)(ids??=new Set()).add(id);
 if(ids){const resources=harvestResourcesById429(world);for(const id of ids){const r=resources.get(id);if(r)cells.add(r.z*world.width+r.x);}}
}
