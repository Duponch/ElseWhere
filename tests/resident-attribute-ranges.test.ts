/** Upload ranges of resident buffers: writes far apart stay separate ranges,
 * outstanding ranges are retained until the backend uploads them, and the
 * bookkeeping stays bounded. Actual helper, compiler page and tuft writer; no GPU. */
import {expect,test} from 'vitest';
import * as THREE from 'three/webgpu';
import {addResidentAttributeRange} from '../src/render/resident-attribute-range';
import {StaticSceneCompiler435} from '../src/render/StaticSceneCompiler435';

const attribute=(length=1_000_000)=>new THREE.BufferAttribute(new Float32Array(length),1);
const ranges=(a:THREE.BufferAttribute)=>a.updateRanges.map(r=>[r.start,r.count]).sort((x,y)=>x[0]!-y[0]!);

test('two writes far apart are two uploads, not everything between them',()=>{
  const a=attribute(),version=a.version;
  addResidentAttributeRange(a,100,50);addResidentAttributeRange(a,900_000,30);
  expect(ranges(a)).toEqual([[100,50],[900_000,30]]);
  expect(a.version).toBe(version+2);
});

test('writes that overlap, touch or stand closer than an upload call is worth are merged',()=>{
  const a=attribute();
  addResidentAttributeRange(a,1000,100);addResidentAttributeRange(a,1050,100);
  expect(ranges(a)).toEqual([[1000,150]]);
  addResidentAttributeRange(a,1150,10);
  expect(ranges(a)).toEqual([[1000,160]]);
  // 2 048 components (8 Ko) is the default distance under which one call is cheaper than two.
  addResidentAttributeRange(a,3000,10);
  expect(ranges(a)).toEqual([[1000,2010]]);
  addResidentAttributeRange(a,3010+2049,10);
  expect(ranges(a)).toEqual([[1000,2010],[5059,10]]);
  // A write that bridges two retained ranges joins them all.
  addResidentAttributeRange(a,3000,2060,16,0);
  expect(ranges(a)).toEqual([[1000,4069]]);
});

test('every outstanding write is retained, and the list stays bounded by merging the two nearest ranges',()=>{
  const a=attribute(),covered=(at:number)=>a.updateRanges.some(r=>at>=r.start&&at<r.start+r.count);
  const starts=[0,100_000,200_000,300_000,301_000*1+9_000,400_000,500_000];
  for(const start of starts)addResidentAttributeRange(a,start,10,4,0);
  expect(a.updateRanges.length).toBe(4);
  for(const start of starts){expect(covered(start)).toBe(true);expect(covered(start+9)).toBe(true);}
  // The two nearest (300 000 and 310 000) merged first; nothing spans the whole buffer.
  expect(Math.max(...a.updateRanges.map(r=>r.count))).toBeLessThan(210_000);
  addResidentAttributeRange(a,0,0);addResidentAttributeRange(a,5,-3);
  expect(a.updateRanges.length).toBe(4);
});

test('a compiled page sends the vertices of each retouched block, not the span between two blocks',()=>{
  const scene=new THREE.Scene(),root=new THREE.Group(),material=new THREE.MeshBasicNodeMaterial();scene.add(root);
  const meshes=[0,1,2].map(i=>{const g=new THREE.BoxGeometry(1,1,1,24,24,24);g.translate(i*4,0,0);g.computeBoundingSphere();const m=new THREE.Mesh(g,material);root.add(m);return m;});
  scene.updateMatrixWorld(true);
  const owner=new StaticSceneCompiler435(scene);
  try{
    owner.reconcile([root],[material]);
    const page=owner.meshes()[0]!,position=page.geometry.getAttribute('position') as THREE.BufferAttribute;
    const vertices=meshes[0]!.geometry.getAttribute('position').count;
    expect(vertices*3).toBeGreaterThan(4096);
    position.clearUpdateRanges();
    // The first and the last source each move one vertex.
    for(const mesh of [meshes[0]!,meshes[2]!]){const source=mesh.geometry.getAttribute('position') as THREE.BufferAttribute;source.setY(7,source.getY(7)+.25);source.addUpdateRange(21,3);source.needsUpdate=true;owner.patchAttribute(source,21,3);}
    expect(position.updateRanges.length).toBe(2);
    expect(position.updateRanges.reduce((n,r)=>n+r.count,0)).toBe(6);
    // The page holds the moved vertices.
    const sent=position.updateRanges.map(r=>position.array[r.start+1]);
    expect(sent).toEqual([meshes[0]!,meshes[2]!].map(m=>Math.fround((m.geometry.getAttribute('position') as THREE.BufferAttribute).getY(7))));
  }finally{owner.dispose();for(const m of meshes)m.geometry.dispose();material.dispose();}
});

/** Every word of a page buffer that changed must lie inside a range waiting for upload. */
function uncovered(attribute:THREE.BufferAttribute,before:ArrayLike<number>):number[]{
  const missing:number[]=[];
  for(let i=0;i<attribute.array.length;i++)if(!Object.is(attribute.array[i],before[i])&&!attribute.updateRanges.some(r=>i>=r.start&&i<r.start+r.count))missing.push(i);
  return missing;
}
function drawn(page:THREE.Mesh):number[]{
  const position=page.geometry.getAttribute('position'),index=page.geometry.index!,out:number[]=[];
  for(let i=page.geometry.drawRange.start;i<page.geometry.drawRange.start+page.geometry.drawRange.count;i++){const v=index.getX(i);out.push(position.getX(v),position.getY(v),position.getZ(v));}
  return out;
}

