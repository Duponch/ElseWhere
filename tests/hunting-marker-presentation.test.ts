import {expect,test,vi} from 'vitest';
import * as THREE from 'three/webgpu';
import {uniform} from 'three/tsl';
import {createWorld} from '../src/sim/engine';
import {designateHunt} from '../src/sim/hunting';
import {adultAgeTicks} from '../src/sim/animal-life';
import type {WildAnimal} from '../src/sim/wildlife-state';
import {WildlifeLayer} from '../src/render/WildlifeLayer';
import {ownActorPlaybackWorld435} from '../src/render/ActorPlayback435';
import {AnimalSlaughterMarkerStyle,ANIMAL_DESIGNATION_ATLAS_URL,animalSlaughterMarker} from '../src/render/AnimalSlaughterMarker';
import {AnimalModels} from '../src/render/models/AnimalModels';
import {growPawnBuffers} from '../src/render/pawn-buffers';
import {ANIMAL_SPECIES_IDS} from '../src/sim/animal-species';
import {animalPresentationSpecies403} from '../src/render/wildlife-presentation-groups';

function fixture(count=2){
 const world=createWorld(90,20,20);world.resources=[];world.jobs=[];
 const animals:WildAnimal[]=Array.from({length:count},(_,i)=>({id:world.nextId++,species:'hare',sex:'female',ageTicks:adultAgeTicks('hare'),x:7+i%8,z:4+Math.floor(i/8),food:.15,rest:.8,state:'moving',path:[],nextDecision:100,motion:{from:{x:6+i%8,z:4+Math.floor(i/8)},to:{x:7+i%8,z:4+Math.floor(i/8)},start:0,end:2}}));
 world.wildlife={profile:'temperate-hares-v1',rng:1,animals,eatenItems:0,eatenPlants:0,eatenNutrition:0};
 return{world,animals};
}
function mesh(layer:WildlifeLayer){return layer.mesh.children.find(m=>m.name.startsWith('Domestic slaughter')&&(m as THREE.Mesh<THREE.InstancedBufferGeometry>).geometry.instanceCount>0)as THREE.Mesh<THREE.InstancedBufferGeometry,THREE.SpriteNodeMaterial>;}

test('real hunt designation shares the slaughter batch and current interpolated animal streams without changing the world or uploading unchanged flags',()=>{
 const{world,animals}=fixture(),layer=new WildlifeLayer();
 try{
  expect(designateHunt(world,{type:'hunt',animalId:animals[0]!.id,enabled:true}).ok).toBe(true);
  animals[1]!.domestic={since:0,care:'none',tameness:5,nextDecay:45000,slaughter:true};const before=structuredClone(world);
  layer.update(world,undefined,true);const marker=mesh(layer),body=layer.mesh.children.find(m=>m.name.startsWith('Wild hare '))as THREE.Mesh<THREE.InstancedBufferGeometry>;
  expect(marker.visible).toBe(true);expect(marker.geometry.instanceCount).toBe(2);expect(layer.mesh.children.filter(m=>m.name.startsWith('Domestic slaughter'))).toHaveLength(new Set(ANIMAL_SPECIES_IDS.map(animalPresentationSpecies403)).size);
  for(const name of ['aFrom','aTo','aTravel','aScale','aAnimal'])expect(marker.geometry.getAttribute(name)).toBe(body.geometry.getAttribute(name));
  const flags=marker.geometry.getAttribute('aSlaughter')as THREE.InstancedBufferAttribute;expect([flags.getX(0),flags.getX(1)]).toEqual([2,1]);const version=flags.version;
  for(let i=0;i<4;i++)layer.update(world,undefined,false);expect(flags.version).toBe(version);expect(world).toEqual(before);
  const cancelled=structuredClone(world);expect(designateHunt(cancelled,{type:'hunt',animalId:animals[0]!.id,enabled:false}).ok).toBe(true);layer.update(cancelled,undefined);expect([flags.getX(0),flags.getX(1)]).toEqual([0,1]);
  ownActorPlaybackWorld435(world,true);layer.update(world,undefined);expect(flags.getX(0)).toBe(2);const dead=structuredClone(world);ownActorPlaybackWorld435(dead,true);dead.wildlife!.animals[0]!.state='dead';layer.adoptPhase297(dead,[0]);expect(flags.getX(0)).toBe(0);
 }finally{layer.dispose();}
});

