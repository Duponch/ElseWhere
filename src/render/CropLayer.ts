import { markShadowFamily } from './shadow-casters';
import { plantLeafless } from '../sim/plant-life';
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createPlantGrowthReader, plantGrowth } from '../sim/plants';
import { BLIGHT_COLOR, RESIDENT_CROP_KINDS, type ResidentCropKind } from './flora-presentation';
import type { Resource, World } from '../sim/types';
import { CropPresentationPartition } from './crop-presentation-partition';
import { readHydroponicCells } from '../sim/hydroponics';
import { HYDROPONIC_SUPPORT_HEIGHT } from './hydroponics-parts';
import { ResourceTargetTint } from './resource-target-tint';
import {markResidentAttributeRange} from './resident-attribute-range';
import {PreparedCropPresentation,type PreparedCropChanges} from './prepared-crop-presentation';
import {CropResidentBounds} from './crop-resident-bounds';
import type {SceneResourceFrame} from './scene-resource-index';
import {currentGraphicsStyle,type GraphicsStyleContext} from './graphics-style';
import {attribute,instanceColor,texture,uv,vec3} from 'three/tsl';
import {applySharedPaintSurface} from './surfaces/SharedPaintSurface';
import {compileNaturalSurfaceModels,interleaveNaturalSurfaceFields,naturalStroke,SURFACE_STROKE_FACE,SURFACE_STROKE_UV,type NaturalSurfaceModels} from './surfaces/NaturalSurfaceModels';
import {PreparedSurfaceOwner,PREPARED_SURFACE_VARIANT} from './origami/baked/surfaces/PreparedSurfaceOwner';
import {canonicalPreparedSurfaceSource} from './origami/baked/surfaces/PreparedSurfaceSource';
import {preparedNaturalModel,preparedDiagonalVariant} from './origami/baked/surfaces/PreparedSurfaceVariants';
import {createNaturalSurfaceArtwork,naturalSurfaceArtworkPixels,naturalArtUv,naturalVertexTone,NATURAL_ART_SIZE,type NaturalPaintMotif} from './natural-surface-art';
import {bindPersonalizedTexture} from './texture-personalization';
import {physicalSurfaceArtworkUv} from './surface-art-uv';
import {CropInstanceViews} from './crop-instance-views';
import {currentAssetSet} from './asset-set';
import {newCropParts} from './new-assets/created-crops';

