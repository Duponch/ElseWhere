import type {ResourceStructureCandidate,SnapshotResourcePlacement,SnapshotResourceRemoval,SnapshotResourceStructureEdge} from './snapshots';

/** The resource reader itself constructs every row. Each journal can reuse
 * the same immutable entries while retaining its own order and history budget. */
const owned=new WeakSet<readonly object[]>();
const sorted=new WeakMap<readonly object[],readonly object[]>();
const sparseSizes=new WeakMap<ResourceStructureCandidate,number>();
const uniqueOrdinals=new WeakSet<readonly number[]>();
const empty=Object.freeze([]);

/** Existing-ID writes already have validated parallel ID and ordinal columns.
 * Own those columns and materialize their primitive rows on the first read.
 * Neither a Resource nor an intermediate World is retained by the journal. */
export function sparseResourceEdits379(base:ResourceStructureCandidate,ids:number[],ordinals:number[]):ResourceStructureCandidate {
 Object.freeze(ids);Object.freeze(ordinals);
 let rows:readonly SnapshotResourcePlacement[]|undefined;
 const {beforeCount,afterCount}=base,removed=base.removed.length?base.removed:empty,added=base.added.length?base.added:empty;
 const edge=Object.freeze({beforeCount,afterCount,removed,added,
  get updated(){
   if(!rows){rows=Object.freeze(ids.map((id,i)=>Object.freeze({id,afterOrdinal:ordinals[i]!})));owned.add(rows);}
   return rows;
  }});
 sparseSizes.set(edge,removed.length+added.length+ids.length);
 uniqueOrdinals.add(ordinals);
 return edge;
}

export function orderedResourceOrdinals379(ordinals:readonly number[]):readonly number[]|undefined {
 if(!uniqueOrdinals.has(ordinals))return;
 for(let i=1;i<ordinals.length;i++)if(ordinals[i-1]!>ordinals[i]!)return Object.freeze([...ordinals].sort((a,b)=>a-b));
 return ordinals;
}

export function residentResourceEditCount379(edge:ResourceStructureCandidate):number {
 return sparseSizes.get(edge)??(edge.removed.length+edge.added.length+edge.updated.length);
}

export type CapturedResidentEdits379=SnapshotResourceStructureEdge|(()=>SnapshotResourceStructureEdge);
export function captureResidentEdits379(edge:ResourceStructureCandidate,parentRevision:number,revision:number,sort:boolean):CapturedResidentEdits379 {
 const materialize=()=>Object.freeze({parentRevision,revision,beforeCount:edge.beforeCount,afterCount:edge.afterCount,
  removed:residentRemovalRows379(edge.removed,sort),added:residentPlacementRows379(edge.added,sort),updated:residentPlacementRows379(edge.updated,sort)});
 if(!sparseSizes.has(edge))return materialize();
 let result:SnapshotResourceStructureEdge|undefined;
 return ()=>result??=materialize();
}

export function sealResidentResourceEdits379(edge:ResourceStructureCandidate):void {
 const entries=sparseSizes.has(edge)?[edge.removed,edge.added]:[edge.removed,edge.added,edge.updated];
 for(const rows of entries){
  if(owned.has(rows))continue;
  for(const row of rows)Object.freeze(row);
  Object.freeze(rows);
  owned.add(rows);
 }
 Object.freeze(edge);
}

function ordered<T extends object>(rows:readonly T[],ordinal:(row:T)=>number):readonly T[] {
 const cached=sorted.get(rows) as readonly T[]|undefined;
 if(cached)return cached;
 let result=rows;
 for(let i=1;i<rows.length;i++){
  if(ordinal(rows[i-1]!)<=ordinal(rows[i]!))continue;
  result=Object.freeze(rows.slice().sort((a,b)=>ordinal(a)-ordinal(b)));
  break;
 }
 sorted.set(rows,result);
 return result;
}

const before=(row:SnapshotResourceRemoval)=>row.beforeOrdinal;
const after=(row:SnapshotResourcePlacement)=>row.afterOrdinal;

export function residentRemovalRows379(rows:readonly SnapshotResourceRemoval[],sort:boolean):readonly SnapshotResourceRemoval[] {
 if(owned.has(rows))return sort?ordered(rows,before):rows;
 const copy=rows.map(row=>Object.freeze({id:row.id,beforeOrdinal:row.beforeOrdinal}));
 return Object.freeze(sort?copy.sort((a,b)=>before(a)-before(b)):copy);
}

export function residentPlacementRows379(rows:readonly SnapshotResourcePlacement[],sort:boolean):readonly SnapshotResourcePlacement[] {
 if(owned.has(rows))return sort?ordered(rows,after):rows;
 const copy=rows.map(row=>Object.freeze({id:row.id,afterOrdinal:row.afterOrdinal}));
 return Object.freeze(sort?copy.sort((a,b)=>after(a)-after(b)):copy);
}
