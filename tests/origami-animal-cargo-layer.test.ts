import {describe,it,expect,vi} from 'vitest';
import * as THREE from 'three/webgpu';
// The contour renderer is outside these attachment contracts. Replace its
// raster/material construction only, leaving the real cargo batches/matrices.
vi.mock('../src/render/origami/contours',async()=>{
 const three=await import('three/webgpu');return{createOrigamiContour(){const geometry=new three.BufferGeometry(),material=new three.MeshBasicMaterial(),line=new three.Mesh(geometry,material);return{line,sync(){},rebuild(){},dispose(){line.removeFromParent();geometry.dispose();material.dispose();}};}};
});
import {AnimalCargoLayer282,type AnimalCargoSnapshot282} from '../src/render/AnimalCargoLayer282';
import {GraphicsStyleContext,withGraphicsStyle} from '../src/render/graphics-style';
import {DEFAULT_GRAPHICS_STYLE_PREFERENCES} from '../src/ui3d/native-preferences';
import {SCHEMA_VERSION} from '../src/sim/types';
import type {WildAnimal} from '../src/sim/wildlife-state';
import type {AnimalSpeciesId} from '../src/sim/animal-species';
import {adultAgeTicks} from '../src/sim/animal-life';
import {WildlifeBodyScale} from '../src/render/wildlife-frame-state';
import {commonAnimalCargoBack,commonAnimalCargoTorso} from '../src/render/origami/animal-geometry';
import {ANIMAL_CARGO_CLEARANCE,fitAnimalCargoBack,type CargoBodyPose} from '../src/render/origami/animal-cargo-back';
import {animalCoreProfile,animalParts} from '../src/render/animal-shape';
import {AnimalCargoRenderInputs} from '../src/render/animal-cargo-render-inputs';

function actor(species:AnimalSpeciesId):WildAnimal{return{id:271,species,sex:'female',ageTicks:adultAgeTicks(species)*2,food:1,rest:1,state:'idle',path:[],x:4,z:7,nextDecision:100,domestic:{since:0,care:'best',tameness:1,nextDecay:500},haul:{phase:'holding',carryPileId:812,sinceCore:17}};}
function snapshot(animal:WildAnimal):AnimalCargoSnapshot282{return{schemaVersion:SCHEMA_VERSION,wildlife:{profile:'geographic-fauna-v3',rng:17892,animals:[animal],eatenPlants:0,eatenNutrition:0,eatenItems:0},piles:[{id:812,kind:'wood',item:'wood',quantity:8,owner:{type:'inventory',pawnId:animal.id}}]};}
const pose={x:6.25,y:.36,z:-4.75,yaw:.73};
function mesh(layer:AnimalCargoLayer282){const body=layer.group.children.find((object):object is THREE.InstancedMesh=>object instanceof THREE.InstancedMesh&&object.name==='Animal cargo282 — wood');if(!body)throw Error('Real wood batch absent');return body;}
function matrixClose(actual:THREE.Matrix4,expected:THREE.Matrix4){for(let i=0;i<16;i++)expect(Math.abs(actual.elements[i]!-expected.elements[i]!),`matrix component${i}`).toBeLessThan(2e-6);}

