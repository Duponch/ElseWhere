import * as THREE from 'three/webgpu';
import {expect,test} from 'vitest';
import {createWorld} from '../src/sim/engine';
import {initializeSnowSurface,setSnowDepth} from '../src/sim/snow-surface';
import {SnowSurfaceLayer} from '../src/render/SnowSurfaceLayer';
import {WorldCoordinateGroup} from '../src/render/WorldCoordinateGroup';
import type {World} from '../src/sim/types';

const CHUNK=16;
const snowy=()=>{const w=createWorld(42,48,48);initializeSnowSurface(w);for(let i=0;i<w.tiles.length;i++)setSnowDepth(w,i,0);return w;};
const cell=(w:World,x:number,z:number)=>z*w.width+x;
/** What the renderer walks at each pass: every object whose ancestors are all visible. */
const walked=(root:THREE.Object3D)=>{let n=0;const visit=(o:THREE.Object3D)=>{n++;if(o.visible)for(const c of o.children)visit(c);};visit(root);return n;};
const rows=(layer:SnowSurfaceLayer)=>layer.group.children.filter(o=>o.name.startsWith('snow-row:'));
const chunk=(layer:SnowSurfaceLayer,x:number,z:number)=>{const m=layer.group.getObjectByName(`snow:${x}:${z}`);if(!m)throw Error('chunk');return m as THREE.Mesh<THREE.InstancedBufferGeometry>;};

test('only the rows holding snow are walked by the renderer; a row empties and fills again with its chunks',()=>{
  const w=snowy(),layer=new SnowSurfaceLayer();layer.update(w);
  // 3 x 3 chunks: the group, the shovels and three hidden rows; no chunk is reached.
  expect(rows(layer)).toHaveLength(3);expect(rows(layer).every(row=>!row.visible&&row.children.length===3)).toBe(true);expect(walked(layer.group)).toBe(1+1+3);
  setSnowDepth(w,cell(w,20,5),.6);setSnowDepth(w,cell(w,40,5),.6);layer.update(w,false,[cell(w,20,5),cell(w,40,5)]);
  expect(rows(layer).map(row=>row.visible)).toEqual([true,false,false]);
  expect(chunk(layer,1,0).visible).toBe(true);expect(chunk(layer,1,0).geometry.instanceCount).toBe(1);expect(chunk(layer,2,0).visible).toBe(true);expect(chunk(layer,0,0).visible).toBe(false);
  expect(walked(layer.group)).toBe(1+1+3+3);
  // One of the two chunks of the row melts: the row stays; the second melts: the row is no longer walked.
  setSnowDepth(w,cell(w,20,5),0);layer.update(w,false,[cell(w,20,5)]);expect(rows(layer)[0]!.visible).toBe(true);expect(chunk(layer,1,0).visible).toBe(false);
  setSnowDepth(w,cell(w,40,5),0);layer.update(w,false,[cell(w,40,5)]);expect(rows(layer).some(row=>row.visible)).toBe(false);expect(walked(layer.group)).toBe(1+1+3);
  // Snow in another row, with a full reading of the map.
  setSnowDepth(w,cell(w,3,40),.6);layer.update(w);expect(rows(layer).map(row=>row.visible)).toEqual([false,false,true]);expect(chunk(layer,0,2).geometry.instanceCount).toBe(1);
  layer.dispose();
});

test('a map without snow authority hides the layer; another map size rebuilds rows and counts',()=>{
  const w=snowy(),layer=new SnowSurfaceLayer();setSnowDepth(w,cell(w,5,5),.6);layer.update(w);expect(layer.group.visible).toBe(true);expect(rows(layer)[0]!.visible).toBe(true);
  const historical=createWorld(42,48,48);delete (historical as {snow?:unknown}).snow;layer.update(historical);expect(layer.group.visible).toBe(false);
  const small=createWorld(42,32,16);initializeSnowSurface(small);for(let i=0;i<small.tiles.length;i++)setSnowDepth(small,i,0);setSnowDepth(small,cell(small,20,3),.6);layer.update(small);
  expect(layer.group.visible).toBe(true);expect(rows(layer)).toHaveLength(1);expect(rows(layer)[0]!.children).toHaveLength(2);expect(rows(layer)[0]!.visible).toBe(true);expect(chunk(layer,1,0).visible).toBe(true);expect(chunk(layer,0,0).visible).toBe(false);
  setSnowDepth(small,cell(small,20,3),0);layer.update(small,false,[cell(small,20,3)]);expect(rows(layer)[0]!.visible).toBe(false);
  layer.dispose();expect(layer.group.children).toHaveLength(0);
});

