import {expect,test,vi} from 'vitest';
import * as THREE from 'three/webgpu';
import {stubReferenceBakeToSink,stubResidentPaintToSink,stubCheckpointPaintToSink,stubReplayCheckpointMaskR8} from './fixtures/reference-paint-bake-stub';
vi.mock('../src/render/origami/reference-paint-library',async importOriginal=>({...await importOriginal<typeof import('../src/render/origami/reference-paint-library')>(),bakeReferencePaintLayersToSink:stubReferenceBakeToSink}));
vi.mock('../src/render/origami/reference-resident-paint-library',async importOriginal=>({...await importOriginal<typeof import('../src/render/origami/reference-resident-paint-library')>(),bakeResidentPaintToSink:stubResidentPaintToSink}));
vi.mock('../src/render/origami/checkpoint-paint-baker',async importOriginal=>({...await importOriginal<typeof import('../src/render/origami/checkpoint-paint-baker')>(),bakeCheckpointPaintToSink:stubCheckpointPaintToSink,replayCheckpointMaskR8:stubReplayCheckpointMaskR8}));
import {StartingArrivalLayer} from '../src/render/StartingArrivalLayer';
import {PodRescueLayer} from '../src/render/PodRescueLayer';
import {OrbitalDeliveryLayer} from '../src/render/OrbitalDeliveryLayer';
import {DoorLayer} from '../src/render/DoorLayer';
import {WindLayer} from '../src/render/WindLayer';
import {RoofLayer} from '../src/render/RoofLayer';
import {TimberCladdingLayer} from '../src/render/TimberCladdingLayer';
import {GraphicsStyleContext,withGraphicsStyle} from '../src/render/graphics-style';
import {DEFAULT_GRAPHICS_STYLE_PREFERENCES} from '../src/ui3d/native-preferences';
import {SURFACE_STROKE_FACE,SURFACE_STROKE_UV} from '../src/render/surfaces/NaturalSurfaceModels';
import type {OwnedStrokeModel} from '../src/render/surfaces/OwnedStrokeModel';
import {settlePreparedStrokes} from './fixtures/settle-prepared-strokes';

/** Real retained renderers only: no World, simulation admission or GPU device. */
function layers(){return [new StartingArrivalLayer(),new PodRescueLayer(),new OrbitalDeliveryLayer(),new DoorLayer(),new WindLayer(),new RoofLayer(),new TimberCladdingLayer()] as const;}
function root(layer:ReturnType<typeof layers>[number]):THREE.Group{return layer instanceof RoofLayer?layer.surface:layer.group;}
function isBrush(object:THREE.Object3D):object is THREE.Mesh {
 if(!(object instanceof THREE.Mesh))return false;
 const materials=Array.isArray(object.material)?object.material:[object.material];return materials.some(material=>material.userData.origamiContour===true);
}
function brushes(group:THREE.Group):THREE.Mesh[]{return group.children.filter(isBrush);}

test('independent retained solid renderers allocate no contours in the default style',()=>{
 const context=new GraphicsStyleContext(),created=withGraphicsStyle(context,layers);
 try{for(const layer of created)expect(brushes(root(layer))).toHaveLength(0);}finally{for(const layer of created)layer.dispose();context.dispose();}
});

test('extra Origami solids carry their face ink on the resident body',()=>{
 const context=new GraphicsStyleContext({...DEFAULT_GRAPHICS_STYLE_PREFERENCES,style:'origami',edges:0,blackEdges:.6}),created=withGraphicsStyle(context,layers);
 try{
  for(const layer of created){
   const group=root(layer),bodies=group.children.filter((object):object is THREE.Mesh=>object instanceof THREE.Mesh);
   expect(brushes(group)).toHaveLength(0);
   for(const body of bodies){
    const vertices=body.geometry.getAttribute('position').count;
    // The empty roof region does not own any source coordinates until its
    // first physical roof update, unlike the eagerly allocated box models.
    if(layer instanceof RoofLayer){expect(vertices).toBe(0);continue;}
    expect(vertices).toBeGreaterThan(0);
    expect(body.geometry.getAttribute(SURFACE_STROKE_FACE)?.count).toBe(vertices);
    expect(body.geometry.getAttribute(SURFACE_STROKE_UV)?.count).toBe(vertices);
    for(const material of Array.isArray(body.material)?body.material:[body.material])expect((material as THREE.NodeMaterial).colorNode).not.toBeNull();
   }
  }
  // Force the real capsule instances visible through their explicit preview
  // seam; this does not create a durable arrival or an incident.
  for(const layer of created)if(layer instanceof StartingArrivalLayer||layer instanceof PodRescueLayer||layer instanceof OrbitalDeliveryLayer){
   layer.mesh.activeCount=1;
   const geometry=layer.mesh.geometry,material=layer.mesh.material as THREE.NodeMaterial,pose=material.positionNode,mask=material.maskNode;
   expect(geometry.instanceCount).toBe(1);expect(pose).not.toBeNull();
   context.update({...context.preferences,blackEdges:0});expect(context.lineOpacity.value).toBe(0);
   context.update({...context.preferences,blackEdges:.6});expect(context.lineOpacity.value).toBe(.6);
   expect(layer.mesh.geometry).toBe(geometry);expect(material.positionNode).toBe(pose);expect(material.maskNode).toBe(mask);
   layer.mesh.activeCount=0;expect(geometry.instanceCount).toBe(0);
  }
 }finally{for(const layer of created)layer.dispose();context.dispose();}
});