/** Dedicated resident instancing: sowing never rebuilds forest/rock geometry. */
export function cropGeometry(kind:ResidentCropKind,painted=false):THREE.BufferGeometry {
  let parts:THREE.BufferGeometry[];let motifs:NaturalPaintMotif[]|undefined;
  // The new asset set's plant (chosen when the crop layer is prepared).
  if(currentAssetSet()==='new'){const fresh=newCropParts(kind);parts=fresh.geometries;motifs=fresh.motifs;}
  else if(kind==='corn') {
    const stalk=new THREE.CylinderGeometry(.045,.065,1.5,5).translate(0,.75,0);
    const leaves=[-.25,.25].map((x,i)=>new THREE.ConeGeometry(.16,.7,3).rotateZ(x<0?-.7:.7).translate(x,.68+i*.34,0));
    const tassel=new THREE.ConeGeometry(.1,.28,4).translate(0,1.64,0);
    parts=[stalk,...leaves,tassel];
  } else if(kind==='hops') {
    // A compact climbing vine with broad leaves and pale hop cones. Its
    // silhouette is authored once, using the existing resident crop material.
    parts=[new THREE.CylinderGeometry(.035,.05,1.1,5).translate(0,.55,0)];
    for(let i=0;i<5;i++){
      const a=i*2.4,x=Math.cos(a)*.19,z=Math.sin(a)*.19,y=.24+i*.17;
      parts.push(new THREE.OctahedronGeometry(.19).scale(1,.38,1.2).rotateY(a).translate(x,y,z));
      if(i>1)parts.push(new THREE.ConeGeometry(.09,.22,5).rotateZ(Math.PI).translate(x*.85,y-.08,z*.85));
    }
    // Octahedron leaves are non-indexed; expand only this vine's indexed
    // stems/cones, preserving their position, normal and uv attributes.
    parts=parts.map(part=>{
      if(part.index===null)return part;
      const expanded=part.toNonIndexed();part.dispose();return expanded;
    });
  } else if(kind==='devilstrand') {
    // Schema 358: a clump of three red mushrooms on pale stems; the silk net
    // is suggested by their flat, wide caps. Authored once, crop material.
    parts=[];
    for(const [x,z,h,r] of [[-.18,-.06,.42,.24],[.17,-.1,.32,.2],[.02,.18,.5,.26]] as const){
      parts.push(new THREE.CylinderGeometry(.045,.06,h,5).translate(x,h/2,z),new THREE.ConeGeometry(r,.16,6).translate(x,h+.04,z));
    }
  } else if(kind==='haygrass') {
    // A splayed tuft of bent ribbon blades. Two segments per blade cost the
    // same 54 triangles as the nine capped cones they replace.
    parts=Array.from({length:6},(_,i)=>{
      const angle=i*Math.PI/3,height=.69+(i%3)*.15,spread=.23+(i%2)*.08;
      const blade=new THREE.ConeGeometry(.075,height,3,2,true).scale(.32,1,1);
      const points=blade.getAttribute('position');
      for(let v=0;v<points.count;v++){
        const rise=(points.getY(v)+height/2)/height;
        points.setX(v,points.getX(v)+rise*rise*spread);
      }
      blade.computeVertexNormals();
      return blade.rotateY(angle).translate(Math.cos(angle)*.11,height/2,-Math.sin(angle)*.11);
    });
  } else if(kind==='rice') {
    // Slender culms and drooping panicles, within the original 18 triangles.
    parts=[[-.18,-.13,.64,1.78],[.15,.13,.76,-1.96]].flatMap(([x,z,height,lean])=>{
      const culm=new THREE.ConeGeometry(.045,height,3,1,true).translate(x,height*.5,z);
      const panicle=new THREE.CylinderGeometry(.018,.043,.24,3,1,true)
        .rotateZ(lean).translate(x-Math.sin(lean)*.10,height+Math.cos(lean)*.10,z);
      return [culm,panicle];
    });
  } else if(kind==='potato') {
    parts=[[-.2,.1],[.2,.1],[0,-.2],[0,.25]].map(([x,z],i)=>new THREE.OctahedronGeometry(.25).scale(1,.6,1).translate(x!,.18+(i%2)*.11,z!));
  } else {
    parts=[-.22,0,.22].map((x,i)=>new THREE.OctahedronGeometry(.22).scale(1,1.25,1).translate(x,.36+(i%2)*.15,(i%2)*.26-.13));
  }
  if(painted){
    // Paint coordinates for the visible surface; the ordinary UVs stay
    // available to the independent Gouache chart/brush compiler until setup.
    for(let i=0;i<parts.length;i++){
      const geometry=parts[i]!,raw=geometry.getAttribute('uv'),motif=motifs?.[i]??cropPartMotif(kind,i);
      const art=new Float32Array(raw.count*2),tones=new Float32Array(raw.count);
      const scale=motifs?.96:kind==='devilstrand'&&i%2===1?.78:kind==='corn'&&i===0?.84:kind==='hops'&&motif==='hop-cone'?1:kind==='rice'&&motif==='grass'?.77:.96;
      for(let v=0;v<raw.count;v++){
        const u=raw.getX(v),t=raw.getY(v),coordinate=naturalArtUv(motif,u,t);
        art.set(coordinate,v*2);
        const tone=naturalVertexTone(motif,u,t)*scale;
        tones[v]=tone;
      }
      geometry.setAttribute('cropArtworkUv',new THREE.BufferAttribute(art,2));
      // The single-component temporary coordinate is not a face partition;
      // the stroke compiler must see the original coplanar face membership.
      geometry.setAttribute('cropArtworkToneUv',new THREE.BufferAttribute(tones,1));
    }
  }
  const geometry=mergeGeometries(parts);
  parts.forEach(g=>g.dispose());
  if(!geometry)throw new Error(`Could not assemble crop geometry: ${kind}`);
  return geometry;
}

function cropPartMotif(kind:ResidentCropKind,part:number):NaturalPaintMotif{
  switch(kind){
    case 'corn':return part===0?'grass':part===3?'seed':'leaf';
    case 'hops':return part===0?'grass':part===4||part===6||part===8?'hop-cone':'leaf';
    case 'devilstrand':return part%2===0?'grass':'mushroom';
    case 'haygrass':return 'grass';
    case 'rice':return part%2===0?'grass':'seed';
    case 'cotton':return 'cotton';
    default:return 'leaf';
  }
}

type CropCapture={x:number;z:number;growth:number;leafless:boolean;blighted:boolean;supported:boolean};

type PreparedCropSurface={readonly owner:PreparedSurfaceOwner;readonly normal:number;readonly leafless:number};

