import {expect,test,vi} from 'vitest';
import * as THREE from 'three/webgpu';
import {uniform} from 'three/tsl';
import {createWorld} from '../src/sim/index';
import {AnimationDetail} from '../src/render/AnimationDetail';
import {FxAnimationCache} from '../src/render/FxAnimationCache';
import {attachedFireMesh,presentAttachedFire} from '../src/render/FireLayer';
import {sampleActorRoot} from '../src/render/ActorAnimationCache';
import {growPawnBuffers} from '../src/render/pawn-buffers';

type Observed={mock:{calls:unknown[][];contexts:unknown[]}};
function camera(){const view=new THREE.OrthographicCamera(-360/16,360/16,360/16,-360/16,.1,1000);view.position.set(8,20,30);view.lookAt(8,0,8);view.updateProjectionMatrix();return view;}
function source(count:number){const g=new THREE.InstancedBufferGeometry();for(const name of ['aFrom','aTo','aTravel'])g.setAttribute(name,new THREE.InstancedBufferAttribute(new Float32Array(count*4),4));g.instanceCount=count;for(let row=0;row<count;row++){(g.getAttribute('aFrom') as THREE.InstancedBufferAttribute).setXYZW(row,8+row,0,8,0);(g.getAttribute('aTo') as THREE.InstancedBufferAttribute).setXYZW(row,8+row,0,8,0);}return g;}
function setRoot(g:THREE.BufferGeometry,row:number,x:number,y:number,z:number){for(const name of ['aFrom','aTo']){const a=g.getAttribute(name) as THREE.InstancedBufferAttribute;a.setXYZW(row,x,y,z,0);a.needsUpdate=true;}}
function anchor(g:THREE.BufferGeometry,prefix:string,row:number,time:number,blend:number){return sampleActorRoot(g.getAttribute(prefix+'From'),g.getAttribute(prefix+'To'),g.getAttribute(prefix+'Travel'),row,time,blend);}
function caches(observed:Observed){const result=[...new Set(observed.mock.contexts)] as FxAnimationCache[];expect(result.every(cache=>cache instanceof FxAnimationCache)).toBe(true);return result;}
function palette(cache:FxAnimationCache,row:number){const values:number[]=[];for(let cell=0;cell<cache.cells;cell++)for(let component=0;component<4;component++)values.push(cache.get(row,cell,component));return values;}
function writes(observed:Observed,owners:FxAnimationCache[]){return observed.mock.calls.filter((args,index)=>owners.includes(observed.mock.contexts[index] as FxAnimationCache)&&typeof args[1]==='number'&&args[1]>0).length;}
function attributes(g:THREE.BufferGeometry){return Object.fromEntries(Object.keys(g.attributes).map(name=>[name,Array.from(g.getAttribute(name).array)]));}
function expectXYZ(actual:{x:number;y:number;z:number},expected:{x:number;y:number;z:number}){expect(actual.x).toBeCloseTo(expected.x,5);expect(actual.y).toBeCloseTo(expected.y,5);expect(actual.z).toBeCloseTo(expected.z,5);}

