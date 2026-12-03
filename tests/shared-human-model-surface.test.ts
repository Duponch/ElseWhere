import {expect,test} from 'vitest';
import * as THREE from 'three/webgpu';
import {createHumanWearGeometry,HumanModels} from '../src/render/models/HumanModels';
import {HumanCargoModel} from '../src/render/models/HumanCargoModel';
import {origamiHumanGeometry} from '../src/render/origami/human-geometry';
import {cargoGeometry,selectCargoGeometryKinds,prepareCargoGeometryForCompile} from '../src/render/pawn-geometry';
import {assertHalfUvFaceStrokeHeaders} from '../src/render/surfaces/FaceStrokeTable';

test('complete common human model retains each canonical triangle, clinical alias, authored paint UV and resident equipment',()=>{
 const features={smithing:true,mace:true,longsword:true,spear:true},models=new HumanModels(),canonical=origamiHumanGeometry(true,true,true,true,false,false),model=models.get(features),body=model.createGeometry(),other=model.createGeometry();let bodyRetired=false;
 try{
  expect(models.get(features)).toBe(model);expect(model.key).not.toMatch(/pastel|gouache|default|origami/);expect(body).not.toBe(other);expect(body.index!.count).toBe(canonical.index!.count);expect(body.getAttribute('pawnRigTraits').itemSize).toBe(4);
  const sourceIndex=canonical.index!,targetIndex=body.index!,fields=['position','normal','color','boneId','dye','origamiMaterialProfile','bindPivot','uv'] as const;
  let exact=true;for(let corner=0;corner<sourceIndex.count&&exact;corner++){const old=sourceIndex.getX(corner),next=targetIndex.getX(corner);for(const name of fields){const a=canonical.getAttribute(name),b=body.getAttribute(name);for(let component=0;component<a.itemSize;component++)if(a.getComponent(old,component)!==b.getComponent(next,component))exact=false;}}
  expect(exact,'all actual canonical triangle corners and aliases').toBe(true);
  expect(assertHalfUvFaceStrokeHeaders(model.strokes).faces).toBe(model.strokes.faceCount);
  const traits=body.getAttribute('pawnRigTraits');for(let vertex=0;vertex<traits.count;vertex++){expect(traits.getW(vertex)).toBe(model.strokes.faceIds[vertex]);expect(traits.getW(vertex)).toBeGreaterThanOrEqual(0);expect(traits.getW(vertex)).toBeLessThan(model.strokes.faceCount);}
  const staticBuffers=new Set(Object.values(body.attributes).map(a=>a instanceof THREE.InterleavedBufferAttribute?a.data:a));expect(staticBuffers.size).toBe(1);expect(body.userData.origamiLines).toBeUndefined();expect(body.userData.origamiWear).toBeUndefined();expect(body.userData.origamiHumanParts).toEqual(canonical.userData.origamiHumanParts);
  body.dispose();bodyRetired=true;expect(()=>model.assertCurrent()).not.toThrow();expect(other.getAttribute('position').count).toBeGreaterThan(0);
 }finally{if(!bodyRetired)body.dispose();other.dispose();canonical.dispose();models.dispose();}
},60000);

test('physical human wear shares strip diagonals with identical expansion, pigment and pose data',()=>{
 const wear=createHumanWearGeometry({smithing:true,mace:true,longsword:true,spear:true,hats353:true});
 try{
  const position=wear.getAttribute('position') as THREE.InterleavedBufferAttribute;
  const base=wear.userData.referenceWearBasePositions as Float32Array,expand=wear.userData.referenceWearExpandDirections as Float32Array;
  const indices=wear.index!.array,packed=position.data;
  let exact=true;
  for(let i=0;i<indices.length&&exact;i++){
   const vertex=indices[i]!;
   for(let c=0;c<packed.stride;c++)if(packed.array[i*packed.stride+c]!==packed.array[vertex*packed.stride+c])exact=false;
   for(let c=0;c<3;c++)if(base[i*3+c]!==base[vertex*3+c]||expand[i*3+c]!==expand[vertex*3+c])exact=false;
  }
  expect(exact).toBe(true);
  expect(indices.length).toBe(position.count);
  expect(new Set(indices).size).toBe(position.count*2/3);
 }finally{wear.dispose();}
});

test('a detached hat extension promotes the exact model and makes room for a different extension',()=>{
 const features={smithing:false,mace:false,longsword:false,spear:false},hat={...features,hats353:true};
 const models=new HumanModels(),literal=new HumanModels();
 try{
  const active=models.get(features),prepared=models.prepare(hat)!,expected=literal.get(hat);
  expect(models.get(features)).toBe(active);
  expect(models.get(hat)).toBe(prepared);
  const actualGeometry=prepared.createGeometry(),expectedGeometry=expected.createGeometry();
  try{
   expect(actualGeometry.index!.array).toEqual(expectedGeometry.index!.array);
   expect(actualGeometry.getAttribute('position').array).toEqual(expectedGeometry.getAttribute('position').array);
   expect(prepared.strokes.values).toEqual(expected.strokes.values);
  }finally{actualGeometry.dispose();expectedGeometry.dispose();}
  const idle=models.prepare({...hat,utility417:true})!;
  expect(idle).toBeDefined();
  models.get({...features,spear:true});
  expect(()=>idle.assertCurrent()).toThrow();
  const limited=new HumanModels(active.cpuBytes);
  try{
   limited.get(features);
   expect(limited.prepare(hat)).toBeUndefined();
   expect(()=>limited.get(hat)).toThrow('Shared human model retention budget refused');
  }finally{limited.dispose();}
 }finally{models.dispose();literal.dispose();}
},60000);

test('carried and released items borrow one complete model and preserve real cargo ranges and preparation',()=>{
 const source=cargoGeometry(),model=new HumanCargoModel(),carried=model.createGeometry(),released=model.createGeometry();let carriedRetired=false;
 try{
  const actual=carried.index!,expected=source.getAttribute('position'),fields=['position','normal','color','cargoKind','corpsePartMask','uv'] as const;expect(actual.count).toBe(expected.count);let exact=true;
  for(let corner=0;corner<actual.count&&exact;corner++){const vertex=actual.getX(corner);for(const name of fields){const a=source.getAttribute(name),b=carried.getAttribute(name);for(let c=0;c<a.itemSize;c++)if(a.getComponent(corner,c)!==b.getComponent(vertex,c))exact=false;}}
  expect(exact,'all item placements, tints, source UVs and masks').toBe(true);expect(carried.userData.cargoRanges).toEqual(source.userData.cargoRanges);expect(carried.userData.cargoRangesByKind).toEqual(source.userData.cargoRangesByKind);expect(carried.groups).toEqual([]);expect(released.groups).toEqual([]);
  const buffers=new Set(Object.values(carried.attributes).map(a=>a instanceof THREE.InterleavedBufferAttribute?a.data:a));expect(buffers.size).toBe(1);expect(model.strokes.edgeCount).toBeGreaterThan(0);
  selectCargoGeometryKinds(carried,new Set([4]));expect(carried.groups).toEqual([source.userData.cargoRangesByKind[4]]);expect(released.groups).toEqual([]);const restore=prepareCargoGeometryForCompile(released);expect(released.groups[0]).toEqual(source.userData.cargoRangesByKind[4]);restore();expect(released.groups).toEqual([]);
  carried.dispose();carriedRetired=true;expect(()=>model.strokes.assertCurrent()).not.toThrow();
 }finally{if(!carriedRetired)carried.dispose();source.dispose();released.dispose();model.dispose();}
},60000);
