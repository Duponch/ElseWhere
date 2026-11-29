import * as THREE from 'three/webgpu';
import { Fn, attribute, mat4, normalLocal, positionLocal, transformNormal, uniform, clamp, select, texture, uv, instanceIndex, uint } from 'three/tsl';
import { BoxMesh } from './BoxMesh';
import { material } from './primitives';
import { doorOrientations, doorMotionTicks, isRoomDoor, type DoorState } from '../sim/door-rules';
import type { World } from '../sim/types';
import { doorLeafColor, doorLeafPartsForStructure } from './door-parts';
import { createStylizedSurfaceTexture } from './stylized-surfaces';
import { penBoundaryAxes } from './pen-parts';
import { InstanceTargetTint } from './instance-target-tint';
import type { AnimationDetail } from './AnimationDetail';
import { RetainedAnimation } from './RetainedAnimation';
import {currentGraphicsStyle} from './graphics-style';
import {OwnedStrokeModel} from './surfaces/OwnedStrokeModel';
import {naturalStroke} from './surfaces/NaturalSurfaceModels';
import {applySharedPaintSurface} from './surfaces/SharedPaintSurface';
import {PreparedSurfaceOwner,PREPARED_SURFACE_VARIANT} from './origami/baked/surfaces/PreparedSurfaceOwner';
import {preparedNaturalModel,preparedDiagonalVariant} from './origami/baked/surfaces/PreparedSurfaceVariants';
import {canonicalPreparedSurfaceSource} from './origami/baked/surfaces/PreparedSurfaceSource';
import {SURFACE_STROKE_FACE,SURFACE_STROKE_UV} from './surfaces/NaturalSurfaceModels';
import type {PreparedSurfaceModel} from './origami/baked/surfaces/PreparedSurfaceTypes';
import {assertUnitBoxPaintGeometry,rigidBoxPaintInputs} from './surfaces/RigidBoxPaintUv';
import {markResidentAttributeRange} from './resident-attribute-range';
import {isActorPlaybackWorld435} from './ActorPlayback435';
import type {CoreDoorPatch297} from '../bridge/core-phase-projection-297';
import {bindPersonalizedTexture} from './texture-personalization';
import {instancedBoxPatternUv} from './texture-variation';
import {FurniturePaint,furnitureTileForNormal} from './furniture-surface-design';
import {createPaintedSurfaceAtlas,paintedSurfaceAtlasPixels,surfaceDesignFaceSpanNode,encodeSurfaceDesign,furnitureSurfaceTileNode,paintedSurfaceDecorator,surfaceDesignedGeometry,surfaceDesignGeometryBytes,surfaceDesignOverrideNode,surfaceDesignUvNode,SURFACE_DESIGN_BAKE_UV} from './painted-surface-atlas';

const EMPTY_AXES:ReadonlyMap<number,0|1>=new Map();
const AUTODOOR_TINT=new THREE.Color(0xa6b7b4);

/** One retained leaf batch. TSL shares the pawn timeline; state uploads happen
 * on transitions, never as per-frame CPU transforms. Two segments preserve a
 * reversal while presentation is still behind the latest worker snapshot. */