test('capsule ink width and irregularity update the same prepared strokes while preserving the body and fade',()=>{
 const context=new GraphicsStyleContext({...DEFAULT_GRAPHICS_STYLE_PREFERENCES,style:'origami',edgeWidth:1,strokeImperfection:0}),layer=withGraphicsStyle(context,()=>new StartingArrivalLayer());
 try{
  layer.mesh.activeCount=1;
  const geometry=layer.mesh.geometry,model=Reflect.get(layer,'surfaceModel') as OwnedStrokeModel;
  const strokes=context.preparedStrokes.acquire(model.stroke)!;
  expect(strokes.snapshot().ready).toBe(true);
  const canonical=model.stroke.values.slice(),initial=strokes.snapshot().settingsKey;
  const bodyPosition=layer.mesh.geometry.getAttribute('position'),bodyBefore=Array.from({length:bodyPosition.count*3},(_,i)=>bodyPosition.getComponent(Math.floor(i/3),i%3));
  const material=layer.mesh.material as THREE.NodeMaterial,pose=material.positionNode,opacity=material.opacityNode;
  expect(bodyPosition.count).toBeGreaterThan(0);expect(strokes.buffer.count).toBeGreaterThan(0);
  for(const [scale,amount]of [[.5,0],[5,.8],[1,0]] as const){
   context.update({...context.preferences,edgeWidth:scale,strokeImperfection:amount});settlePreparedStrokes(context);
   expect(strokes.width.value).toBe(Math.fround(scale));expect(strokes.irregularity.value).toBe(Math.fround(amount));
   expect(context.preparedStrokes.ownedStorage435()).toContain(strokes.buffer);
   expect(layer.mesh.geometry).toBe(geometry);expect(material.positionNode).toBe(pose);expect(material.opacityNode).toBe(opacity);
  }
  expect(strokes.snapshot().settingsKey).toBe(initial);
  expect(model.stroke.values).toEqual(canonical);
  expect(Array.from({length:bodyPosition.count*3},(_,i)=>bodyPosition.getComponent(Math.floor(i/3),i%3))).toEqual(bodyBefore);
 }finally{layer.dispose();context.dispose();}
});

test('door capacity replacement rebinds the resident body and retires its obsolete geometry',()=>{
 const context=new GraphicsStyleContext({...DEFAULT_GRAPHICS_STYLE_PREFERENCES,style:'origami'}),layer=withGraphicsStyle(context,()=>new DoorLayer());
 try{
  const previous=layer.mesh.geometry,retired=vi.spyOn(previous,'dispose'),material=layer.mesh.material;
  // Exercise the producer's real capacity seam without admitting a World.
  layer.mesh.allocate(Reflect.get(layer,'base') as THREE.BufferGeometry,512);
  Reflect.apply(Reflect.get(layer,'allocateAttributes'),layer,[512]);layer.mesh.activeCount=300;
  layer.setTexturesEnabled(false);
  layer.setTexturesEnabled(true);
  const geometry=layer.mesh.geometry;
  expect(geometry).not.toBe(previous);expect(retired).toHaveBeenCalledOnce();
  expect(geometry.instanceCount).toBe(300);expect(layer.mesh.material).toBe(material);
  for(const name of ['boxMatrix0','boxMatrix1','boxMatrix2','boxMatrix3','doorCurrent','doorPrevious','doorShift'])expect(geometry.getAttribute(name).count).toBe(512);
  expect(geometry.getAttribute(SURFACE_STROKE_FACE).count).toBe(geometry.getAttribute('position').count);
  expect(brushes(layer.group)).toHaveLength(0);
 }finally{layer.dispose();context.dispose();}
});