test('hunting marker grows with the resident pool and disappears when its actor is removed or domesticated',()=>{
 const{world,animals}=fixture(20),layer=new WildlifeLayer();world.hunting={targets:[animals[19]!.id],completed:0};
 try{
  layer.update(world,undefined,true);const marker=mesh(layer),body=layer.mesh.children.find(m=>m.name.startsWith('Wild hare '))as THREE.Mesh<THREE.InstancedBufferGeometry>;
  expect(marker.geometry.instanceCount).toBe(20);expect(marker.geometry.getAttribute('aSlaughter').getX(19)).toBe(2);for(const name of ['aFrom','aTo','aTravel','aScale','aAnimal'])expect(marker.geometry.getAttribute(name)).toBe(body.geometry.getAttribute(name));
  const tamed=structuredClone(world);tamed.wildlife!.animals[19]!.domestic={since:0,care:'none',tameness:5,nextDecay:45000};layer.update(tamed,undefined);expect(marker.visible).toBe(false);
  const gone=structuredClone(world);gone.wildlife!.animals=gone.wildlife!.animals.slice(0,19);layer.update(gone,undefined);expect(marker.visible).toBe(false);expect(marker.geometry.instanceCount).toBe(19);
 }finally{layer.dispose();}
});

test('native wildlife keeps resident bodies across roster changes and attaches only visible markers',()=>{
 const {world,animals}=fixture(20),layer=new WildlifeLayer(undefined,undefined,undefined,true);
 try{
  expect(layer.mesh.children).toHaveLength(0);
  layer.update(world,undefined,true);
  const [body]=layer.mesh.children;
  expect(layer.mesh.children).toHaveLength(1);expect(body?.name).toMatch(/^Wild hare /);
  expect(layer.flames.children).toHaveLength(0);
  const removed=vi.fn();body!.addEventListener('removed',removed);
  const added=structuredClone(world);
  added.wildlife!.animals.push({...animals[0]!,id:added.nextId++,species:'alpaca'});
  added.hunting={targets:[animals[19]!.id],completed:0};
  layer.update(added,undefined);
  const marker=mesh(layer);
  expect(marker.geometry.getAttribute('aFrom')).toBe((body as THREE.Mesh).geometry.getAttribute('aFrom'));
  expect(layer.mesh.children.filter(child=>child.visible)).toHaveLength(3);
  expect(removed).toHaveBeenCalledTimes(0);
  const restore=layer.prepare('all');
  const second=layer.prepare('all');
  expect(layer.inactiveRigs().length).toBeGreaterThan(0);
  expect(layer.flames.children.every(child=>child.visible)).toBe(true);
  expect(layer.flames.children.length).toBeGreaterThan(2);
  layer.update(structuredClone(world),undefined);
  restore();
  expect(layer.mesh.children.length).toBeGreaterThan(1);
  second();
  expect(layer.mesh.children).toEqual([body]);expect(layer.flames.children).toHaveLength(0);
  expect(removed).toHaveBeenCalledTimes(0);
 }finally{layer.dispose();}
});

test.each(['hare','alpaca'])('the %s marker keeps the body attribute identities across successive growths',species=>{
 const models=new AnimalModels(),style=new AnimalSlaughterMarkerStyle();
 const source=models.get(species).instantiate(16),body=new THREE.Mesh(source,new THREE.MeshBasicMaterial());
 const marker=animalSlaughterMarker(source,{blend:uniform(1),travelTime:uniform(0)},style,1);
 const names=['aFrom','aTo','aTravel','aScale','aAnimal'];
 marker.geometry.getAttribute('aSlaughter').setX(0,2);
 try{
  for(const [required,capacity] of [[20,32],[40,64]] as const){
   const previous=body.geometry.getAttribute('aFrom');
   growPawnBuffers([body,marker],required);
   expect(body.geometry.getAttribute('aFrom')).not.toBe(previous);
   for(const name of names)expect(marker.geometry.getAttribute(name)).toBe(body.geometry.getAttribute(name));
   expect(body.geometry.getAttribute('aFrom').count).toBe(capacity);
   const flags=marker.geometry.getAttribute('aSlaughter');
   expect(flags.count).toBe(capacity);
   expect(flags.getX(0)).toBe(2);
  }
 }finally{body.geometry.dispose();body.material.dispose();marker.geometry.dispose();(marker.material as THREE.Material).dispose();style.dispose();models.dispose();}
});