describe('real animal cargo batch attachment, typed record projection without simulation',()=>{
 it('reuses the warmed draw owners in order and holds several carriers of one variant in the same draw',()=>{
  const layer=new AnimalCargoLayer282(),animal=actor('cougar'),records=snapshot(animal);
  try{
   const draws=()=>layer.group.children.filter((o):o is THREE.InstancedMesh=>o instanceof THREE.InstancedMesh);
   const warmed=draws();
   expect(warmed.length).toBeGreaterThan(2);
   const placeholder=warmed[0]!.geometry,firstMatrix=warmed[0]!.instanceMatrix;
   const restore=layer.prepareForCompile();
   expect(warmed.every(draw=>draw.visible&&draw.count===1)).toBe(true);
   // r186 widens the index array in place when uploading it for WebGPU.
   placeholder.index!.array=new Uint32Array(placeholder.index!.array);
   restore();expect(warmed.every(draw=>!draw.visible&&draw.count===0)).toBe(true);
   const whilePreparing=layer.prepareForCompile();
   layer.update(records);expect(warmed[0]!.visible).toBe(false);layer.present({cpuPoseForId:()=>pose});
   whilePreparing();expect(warmed[0]!.visible).toBe(true);expect(warmed[0]!.count).toBe(1);
   expect(warmed.slice(1).every(draw=>!draw.visible&&draw.count===0)).toBe(true);
   const first=mesh(layer);
   expect(first).toBe(warmed[0]);expect(first.instanceMatrix).toBe(firstMatrix);expect(first.geometry).not.toBe(placeholder);
   const beforeAdoption=layer.prepareForCompile();layer.update(records);beforeAdoption();
   expect(first.visible).toBe(false);expect(first.count).toBe(1);
   records.piles[0]!.quantity=16;layer.update(records);layer.present({cpuPoseForId:()=>pose});
   expect(warmed[1]!.count).toBe(1);expect(warmed[0]!.count).toBe(0);expect(warmed[1]!.geometry).not.toBe(placeholder);
   // A second carrier of the same variant joins the warmed draw: r186 would
   // build the painted material again for a new InstancedMesh.
   const other=actor('labrador-retriever');other.id=272;other.haul={phase:'holding',carryPileId:813,sinceCore:17};
   records.wildlife!.animals.push(other);
   records.piles.push({...records.piles[0]!,id:813,owner:{type:'inventory',pawnId:other.id}});
   layer.update(records);layer.present({cpuPoseForId:()=>pose});
   expect(warmed[1]!.count).toBe(2);expect(draws()).toEqual(warmed);expect(layer.stats.drawBuilds).toBe(0);
   expect(warmed.slice(2).every(draw=>draw.parent===layer.group&&!draw.visible&&draw.count===0)).toBe(true);
  }finally{layer.dispose();}
 });
 it('gives the draw of a variant no animal carries to a new variant, and builds a draw only when every owner is busy',()=>{
  const layer=new AnimalCargoLayer282(),animal=actor('cougar'),records=snapshot(animal);
  try{
   const draws=()=>layer.group.children.filter((o):o is THREE.InstancedMesh=>o instanceof THREE.InstancedMesh);
   const warmed=draws(),carry=(quantity:number)=>{records.piles[0]!.quantity=quantity;layer.update(records);layer.present({cpuPoseForId:()=>pose});return draws().find(draw=>draw.count===1)!;};
   // One variant after another: each spare, in order.
   const used=warmed.map((_,i)=>carry(1+i));
   expect(used).toEqual(warmed);expect(layer.stats.drawBuilds).toBe(0);expect(layer.stats.drawReuses).toBe(0);
   // The pool is spent: the next variant takes the oldest idle variant's owner,
   // with its own body, and the scene keeps the same draws.
   const bodies=warmed.map(draw=>draw.geometry),reused=carry(40);
   expect(reused).toBe(warmed[0]);expect(reused.geometry).not.toBe(bodies[0]);expect(reused.name).toBe('Animal cargo282 — wood');
   expect(draws()).toEqual(warmed);expect(layer.stats.drawBuilds).toBe(0);expect(layer.stats.drawReuses).toBe(1);
   expect(warmed.slice(1).every((draw,i)=>draw.geometry===bodies[i+1]&&draw.count===0&&!draw.visible)).toBe(true);
   // A variant seen again after losing its owner is simply another new variant.
   expect(carry(1)).toBe(warmed[1]);expect(layer.stats.drawReuses).toBe(2);expect(layer.stats.drawBuilds).toBe(0);
   // Every owner busy at once: only then is a draw built.
   records.wildlife!.animals=[];records.piles=[];
   for(let i=0;i<=warmed.length;i++){
    const carrier=actor('cougar');carrier.id=300+i;carrier.haul={phase:'holding',carryPileId:900+i,sinceCore:17};records.wildlife!.animals.push(carrier);
    records.piles.push({id:900+i,kind:'wood',item:'wood',quantity:50+i,owner:{type:'inventory',pawnId:carrier.id}});
   }
   layer.update(records);layer.present({cpuPoseForId:()=>pose});
   expect(layer.stats.activeBatches).toBe(warmed.length+1);expect(layer.stats.drawBuilds).toBe(1);
   expect(draws().filter(draw=>draw.count===1)).toHaveLength(warmed.length+1);expect(warmed.every(draw=>draw.count===1&&draw.parent===layer.group)).toBe(true);
  }finally{layer.dispose();}
 });
 it('skips all carrier pose sampling for an unchanged rendered token and resumes on clock, posture or LOD publication',()=>{
  const animal=actor('red-fox'),records=snapshot(animal),layer=new AnimalCargoLayer282(),token={revision:1};
  const trunk:CargoBodyPose={...pose,resting:false,roll:0,breath:0,wiggle:0,bob:.03};
  const root=vi.fn(()=>pose),sample=vi.fn((_id:number,target:CargoBodyPose)=>Object.assign(target,trunk));
  const wildlife={cpuPoseForId:root,cpuCargoPoseForId:sample,cargoPresentationTokenForId:()=>token};
  try{
   layer.update(records);expect(layer.present(wildlife)).toBe(true);expect(sample).toHaveBeenCalledTimes(1);const uploads=layer.stats.matrixUploads;
   for(let frame=0;frame<20;frame++)expect(layer.present(wildlife)).toBe(false);
   expect(sample).toHaveBeenCalledTimes(1);expect(root).not.toHaveBeenCalled();expect(layer.stats.matrixUploads).toBe(uploads);
   trunk.bob=.07;token.revision++;expect(layer.present(wildlife)).toBe(true);expect(sample).toHaveBeenCalledTimes(2);
   trunk.resting=true;trunk.breath=.025;token.revision++;expect(layer.present(wildlife)).toBe(true);expect(sample).toHaveBeenCalledTimes(3);
   // A retained/near publication may change the source but keep its matrix.
   token.revision++;expect(layer.present(wildlife)).toBe(false);expect(sample).toHaveBeenCalledTimes(4);expect(layer.present(wildlife)).toBe(false);expect(sample).toHaveBeenCalledTimes(4);
   layer.update(records);layer.present(wildlife);expect(sample).toHaveBeenCalledTimes(5);
  }finally{layer.dispose();}
 });
 it('matches actual common-model bind roll/growth/yaw and item footprint for reference and bestiary carriers in both styles',()=>{
  const point=new THREE.Vector3(),rotation=new THREE.Quaternion(),scale=new THREE.Vector3(),actual=new THREE.Matrix4(),expected=new THREE.Matrix4(),bodyScale=new WildlifeBodyScale();
  for(const style of ['default','origami'] as const)for(const species of ['cougar','megasloth','red-fox','labrador-retriever','husky','yorkshire-terrier','elephant'] as const){
   const context=new GraphicsStyleContext({...DEFAULT_GRAPHICS_STYLE_PREFERENCES,style}),layer=withGraphicsStyle(context,()=>new AnimalCargoLayer282()),animal=actor(species);
   try{
    for(const growth of [1,.57])for(const resting of [false,true]){
     animal.state=resting?'sleeping':'idle';animal.growthTracker={revision:1,value:Math.fround(growth),nextCheckCore:growth===1?null:240};const records=snapshot(animal),before=JSON.stringify(records);layer.update(records);layer.present({cpuPoseForId:()=>pose});const body=mesh(layer);body.getMatrixAt(0,actual);
     const base=commonAnimalCargoBack(species),torso=base?commonAnimalCargoTorso(species):undefined,size=bodyScale.read(animal),bounds=body.geometry.boundingBox!,batchWidth=Math.max(.001,bounds.max.x-bounds.min.x),batchDepth=Math.max(.001,bounds.max.z-bounds.min.z),back=base&&torso?fitAnimalCargoBack(base,torso,batchWidth,batchDepth):undefined;
     expect(back,species+' has actual presentation support').toBeDefined();
     let x=0,y:number,z:number,width:number,depth:number;
     if(back){
      // Independent affine matrix: start at the real compiled back, roll it
      // around the SpeciesRig trunk centre, then apply growth and root yaw.
      point.set(back[0],back[1]+ANIMAL_CARGO_CLEARANCE,back[2]);if(resting)point.applyMatrix4(new THREE.Matrix4().makeRotationZ(Math.PI/2)).add(new THREE.Vector3(back[5],back[6],0));width=back[3];depth=back[4];
     }else{
      const rings=animalCoreProfile(species).rings.filter(r=>r.headWeight===0),ring=rings.reduce((a,b)=>Math.abs(a.z)<Math.abs(b.z)?a:b),bodyCenter=animalParts(species)[0]!.center[1],restFloor=.025+Math.max(...rings.map(r=>r.halfWidth));
      x=resting?bodyCenter-ring.top-.025:0;y=resting?restFloor:ring.top+.025;z=ring.z;width=ring.halfWidth*1.8;depth=Math.max(.15,(Math.max(...rings.map(r=>r.z))-Math.min(...rings.map(r=>r.z)))*.6);point.set(x,y,z);
     }
     point.multiplyScalar(size).applyAxisAngle(new THREE.Vector3(0,1,0),pose.yaw).add(new THREE.Vector3(pose.x,pose.y,pose.z));const fit=size*Math.min(1,width/Math.max(.001,bounds.max.x-bounds.min.x),depth/Math.max(.001,bounds.max.z-bounds.min.z));
     rotation.setFromEuler(new THREE.Euler(0,pose.yaw,resting?Math.PI/2:0));expected.compose(point,rotation,scale.setScalar(fit));matrixClose(actual,expected);
     expect(layer.stats.activeCargo).toBe(1);expect(JSON.stringify(records)).toBe(before);const uploads=layer.stats.matrixUploads;expect(layer.present({cpuPoseForId:()=>pose})).toBe(false);expect(layer.stats.matrixUploads).toBe(uploads);expect(layer.stats.attachmentBuilds,'one clip per species/variant, independent of growth/rest and frame count').toBe(back?1:0);
    }
   }finally{layer.dispose();context.dispose();}
  }
 });
 it('keeps the actual package underside on the sampled trunk through gait, eating, lying and downed poses without rebuilding resident geometry',()=>{
  for(const species of ['red-fox','labrador-retriever'] as const){
   const animal=actor(species),records=snapshot(animal),layer=new AnimalCargoLayer282();records.piles[0]!.kind='food';records.piles[0]!.item='survival-meal';records.piles[0]!.quantity=1;
   try{
    layer.update(records);const batch=layer.group.children.find((o):o is THREE.InstancedMesh=>o instanceof THREE.InstancedMesh&&o.name.endsWith('survival-meal'));if(!batch)throw Error('Real package missing');
    const bounds=batch.geometry.boundingBox!,base=commonAnimalCargoBack(species)!,back=fitAnimalCargoBack(base,commonAnimalCargoTorso(species)!,bounds.max.x-bounds.min.x,bounds.max.z-bounds.min.z)!;
    expect(bounds.min.y).toBe(0);const geometry=batch.geometry,builds=layer.stats.geometryBuilds;
    for(const motion of [{bob:.073,roll:0,breath:0,wiggle:0,resting:false},{bob:0,roll:0,breath:0,wiggle:0,resting:false},{bob:0,roll:0,breath:.032,wiggle:0,resting:true},{bob:0,roll:.11,breath:.045,wiggle:-.19,resting:true}]){
     const trunk:CargoBodyPose={...pose,...motion},before=JSON.stringify(records),point=new THREE.Vector3(back[0],back[1]+ANIMAL_CARGO_CLEARANCE,back[2]);
     point.sub(new THREE.Vector3(0,back[5],0)).applyAxisAngle(new THREE.Vector3(0,0,1),trunk.roll).add(new THREE.Vector3(0,back[5],0));
     if(trunk.resting){point.x*=1+trunk.breath;point.applyAxisAngle(new THREE.Vector3(0,0,1),Math.PI/2).add(new THREE.Vector3(back[5],back[6],0)).applyAxisAngle(new THREE.Vector3(0,1,0),trunk.wiggle);}
     point.y+=trunk.bob;const growth=new WildlifeBodyScale().read(animal);point.multiplyScalar(growth).applyAxisAngle(new THREE.Vector3(0,1,0),pose.yaw).add(new THREE.Vector3(pose.x,pose.y,pose.z));
     layer.present({cpuPoseForId:()=>pose,cpuCargoPoseForId:(_id,target)=>Object.assign(target,trunk)});const matrix=new THREE.Matrix4();batch.getMatrixAt(0,matrix);expect(new THREE.Vector3().setFromMatrixPosition(matrix).distanceTo(point)).toBeLessThan(2e-6);
     const fit=growth*Math.min(1,back[3]/(bounds.max.x-bounds.min.x),back[4]/(bounds.max.z-bounds.min.z)),expected=new THREE.Matrix4().compose(point,new THREE.Quaternion().setFromEuler(new THREE.Euler(0,pose.yaw+trunk.wiggle,(trunk.resting?Math.PI/2:0)+trunk.roll)),new THREE.Vector3().setScalar(fit));matrixClose(matrix,expected);
     expect(batch.geometry).toBe(geometry);expect(layer.stats.geometryBuilds).toBe(builds);expect(JSON.stringify(records)).toBe(before);
    }
   }finally{layer.dispose();}
  }
 });
 it('retains true inventory/haul guards and restores compile counts without creating cargo for unrelated holders',()=>{
  const animal=actor('cougar'),records=snapshot(animal),layer=new AnimalCargoLayer282();
  try{
   records.piles[0]!.owner={type:'inventory',pawnId:animal.id+1};layer.update(records);expect(layer.stats.activeCargo).toBe(0);
   records.piles[0]!.owner={type:'inventory',pawnId:animal.id};layer.update(records);expect(layer.stats.activeCargo).toBe(1);layer.present({cpuPoseForId:()=>pose});const batch=mesh(layer);expect(batch.count).toBe(1);
   const restore=layer.prepareForCompile();restore();expect(batch.count).toBe(1);
   animal.state='dead';layer.update(records);expect(layer.stats.activeCargo).toBe(0);expect(batch.count).toBe(0);
  }finally{layer.dispose();}
 });
 it('renders one representative caravan stack from the animal’s actual inventory',()=>{
  const animal=actor('labrador-retriever'),records=snapshot(animal),layer=new AnimalCargoLayer282();
  delete animal.haul;
  records.piles.push({...records.piles[0]!,id:813});
  try{
   layer.update(records);layer.present({cpuPoseForId:()=>pose});expect(mesh(layer).count).toBe(1);
   expect(layer.stats.activeCargo).toBe(1);
   delete animal.domestic;layer.update(records);expect(layer.stats.activeCargo).toBe(0);
  }finally{layer.dispose();}
 });
 it('caches each species/variant independently and keeps fitted attachments through batch capacity growth and handoffs',()=>{
  const context=new GraphicsStyleContext({...DEFAULT_GRAPHICS_STYLE_PREFERENCES,style:'origami'}),layer=withGraphicsStyle(context,()=>new AnimalCargoLayer282()),cougar=actor('cougar'),sloth=actor('megasloth'),records=snapshot(cougar);
  sloth.id=272;sloth.haul={phase:'holding',carryPileId:813,sinceCore:17};records.wildlife!.animals.push(sloth);records.piles.push({id:813,kind:'wood',item:'wood',quantity:8,owner:{type:'inventory',pawnId:sloth.id}});
  try{
   layer.update(records);layer.present({cpuPoseForId:()=>pose});expect(mesh(layer).count).toBe(2);expect(layer.stats.attachmentBuilds).toBe(2);
   layer.update(records);layer.present({cpuPoseForId:()=>pose});expect(layer.stats.attachmentBuilds).toBe(2);
   records.piles[0]!.quantity=16;layer.update(records);layer.present({cpuPoseForId:()=>pose});expect(layer.stats.attachmentBuilds).toBe(3);expect(layer.stats.geometryBuilds).toBe(2);
   records.piles[0]!.quantity=8;layer.update(records);layer.present({cpuPoseForId:()=>pose});expect(layer.stats.attachmentBuilds).toBe(3);expect(mesh(layer).count).toBe(2);
  }finally{layer.dispose();context.dispose();}
 });
});

