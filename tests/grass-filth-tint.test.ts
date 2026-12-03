import {expect,test} from 'vitest';
import * as THREE from 'three/webgpu';
import {FilthLayer} from '../src/render/FilthLayer';
import {GpuGroundGrassLayer,groundGrassPixels} from '../src/render/GpuGroundGrassLayer';
import {BAKED_FILTH_KINDS,FILTH_ATLAS} from '../src/render/filth-appearance';
import {FILTH_KINDS,type FilthRecord} from '../src/sim/filth-rules';
import {createWorld} from '../src/sim/engine';
import type {FilthSurface} from '../src/render/surface-height';

const stain=(id:number,kind:FilthRecord['kind'],x:number,z:number,thickness=1):FilthRecord=>({id,kind,x,z,thickness,grownCore:0,expiresAfterCore:100000,nextCheckCore:100});

test('grass directory shares every actual filth pigment, transform, ground clip and ordering',()=>{
  const width=60,height=8,surface:FilthSurface={width,height,tiles:Array.from({length:width*height},()=>({terrain:'soil'}))};
  surface.tiles[3*width+2]={terrain:'soil',floor:'wood-planks'};
  const layer=new FilthLayer(),items=FILTH_KINDS.map((kind,i)=>stain(i+1,kind,2+i*4,3,2));
  layer.update(items,false,surface);
  const tint=layer.groundTint,records=tint.records.image.data as Float32Array,index=tint.index.image.data as Float32Array;
  expect(tint.atlas).toBe(layer['atlas']);expect(tint.atlas.colorSpace).toBe(THREE.SRGBColorSpace);
  const pose=layer.mesh.geometry.getAttribute('filthPose'),shape=layer.mesh.geometry.getAttribute('filthShape'),clip=layer.mesh.geometry.getAttribute('filthClip');
  const seen=new Set<number>();
  for(let header=0;header<index.length;header+=4){let previous=-1;for(let ordinal=0;ordinal<index[header+1]!;ordinal++){
    const at=(index[header]!+ordinal)*12,row=Array.from(records.slice(at,at+12));seen.add(Math.floor(row[6]!/FILTH_ATLAS.variants));
    const matching=Array.from({length:layer.mesh.geometry.instanceCount},(_,i)=>i).find(i=>
      pose.getX(i)===row[0]&&pose.getZ(i)===row[1]&&Math.fround(Math.cos(pose.getW(i)))===row[2]&&Math.fround(Math.sin(pose.getW(i)))===row[3]&&
      shape.getX(i)===row[4]&&shape.getY(i)===row[5]&&shape.getZ(i)===row[6]&&shape.getW(i)===row[7]&&
      clip.getX(i)===row[8]&&clip.getY(i)===row[9]&&clip.getZ(i)===row[10]&&clip.getW(i)===row[11]&&pose.getY(i)<.02);
    expect(matching).toBeDefined();expect(matching).toBeGreaterThan(previous);previous=matching!;
  }}
  expect([...seen].sort((a,b)=>a-b)).toEqual(BAKED_FILTH_KINDS.map((_,i)=>i));
  layer.dispose();
});

test('only changed adopted filth updates the directory; texture toggles and grass frames retain it',()=>{
  const world=createWorld(444,8,8);world.tiles=world.tiles.map(()=>({terrain:'soil'}));
  world.resources=[];world.structures=[];world.piles=[];world.packed=[];
  const items=[stain(1,'ash',2,3),stain(2,'vomit',4,3),stain(3,'blood',4,3)];
  world.filth={rng:17,items,cleaned:0};
  const filth=new FilthLayer();filth.update(items,false,world);
  const tint=filth.groundTint,grass=new GpuGroundGrassLayer(undefined,Infinity,undefined,undefined,undefined,undefined,tint);
  grass.update(world);
  // The actual shared decal path supersedes the old per-blade blood census.
  expect(grass.bloodMap.image.width).toBe(1);
  const index=tint.index,records=tint.records,versions=[index.version,records.version,tint.atlas.version];
  items[0]!.nextCheckCore++;filth.update(items,false,world);
  grass.setTexturesEnabled(false);grass.setTexturesEnabled(true);
  const camera=new THREE.OrthographicCamera(-4,4,4,-4,.1,100);camera.position.set(4,8,7);camera.lookAt(3,0,3);
  grass.present(camera,new THREE.Vector3(3,0,3),8,60);
  expect([index.version,records.version,tint.atlas.version]).toEqual(versions);
  items[0]!.kind='dirt';filth.update(items,false,world);
  expect(index.version).toBe(versions[0]!+1);expect(records.version).toBe(versions[1]!+1);
  expect(tint.index).toBe(index);expect(tint.records).toBe(records);
  filth.update([],false,world);expect(Array.from(index.image.data!).every(v=>v===0)).toBe(true);
  grass.dispose();filth.dispose();
});