test('hunting/slaughter share one atlas and identical zoom cutoffs, including the zero cutoff setting',()=>{
 const style=new AnimalSlaughterMarkerStyle(),camera=new THREE.OrthographicCamera(-10,10,10,-10,.1,100);camera.position.set(0,15,15);camera.lookAt(0,0,0);camera.updateMatrixWorld();
 try{
  const svg=decodeURIComponent(ANIMAL_DESIGNATION_ATLAS_URL.split(',')[1]!);expect(svg).toContain('data-pictogram="target"');expect(svg).toContain('data-pictogram="slaughter"');
  style.setMinCellPixels(32);style.present(camera,600,31);expect(style.enabled.value).toBe(0);style.present(camera,600,32);expect(style.enabled.value).toBe(1);
  style.setMinCellPixels(0);style.present(camera,600,1);expect(style.enabled.value).toBe(1);expect(style.limited.value).toBe(0);
 }finally{style.dispose();}
});

test('actual animated head marker compiles cold within native attribute/buffer limits and retains one icon sample',()=>{
 const{world}=fixture(),layer=new WildlifeLayer();world.hunting={targets:[world.wildlife!.animals[0]!.id],completed:0};layer.update(world,undefined,true);const marker=mesh(layer);
 const renderer=new THREE.WebGPURenderer({canvas:{width:960,height:600,style:{}}as HTMLCanvasElement}),init=vi.spyOn(renderer,'init').mockImplementation(()=>{throw Error('Cold marker inspection cannot request a device');});
 renderer.hasFeature=()=>false;renderer.outputColorSpace=THREE.LinearSRGBColorSpace;Reflect.set(renderer.backend,'device',{features:new Set<string>(),limits:{maxUniformBufferBindingSize:65536}});Reflect.set(renderer.backend,'renderer',renderer);
 const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-3,3,2,-2,.1,100);scene.add(marker);camera.position.set(3,4,6);camera.lookAt(0,1,0);camera.updateMatrixWorld();scene.updateMatrixWorld(true);
 interface Inspector {scene:THREE.Scene;camera:THREE.Camera;material:THREE.Material;vertexShader:string;fragmentShader:string;build():unknown;getAttributesArray():{name:string;node?:{attribute?:THREE.BufferAttribute|THREE.InterleavedBufferAttribute}}[];getBindings():{bindings:{isSampledTexture?:boolean;visibility:number;texture?:THREE.Texture}[]}[]}
 const Builder=THREE.WGSLNodeBuilder as unknown as new(o:THREE.Object3D,r:THREE.WebGPURenderer)=>Inspector;
 try{
  const builder=new Builder(marker,renderer);builder.scene=scene;builder.camera=camera;builder.material=marker.material;builder.build();
  const attributes=builder.getAttributesArray().map(a=>a.node?.attribute??marker.geometry.getAttribute(a.name)),buffers=new Set(attributes.filter(Boolean).map(a=>a instanceof THREE.InterleavedBufferAttribute?a.data:a));
  expect(attributes.length).toBeLessThanOrEqual(16);expect(buffers.size).toBeLessThanOrEqual(8);expect(builder.getBindings().flatMap(b=>b.bindings).filter(b=>b.isSampledTexture&&(b.visibility&2))).toHaveLength(1);
  expect(builder.vertexShader).toContain('sin(');expect(init).not.toHaveBeenCalled();
 }finally{marker.removeFromParent();layer.dispose();init.mockRestore();}
},60_000);