class CropBatch {
  private mesh: THREE.InstancedMesh;
  private readonly geometry: THREE.BufferGeometry;
  private readonly ownsGeometry:boolean;
  private readonly slots = new Map<number, number>();
  private readonly free: number[] = [];
  private used = 0;
  private version = 0;
  private readonly transform = new THREE.Object3D();
  private readonly color = new THREE.Color();
  private readonly green = new THREE.Color(0x80a24a);
  private readonly ripe = new THREE.Color(0xcfb665);
  private readonly targetTint=new ResourceTargetTint();
  private targetPreviewIds=new Set<number>();
  private readonly captures=new Map<number,CropCapture>();
  private preparedTracking=false;
  private readonly liveSlots=new Set<number>();
  private readonly insertionOrder=new Map<number,number>();
  private nextInsertion=0;
  private readonly residentBounds:CropResidentBounds;
  private readonly preparedSlots=new Map<number,number>();
  private readonly preparedCounts=new Map<number,number>();
  private preparedDemandDirty=false;
  constructor(private readonly group:THREE.Group,readonly kind:ResidentCropKind,private material: THREE.Material,graphicsStyle:GraphicsStyleContext|undefined,sharedGeometry?:THREE.BufferGeometry,private readonly preparedSurface?:PreparedCropSurface,private readonly views?:CropInstanceViews) {
    if(kind==='cotton')this.ripe.setHex(0xf0ead7);
    if(kind==='potato')this.ripe.setHex(0x83964a);
    if(kind==='hops'){this.green.setHex(0x72966a);this.ripe.setHex(0xaabd78);}
    if(kind==='devilstrand'){this.green.setHex(0x8f6f6a);this.ripe.setHex(0xb43c3c);}
    if(kind==='haygrass'){this.green.setHex(0x80934e);this.ripe.setHex(0xc6b56b);}
    this.geometry=sharedGeometry??cropGeometry(kind);this.ownsGeometry=!sharedGeometry;
    this.residentBounds=new CropResidentBounds(this.geometry);
    if(!this.geometry.hasAttribute('color'))this.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.geometry.getAttribute('position').count * 3).fill(1), 3));
    this.mesh = this.createMesh(128); this.group.add(this.mesh);
    void graphicsStyle;
  }
  setMaterial(material:THREE.Material):void {this.material=material;this.mesh.material=material;if(this.views)this.views.sync();}
  setTargetPreview(ids:ReadonlySet<number>):void {
    if(ids.size===this.targetPreviewIds.size&&[...ids].every(id=>this.targetPreviewIds.has(id)))return;
    this.targetTint.restore();this.targetPreviewIds=new Set(ids);this.tintTargets();
  }
  clearTargetPreview():void {this.targetTint.restore();this.targetPreviewIds.clear();}
  private tintTargets():void {
    if(!this.targetPreviewIds.size)return;
    const slots:number[]=[];
    for(const id of this.targetPreviewIds){const slot=this.slots.get(id);if(slot!==undefined)slots.push(slot);}
    this.targetTint.applySlots(this.mesh.instanceColor!,slots);
  }
  /** Changed slots only: growth and tint never create or republish variants. */
  private setPreparedVariant(slot:number,leafless:boolean):void {
    const prepared=this.preparedSurface;if(!prepared)return;const id=leafless?prepared.leafless:prepared.normal,old=this.preparedSlots.get(slot);if(old===id)return;
    if(old!==undefined){const n=this.preparedCounts.get(old)!-1;if(n)this.preparedCounts.set(old,n);else this.preparedCounts.delete(old);}
    this.preparedSlots.set(slot,id);this.preparedCounts.set(id,(this.preparedCounts.get(id)??0)+1);this.preparedDemandDirty=true;
    const a=this.geometry.getAttribute(PREPARED_SURFACE_VARIANT) as THREE.InstancedBufferAttribute;a.setX(slot,id);markResidentAttributeRange(a,slot,1);
  }
  private forgetPreparedVariant(slot:number):void {const old=this.preparedSlots.get(slot);if(old===undefined)return;this.preparedSlots.delete(slot);const n=this.preparedCounts.get(old)!-1;if(n)this.preparedCounts.set(old,n);else this.preparedCounts.delete(old);this.preparedDemandDirty=true;}
  private resetPreparedVariants():void {if(!this.preparedSlots.size)return;this.preparedSlots.clear();this.preparedCounts.clear();this.preparedDemandDirty=true;}
  private publishPreparedDemand():void {if(!this.preparedDemandDirty)return;this.preparedSurface!.owner.setContribution(this,this.preparedCounts.keys());this.preparedDemandDirty=false;}
  private createMesh(capacity: number): THREE.InstancedMesh {
    if(this.preparedSurface){const previous=this.geometry.getAttribute(PREPARED_SURFACE_VARIANT),values=new Float32Array(capacity).fill(-1);if(previous)for(let i=0;i<Math.min(capacity,previous.count);i++)values[i]=previous.getX(i);this.geometry.setAttribute(PREPARED_SURFACE_VARIANT,new THREE.InstancedBufferAttribute(values,1).setUsage(THREE.StaticDrawUsage));}
    const mesh = new THREE.InstancedMesh(this.geometry, this.material, capacity);
    // A runtime-sized storage array keeps the same shader when capacity grows.
    // Three's small uniform-matrix path otherwise specializes it to each size.
    mesh.instanceMatrix = new THREE.StorageInstancedBufferAttribute(capacity, 16);
    mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage); mesh.count = 0;
    // Allocate colors before pipeline warmup, including maps with no crops yet.
    mesh.setColorAt(0, this.green); mesh.instanceColor!.setUsage(THREE.StaticDrawUsage); mesh.receiveShadow = true;
    // Rice and haygrass are ribbons. Thick leaves, cobs and caps retain
    // enough silhouette to cast when the player enables crop shadows.
    mesh.castShadow = this.kind !== 'rice' && this.kind !== 'haygrass';
    const drawn = this.views?.attach(mesh) ?? mesh;
    if (drawn.castShadow) markShadowFamily(drawn, 'crops');
    return mesh;
  }
  prepareForCompile(): () => void {
    const mesh=this.mesh,count=mesh.count,version=this.version;mesh.count=Math.max(1,count);
    return () => { if(this.mesh===mesh&&this.version===version)mesh.count=count; };
  }
  update(world: World, reset: boolean, crops: readonly Resource[],hydroponicCells:ReadonlyMap<number,number>,readGrowth?:(crop:Resource)=>number): void {
    this.preparedTracking=false;
    if(readGrowth){this.updateResident(world,reset,crops,hydroponicCells,readGrowth);return;}
    if(reset)this.resetPreparedVariants();
    // Public mutable readers retain their literal pass and complete uploads.
    this.captures.clear();
    if(reset)this.clearTargetPreview();else this.targetTint.restore();
    this.version++;
    if (reset) { this.slots.clear(); this.free.length = 0; this.used = 0; this.mesh.count = 0; }
    const alive = new Set(crops.map(r => r.id));
    for (const [id, slot] of this.slots) if (!alive.has(id)) {
      this.transform.scale.setScalar(0); this.transform.updateMatrix(); this.mesh.setMatrixAt(slot, this.transform.matrix);
      this.forgetPreparedVariant(slot);this.slots.delete(id); this.free.push(slot);
    }
    // One plant per map cell is a proven upper bound. Historical batches reserve
    // on loading; haygrass reserves when its first real plant creates the batch.
    const required = Math.max(crops.length, reset && this.kind!=='hops'&&this.kind!=='devilstrand' ? world.width * world.height : 0);
    if (required > this.mesh.instanceMatrix.count) {
      const old = this.mesh, mesh = this.createMesh(2 ** Math.ceil(Math.log2(required)));
      mesh.instanceMatrix.array.set(old.instanceMatrix.array); mesh.instanceColor!.array.set(old.instanceColor!.array);
      this.group.remove(old); this.views?.detach(old); old.dispose(); this.mesh = mesh; this.group.add(mesh);
    }
    let visibleCount = 0;
    for (const crop of crops) {
      let slot = this.slots.get(crop.id);
      if (slot === undefined) { slot = this.free.pop() ?? this.used++; this.slots.set(crop.id, slot); }
      visibleCount = Math.max(visibleCount, slot + 1);
      const growth = plantGrowth(world, crop), scale = .14 + .86 * Math.sqrt(growth),leafless=plantLeafless(world,crop);this.setPreparedVariant(slot,leafless);
      this.transform.position.set(crop.x, .025+(hydroponicCells.has(crop.z*world.width+crop.x)?HYDROPONIC_SUPPORT_HEIGHT:0), crop.z);
      this.transform.rotation.y = (crop.id % 7) * .9;
      this.transform.scale.set(scale, leafless?scale*.4:scale, scale); this.transform.updateMatrix();
      this.mesh.setMatrixAt(slot, this.transform.matrix);
      this.color.copy(this.green).lerp(this.ripe, Math.max(0, (growth - .65) / .35)); if(leafless)this.color.setHex(0x8f7b58);if(crop.blight)this.color.setHex(BLIGHT_COLOR);this.mesh.setColorAt(slot, this.color);
    }
    this.mesh.count = visibleCount;
    if (visibleCount) {
      this.mesh.instanceMatrix.clearUpdateRanges(); this.mesh.instanceMatrix.addUpdateRange(0, visibleCount * 16);
      this.mesh.instanceColor!.clearUpdateRanges(); this.mesh.instanceColor!.addUpdateRange(0, visibleCount * 3);
      this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor!.needsUpdate = true;
    }
    this.mesh.computeBoundingSphere();
    this.publishPreparedDemand();this.tintTargets();
  }
  /** Exact prepared values only. No resource partition, alive Set, growth or
   * all-instance sphere calculation runs on this admitted path. */
  updatePrepared(world:World,reset:boolean,changes:PreparedCropChanges,cropCount:number,last:Resource|undefined):void {
    if(reset)this.resetPreparedVariants();
    const wasTracking=this.preparedTracking;
    if(!wasTracking){
      this.preparedTracking=true;this.liveSlots.clear();this.insertionOrder.clear();this.nextInsertion=0;this.residentBounds.clear();this.captures.clear();
      for(const [id,slot]of this.slots){this.liveSlots.add(slot);this.insertionOrder.set(id,this.nextInsertion++);}
    }
    if(reset)this.clearTargetPreview();else this.targetTint.restore();this.version++;
    if(reset){this.slots.clear();this.free.length=0;this.used=0;this.mesh.count=0;this.captures.clear();this.liveSlots.clear();this.insertionOrder.clear();this.nextInsertion=0;this.residentBounds.clear();}
    let firstMatrix=Infinity,lastMatrix=-1,firstColor=Infinity,lastColor=-1,boundsChanged=reset||!wasTracking;
    let removed=changes.removed;
    if(!wasTracking){
      // The first prepared read is complete, but its new consumer knows no
      // tombstones for a prior public RAW. Reconcile those public memberships
      // exactly ONCE, preserving their Map/free-stack and zero-matrix order.
      removed=[];
      const present=new Set<number>();for(const crop of changes.resources)present.add(crop.id);
      if(present.size!==cropCount)throw Error('Prepared crop entry requires complete membership');
      for(const id of this.slots.keys())if(!present.has(id))removed.push(id);
    }else if(reset)removed=[];
    // Literal Map iteration order governs free-stack order, even when several
    // deaths and births occur together. Numerical stamps avoid scanning slots.
    removed.sort((a,b)=>this.insertionOrder.get(a)!-this.insertionOrder.get(b)!);
    for(const id of removed){
      const slot=this.slots.get(id)!;this.transform.scale.setScalar(0);this.transform.updateMatrix();this.mesh.setMatrixAt(slot,this.transform.matrix);
      firstMatrix=Math.min(firstMatrix,slot);lastMatrix=Math.max(lastMatrix,slot);this.forgetPreparedVariant(slot);this.slots.delete(id);this.captures.delete(id);this.insertionOrder.delete(id);this.liveSlots.delete(slot);this.free.push(slot);this.residentBounds.remove(slot);boundsChanged=true;
    }
    const required=Math.max(cropCount,reset&&this.kind!=='hops'&&this.kind!=='devilstrand'?world.width*world.height:0),resized=required>this.mesh.instanceMatrix.count;
    if(resized){const old=this.mesh,mesh=this.createMesh(2**Math.ceil(Math.log2(required)));mesh.instanceMatrix.array.set(old.instanceMatrix.array);mesh.instanceColor!.array.set(old.instanceColor!.array);mesh.count=old.count;this.group.remove(old);this.views?.detach(old);old.dispose();this.mesh=mesh;this.group.add(mesh);}
    let visibleCount=this.mesh.count;
    // Producer changes are already sorted by CURRENT source ordinal.
    for(let row=0;row<changes.resources.length;row++){
      const crop=changes.resources[row]!,appearance=changes.appearances[row]!,id=crop.id;
      let slot=this.slots.get(id);
      if(slot===undefined){slot=this.free.pop()??this.used++;this.slots.set(id,slot);this.liveSlots.add(slot);this.insertionOrder.set(id,this.nextInsertion++);}
      visibleCount=Math.max(visibleCount,slot+1);
      const {growth,leafless,blighted,supported}=appearance,old=this.captures.get(id),matrixChanged=!old||old.x!==crop.x||old.z!==crop.z||old.growth!==growth||old.leafless!==leafless||old.supported!==supported,
        colorChanged=!old||old.growth!==growth||old.leafless!==leafless||old.blighted!==blighted;
      this.setPreparedVariant(slot,leafless);
      if(!old||old.x!==crop.x||old.z!==crop.z){this.residentBounds.set(slot,id,crop.x,crop.z);boundsChanged=true;}
      if(matrixChanged){const scale=.14+.86*Math.sqrt(growth);this.transform.position.set(crop.x,.025+(supported?HYDROPONIC_SUPPORT_HEIGHT:0),crop.z);this.transform.rotation.y=(id%7)*.9;this.transform.scale.set(scale,leafless?scale*.4:scale,scale);this.transform.updateMatrix();this.mesh.setMatrixAt(slot,this.transform.matrix);firstMatrix=Math.min(firstMatrix,slot);lastMatrix=Math.max(lastMatrix,slot);}
      if(colorChanged){this.color.copy(this.green).lerp(this.ripe,Math.max(0,(growth-.65)/.35));if(leafless)this.color.setHex(0x8f7b58);if(blighted)this.color.setHex(BLIGHT_COLOR);this.mesh.setColorAt(slot,this.color);firstColor=Math.min(firstColor,slot);lastColor=Math.max(lastColor,slot);}
      if(matrixChanged||colorChanged){if(old){old.x=crop.x;old.z=crop.z;old.growth=growth;old.leafless=leafless;old.blighted=blighted;old.supported=supported;}else this.captures.set(id,{x:crop.x,z:crop.z,growth,leafless,blighted,supported});}
    }
    while(visibleCount&&!this.liveSlots.has(visibleCount-1))visibleCount--;this.mesh.count=visibleCount;
    // The old full loop leaves this tail position/yaw for the NEXT removal's
    // zero-scale matrices. Preserve those otherwise invisible buffer bits.
    if(last){const value=this.captures.get(last.id);if(!value)throw Error('Lost crop tail capture');this.transform.position.set(last.x,.025+(value.supported?HYDROPONIC_SUPPORT_HEIGHT:0),last.z);this.transform.rotation.y=(last.id%7)*.9;}
    if(lastMatrix>=firstMatrix)markResidentAttributeRange(this.mesh.instanceMatrix,firstMatrix*16,(lastMatrix-firstMatrix+1)*16);
    if(lastColor>=firstColor)markResidentAttributeRange(this.mesh.instanceColor!,firstColor*3,(lastColor-firstColor+1)*3);
    if(boundsChanged||resized)this.residentBounds.writeSphere(this.mesh.boundingSphere??=new THREE.Sphere());this.publishPreparedDemand();this.tintTargets();
  }
  private updateResident(world:World,reset:boolean,crops:readonly Resource[],hydroponicCells:ReadonlyMap<number,number>,readGrowth:(crop:Resource)=>number):void {
    if(reset)this.resetPreparedVariants();
    if(reset)this.clearTargetPreview();else this.targetTint.restore();
    this.version++;
    if(reset){this.slots.clear();this.free.length=0;this.used=0;this.mesh.count=0;this.captures.clear();}
    let firstMatrix=Infinity,lastMatrix=-1,firstColor=Infinity,lastColor=-1;
    const alive=new Set(crops.map(crop=>crop.id));
    for(const [id,slot]of this.slots)if(!alive.has(id)){
      this.transform.scale.setScalar(0);this.transform.updateMatrix();this.mesh.setMatrixAt(slot,this.transform.matrix);
      firstMatrix=Math.min(firstMatrix,slot);lastMatrix=Math.max(lastMatrix,slot);
      this.forgetPreparedVariant(slot);this.slots.delete(id);this.captures.delete(id);this.free.push(slot);
    }
    const required=Math.max(crops.length,reset&&this.kind!=='hops'&&this.kind!=='devilstrand'?world.width*world.height:0),resized=required>this.mesh.instanceMatrix.count;
    if(resized){
      const old=this.mesh,mesh=this.createMesh(2**Math.ceil(Math.log2(required)));
      mesh.instanceMatrix.array.set(old.instanceMatrix.array);mesh.instanceColor!.array.set(old.instanceColor!.array);
      this.group.remove(old);this.views?.detach(old);old.dispose();this.mesh=mesh;this.group.add(mesh);
    }
    let visibleCount=0;
    for(const crop of crops){
      let slot=this.slots.get(crop.id);
      if(slot===undefined){slot=this.free.pop()??this.used++;this.slots.set(crop.id,slot);}
      visibleCount=Math.max(visibleCount,slot+1);
      const growth=readGrowth(crop),leafless=plantLeafless(world,crop),blighted=!!crop.blight,supported=hydroponicCells.has(crop.z*world.width+crop.x);
      const old=this.captures.get(crop.id),matrixChanged=!old||old.x!==crop.x||old.z!==crop.z||old.growth!==growth||old.leafless!==leafless||old.supported!==supported;
      const colorChanged=!old||old.growth!==growth||old.leafless!==leafless||old.blighted!==blighted;
      this.setPreparedVariant(slot,leafless);
      if(matrixChanged){
        const scale=.14+.86*Math.sqrt(growth);
        this.transform.position.set(crop.x,.025+(supported?HYDROPONIC_SUPPORT_HEIGHT:0),crop.z);
        this.transform.rotation.y=(crop.id%7)*.9;this.transform.scale.set(scale,leafless?scale*.4:scale,scale);this.transform.updateMatrix();
        this.mesh.setMatrixAt(slot,this.transform.matrix);firstMatrix=Math.min(firstMatrix,slot);lastMatrix=Math.max(lastMatrix,slot);
      }
      if(colorChanged){
        this.color.copy(this.green).lerp(this.ripe,Math.max(0,(growth-.65)/.35));if(leafless)this.color.setHex(0x8f7b58);if(blighted)this.color.setHex(BLIGHT_COLOR);
        this.mesh.setColorAt(slot,this.color);firstColor=Math.min(firstColor,slot);lastColor=Math.max(lastColor,slot);
      }
      if(matrixChanged||colorChanged){
        if(old){old.x=crop.x;old.z=crop.z;old.growth=growth;old.leafless=leafless;old.blighted=blighted;old.supported=supported;}
        else this.captures.set(crop.id,{x:crop.x,z:crop.z,growth,leafless,blighted,supported});
      }
    }
    // Removal historically zeros the last crop transform, including its
    // translation. Preserve those unused-slot bits and conservative bounds
    // even when that last crop needed no matrix write on this adoption.
    const last=crops.at(-1);
    if(last){const value=this.captures.get(last.id)!;this.transform.position.set(last.x,.025+(value.supported?HYDROPONIC_SUPPORT_HEIGHT:0),last.z);this.transform.rotation.y=(last.id%7)*.9;}
    const countChanged=this.mesh.count!==visibleCount;this.mesh.count=visibleCount;
    if(lastMatrix>=firstMatrix)markResidentAttributeRange(this.mesh.instanceMatrix,firstMatrix*16,(lastMatrix-firstMatrix+1)*16);
    if(lastColor>=firstColor)markResidentAttributeRange(this.mesh.instanceColor!,firstColor*3,(lastColor-firstColor+1)*3);
    if(lastMatrix>=firstMatrix||countChanged||resized||reset)this.mesh.computeBoundingSphere();
    this.publishPreparedDemand();this.tintTargets();
  }
  dispose(): void {this.clearTargetPreview();this.residentBounds.clear();this.liveSlots.clear();this.insertionOrder.clear();this.captures.clear();this.views?.detach(this.mesh);this.mesh.dispose();if(this.ownsGeometry)this.geometry.dispose();}
}