test('raised filth keeps the grass directory resident until a stain reaches the ground',()=>{
  const width=12,height=8,surface:FilthSurface={width,height,tiles:Array.from({length:width*height},()=>({terrain:'soil'}))};
  for(let z=2;z<=4;z++)for(let x=6;x<=8;x++)surface.tiles[z*width+x]!.floor='wood-planks';
  const ground=stain(1,'blood',2,3),raised=stain(2,'dirt',7,3),layer=new FilthLayer();
  layer.update([ground],false,surface);
  const {index,records}=layer.groundTint;
  const versions=[index.version,records.version],count=layer.mesh.geometry.instanceCount;
  layer.update([raised,ground],false,surface);
  expect(layer.mesh.geometry.instanceCount).toBeGreaterThan(count);
  expect([index.version,records.version]).toEqual(versions);

  delete surface.tiles[3*width+7]!.floor;
  layer.update([raised,ground],false,surface);
  expect([index.version,records.version]).toEqual(versions.map(version=>version+1));
  layer.dispose();
});

test('resident grass ranges preserve each ordered record across insertions, removals and changed bounds',()=>{
  const world=createWorld(444,16,16);world.tiles=world.tiles.map(()=>({terrain:'soil'}));
  const resident=new FilthLayer(),literal=new FilthLayer();
  const a=stain(1,'ash',2,2),b=stain(2,'dirt',7,7),c=stain(3,'blood',12,12);
  const read=(layer:FilthLayer)=>{
    const tint=layer.groundTint,{x,z,y,w}=tint['bounds'].value,iw=tint.index.image.width;
    const index=tint.index.image.data as Float32Array,records=tint.records.image.data as Float32Array;
    return [...tint.cells].sort((a,b)=>a-b).map(cell=>{
      const cx=cell%world.width,cz=Math.floor(cell/world.width);
      expect(cx).toBeGreaterThanOrEqual(x);expect(cx).toBeLessThanOrEqual(z);
      expect(cz).toBeGreaterThanOrEqual(y);expect(cz).toBeLessThanOrEqual(w);
      const header=((cz-y)*iw+cx-x)*4,first=index[header]!,count=index[header+1]!;
      return [cell,records.slice(first*12,(first+count)*12)];
    });
  };
  const apply=(items:FilthRecord[])=>{
    world.filth={rng:17,items,cleaned:0};resident.updateWorld(world);literal.update(items,false,world);
    expect(read(resident)).toEqual(read(literal));
  };
  try{
    apply([a,b,c]);
    const index=resident.groundTint.index.image.data,coverage=resident.groundTint.cells;
    const d=stain(4,'vomit',7,7,3);
    apply([a,d,b,c]);
    expect(resident.groundTint.index.image.data).toBe(index);
    apply([a,{...d,z:8,thickness:2},c]);
    apply([c,a]);
    apply([c,a,stain(5,'ash',1,12)]);
    apply([]);
    expect(coverage.size).toBeGreaterThan(0);
  }finally{resident.dispose();literal.dispose();}
});