export class DoorLayer {
  readonly group=new THREE.Group();
  readonly tick=uniform(0);
  private readonly surfaceModel=new OwnedStrokeModel(new THREE.BoxGeometry(1,1,1));
  private readonly base=this.surfaceModel.geometry;
  private readonly material=material(0xffffff);
  private readonly textured=material(0xffffff);
  private readonly graphics=currentGraphicsStyle();
  private readonly paint=this.graphics?createPaintedSurfaceAtlas():createStylizedSurfaceTexture();
  private texturesEnabled=true;
  readonly mesh:BoxMesh;
  private key='';
  private history=new Map<number,{current:DoorState;previous:DoorState}>();
  private phaseWorld297:World|undefined;
  private phaseSlots297=new Map<number,{slot:number;structure:World['structures'][number]}>();
  private readonly targetTint=new InstanceTargetTint();
  private readonly preparedSurfaces:PreparedSurfaceOwner|undefined;
  private readonly preparedModels=new Map<string,PreparedSurfaceModel>();
  private readonly preparedSourceMaterial:THREE.MeshStandardNodeMaterial|undefined;
  preparedSurfaceStatus(){return this.preparedSurfaces?.status();}
  requestPreparedSurfaceQualityRoute(route:'source'|'prepared'|undefined):void{this.preparedSurfaces?.requestQualityRoute(route);}
  private readonly animation:RetainedAnimation;
  setTargetPreview(ids:ReadonlySet<number>):void {this.targetTint.setTargets(ids);}
  clearTargetPreview():void {this.targetTint.clear();}
  constructor(configure?: (material: THREE.MeshStandardNodeMaterial) => void,detail?:AnimationDetail) {
    this.animation=new RetainedAnimation(detail);
    configure?.(this.material);configure?.(this.textured);
    this.material.positionNode=Fn(()=>{
      const transform=mat4(attribute('boxMatrix0','vec4'),attribute('boxMatrix1','vec4'),attribute('boxMatrix2','vec4'),attribute('boxMatrix3','vec4')).toVar();
      normalLocal.assign(transformNormal(normalLocal,transform));
      const current=attribute('doorCurrent','vec4'),previous=attribute('doorPrevious','vec4');
      const amount=this.animation.scalar(()=>{
        const segment=select(this.tick.lessThan(current.x),previous,current);
        return clamp(segment.y.add(this.tick.sub(segment.x).mul(segment.z)),0,1);
      },uint(instanceIndex.div(2)));
      return transform.mul(positionLocal).xyz.add(attribute('doorShift','vec3').mul(amount));
    })();
    // Two carried leaves still use one draw. A narrow shaded centre joint on
    // each leaf suggests four wooden panels without extra geometry or uploads.
    const baseColor=attribute('boxColor','vec3').mul(select(positionLocal.x.abs().lessThan(.022),.77,1));
    this.material.colorNode=baseColor;
    this.textured.positionNode=this.material.positionNode;
    const faceSpan=surfaceDesignFaceSpanNode(attribute('normal','vec3'));
    const designUv=this.graphics?surfaceDesignUvNode(furnitureSurfaceTileNode(surfaceDesignOverrideNode(),attribute('normal','vec3')),uv(),instancedBoxPatternUv(faceSpan),faceSpan):uv();
    this.textured.colorNode=this.material.colorNode.mul(texture(this.paint,designUv).rgb);
    this.material.userData.rendererOwned=true;
    this.textured.userData.rendererOwned=true;
    this.mesh=new BoxMesh(this.base,this.textured,256);this.allocateAttributes(256);
    this.mesh.name='door-leaves';this.mesh.castShadow=true;this.mesh.receiveShadow=true;this.group.add(this.mesh);
    const context=this.graphics;
    if(context)bindPersonalizedTexture(context,this.paint,paintedSurfaceAtlasPixels);
    this.textured.roughness=.88;this.textured.metalness=.02;
    assertUnitBoxPaintGeometry(this.base);const rigidPaint=context?rigidBoxPaintInputs(context,'rigidDoor'):undefined;
    const sourceOptions={context,base:baseColor,pastel:this.textured.colorNode as THREE.Node<'vec3'>,faceUv:rigidPaint?.faceUv??uv(),physicalFaceMask:true,faceSize:rigidPaint?.faceSize,get pigmentUv(){return context&&!context.reliefEnabled&&!context.wearEnabled?rigidPaint?.pigmentUv:undefined;},personalizedGouacheTransform:(body:THREE.Node<'vec3'>)=>paintedSurfaceDecorator(body,this.paint,designUv),stroke:naturalStroke(context,this.surfaceModel.stroke,undefined,undefined,true)};applySharedPaintSurface(this.textured,sourceOptions);
    if(context){
      const source=canonicalPreparedSurfaceSource({key:'door-unit-box-v2',context,stroke:this.surfaceModel.stroke,bodyOptions:()=>sourceOptions,unitBodyProven:true,unitPersonalizedGouacheTransform:body=>paintedSurfaceDecorator(body,this.paint,attribute(SURFACE_DESIGN_BAKE_UV,'vec2')),assertCurrent:()=>this.surfaceModel.stroke.assertCurrent()});
      this.preparedSurfaces=new PreparedSurfaceOwner({key:'door:'+this.group.uuid,context,source:()=>source,personalized:true,externalCpuBytes:()=>surfaceDesignGeometryBytes([...this.preparedModels.values()].map(model=>model.geometry)),externalGpuBytes:()=>1398100,changed:()=>{}});
      this.preparedSourceMaterial=this.textured;
      this.textured=this.preparedSurfaces.addTarget({sourceMaterial:this.textured,pastelTexture:this.paint,pastelSize:512,pastelUv:designUv,pastelFromSample:sample=>baseColor.mul(sample.rgb),tint:baseColor,variantId:attribute(PREPARED_SURFACE_VARIANT,'float').floor(),faceId:attribute(SURFACE_STROKE_FACE,'float'),chartUv:attribute(SURFACE_STROKE_UV,'vec2'),configure:m=>configure?.(m as THREE.MeshStandardNodeMaterial)}) as THREE.MeshStandardNodeMaterial;
      this.mesh.material=this.texturesEnabled?this.textured:this.material;
    }
  }
  setTexturesEnabled(enabled:boolean):void {
    if(this.texturesEnabled===enabled)return;
    this.texturesEnabled=enabled;
    this.mesh.material=enabled?this.textured:this.material;

  }
  private allocateAttributes(capacity:number):void {
    for(const [name,size] of [['doorCurrent',4],['doorPrevious',4],['doorShift',3],[PREPARED_SURFACE_VARIANT,1]] as const)this.mesh.geometry.setAttribute(name,new THREE.InstancedBufferAttribute(new Float32Array(capacity*size),size).setUsage(THREE.StaticDrawUsage));
  }
  private writeSurface(index:number,s:World['structures'][number],leaf:{sx?:number;sy?:number;sz?:number},preparedIds:Set<number>):void {
    const owner=this.preparedSurfaces;if(!owner)return;
    const tile=s.kind==='fence-gate'?FurniturePaint.gate:s.kind==='autodoor'||s.material==='steel'?FurniturePaint.metal:FurniturePaint.door;
    const scale=[leaf.sx!,leaf.sy!,leaf.sz!] as const,largest=Math.max(...scale.map(Math.abs)),key=tile+':'+scale.map(v=>Math.abs(v)/largest).join(',');
    let model=this.preparedModels.get(key);
    if(!model){const baked=surfaceDesignedGeometry(this.base,(nx,ny,nz)=>furnitureTileForNormal(tile,nx,ny,nz),scale);model=preparedNaturalModel('door-unit-box-v3:'+key,baked,this.surfaceModel.stroke);this.preparedModels.set(key,model);}
    const id=owner.registerVariant(preparedDiagonalVariant(model,leaf.sx!,leaf.sy!,leaf.sz!));
    this.mesh.geometry.getAttribute(PREPARED_SURFACE_VARIANT).setX(index,encodeSurfaceDesign(id,tile));
    preparedIds.add(id);
  }
  // V299_NATIVE_DOOR_BEGIN
  // Central native admission owns these preparations; arguments do not grant it.
  updateNative(world:World,cutaway:boolean,reset:boolean,doors:ReadonlyArray<World['structures'][number]>,axes:ReadonlyMap<number,0|1>,gateAxes:ReadonlyMap<number,0|1>):void {
    this.phaseWorld297=undefined;const phaseSlots=new Map(doors.map((structure,index)=>[structure.id,{slot:index*2,structure}]));
    if(reset){this.history.clear();this.key='';this.animation.reset();}
    const key=String(cutaway)+doors.map(s=>`${s.id}:${s.kind}:${s.material}:${s.x}:${s.z}:${(s.kind==='fence-gate'?gateAxes:axes).get(s.z*world.width+s.x)??0}:${s.door!.changedAt}:${s.door!.from}:${s.door!.open}:${doorMotionTicks(s)}`).join('|');
    if(key===this.key){this.phaseWorld297=world;this.phaseSlots297=phaseSlots;return;}this.key=key;this.targetTint.restore();
    const live=new Set(doors.map(s=>s.id));for(const id of this.history.keys())if(!live.has(id))this.history.delete(id);
    const count=doors.length*2;
    if(count>this.mesh.instanceMatrix.count){const capacity=2**Math.ceil(Math.log2(count));this.mesh.allocate(this.base,capacity);this.allocateAttributes(capacity);}
    const current=this.mesh.geometry.getAttribute('doorCurrent'),previous=this.mesh.geometry.getAttribute('doorPrevious'),shift=this.mesh.geometry.getAttribute('doorShift');
    const object=new THREE.Object3D(),color=new THREE.Color();
    let index=0;const targetIds:number[]=[],preparedIds=new Set<number>();
    for(const s of doors) {
      const d=s.door!,old=this.history.get(s.id),changed=!old||old.current.changedAt!==d.changedAt||old.current.from!==d.from||old.current.open!==d.open||doorMotionTicks({...s,door:old.current})!==doorMotionTicks(s);
      const pair=changed?{current:{...d},previous:old?.current??{...d}}:old!;this.history.set(s.id,pair);
      const gate=s.kind==='fence-gate',axis=(gate?gateAxes:axes).get(s.z*world.width+s.x)??0;
      const angle=axis*Math.PI/2,cos=Math.cos(angle),sin=Math.sin(angle),leaves=doorLeafPartsForStructure(s,cutaway,axis);
      for(let sideIndex=0;sideIndex<2;sideIndex++) {
        const side=sideIndex===0?-1:1,leaf=leaves[sideIndex]!;
        object.position.set(leaf.x,leaf.y,leaf.z);object.rotation.set(0,angle,0);object.scale.set(leaf.sx!,leaf.sy!,leaf.sz!);object.updateMatrix();
        this.mesh.setMatrixAt(index,object.matrix);
        color.setHex(doorLeafColor(s.material));
        if(s.kind==='autodoor')color.lerp(AUTODOOR_TINT,.24);
        this.mesh.setColorAt(index,color);targetIds.push(s.id);this.writeSurface(index,s,leaf,preparedIds);
        for(const [attribute,state] of [[current,pair.current],[previous,pair.previous]] as const)attribute.setXYZW(index,state.changedAt,state.from,(state.open?1:-1)/doorMotionTicks({...s,door:state}),0);
        shift.setXYZ(index,side*.45*cos,0,-side*.45*sin);index++;
      }
    }
    this.preparedSurfaces?.setContribution(this.mesh,preparedIds);this.mesh.geometry.getAttribute(PREPARED_SURFACE_VARIANT).needsUpdate=true;
    this.mesh.activeCount=count;this.mesh.instanceMatrix.needsUpdate=this.mesh.colorBuffer.needsUpdate=true;
    for(const attribute of [current,previous,shift])markResidentAttributeRange(attribute as THREE.BufferAttribute,0,count*attribute.itemSize);
    this.mesh.computeBoundingSphere();this.mesh.boundingSphere.radius+=.5;
    this.targetTint.setInstances(this.mesh.colorBuffer,targetIds);
    this.animation.reconcile(doors.map(s=>({id:s.id,x:s.x,y:1,z:s.z})));
    this.phaseWorld297=world;this.phaseSlots297=phaseSlots;

  }
  // V299_NATIVE_DOOR_END