test('the compile sentinel shows its row for the compilation and restores it; a newer snapshot keeps its own state',()=>{
  const w=snowy(),layer=new SnowSurfaceLayer();layer.update(w);
  const restore=layer.prepareForCompile();expect(rows(layer)[0]!.visible).toBe(true);expect(chunk(layer,0,0).visible).toBe(true);expect(chunk(layer,0,0).frustumCulled).toBe(false);
  restore();expect(rows(layer)[0]!.visible).toBe(false);expect(chunk(layer,0,0).visible).toBe(false);expect(chunk(layer,0,0).frustumCulled).toBe(true);expect(chunk(layer,0,0).geometry.instanceCount).toBe(0);
  // Real snow arrives in the sentinel's chunk during the compilation: the restoration yields to it.
  const late=layer.prepareForCompile();setSnowDepth(w,cell(w,2,2),.6);setSnowDepth(w,cell(w,3,2),.6);layer.update(w,false,[cell(w,2,2),cell(w,3,2)]);late();
  expect(chunk(layer,0,0).geometry.instanceCount).toBe(2);expect(rows(layer)[0]!.visible).toBe(true);
  // With snow already present there is no sentinel.
  layer.prepareForCompile()();expect(chunk(layer,0,0).geometry.instanceCount).toBe(2);expect(rows(layer)[0]!.visible).toBe(true);
  layer.dispose();
});

test('fixed matrices: containers settle their chunks once and a clean scene update walks none of them',()=>{
  const w=snowy(),layer=new SnowSurfaceLayer(undefined,true),scene=new THREE.Scene();setSnowDepth(w,cell(w,20,20),.6);layer.update(w);scene.add(layer.group);
  // As in the game: a scene that recomposes its own matrix at each update forces every descendant.
  scene.matrixAutoUpdate=false;
  expect(layer.group).toBeInstanceOf(WorldCoordinateGroup);expect(rows(layer).every(row=>row instanceof WorldCoordinateGroup)).toBe(true);
  const group=layer.group as WorldCoordinateGroup;scene.updateMatrixWorld();const settled=group.matrixMetrics().nativeTraversals;
  let composed=0;for(const row of rows(layer))for(const m of row.children){const own=m.updateMatrix;m.updateMatrix=function(){composed++;return own.call(this);};}
  for(let i=0;i<5;i++)scene.updateMatrixWorld();
  expect(group.matrixMetrics().nativeTraversals).toBe(settled);expect(group.matrixMetrics().reusedTraversals).toBeGreaterThanOrEqual(5);expect(composed).toBe(0);
  expect(chunk(layer,1,1).matrixWorld.equals(new THREE.Matrix4())).toBe(true);
  // The ordinary container of public hosts keeps Three's own propagation.
  const plain=new SnowSurfaceLayer();plain.update(w);expect(plain.group).not.toBeInstanceOf(WorldCoordinateGroup);expect(rows(plain).every(row=>!(row instanceof WorldCoordinateGroup))).toBe(true);
  layer.dispose();plain.dispose();
});

test('chunks keep their capacity and placement: one box per snowy cell at its cell',()=>{
  const w=snowy(),layer=new SnowSurfaceLayer();setSnowDepth(w,cell(w,17,33),.6);layer.update(w);
  const m=chunk(layer,1,2),matrix=new THREE.Matrix4(),at=new THREE.Vector3();expect(m.geometry.instanceCount).toBe(1);
  (m as unknown as {getMatrixAt(i:number,target:THREE.Matrix4):void}).getMatrixAt(0,matrix);at.setFromMatrixPosition(matrix);expect([at.x,at.z]).toEqual([17,33]);
  expect(rows(layer)[2]!.children.indexOf(m)).toBe(1);expect(CHUNK*3).toBe(w.width);
  layer.dispose();
});