test('after any mix of replaced, resized and retouched sources, every changed word of the page is sent and the page equals a fresh compilation',()=>{
  const scene=new THREE.Scene(),root=new THREE.Group(),material=new THREE.MeshBasicNodeMaterial();scene.add(root);
  const box=(i:number,segments:number)=>{const g=new THREE.BoxGeometry(1,1,1,segments,segments,segments);g.translate(i*4,0,0);g.computeBoundingSphere();return g;};
  const meshes=[0,1,2,3].map(i=>{const m=new THREE.Mesh(box(i,6),material);root.add(m);return m;});
  scene.updateMatrixWorld(true);
  let owner=new StaticSceneCompiler435(scene);
  const disposed:THREE.BufferGeometry[]=[];
  try{
    owner.reconcile([root],[material]);
    const page=owner.meshes()[0]!;
    const steps:(()=>void)[]=[
      // A source replaced by one with more triangles: the sources after it move in the index buffer.
      ()=>{disposed.push(meshes[1]!.geometry);meshes[1]!.geometry=box(1,9);},
      // The same source replaced by one of the same size: the sources after it keep their place.
      ()=>{disposed.push(meshes[1]!.geometry);meshes[1]!.geometry=box(1,9);(meshes[1]!.geometry.getAttribute('position') as THREE.BufferAttribute).setY(3,2.5);},
      // A draw range shortened, then restored.
      ()=>{meshes[0]!.geometry.setDrawRange(0,30);},
      ()=>{meshes[0]!.geometry.setDrawRange(0,Infinity);},
      // Two sources far apart retouched in place, one through the writer receipt and one through its version alone.
      ()=>{const a=meshes[0]!.geometry.getAttribute('position') as THREE.BufferAttribute,b=meshes[3]!.geometry.getAttribute('position') as THREE.BufferAttribute;
        a.setX(5,a.getX(5)+.5);a.addUpdateRange(15,3);a.needsUpdate=true;owner.patchAttribute(a,15,3);
        b.setZ(11,b.getZ(11)-.5);b.addUpdateRange(33,3);b.needsUpdate=true;},
      // A source removed from the page, then shown again.
      ()=>{meshes[2]!.visible=false;},
      ()=>{meshes[2]!.visible=true;},
    ];
    for(const [n,step] of steps.entries()){
      const geometry=page.geometry,names=Object.keys(geometry.attributes),index=geometry.index!;
      const before=new Map(names.map(name=>[name,Float32Array.from(geometry.getAttribute(name).array as Float32Array)]as const)),indexBefore=Uint32Array.from(index.array as Uint32Array);
      for(const name of names)(geometry.getAttribute(name) as THREE.BufferAttribute).clearUpdateRanges();index.clearUpdateRanges();
      step();owner.reconcile([root],[material]);
      // A grown arena is a new buffer, created whole on the graphics card.
      if(page.geometry===geometry){
        for(const name of names)expect(uncovered(geometry.getAttribute(name) as THREE.BufferAttribute,before.get(name)!),`step ${n} ${name}`).toEqual([]);
        expect(uncovered(index,indexBefore),`step ${n} index`).toEqual([]);
      }
    }
    const incremental=drawn(page);
    owner.dispose();owner=new StaticSceneCompiler435(scene);owner.reconcile([root],[material]);
    expect(incremental).toEqual(drawn(owner.meshes()[0]!));
  }finally{owner.dispose();for(const m of meshes)m.geometry.dispose();for(const g of disposed)g.dispose();material.dispose();}
});

test('a page just created or grown has nothing waiting: the graphics card receives a new buffer whole when it is first drawn',()=>{
  const scene=new THREE.Scene(),root=new THREE.Group(),material=new THREE.MeshBasicNodeMaterial();scene.add(root);
  const box=(i:number,segments:number)=>{const g=new THREE.BoxGeometry(1,1,1,segments,segments,segments);g.translate(i*4,0,0);g.computeBoundingSphere();return g;};
  const meshes=[0,1].map(i=>{const m=new THREE.Mesh(box(i,4),material);root.add(m);return m;});
  scene.updateMatrixWorld(true);
  let owner=new StaticSceneCompiler435(scene);const waiting=(g:THREE.BufferGeometry)=>[...Object.values(g.attributes),g.index!].reduce((n,a)=>n+(a as THREE.BufferAttribute).updateRanges.length,0);
  try{
    owner.reconcile([root],[material]);
    const page=owner.meshes()[0]!,created=page.geometry;
    expect(waiting(created)).toBe(0);
    // A retouch after the creation sends its own vertices only.
    const source=meshes[0]!.geometry.getAttribute('position') as THREE.BufferAttribute;source.setY(2,source.getY(2)+.25);source.addUpdateRange(6,3);source.needsUpdate=true;owner.patchAttribute(source,6,3);
    const position=created.getAttribute('position') as THREE.BufferAttribute;
    expect(position.updateRanges.reduce((n,r)=>n+r.count,0)).toBe(3);
    // Many more vertices than the page reserved: the arena grows into new buffers.
    const large=new THREE.Mesh(box(2,40),material);root.add(large);meshes.push(large);scene.updateMatrixWorld(true);
    owner.reconcile([root],[material]);
    expect(page.geometry).not.toBe(created);
    expect(waiting(page.geometry)).toBe(0);
    expect(drawn(page).length).toBeGreaterThan(0);
    const incremental=drawn(page);
    owner.dispose();owner=new StaticSceneCompiler435(scene);owner.reconcile([root],[material]);
    expect(incremental).toEqual(drawn(owner.meshes()[0]!));
  }finally{owner.dispose();for(const m of meshes)m.geometry.dispose();material.dispose();}
});