  /** The real phase channel changes only door segments. Keep the Full's
   * authored leaves, axes, pigments, target IDs, bounds and retained anchors.
   * Reversals retain exactly the old current segment as their predecessor. */
  adoptPhase297(world:World,patches:ReadonlyMap<number,CoreDoorPatch297['door']>):boolean {
    if(this.phaseWorld297!==world||!isActorPlaybackWorld435(world))return false;
    for(const id of patches.keys())if(!this.phaseSlots297.has(id))return false;
    const current=this.mesh.geometry.getAttribute('doorCurrent') as THREE.BufferAttribute,previous=this.mesh.geometry.getAttribute('doorPrevious') as THREE.BufferAttribute;
    for(const [id,d]of patches){const {slot,structure:s}=this.phaseSlots297.get(id)!,old=this.history.get(id);
      const changed=!old||old.current.changedAt!==d.changedAt||old.current.from!==d.from||old.current.open!==d.open||doorMotionTicks({...s,door:old.current})!==doorMotionTicks({...s,door:d});
      if(!changed)continue;const pair={current:{...d},previous:old?.current??{...d}};this.history.set(id,pair);this.key='';
      for(const [attribute,state]of [[current,pair.current],[previous,pair.previous]] as const){
        const velocity=(state.open?1:-1)/doorMotionTicks({...s,door:state});for(let leaf=0;leaf<2;leaf++)attribute.setXYZW(slot+leaf,state.changedAt,state.from,velocity,0);
        markResidentAttributeRange(attribute,slot*4,8);
      }
    }
    return true;
  }