test('existing coverage texels reject clean cells while adopted candidate changes retain pigment, snow and covers',()=>{
  const world=createWorld(444,12,12);world.tiles=world.tiles.map(()=>({terrain:'soil'}));
  world.resources=[];world.structures=[{id:400,kind:'wall',x:3,z:3,orientation:0,footprint:'standard'}];world.piles=[];world.packed=[];
  world.tiles[3*world.width+2]={terrain:'soil',floor:'wood-planks'};
  world.tiles[3*world.width+4]={terrain:'soil',snowDepth:.1};
  world.tiles[3*world.width+5]={terrain:'soil',snowDepth:.6};
  const items=[stain(1,'ash',4,3,3)];world.filth={rng:17,items,cleaned:0};
  const filth=new FilthLayer(),grass=new GpuGroundGrassLayer(undefined,Infinity,undefined,undefined,undefined,undefined,filth.groundTint);
  const check=()=>{
    const clean=groundGrassPixels({...world,filth:{...world.filth!,items:[]}}),actual=grass.map.image.data as Uint8Array;
    let candidates=0,cleanCells=0;
    for(let i=0;i<world.tiles.length;i++){
      expect(actual.slice(i*4,i*4+3)).toEqual(clean.slice(i*4,i*4+3));
      const expected=clean[i*4+3]===255&&filth.groundTint.cells.has(i)?254:clean[i*4+3];
      expect(actual[i*4+3],`cell ${i}`).toBe(expected);
      if(expected===254)candidates++;if(expected===255)cleanCells++;
    }
    return{candidates,cleanCells};
  };
  // The directory is adopted before grass, including the first image.
  filth.update(items,false,world);grass.update(world);
  expect(check().candidates).toBeGreaterThan(0);expect(check().cleanCells).toBeGreaterThan(50);
  const snapshot=filth.groundTint.cells,captured=[...snapshot],version=grass.map.version;
  items[0]!.id++;filth.update(items,false,world);grass.update(world);
  expect(filth.groundTint.cells).toBe(snapshot);expect(grass.map.version).toBe(version);
  // Multiple directory adoptions may precede the next grass application.
  items[0]!.x=7;filth.update(items,false,world);items[0]!.x=9;filth.update(items,false,world);grass.update(world);
  expect([...snapshot]).toEqual(captured);expect(filth.groundTint.cells).not.toBe(snapshot);check();
  world.filth.items=[];filth.update([],false,world);grass.update(world);
  expect(check().candidates).toBe(0);expect(filth.groundTint.cells.size).toBe(0);
  grass.dispose();filth.dispose();
});

test('pigment-only alpha edits keep native draw plans resident; real cover changes invalidate them',()=>{
  const world=createWorld(444,8,8);world.tiles=world.tiles.map(()=>({terrain:'soil'}));
  world.resources=[];world.structures=[];world.piles=[];world.packed=[];world.filth={rng:17,items:[],cleaned:0};
  const filth=new FilthLayer(),grass=new GpuGroundGrassLayer(undefined,Infinity,undefined,undefined,undefined,undefined,filth.groundTint);
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-2,2,2,-2,.1,100),target=new THREE.Vector3(3,0,3);
  scene.add(grass.mesh);scene.updateMatrixWorld();camera.coordinateSystem=THREE.WebGPUCoordinateSystem;camera.position.set(3,8,7);camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld();
  let uploads=0;
  const renderer={backend:{isWebGPUBackend:true,device:{features:new Set(['indirect-first-instance'])}},_attributes:{update(){uploads++;},delete(){}}}as unknown as Parameters<THREE.Mesh['onBeforeRender']>[0];
  const submit=()=>{grass.present(camera,target,8,60);grass.mesh.onBeforeRender(renderer,scene,camera,grass.mesh.geometry,grass.mesh.material,null as unknown as THREE.Group);};
  filth.update([],false,world);grass.update(world);submit();
  const before=grass.coverDrawMetrics(),beforeUploads=uploads,version=grass.map.version;
  world.filth.items=[stain(1,'ash',2,3)];filth.update(world.filth.items,false,world);grass.update(world);submit();
  expect(grass.map.version).toBeGreaterThan(version);expect(grass.coverDrawMetrics().plans).toBe(before.plans);expect(uploads).toBe(beforeUploads);
  world.structures=[{id:400,kind:'wall',x:2,z:3,orientation:0,footprint:'standard'}];grass.update(world);submit();
  expect(grass.coverDrawMetrics().plans).toBe(before.plans+1);
  grass.dispose();filth.dispose();
});