test('middle attached-fire compact anchor follows the moved burning source without baking the effect palette',()=>{
  // Declared render streams, matching the existing FX compaction fixture.
  // No World, Engine, Raw save or GPU execution is manufactured here.
  const detail=new AnimationDetail(),view=camera(),g=source(3),clock={travelTime:uniform(0),blend:uniform(1)},mesh=attachedFireMesh(g,clock,1,detail);
  const fire=g.getAttribute('aFire') as THREE.InstancedBufferAttribute,observed=vi.spyOn(FxAnimationCache.prototype,'sample'),sets=vi.spyOn(FxAnimationCache.prototype,'set'),handles=vi.spyOn(detail,'createHandle');
  const release=vi.fn(),staticVertices=mesh.geometry.getAttribute('position'),index=mesh.geometry.index,slots=mesh.geometry.getAttribute('fxSlot');
  mesh.geometry.addEventListener('dispose',release);
  const clockTokens=()=>handles.mock.results.map(result=>{if(result.type!=='return')throw Error('Real handle creation failed');return {...result.value};});
  try{
    fire.setX(2,.5);fire.needsUpdate=true;const before=attributes(g);
    detail.beginFrame(0,view,720,0);presentAttachedFire(mesh,g,clock,detail);
    const geometry=mesh.geometry as THREE.InstancedBufferGeometry,owners=caches(observed);expect(owners).toHaveLength(1);expect(detail.classify(10,0,8)).toBe(1);
    const cache=owners[0]!,held=palette(cache,2),heldWrites=writes(sets,owners),heldClocks=clockTokens(),initial=anchor(geometry,'a',0,clock.travelTime.value,clock.blend.value);
    expect(release).not.toHaveBeenCalled();
    expect(geometry.getAttribute('position')).toBe(staticVertices);
    expect(geometry.index).toBe(index);
    expect(geometry.getAttribute('fxSlot')).toBe(slots);
    expect(geometry.instanceCount).toBe(1);expect(geometry.getAttribute('fxSlot').getX(0)).toBe(2);expect(geometry.getAttribute('aFrom')).not.toBe(g.getAttribute('aFrom'));expect(attributes(g)).toEqual(before);
    expect((mesh.material as THREE.MeshStandardNodeMaterial).positionNode).toBeDefined();expect(cache.reads).toBe(false);expect(heldWrites).toBe(0);
    setRoot(g,2,10.75,.25,8.5);clock.travelTime.value=.04;const movedSource=attributes(g);
    detail.beginFrame(40,view,720,.24);presentAttachedFire(mesh,g,clock,detail);
    const moved=anchor(geometry,'a',0,clock.travelTime.value,clock.blend.value),expected=anchor(g,'a',2,clock.travelTime.value,clock.blend.value);
    // These are the compact attributes consumed by the real positionNode.
    // sampleActorRoot reads those inputs; it does not evaluate the GPU graph.
    expectXYZ(moved,expected);expect(moved.x).toBeGreaterThan(initial.x);expect(geometry.getAttribute('fxSlot').getX(0)).toBe(2);
    expect(palette(cache,2)).toEqual(held);expect(writes(sets,owners)).toBe(heldWrites);expect(clockTokens()).toEqual(heldClocks);expect(attributes(g)).toEqual(movedSource);expect(fire.getX(2)).toBe(.5);
    detail.beginFrame(84,view,720,.504);clock.travelTime.value=.084;presentAttachedFire(mesh,g,clock,detail);
    expect(writes(sets,owners)).toBe(0);expect(palette(cache,2)).toEqual(held);
  }finally{observed.mockRestore();sets.mockRestore();handles.mockRestore();mesh.geometry.dispose();(mesh.material as THREE.Material).dispose();g.dispose();}
});

test('compact fire rebinds the grown actor buffer while preserving the cone used for warm-up',()=>{
  const detail=new AnimationDetail(),view=camera(),clock={travelTime:uniform(0),blend:uniform(1)};
  const bodyMaterial=new THREE.MeshBasicMaterial(),body=new THREE.Mesh(source(2),bodyMaterial);
  const fire=attachedFireMesh(body.geometry,clock,1,detail);
  const initial=body.geometry.getAttribute('aFire') as THREE.InstancedBufferAttribute;
  initial.setX(1,.5);initial.needsUpdate=true;
  try{
    detail.beginFrame(0,view,720,0);presentAttachedFire(fire,body.geometry,clock,detail);
    const retired=vi.fn();fire.geometry.addEventListener('dispose',retired);
    growPawnBuffers([body,fire],3);
    expect(retired).toHaveBeenCalledTimes(1);
    body.geometry.instanceCount=3;
    setRoot(body.geometry,2,10,0,8);
    const amounts=body.geometry.getAttribute('aFire') as THREE.InstancedBufferAttribute;
    amounts.setX(1,0);amounts.setX(2,.75);amounts.needsUpdate=true;
    const release=vi.fn(),geometry=fire.geometry as THREE.InstancedBufferGeometry;
    geometry.addEventListener('dispose',release);
    detail.beginFrame(40,view,720,.24);presentAttachedFire(fire,body.geometry,clock,detail);
    expect(release).not.toHaveBeenCalled();
    expect(geometry.instanceCount).toBe(1);
    expect(geometry.getAttribute('fxSlot').getX(0)).toBe(2);
    expect(geometry.getAttribute('aFire')).not.toBe(amounts);
    expect(geometry.getAttribute('aFire').getX(0)).toBe(.75);
    expectXYZ(anchor(geometry,'a',0,0,1),anchor(body.geometry,'a',2,0,1));
    expect(amounts.getX(0)).toBe(0);
    expect(amounts.getX(2)).toBe(.75);
  }finally{fire.geometry.dispose();(fire.material as THREE.Material).dispose();body.geometry.dispose();bodyMaterial.dispose();}
});

