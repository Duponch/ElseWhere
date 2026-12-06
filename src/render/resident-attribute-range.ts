import type {BufferAttribute,InterleavedBuffer} from 'three/webgpu';

/** Retain every outstanding write, including while a mesh is culled. One
 * merged component range bounds bookkeeping across repeated adoptions. */
export function markResidentAttributeRange(attribute:BufferAttribute|InterleavedBuffer,start:number,count:number):void {
 if(count<=0)return;
 let first=start,last=start+count;
 for(const range of attribute.updateRanges){first=Math.min(first,range.start);last=Math.max(last,range.start+range.count);}
 attribute.clearUpdateRanges();attribute.addUpdateRange(first,last-first);attribute.needsUpdate=true;
}

/** Retain every outstanding write as a few disjoint component ranges: two
 * small writes far apart no longer upload everything between them (measured:
 * 1.2 Mo per page for two retouched blocks). A range closer than `join`
 * components to another is merged with it, an upload call costing about as
 * much as 8 Ko of data; beyond `limit` ranges the two nearest ones merge, so
 * bookkeeping stays bounded while a mesh is culled. */
export function addResidentAttributeRange(attribute:BufferAttribute|InterleavedBuffer,start:number,count:number,limit=16,join=2048):void {
 if(count<=0)return;
 const ranges=attribute.updateRanges;let first=start,last=start+count;
 for(let absorbed=true;absorbed;){
  absorbed=false;
  for(let i=ranges.length-1;i>=0;i--){const range=ranges[i]!,end=range.start+range.count;
   if(range.start<=last+join&&end+join>=first){first=Math.min(first,range.start);last=Math.max(last,end);ranges.splice(i,1);absorbed=true;}}
 }
 ranges.push({start:first,count:last-first});
 while(ranges.length>limit){
  ranges.sort((a,b)=>a.start-b.start);
  let nearest=1,gap=Infinity;
  for(let i=1;i<ranges.length;i++){const between=ranges[i]!.start-(ranges[i-1]!.start+ranges[i-1]!.count);if(between<gap){gap=between;nearest=i;}}
  const a=ranges[nearest-1]!,b=ranges[nearest]!;a.count=Math.max(a.start+a.count,b.start+b.count)-a.start;ranges.splice(nearest,1);
 }
 attribute.needsUpdate=true;
}
