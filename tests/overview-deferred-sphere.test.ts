import {expect,test} from 'vitest';
import * as THREE from 'three/webgpu';
import {createWorld} from '../src/sim/engine';
import type {Resource} from '../src/sim/types';
import {OverviewLayer} from '../src/render/OverviewLayer';
import {OverviewBatch} from '../src/render/OverviewBatch';
import {NaturalResourcePresentation} from '../src/render/NaturalResourcePresentation';

/** The sphere of every active instance, computed as the batch always did. */
function eager(mesh:OverviewBatch):THREE.Sphere {
  const base=mesh.geometry.boundingSphere!,sphere=new THREE.Sphere().makeEmpty(),matrix=new THREE.Matrix4(),one=new THREE.Sphere();
  for(let i=0;i<mesh.activeCount;i++){mesh.getMatrixAt(i,matrix);sphere.union(one.copy(base).applyMatrix4(matrix));}
  return sphere;
}
const batches=(layer:OverviewLayer)=>(layer.group.children[1] as THREE.Group).children as OverviewBatch[];
const same=(mesh:OverviewBatch)=>{
  const expected=eager(mesh),read=mesh.boundingSphere;
  expect(read.center.toArray()).toEqual(expected.center.toArray());expect(read.radius).toBe(expected.radius);
};

test('the distant overview defers the sphere of its batches to the first read, with the eager result',()=>{
  const w=createWorld(196,32,32);w.resources=[];w.tiles=w.tiles.map(()=>({terrain:'grass'}));
  const add=(kind:Resource['kind'],x:number,z:number):Resource=>{const r={id:w.nextId++,kind,x,z,amount:1,growth:1,growthTick:w.tick};w.resources.push(r);return r;};
  add('tree',3,3);add('berries',4,4);add('rock',5,5);
  const layer=new OverviewLayer(),view=new NaturalResourcePresentation();
  const adopt=(reset=false)=>{const natural=view.read(w,reset);if(natural)layer.update(natural,reset,view.changes);};
  adopt(true);for(const mesh of batches(layer))same(mesh);
  // Births, a removal and a regrowth: each update leaves the sphere to its reader.
  for(let i=0;i<20;i++)add(i%2?'tree':'berries',8+i%8,8+Math.floor(i/8));
  adopt();for(const mesh of batches(layer))same(mesh);
  w.resources.splice(0,2);adopt();for(const mesh of batches(layer))same(mesh);
  w.resources[0]={...w.resources[0]!,x:30,z:30};adopt();for(const mesh of batches(layer))same(mesh);
  // The compile warm-up reads the same sphere while every slot is shown.
  const restore=layer.prepareForCompile();for(const mesh of batches(layer))same(mesh);
  restore();for(const mesh of batches(layer))same(mesh);
});

test('a batch computes its sphere at once when asked to, and at the first read when deferred',()=>{
  const mesh=new OverviewBatch(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial(),8);
  mesh.setMatrixAt(0,new THREE.Matrix4().makeTranslation(4,0,0));mesh.activeCount=1;mesh.computeBoundingSphere();
  // Other writers change matrices after an eager computation and expect that sphere to stay.
  mesh.setMatrixAt(1,new THREE.Matrix4().makeTranslation(-40,0,0));mesh.activeCount=2;
  expect(mesh.boundingSphere.center.x).toBe(4);
  mesh.deferBoundingSphere();same(mesh);expect(mesh.boundingSphere.center.x).toBeCloseTo(-18,5);
  // Growing keeps an empty sphere until the next computation, as before.
  mesh.allocate(mesh.geometry,16);expect(mesh.boundingSphere.isEmpty()).toBe(true);
});