  update(world:World,cutaway:boolean,reset=false):void {
    this.phaseWorld297=undefined;this.phaseSlots297.clear();
    if(reset){this.history.clear();this.key='';this.animation.reset();}
    const doors=world.structures.filter(s=>isRoomDoor(s.kind)||s.kind==='fence-gate');
    const axes=doors.some(s=>isRoomDoor(s.kind))?doorOrientations(world):EMPTY_AXES;
    const gateAxes=doors.some(s=>s.kind==='fence-gate')?penBoundaryAxes(world):EMPTY_AXES;
    const key=String(cutaway)+doors.map(s=>`${s.id}:${s.kind}:${s.material}:${s.x}:${s.z}:${(s.kind==='fence-gate'?gateAxes:axes).get(s.z*world.width+s.x)??0}:${s.door!.changedAt}:${s.door!.from}:${s.door!.open}:${doorMotionTicks(s)}`).join('|');
    if(key===this.key)return;this.key=key;this.targetTint.restore();
    const live=new Set(doors.map(s=>s.id));for(const id of this.history.keys())if(!live.has(id))this.history.delete(id);
    const count=doors.length*2;
    if(count>this.mesh.instanceMatrix.count){const capacity=2**Math.ceil(Math.log2(count));this.mesh.allocate(this.base,capacity);this.allocateAttributes(capacity);}
    const current=this.mesh.geometry.getAttribute('doorCurrent'),previous=this.mesh.geometry.getAttribute('doorPrevious'),shift=this.mesh.geometry.getAttribute('doorShift');
    const object=new THREE.Object3D(),color=new THREE.Color();
    let index=0;const targetIds:number[]=[],preparedIds=new Set<number>();
    for(const s of doors) {
      const d=s.door!,old=this.history.get(s.id),changed=!old||old.current.changedAt!==d.changedAt||old.current.from!==d.from||old.current.open!==d.open||doorMotionTicks({...s,door:old.current})!==doorMotionTicks(s);
      const pair=changed?{current:{...d},previous:old?.current??{...d}}:old!;this.history.set(s.id,pair);
      const gate=s.kind==='fence-gate',axis=(gate?gateAxes:axes).get(s.z*world.width+s.x)??0;
      const angle=axis*Math.PI/2,cos=Math.cos(angle),sin=Math.sin(angle),leaves=doorLeafPartsForStructure(s,cutaway,axis);
      for(let sideIndex=0;sideIndex<2;sideIndex++) {
        const side=sideIndex===0?-1:1,leaf=leaves[sideIndex]!;
        object.position.set(leaf.x,leaf.y,leaf.z);object.rotation.set(0,angle,0);object.scale.set(leaf.sx!,leaf.sy!,leaf.sz!);object.updateMatrix();
        this.mesh.setMatrixAt(index,object.matrix);
        color.setHex(doorLeafColor(s.material));
        if(s.kind==='autodoor')color.lerp(AUTODOOR_TINT,.24);
        this.mesh.setColorAt(index,color);targetIds.push(s.id);this.writeSurface(index,s,leaf,preparedIds);
        for(const [attribute,state] of [[current,pair.current],[previous,pair.previous]] as const)attribute.setXYZW(index,state.changedAt,state.from,(state.open?1:-1)/doorMotionTicks({...s,door:state}),0);
        shift.setXYZ(index,side*.45*cos,0,-side*.45*sin);index++;
      }
    }
    this.preparedSurfaces?.setContribution(this.mesh,preparedIds);this.mesh.geometry.getAttribute(PREPARED_SURFACE_VARIANT).needsUpdate=true;
    this.mesh.activeCount=count;this.mesh.instanceMatrix.needsUpdate=this.mesh.colorBuffer.needsUpdate=true;
    for(const attribute of [current,previous,shift])markResidentAttributeRange(attribute as THREE.BufferAttribute,0,count*attribute.itemSize);
    this.mesh.computeBoundingSphere();this.mesh.boundingSphere.radius+=.5;
    this.targetTint.setInstances(this.mesh.colorBuffer,targetIds);
    this.animation.reconcile(doors.map(s=>({id:s.id,x:s.x,y:1,z:s.z})));

  }
  present(tick:number):void {
    this.tick.value=tick;
    if(!this.mesh.activeCount)return;
    const current=this.mesh.geometry.getAttribute('doorCurrent'),previous=this.mesh.geometry.getAttribute('doorPrevious');
    this.animation.present((owner,row)=>{
      const slot=row*2,segment=tick<current.getX(slot)?previous:current;
      owner.values[0]=Math.max(0,Math.min(1,segment.getY(slot)+(tick-segment.getX(slot))*segment.getZ(slot)));
    });
  }