/** Historical shapes and the small hops batch are prewarmed even empty.
 * Haygrass and devilstrand (schema 358) become resident only when present. CPU work is on snapshots; old crop geometry is retained. */
export class CropLayer {
  readonly group=new THREE.Group();
  private readonly graphicsStyle=currentGraphicsStyle();
  private readonly batches:CropBatch[];
  private haygrassBatch:CropBatch|undefined;
  private devilstrandBatch:CropBatch|undefined;
  private texturesEnabled=true;
  private readonly surfaceModels:NaturalSurfaceModels|undefined;
  private readonly sharedTextured:THREE.NodeMaterial|undefined;
  private readonly ownedPastel:THREE.DataTexture|undefined;
  private releasePersonalizedTexture:()=>void=()=>{};
  readonly preparedSurface:PreparedSurfaceOwner|undefined;
  private readonly sourceTextured:THREE.NodeMaterial|undefined;
  private readonly preparedVariants=new Map<ResidentCropKind,PreparedCropSurface>();
  preparedSurfaceStatus(){return this.preparedSurface?.status()??{pipeline:'resident-crop-Source',representation:'source',fallback:'canonical-Pastel64-not-available'};}
  requestPreparedSurfaceQualityRoute(route:'source'|'prepared'|undefined):void{this.preparedSurface?.requestQualityRoute(route);}
  private readonly partition=new CropPresentationPartition();
  private readonly prepared=new PreparedCropPresentation();
  /** One shared program for all crop kinds (see CropInstanceViews). */
  private readonly views:CropInstanceViews|undefined;
  constructor(private readonly plainMaterial:THREE.Material,private readonly texturedMaterial:THREE.Material=plainMaterial,pastelSource?:THREE.Texture){
    if(this.graphicsStyle&&texturedMaterial instanceof THREE.NodeMaterial){
      const originals=RESIDENT_CROP_KINDS.map(kind=>cropGeometry(kind,true));
      try{this.surfaceModels=compileNaturalSurfaceModels(originals);}finally{for(const geometry of originals)geometry.dispose();}
      // Vertex layout belongs to the common model, even if a custom Pastel
      // texture refuses atlas admission. Prepare it before the first draw.
      for(const geometry of this.surfaceModels.geometries){
        const artwork=geometry.getAttribute('cropArtworkUv'),physical=physicalSurfaceArtworkUv(geometry),min=naturalArtUv('grass',0,0),max=naturalArtUv('grass',1,1);
        // Only generic stem/blade pigment uses a physical crop. Deliberately
        // shaped leaves, seed heads, hop cones and caps keep their whole art.
        for(let i=0;i<artwork.count;i++)if(artwork.getX(i)>=min[0]-1e-7&&artwork.getX(i)<=max[0]+1e-7&&artwork.getY(i)>=min[1]-1e-7&&artwork.getY(i)<=max[1]+1e-7){const coordinate=naturalArtUv('grass',physical[i*2]!,physical[i*2+1]!);artwork.setXY(i,...coordinate);}
        geometry.setAttribute('uv',artwork);
        geometry.deleteAttribute('cropArtworkUv');
        const tone=geometry.getAttribute('cropArtworkToneUv'),colors=new Float32Array(tone.count*3);
        for(let i=0;i<tone.count;i++){const value=tone.getX(i);colors[i*3]=colors[i*3+1]=colors[i*3+2]=value;}
        geometry.deleteAttribute('cropArtworkToneUv');
        geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
        interleaveNaturalSurfaceFields(geometry);
      }
      this.sharedTextured=new THREE.MeshLambertNodeMaterial({flatShading:true});this.sharedTextured.userData.rendererOwned=true;
      const borrowed=pastelSource??Reflect.get(texturedMaterial,'map') as THREE.Texture|undefined,pastel=this.ownedPastel=createNaturalSurfaceArtwork(borrowed),stroke=naturalStroke(this.graphicsStyle,this.surfaceModels.stroke);
      this.releasePersonalizedTexture=bindPersonalizedTexture(this.graphicsStyle,pastel,(enabled,mode)=>naturalSurfaceArtworkPixels(borrowed,enabled,mode));
      // The prepared Gouache atlas incorporates these drawn stems and veins
      // before ink. Its rare close-up Source route uses the same artwork.
      const drawnPigment=(body:THREE.Node<'vec3'>)=>body.mul(texture(pastel,uv()).rgb.mul(.62).add(.38));
      const options={context:this.graphicsStyle,base:attribute('color','vec3'),pastel:attribute('color','vec3').mul(texture(pastel,uv()).rgb),faceUv:attribute(SURFACE_STROKE_UV,'vec2'),personalizedGouacheTransform:drawnPigment,gouacheTransform:(body:THREE.Node<'vec3'>)=>body.mul(instanceColor),stroke:(body:THREE.Node<'vec3'>)=>stroke(body).div(instanceColor.max(vec3(.000001)))};applySharedPaintSurface(this.sharedTextured,options);
      if(pastel instanceof THREE.DataTexture){
        const models=this.surfaceModels,context=this.graphicsStyle;
        const source=canonicalPreparedSurfaceSource({key:'resident-crop-vocabulary-v2',context,stroke:models.stroke,bodyOptions:()=>options,unitBodyProven:true,unitPersonalizedGouacheTransform:drawnPigment,assertCurrent:()=>models.stroke.assertCurrent()});
        this.preparedSurface=new PreparedSurfaceOwner({key:'resident-crops:'+this.group.uuid,context,source:()=>source,changed:()=>{},personalized:true});
        for(let i=0;i<RESIDENT_CROP_KINDS.length;i++){const kind=RESIDENT_CROP_KINDS[i]!,model=preparedNaturalModel('resident-crop:'+kind,models.geometries[i]!,models.stroke),normal=this.preparedSurface.registerVariant(preparedDiagonalVariant(model,1,1,1)),leafless=this.preparedSurface.registerVariant(preparedDiagonalVariant(model,1,.4,1));this.preparedVariants.set(kind,{owner:this.preparedSurface,normal,leafless});}
        this.sourceTextured=this.sharedTextured;this.sharedTextured=this.preparedSurface.addTarget({sourceMaterial:this.sharedTextured,pastelTexture:pastel,pastelSize:NATURAL_ART_SIZE,pastelUv:uv(),pastelFromSample:sample=>attribute('color','vec3').mul(sample.rgb),tint:attribute('color','vec3'),inkTint:instanceColor.max(vec3(.000001)).reciprocal(),faceId:attribute(SURFACE_STROKE_FACE,'float'),chartUv:attribute(SURFACE_STROKE_UV,'vec2')});
      }
    }
    if([this.plainMaterial,this.texturedMaterial,this.sharedTextured].every(material=>!material||material instanceof THREE.NodeMaterial))this.views=new CropInstanceViews();
    this.batches=RESIDENT_CROP_KINDS.filter(kind=>kind!=='haygrass'&&kind!=='devilstrand').map(kind=>this.createBatch(kind));
  }
  private createBatch(kind:ResidentCropKind):CropBatch{return new CropBatch(this.group,kind,this.texturesEnabled?(this.sharedTextured??this.texturedMaterial):this.plainMaterial,this.graphicsStyle,this.surfaceModels?.geometries[RESIDENT_CROP_KINDS.indexOf(kind)],this.preparedVariants.get(kind),this.views);}
  private syncSurfaceLighting():void{if(this.sharedTextured&&this.texturedMaterial instanceof THREE.NodeMaterial)for(const material of[this.sharedTextured,this.sourceTextured])if(material){material.outputNode=this.texturedMaterial.outputNode;material.maskNode=this.texturedMaterial.maskNode;material.maskShadowNode=this.texturedMaterial.maskShadowNode;}this.views?.sync();}
  setTexturesEnabled(enabled:boolean):void {this.texturesEnabled=enabled;for(const batch of this.batches)batch.setMaterial(enabled?(this.sharedTextured??this.texturedMaterial):this.plainMaterial);}
  setTargetPreview(ids:ReadonlySet<number>):void {for(const batch of this.batches)batch.setTargetPreview(ids);}
  clearTargetPreview():void {for(const batch of this.batches)batch.clearTargetPreview();}
  prepareForCompile():()=>void {this.syncSurfaceLighting();const restore=this.batches.map(b=>b.prepareForCompile());return()=>restore.forEach(f=>f());}
  hasPreparedFrameChange(world:World):boolean {return this.prepared.hasFrameChange(world);}
  update(world:World,reset:boolean,immutableSnapshot=false,index?:SceneResourceFrame):void {
    this.syncSurfaceLighting();
    const prepared=immutableSnapshot?this.prepared.readScene(world,reset,index):undefined;
    if(prepared){
      if(!prepared.changed)return;let created:CropBatch|undefined;
      if(!this.haygrassBatch&&this.prepared.count('haygrass')){created=this.haygrassBatch=this.createBatch('haygrass');this.batches.push(created);}
      let createdDevilstrand:CropBatch|undefined;
      if(!this.devilstrandBatch&&this.prepared.count('devilstrand')){createdDevilstrand=this.devilstrandBatch=this.createBatch('devilstrand');this.batches.push(createdDevilstrand);}
      for(const batch of this.batches)batch.updatePrepared(world,reset||batch===created||batch===createdDevilstrand,this.prepared.changesFor(batch.kind),this.prepared.count(batch.kind),this.prepared.last(batch.kind));return;
    }
    this.prepared.clear();
    const crops=this.partition.read(world,reset,immutableSnapshot);
    const hydroponicCells=readHydroponicCells(world);
    // One unchanged synchronous evaluation, discarded before the next World.
    const readGrowth=immutableSnapshot?createPlantGrowthReader(world):undefined;
    let created:CropBatch|undefined;
    if(!this.haygrassBatch&&crops.haygrass.length){
      created=this.haygrassBatch=this.createBatch('haygrass');
      this.batches.push(created);
    }
    let createdDevilstrand:CropBatch|undefined;
    if(!this.devilstrandBatch&&crops.devilstrand.length){createdDevilstrand=this.devilstrandBatch=this.createBatch('devilstrand');this.batches.push(createdDevilstrand);}
    for(const batch of this.batches)batch.update(world,reset||batch===created||batch===createdDevilstrand,crops[batch.kind],hydroponicCells,readGrowth);
  }
  dispose():void {this.releasePersonalizedTexture();this.preparedSurface?.attachGpuRetirement(this.surfaceModels?.geometries??[]);this.preparedSurface?.dispose();this.prepared.clear();for(const batch of this.batches)batch.dispose();this.views?.dispose();if(this.sourceTextured)this.sourceTextured.dispose();else this.sharedTextured?.dispose();this.surfaceModels?.dispose();this.ownedPastel?.dispose();}
}
