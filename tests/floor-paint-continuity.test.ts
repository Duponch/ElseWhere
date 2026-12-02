import {expect,test} from 'vitest';
import {BufferAttribute} from 'three/webgpu';
import {floorSurfaceSoup,FloorSurfaceLayer,type FloorSurfaceKind} from '../src/render/FloorSurfaceLayer';
import {floorPartsForKind,paintFloorParts438} from '../src/render/HygieneLayer';
import {bridgePartsForCell} from '../src/render/bridge-parts';
import {FLOOR_SURFACE_Y} from '../src/render/surface-height';
import type {PaintColor438} from '../src/sim/surface-paint-state-438';

const parts=(floor:FloorSurfaceKind,x:number,z:number)=>floor==='bridge'?bridgePartsForCell(x,z):floorPartsForKind(floor,x,z);
test('a carpet field has no cell sides, no cell contour partitions and a shared world pigment domain',()=>{
 const floors=new Map<number,FloorSurfaceKind>([[0,'carpet-red'],[1,'carpet-red'],[3,'carpet-red'],[4,'carpet-red']]);
 const soup=floorSurfaceSoup(3,3,floors,parts),normal=soup.fields.normal!;
 // Four tops and eight exposed sides; the old four boxes had 48 triangles.
 expect(soup.triangles).toBe(24);let tops=0;
 for(let t=0;t<soup.triangles;t++){
  if(normal[t*9+1]!>.5){tops++;expect(soup.partition[t*3]).toBe(0);
   for(let k=0;k<3;k++){const v=t*3+k;expect(soup.position[v*3+1]).toBeCloseTo(FLOOR_SURFACE_Y,12);expect(soup.faceUv.slice(v*2,v*2+2)).toEqual([soup.position[v*3],soup.position[v*3+2]]);}
  }else{const xs=soup.position.slice(t*9,t*9+9).filter((_,i)=>i%3===0),zs=soup.position.slice(t*9,t*9+9).filter((_,i)=>i%3===2);expect(xs.every(x=>x===.5)||zs.every(z=>z===.5)).toBe(false);}
 }
 expect(tops).toBe(8);
});

test('L-shaped carpet keeps only its real outline and stops at another colour',()=>{
 const floors=new Map<number,FloorSurfaceKind>([[0,'carpet-red'],[1,'carpet-red'],[3,'carpet-red'],[4,'carpet-blue']]);
 const before=[...floors],soup=floorSurfaceSoup(3,3,floors,parts),normal=soup.fields.normal!;
 const topIds=new Set<number>();
 for(let t=0;t<soup.triangles;t++)if(normal[t*9+1]!>.5){topIds.add(soup.partition[t*3]!);const v=t*3,x=soup.position[v*3]!,z=soup.position[v*3+2]!;
  // Blue is a separate one-cell field, never a continuation through its red neighbours.
  if(soup.partition[v]===1){expect(x).toBeGreaterThanOrEqual(.5);expect(z).toBeGreaterThanOrEqual(.5);}
 }
 expect(topIds.size).toBe(2);expect([...floors]).toEqual(before);
});

test('boards, masonry, straw and bridges retain ink joints over a single world-space paint field',()=>{
 for(const floor of ['wood-planks','granite-tile','granite-flagstone','ancient-tile','straw-matting','bridge'] as const){
  const soup=floorSurfaceSoup(2,1,new Map([[0,floor],[1,floor]]),parts),topPartitions=new Set<number>();
  for(let v=0;v<soup.partition.length;v++)if(soup.fields.normal![v*3+1]!>.5){
   topPartitions.add(soup.partition[v]!);
   expect(soup.faceUv.slice(v*2,v*2+2)).toEqual([soup.position[v*3],soup.position[v*3+2]]);
  }
  expect(topPartitions.size).toBe(parts(floor,0,0).length*2);
  expect(soup.triangles).toBeLessThanOrEqual(topPartitions.size*(floor==='bridge'?14:10));
 }
});

test('Pastel pigment shows deliberate planks and tiles without a per-cell carpet tint',()=>{
 for(const [floor,expected] of [['carpet-red',1],['wood-planks',2],['slate-tile',2]] as const){
  const soup=floorSurfaceSoup(2,1,new Map([[0,floor],[1,floor]]),parts);
  const shades=new Set<string>();
  for(let t=0;t<soup.triangles;t++)if(soup.fields.normal![t*9+1]!>.5)
   shades.add(soup.fields.color!.slice(t*9,t*9+3).join(','));
  expect(shades.size).toBe(expected);
 }
});