  /** Conservative cell obstruction until the door has opened. Read only by
   * the follow camera when its sight line crosses a doorway. */
  blocksFollowView(id:number,tick:number):boolean {
    const display=this.phaseSlots297.get(id);
    if(display){
      const geometry=this.mesh.geometry,slot=display.slot;
      const current=geometry.getAttribute('doorCurrent');
      const segment=tick<current.getX(slot)?geometry.getAttribute('doorPrevious'):current;
      return segment.getY(slot)+(tick-segment.getX(slot))*segment.getZ(slot)<.9;
    }
    const pair=this.history.get(id);
    if(!pair)return true;
    const state=tick<pair.current.changedAt?pair.previous:pair.current;
    return !state.open||state.from+(tick-state.changedAt)/(state.duration??60)<.9;
  }
  prepareForCompile():()=>void {
    if(this.mesh.activeCount)return ()=>{};
    const version=this.mesh.instanceMatrix.version;this.mesh.activeCount=1;
    return ()=>{if(this.mesh.instanceMatrix.version===version)this.mesh.activeCount=0;};
  }
  dispose():void {this.preparedSurfaces?.attachGpuRetirement([this.mesh.geometry]);this.preparedSurfaces?.dispose();for(const model of this.preparedModels.values())model.geometry.dispose();this.animation.dispose();this.targetTint.dispose();this.mesh.dispose();this.surfaceModel.dispose();this.material.dispose();if(this.preparedSourceMaterial)this.preparedSourceMaterial.dispose();else this.textured.dispose();this.paint.dispose();}
}