describe('resident animal cargo render inputs',()=>{
 it('compares scalar clock values and uploaded stream/cache identities and versions rather than RAF or uniform publication',()=>{
  const geometry=new THREE.BufferGeometry(),buffer=new THREE.InstancedInterleavedBuffer(new Float32Array(24),24),names=['aFrom','aTo','aTravel','aAnimal','aCarrier','aScale'];
  names.forEach((name,i)=>geometry.setAttribute(name,new THREE.InterleavedBufferAttribute(buffer,name==='aScale'?1:4,i*4)));
  const texture=new THREE.Texture(),otherTexture=new THREE.Texture(),inputs=new AnimalCargoRenderInputs();
  const read=(time=.6,travel=3,blend=1,revision=9,g=geometry,t=texture)=>inputs.read(g,t,time,travel,blend,revision);
  try{
   const token=read(),initial=token.revision;
   for(let frame=0;frame<30;frame++)expect(read(.6,3,1).revision).toBe(initial);
   expect(read()).toBe(token);expect(read(.7).revision).toBe(initial+1);expect(read(.7).revision).toBe(initial+1);
   expect(read(.7,3.01).revision).toBe(initial+2);expect(read(.7,3.01,.5).revision).toBe(initial+3);
   // Equal numerical versions on a replacement cache still revoke the token.
   const beforeReplacement=token.revision;expect(otherTexture.version).toBe(texture.version);expect(read(.7,3.01,.5,9,geometry,otherTexture).revision).toBe(beforeReplacement+1);
   otherTexture.needsUpdate=true;expect(read(.7,3.01,.5,9,geometry,otherTexture).revision).toBe(beforeReplacement+2);
   buffer.needsUpdate=true;expect(read(.7,3.01,.5,9,geometry,otherTexture).revision).toBe(beforeReplacement+3);
   const version=token.revision;geometry.setAttribute('aAnimal',new THREE.BufferAttribute(new Float32Array(4),4));expect(read(.7,3.01,.5,9,geometry,otherTexture).revision).toBe(version+1);
   const replaced=geometry.clone();try{expect(read(.7,3.01,.5,9,replaced,otherTexture).revision).toBe(version+2);expect(read(.7,3.01,.5,10,replaced,otherTexture).revision).toBe(version+3);}finally{replaced.dispose();}
  }finally{geometry.dispose();texture.dispose();otherTexture.dispose();}
 });
});
