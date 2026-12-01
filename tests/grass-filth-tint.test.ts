import {expect,test} from 'vitest';
import * as THREE from 'three/webgpu';
import {FilthLayer} from '../src/render/FilthLayer';
import {GpuGroundGrassLayer} from '../src/render/GpuGroundGrassLayer';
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