test('page-major ranges keep exact contiguous index coverage and paper continuity across the 32-cell boundary',()=>{
 // Deliberately insert the eastern page first. The emitted intervals are
 // nevertheless page-major; adjacency still reads the complete field.
 const soup=floorSurfaceSoup(250,250,new Map([[32,'carpet-red'],[31,'carpet-red']]),parts);
 expect(soup.partsCount).toBe(2);expect(soup.ranges).toHaveLength(2);
 expect(soup.ranges[0]!.first).toBe(0);expect(soup.ranges[1]!.first).toBe(soup.ranges[0]!.count);
 expect(soup.ranges.reduce((sum,r)=>sum+r.count,0)).toBe(soup.triangles*3);
 for(const r of soup.ranges)for(let v=r.first;v<r.first+r.count;v++){
  expect(soup.position[v*3]!).toBeGreaterThanOrEqual(r.bounds.min.x);expect(soup.position[v*3]!).toBeLessThanOrEqual(r.bounds.max.x);
  if(soup.fields.normal![v*3+1]!>.5)expect(soup.faceUv[v*2]).toBe(soup.position[v*3]);
 }
 expect(soup.ranges[0]!.bounds.max.x).toBe(31.5);expect(soup.ranges[1]!.bounds.min.x).toBe(31.5);
});

test('bridge undersides remain visible geometry while supported floors omit their hidden bottom',()=>{
 for(const floor of ['bridge','carpet-red'] as const){const soup=floorSurfaceSoup(1,1,new Map([[0,floor]]),parts);let bottoms=0;
  for(let t=0;t<soup.triangles;t++)if(soup.fields.normal![t*9+1]!<-.5)bottoms++;
  expect(bottoms).toBe(floor==='bridge'?bridgePartsForCell(0,0).length*2:0);
 }
});

test('floor edits reuse the resident identity index without drawing its spare capacity',()=>{
 const floors=new Map<number,FloorSurfaceKind>([[0,'carpet-red'],[1,'carpet-red'],[3,'carpet-red'],[4,'carpet-red']]);
 const layer=new FloorSurfaceLayer();
 try{
  const adopt=()=>{const soup=floorSurfaceSoup(3,3,floors,parts);layer.update(soup);expect(layer.mesh.geometry.drawRange.count).toBe(soup.triangles*3);};
  adopt();
  const geometry=layer.mesh.geometry,index=geometry.index;
  expect(index!.count).toBeGreaterThan(geometry.drawRange.count);
  floors.delete(4);
  adopt();
  expect(layer.mesh.geometry).toBe(geometry);
  expect(geometry.index).toBe(index);
  floors.clear();
  adopt();
  expect(layer.mesh.visible).toBe(false);
 }finally{layer.dispose();}
});

test('paint and stripping write exactly the full writer colours with the old mesh and contour addresses',()=>{
 const floors=new Map<number,FloorSurfaceKind>([[31,'wood-planks'],[32,'granite-flagstone'],[96,'bridge']]);
 const paints=new Map<number,PaintColor438>();
 const colored=(floor:FloorSurfaceKind,x:number,z:number)=>paintFloorParts438(parts(floor,x,z),paints.get(z*64+x));
 const layer=new FloorSurfaceLayer();
 try{
  layer.update(floorSurfaceSoup(64,2,floors,colored),true);
  const geometry=layer.mesh.geometry,index=geometry.index,color=geometry.getAttribute('color');
  if(!(color instanceof BufferAttribute))throw Error('Missing resident color attribute');
  const fixed=Object.entries(geometry.attributes).filter(([name])=>name!=='color').map(([name,value])=>{
   if(!(value instanceof BufferAttribute))throw Error('Missing resident attribute '+name);
   return {name,value,version:value.version};
  });
  for(const paint of ['Structure_Blue','Structure_Red',undefined] as const){
   for(const id of [31,96]){if(paint===undefined)paints.delete(id);else paints.set(id,paint);}
   expect(layer.updatePaint(64,2,[31,96],floors,colored)).toBe(true);
   const expected=floorSurfaceSoup(64,2,floors,colored).fields.color!;
   expect(color.array.slice(0,expected.length)).toEqual(Float32Array.from(expected));
   expect(layer.mesh.geometry).toBe(geometry);expect(geometry.index).toBe(index);
   for(const {name,value,version} of fixed){expect(geometry.getAttribute(name)).toBe(value);expect(value.version).toBe(version);}
  }
  const version=color.version;expect(layer.updatePaint(64,2,[31],floors,colored)).toBe(true);expect(color.version).toBe(version);
  expect(layer.updatePaint(32,4,[31],floors,colored)).toBe(false);
 }finally{layer.dispose();}
});
