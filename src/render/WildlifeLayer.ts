import { markShadowFamily } from './shadow-casters';
import {isCorePhysicalSchema297} from '../sim/physical-schema-297.ts';
import type {CoreActorScene297} from '../bridge/core-phase-projection-297';
import {ActorPlayback435} from './ActorPlayback435';
import {WorldCoordinateGroup} from './WorldCoordinateGroup';
import {arrivalRotationYaw256} from '../sim/arrival-rotation-256';
import {actorExplorationMaterial256} from './ExplorationMask256';
import {animalCore256,isAnimalSpecies256} from '../sim/animal-core-v256';
import { attachedFireMesh,attachedFireShape,disposeAttachedFireCache,presentAttachedFire,setFireTexturesEnabled,sharedAttachedFireMaterial } from './FireLayer';
import { AnimationDetail } from './AnimationDetail';
import {ActorAnimationCache,ActorAnimationCacheNodes,sampleActorRoot} from './ActorAnimationCache';
import {ObjectResourceBinder} from './object-bound-nodes';
import type {AffineStrokeOwner} from './surfaces/AffineStrokeOwner';
import {PawnTweener297} from './PawnTweener297';
import {sampleAnimalRig} from './actor-animation-sampling';
import {ANIMAL_APPENDAGE,ANIMAL_POSTURE_DOWNED,animalGesture,animalIdleProfile,evaluateAnimalGesture,downedWigglePhase,type AnimalIdleProfile} from './actor-idle-gestures';
import type {CargoBodyPose} from './origami/animal-cargo-back';
import {AnimalCargoRenderInputs,type AnimalCargoPresentationToken} from './animal-cargo-render-inputs';
import {TSL_GESTURE_OPS,gestureNode,tslNode} from './actor-idle-gestures-tsl';
import * as THREE from 'three/webgpu';
import {currentGraphicsStyle,withGraphicsStyle,GraphicsStyleContext} from './graphics-style';
import {AnimalModels,ANIMAL_SURFACE_PROFILE_STRIDE,type AnimalModel} from './models/AnimalModels';
import {applySharedPaintSurface,type SharedPaintSurfaceOptions} from './surfaces/SharedPaintSurface';
import {createPreparedAffineStrokeNode} from './surfaces/AffineStrokeKernel';
import {ActorAtlasOwner,actorPoseIsRigid} from './origami/baked/actors/ActorAtlasOwner';
import {faceStrokeVertexHeaders,attachFaceStrokeGpuRetirement,createFaceStrokeNode,type FaceStrokeData} from './surfaces/FaceStrokeTable';
import {commonAnimalPresentationGeometry} from './origami/animal-geometry';
import {ActorPartUnionIndex,readAnimalPartUnion} from './origami/actor-part-union';
import { coreTimeSeconds,localTimeSeconds } from '../bridge/clock-rate';
import { Fn,If,attribute,cos,sin,float,instanceIndex,normalLocal,positionLocal,uv,vec3,vec4,varying,uniform,renderGroup,mix,texture } from 'three/tsl';
import { animalParts } from './animal-shape';
import { material } from './primitives';
import { pawnPresentationPose } from './pawn-presentation';
import { headingAt,turnToward,TURN_TICKS,type TurnHeading } from './turn-presentation';
import { TICKS_PER_SECOND,type World } from '../sim/types';
import type { MotionTimeline } from './MotionTimeline';
import { furnitureSurfaces } from './furniture-motion';
import { travelHeight } from './furniture-motion';
import { pawnSelectionMesh } from './PawnSelectionLayer';
import { animalCoat,createAnimalCoatTexture,createAnimalCoatPixels,type AnimalCoat } from './animal-surface-paint';
import {bindPersonalizedTexture} from './texture-personalization';
import { ANIMAL_SPECIES_IDS } from '../sim/animal-species';
import { GaitPhaseTracker,animalGaitRadiansPerUnit } from './gait-presentation';
import { ARRIVAL_TAIL_END,ARRIVAL_TAIL_REPLAN,MeleeRecoilTracker,type ConfirmedStrikeRosters,addMeleeLunge,arrivalTailPhase,arrivalTailTarget,capJolt } from './actor-motion-accents';
import { bodyBloodPigment,bodyBloodWord } from './body-blood';
import { corpseVisualMask } from './corpse-presentation';
import { corpsePartAbsent } from '../sim/corpse-anatomy';
import { autoSlaughterTargets } from '../sim/auto-slaughter';
import {wildlifePresentationGroups,type VisualAnimal} from './wildlife-presentation-groups';
import {animalPresentationSpecies} from './animal-presentation-species';
import {currentAssetSet} from './asset-set';
import type { PawnLayer } from './PawnLayer';
import {animalSlaughterMarker,animalSlaughterMarkerMaterial,AnimalSlaughterMarkerStyle} from './AnimalSlaughterMarker';
import {animalDesignationHeadAnchor} from './AnimalDesignationAnchor';
import {knownPosition256} from '../ui/exploration-readers-256';
import type {SceneTextureLoader} from './scene-render-ports';
import { growPawnBuffers } from './pawn-buffers';
import {WildlifeBodyScale,WildlifeFrameState} from './wildlife-frame-state';
import { pileSurfaces,pileIdentitySurfaces,type PileSurface } from './pile-surfaces';
import { PAWN_MODEL_SCALE,WORLD_SCALE } from '../world/scale';
import {actorEdgeBounds,bindRadius,cullByInstanceBounds,type InstanceViewReader} from './instance-view-culling';

/** A stable small integer per pile owner kind, for numeric signatures. */
const ownerCodes=new Map<string,number>();
function ownerCode(kind:string):number {let code=ownerCodes.get(kind);if(code===undefined){code=ownerCodes.size+1;ownerCodes.set(kind,code);}return code;}
export type AnimalGraphicsComparisonState=readonly[species:string,geometry:string,material:string,flags:number];
/** Measurement identity only. Layouts/byte counts remain in bakedStatus, outside
 * the per-submission comparator. UUIDs distinguish an equally shaped new owner. */
export function animalGraphicsComparisonState(species:string,mesh:Pick<THREE.Mesh,'geometry'|'material'>,active:boolean,textures:boolean,blood:boolean,sourceMaterial:THREE.Material,ribbonsVisible:boolean,binding?:{geometry:THREE.BufferGeometry;material:THREE.Material}):AnimalGraphicsComparisonState {
  const material=Array.isArray(mesh.material)?mesh.material.map(value=>value.uuid).join(','):mesh.material.uuid;
  const flags=(active?1:0)|(textures?2:0)|(binding?4:0)|(blood?8:0)
    |(binding&&mesh.geometry===binding.geometry?16:0)|(binding&&mesh.material===binding.material?32:0)
    |(mesh.material===sourceMaterial?64:0)|(ribbonsVisible?128:0)|(binding?.material.userData.origamiBakedBloodFree===true?256:0);
  return[species,mesh.geometry.uuid,material,flags];
}
/** Body pipeline shared by every species rig with the same bone set and
 * stroke representation. The graph is the one each rig used to build for
 * itself; its per-species constants and resources (gait rate, rest pose,
 * blood scale, clocks, animation cache, coat texture and stroke buffer) are
 * read for each drawn object instead, so one shader program serves all of
 * these species rather than one program per species. */
class WildlifeBodyProgram {
  /** Rigs by their animation cache: any mesh drawing a rig's geometry (the
   * rig's own mesh, a compile stand-in, a tool) carries it in its user data. */
  private readonly rigsByCache=new WeakMap<ActorAnimationCache,SpeciesRig>();
  readonly binder=new ObjectResourceBinder<SpeciesRig>('Wild animal body program',object=>{const cache=(object as THREE.Mesh).geometry?.userData.animationCache;return cache instanceof ActorAnimationCache?this.rigsByCache.get(cache):undefined;});
  register(rig:SpeciesRig):void {this.rigsByCache.set(rig.animationCache,rig);}
  readonly plain:THREE.MeshStandardNodeMaterial;
  readonly textured:THREE.MeshStandardNodeMaterial;
  /** Slaughter marker of every species, anchored at its own height. */
  readonly slaughter:THREE.SpriteNodeMaterial;
  /** Attached fire of every species with the program's fire shape. */
  readonly fire:THREE.MeshBasicNodeMaterial;readonly fireShape:{readonly carried:boolean;readonly scaled:boolean};
  private wear?:{material:THREE.MeshStandardNodeMaterial;users:number;stopRefresh:()=>void};
  constructor(first:SpeciesRig,travelTime:WildlifeLayer['travelTime'],detail:AnimationDetail,configure:((m:THREE.MeshStandardNodeMaterial)=>void)|undefined,graphics:GraphicsStyleContext,readonly bones:readonly number[],prepared:AffineStrokeOwner|undefined,style:AnimalSlaughterMarkerStyle,fireShape:{readonly carried:boolean;readonly scaled:boolean}) {
    const binder=this.binder,firstCache=first.animationCache;
    const cache=new ActorAnimationCacheNodes(detail,binder.texture(rig=>rig.animationCache.texture,firstCache.texture),binder.uniform(rig=>rig.animationCache.minimumScaleValue,firstCache.minimumScaleValue),binder.uniform(rig=>rig.animationCache.originsValue,firstCache.originsValue));
    const presentationTime=binder.uniform(rig=>rig.presentationTime,first.presentationTime),blend=binder.uniform(rig=>rig.blend.value,first.blend.value);
    const gaitRate=binder.uniform(rig=>rig.gaitRate,first.gaitRate),bodyCenter=binder.uniform(rig=>rig.bodyCenter,first.bodyCenter),restFloor=binder.uniform(rig=>rig.restFloor,first.restFloor),bloodScale=binder.uniform(rig=>rig.bloodScale,first.bloodScale);
    const coat=binder.texture(rig=>rig.coatTexture,first.coatTexture),clock={travelTime,blend,animationCache:cache};
    this.fireShape=fireShape;this.fire=sharedAttachedFireMaterial(clock,.6,detail,fireShape,binder);
    const mat=material(0xffffff);configure?.(actorExplorationMaterial256(mat));
    // The packed paint word replaces the original RGB input in this pipeline;
    // the CPU color alias must never consume a second vertex attribute slot.
    const paint=attribute('animalPaint','vec4'),baseColor=paint.rgb;
    // Both texture encodings share ONE named clinical bind stream. Anonymous
    // varyings constructed inside each lazy pigment Fn multiply when its
    // branch is expanded by the pinned builder (as already handled for humans).
    const bloodBind=varying(vec4(attribute('position','vec3'),attribute('animalPart','vec4').z),'v_animalBloodBind');
    const withBlood=(base:THREE.Node<'vec3'>)=>bodyBloodPigment(base,bloodBind.w,bloodScale,attribute('animalPart','vec4').w.lessThan(0).select(float(1),float(0)),attribute('aBiology','vec3').y,bloodBind);
    mat.vertexColors=false;mat.colorNode=withBlood(baseColor);
    mat.roughness=.88;mat.metalness=.02;
    // Idle profile of the drawn species (actor-idle-gestures.ts).
    const idleProfile={graze:binder.uniform(rig=>rig.idle.graze,first.idle.graze),peck:binder.uniform(rig=>rig.idle.peck,first.idle.peck),
      tailAmplitude:binder.uniform(rig=>rig.idle.tailAmplitude,first.idle.tailAmplitude),tailRate:binder.uniform(rig=>rig.idle.tailRate,first.idle.tailRate),
      shake:binder.uniform(rig=>rig.idle.shake,first.idle.shake),ruffle:binder.uniform(rig=>rig.idle.ruffle,first.idle.ruffle),look:binder.uniform(rig=>rig.idle.look,first.idle.look)};
    const boundPoint=(read:(rig:SpeciesRig)=>THREE.Vector3)=>vec3(binder.uniform(rig=>read(rig).x,read(first).x),binder.uniform(rig=>read(rig).y,read(first).y),binder.uniform(rig=>read(rig).z,read(first).z));
    const headPoint=boundPoint(rig=>rig.designationHead),headPivot=boundPoint(rig=>rig.designationPivot);
    this.slaughter=animalSlaughterMarkerMaterial(clock,style,binder.uniform(rig=>rig.slaughterHeight,first.slaughterHeight),binder,
      ()=>animalDesignationHeadAnchor({clock,cache,time:presentationTime,rate:gaitRate,point:headPoint,pivot:headPivot,bodyCenter,restFloor,headCell:8+Math.max(0,bones.indexOf(3)),profile:idleProfile}));
    mat.positionNode=Fn(()=>{
      // Writes the drawn species' resources into this shared graph.
      binder.toStack();
      const cached=cache.cached().toVar();
      const pose=pawnPresentationPose(clock,instanceIndex,cached),state=attribute('aAnimal','vec4'),part=attribute('animalPart','vec4'),biology=attribute('aBiology','vec3'),bone=part.x,pivot=attribute('bindPivot','vec3');
      const carrier=attribute('aCarrier','vec4'),mark=part.w;
      // The fallback is the complete original rig. Retained phases are CPU
      // coefficients, so no second threshold or phase preparation runs here.
      const time=presentationTime,decorativeSin=(phase:THREE.Node<'float'>)=>sin(phase);
      const angle=float(0).toVar();
      const phase=float(0).toVar();
      // Idle gestures as cosine/sine pairs: head yaw, tail swing, wing lift,
      // body shake (roll), Core's downed wiggle; breath swells a lying body.
      const headC=float(1).toVar(),headS=float(0).toVar(),tailC=float(1).toVar(),tailS=float(0).toVar(),wingC=float(1).toVar(),wingS=float(0).toVar();
      const rollC=float(1).toVar(),rollS=float(0).toVar(),wiggleC=float(1).toVar(),wiggleS=float(0).toVar(),breath=float(0).toVar();
      If(cached.not(),()=>{
      phase.assign(state.w.add(pose.xz.sub(attribute('aFrom','vec4').xz).length().mul(gaitRate)));
      const g=animalGesture(TSL_GESTURE_OPS,{moving:gestureNode(state.x),eating:gestureNode(state.y),posture:gestureNode(state.z),seed:gestureNode(state.w),carried:gestureNode(carrier.x),
        t:gestureNode(time),travelTime:gestureNode(travelTime),graze:gestureNode(idleProfile.graze),peck:gestureNode(idleProfile.peck),tailAmplitude:gestureNode(idleProfile.tailAmplitude),
        tailRate:gestureNode(idleProfile.tailRate),shake:gestureNode(idleProfile.shake),ruffle:gestureNode(idleProfile.ruffle),look:gestureNode(idleProfile.look)});
      If(bone.equal(1),()=>{ angle.assign(decorativeSin(phase).mul(.5).mul(state.x)); });
      If(bone.equal(2),()=>{ angle.assign(decorativeSin(phase.add(Math.PI)).mul(.6).mul(state.x)); });
      If(bone.greaterThanEqual(3),()=>{
        const attack=sin(travelTime.sub(state.w).mul(10).clamp(0,Math.PI)).mul(.9);
        angle.assign(state.x.greaterThan(.5).select(decorativeSin(phase).mul(.06),
          state.y.greaterThan(1).select(attack,state.y.mul(decorativeSin(time.mul(5)).mul(.12).add(.48)))));
        If(state.x.lessThan(.5).and(state.y.lessThan(.5)).and(state.z.lessThan(.5)),()=>{
          angle.assign(decorativeSin(time.add(state.w)).mul(.03));
        });
        angle.addAssign(tslNode(g.headPitch));
        // The outer shell bends continuously into the head. Existing detail
        // pieces use bone 3 (full angle); shell vertices encode 4 + weight.
        If(bone.greaterThanEqual(4),()=>{ angle.mulAssign(bone.sub(4)); });
      });
      headC.assign(cos(tslNode(g.headYaw)));headS.assign(sin(tslNode(g.headYaw)));tailC.assign(cos(tslNode(g.tail)));tailS.assign(sin(tslNode(g.tail)));
      wingC.assign(cos(tslNode(g.wing)));wingS.assign(sin(tslNode(g.wing)));rollC.assign(cos(tslNode(g.roll)));rollS.assign(sin(tslNode(g.roll)));
      wiggleC.assign(cos(tslNode(g.wiggle)));wiggleS.assign(sin(tslNode(g.wiggle)));breath.assign(tslNode(g.breath));
      });
      If(cached,()=>{const head=cache.cell(4),body=cache.cell(5),rest=cache.cell(6);headC.assign(head.x);headS.assign(head.y);tailC.assign(head.z);tailS.assign(head.w);
        wingC.assign(body.x);wingS.assign(body.y);rollC.assign(body.z);rollS.assign(body.w);wiggleC.assign(rest.x);wiggleS.assign(rest.y);breath.assign(rest.z);});
      const c=float(0).toVar(),s=float(0).toVar();
      If(cached,()=>{const cachedIndex=float(0).toVar();bones.forEach((value,index)=>{If(bone.equal(value),()=>{cachedIndex.assign(index);});});const rotation=cache.cellAt(cachedIndex.add(8));c.assign(rotation.x);s.assign(rotation.y);}).Else(()=>{c.assign(cos(angle));s.assign(sin(angle));});
      const p=positionLocal.sub(pivot).toVar();
      const n=normalLocal.toVar();
      // Head turns about its pivot's vertical axis (shell vertices weighted);
      // the tail about its root's vertical axis; each wing lifts about the
      // forward axis at its root, outwards on its own side.
      const turnY=(cosine:THREE.Node<'float'>,sine:THREE.Node<'float'>)=>{const x=p.x.toVar(),nx=n.x.toVar();p.x.assign(x.mul(cosine).add(p.z.mul(sine)));p.z.assign(p.z.mul(cosine).sub(x.mul(sine)));n.x.assign(nx.mul(cosine).add(n.z.mul(sine)));n.z.assign(n.z.mul(cosine).sub(nx.mul(sine)));};
      If(bone.greaterThanEqual(3),()=>{const weight=bone.greaterThanEqual(4).select(bone.sub(4),float(1));turnY(mix(float(1),headC,weight),headS.mul(weight));});
      If(bone.equal(0).and(mark.equal(ANIMAL_APPENDAGE.tail)),()=>{turnY(tailC,tailS);});
      If(bone.equal(0).and(mark.lessThan(ANIMAL_APPENDAGE.tail-.5)),()=>{const side=pivot.x.greaterThanEqual(0).select(float(1),float(-1)),sine=wingS.mul(side),x=p.x.toVar(),nx=n.x.toVar();
        p.x.assign(x.mul(wingC).sub(p.y.mul(sine)));p.y.assign(x.mul(sine).add(p.y.mul(wingC)));n.x.assign(nx.mul(wingC).sub(n.y.mul(sine)));n.y.assign(nx.mul(sine).add(n.y.mul(wingC)));});
      const q=vec3(p.x,p.y.mul(c).sub(p.z.mul(s)),p.z.mul(c).add(p.y.mul(s))).add(pivot).toVar();
      const normal=vec3(n.x,n.y.mul(c).sub(n.z.mul(s)),n.z.mul(c).add(n.y.mul(s))).toVar();
      // A short shake rolls the standing body about its long axis.
      If(rollS.notEqual(0),()=>{const x=q.x.toVar(),y=q.y.sub(bodyCenter).toVar(),nx=normal.x.toVar();q.x.assign(x.mul(rollC).sub(y.mul(rollS)));q.y.assign(x.mul(rollS).add(y.mul(rollC)).add(bodyCenter));
        normal.x.assign(nx.mul(rollC).sub(normal.y.mul(rollS)));normal.y.assign(nx.mul(rollS).add(normal.y.mul(rollC)));});
      If(state.z.greaterThan(.5),()=>{
        // Breathing swells the lying trunk across its width (upward once rolled).
        If(bone.equal(0),()=>{q.x.mulAssign(breath.add(1));});
        const x=q.x.toVar(),y=q.y.toVar(),nx=normal.x.toVar();
        q.x.assign(bodyCenter.sub(y));q.y.assign(x.add(restFloor));
        normal.x.assign(normal.y.negate());normal.y.assign(nx);
        // Core PawnDownedWiggler: the downed body turns on the ground.
        const wx=q.x.toVar(),wnx=normal.x.toVar();q.x.assign(wx.mul(wiggleC).add(q.z.mul(wiggleS)));q.z.assign(q.z.mul(wiggleC).sub(wx.mul(wiggleS)));
        normal.x.assign(wnx.mul(wiggleC).add(normal.z.mul(wiggleS)));normal.z.assign(normal.z.mul(wiggleC).sub(wnx.mul(wiggleS)));
      });
      If(cached,()=>{q.y.addAssign(cache.cell(3).x);}).Else(()=>{q.y.addAssign(decorativeSin(phase).abs().mul(.08).mul(state.x));});
      If(state.x.lessThan(.5).and(state.y.lessThan(.5)).and(state.z.lessThan(.5)).and(bone.equal(0).or(bone.greaterThanEqual(3))),()=>{
        If(cached,()=>{q.y.addAssign(cache.cell(3).y);}).Else(()=>{q.y.addAssign(decorativeSin(time.add(state.w)).mul(.006));});
      });
      const bit=part.y,absent=biology.z;
      If(bit.greaterThan(0).and(absent.div(bit.max(1)).floor().mod(2).greaterThan(.5)),()=>{ q.assign(vec3(0)); });
      const eye=part.w;
      If(eye.greaterThanEqual(0).and(eye.notEqual(state.z.greaterThan(1.5).select(float(1),float(0)))),()=>{ q.assign(vec3(0)); });
      // Cargo uses the same confirmed carrier edge, pose and handoff as the
      // former proxy. Every owner still draws in this species' existing batch.
      const transfer=attribute('aCorpseHandoff','vec2');
      const from=attribute('aCorpseFrom','vec4'),to=attribute('aCorpseTo','vec4');
      const held=vec3(q.x,q.y.sub(.16),q.z).mul(biology.x).add(vec3(0,0,WORLD_SCALE.carriedForward)).toVar();
      If(carrier.x.greaterThan(.5),()=>{
        const height=float(WORLD_SCALE.carriedHeight).toVar();
        If(cached,()=>{height.assign(cache.cell(3).z);}).Else(()=>{
        If(carrier.y.equal(1).or(carrier.y.equal(18)).or(carrier.y.equal(19)),()=>{ height.assign(.28); });
        // Match the carrier's exempt interaction pose and cargo exactly.
        If(carrier.y.greaterThan(1.5).and(carrier.y.lessThan(3.5)),()=>{ height.assign(sin(presentationTime.mul(4).add(carrier.z)).mul(.08).add(1.32)); });
        If(carrier.y.equal(3),()=>{ height.addAssign(WORLD_SCALE.stoolHeight-.605*PAWN_MODEL_SCALE); });
        If(carrier.y.equal(6),()=>{ height.assign(1.3); });
        });
        held.y.addAssign(height);
      });
      const cy=cache.yawNode(pose.w,'cos',instanceIndex,cached),sy=cache.yawNode(pose.w,'sin',instanceIndex,cached);
      normalLocal.assign(vec3(normal.x.mul(cy).add(normal.z.mul(sy)),normal.y,normal.z.mul(cy).sub(normal.x.mul(sy))).normalize());
      const grounded=vec3(q.x.mul(cy).add(q.z.mul(sy)),q.y,q.z.mul(cy).sub(q.x.mul(sy))).mul(biology.x).add(pose.xyz);
      const result=grounded.toVar();
      If(carrier.x.greaterThan(.5),()=>{ result.assign(vec3(held.x.mul(cy).add(held.z.mul(sy)),held.y,held.z.mul(cy).sub(held.x.mul(sy))).add(pose.xyz)); });
      If(transfer.y.abs().greaterThan(.0001),()=>{
        const progress=cache.clockNode(travelTime,'travelTime',instanceIndex,cached).sub(transfer.x).div(transfer.y.abs().sub(transfer.x).max(.001)).clamp(0,1);
        const smooth=progress.mul(progress).mul(float(3).sub(progress.mul(2)));
        const dc=cos(from.w),ds=sin(from.w);
        const start=vec3(q.x.mul(dc).add(q.z.mul(ds)),q.y,q.z.mul(dc).sub(q.x.mul(ds))).mul(biology.x).add(from.xyz);
        const ec=cos(to.w),es=sin(to.w);
        const end=vec3(q.x.mul(ec).add(q.z.mul(es)),q.y,q.z.mul(ec).sub(q.x.mul(es))).mul(biology.x).add(to.xyz);
        If(transfer.y.greaterThan(0),()=>{ result.assign(mix(start,result,smooth)); }).Else(()=>{ result.assign(mix(start,end,smooth)); });
        const startNormal=vec3(normal.x.mul(dc).add(normal.z.mul(ds)),normal.y,normal.z.mul(dc).sub(normal.x.mul(ds)));
        const endNormal=transfer.y.greaterThan(0).select(vec3(normal.x.mul(cy).add(normal.z.mul(sy)),normal.y,normal.z.mul(cy).sub(normal.x.mul(sy))),vec3(normal.x.mul(ec).add(normal.z.mul(es)),normal.y,normal.z.mul(ec).sub(normal.x.mul(es))));
        normalLocal.assign(mix(startNormal,endNormal,smooth).normalize());
      });
      return result;
    })();
    const textured=material(0xffffff);configure?.(actorExplorationMaterial256(textured));
    textured.positionNode=mat.positionNode;
    textured.roughness=.88;textured.metalness=.02;
    const surfaceUv=attribute('animalSurfaceUv','vec4'),word=paint.w,profile=word.mod(ANIMAL_SURFACE_PROFILE_STRIDE),faceId=word.div(ANIMAL_SURFACE_PROFILE_STRIDE).floor();
    // Header and row reads use the drawn species' stroke buffer; the
    // construction-time checks use the first rig's actual tables.
    const strokes=binder.storage(rig=>rig.strokeBuffer,first.strokeBuffer,'vec4');
    const buildStroke=()=>{
      const headerChecks=prepared?.headerTable()??first.sharedModel.strokes;
      const table={node:strokes,assertCurrent:()=>headerChecks.assertCurrent()} as unknown as FaceStrokeData;
      const headers=faceStrokeVertexHeaders({table,faceId,enabled:graphics.strokeEncoding.mul(graphics.lineOpacity),opacity:graphics.lineOpacity},'v_animalStrokeHeader'),common={faceId,headers,faceUv:surfaceUv.xy,surfacePosition:undefined,enabled:graphics.strokeEncoding.mul(graphics.lineOpacity),opacity:graphics.lineOpacity,brushColor:graphics.brushColor.rgb,samplePigment:(coordinates:THREE.Node<'vec2'>,dx:THREE.Node<'vec2'>,dy:THREE.Node<'vec2'>)=>graphics.sampleStrokePigment(coordinates,dx,dy),sampleDry:(coordinates:THREE.Node<'vec2'>,dx:THREE.Node<'vec2'>,dy:THREE.Node<'vec2'>)=>graphics.sampleStrokeDry(coordinates,dx,dy)};
      if(!prepared)return(body:THREE.Node<'vec3'>)=>createFaceStrokeNode(body,{...common,table,width:graphics.edgeWidth,irregularity:graphics.strokeImperfection});
      const owner={source:prepared.source,irregularity:binder.uniform(rig=>rig.strokeIrregularity,first.strokeIrregularity),assertReady:()=>prepared.assertReady(),readRow:(row:THREE.Node<'int'>)=>strokes.element(row)} as unknown as AffineStrokeOwner;
      return(body:THREE.Node<'vec3'>)=>createPreparedAffineStrokeNode(body,{...common,owner});
    };
    const pastelFromSample=(sample:THREE.Node<'vec4'>)=>withBlood(baseColor.mul(sample.a.mul(1.08)).add(sample.rgb));
    const bodyOptions:SharedPaintSurfaceOptions={context:graphics,base:baseColor,pastel:pastelFromSample(texture(coat,surfaceUv.zw)),faceUv:surfaceUv.xy,profile,pigmentDomain:'game-static78',includeGeneric:true,gouacheTransform:withBlood,stroke:buildStroke()};applySharedPaintSurface(textured,bodyOptions);
    this.plain=mat;this.textured=textured;
  }
  /** Wear samples the same graphics maps and pose program for all these
   * species. The object binder still supplies each rig's own animation data. */
  acquireWear(graphics:GraphicsStyleContext):{material:THREE.MeshStandardNodeMaterial;release:()=>void} {
    if(!this.wear){
      const create=()=>graphics.createWearMaterial(this.plain.positionNode,attribute('animalPaintUv','vec2'));
      const material=create();actorExplorationMaterial256(material);material.maskNode=this.plain.maskNode;material.maskShadowNode=this.plain.maskShadowNode;
      const stopRefresh=graphics.trackSharedSurfaceRefresh(()=>{
        if(!graphics.wearEnabled)return;
        const fresh=create();
        try{material.colorNode=fresh.colorNode;material.opacityNode=fresh.opacityNode;material.normalNode=fresh.normalNode;material.positionNode=fresh.positionNode;}
        finally{fresh.dispose();}
        material.needsUpdate=true;
      });
      this.wear={material,users:0,stopRefresh};
    }
    const row=this.wear;row.users++;let released=false;
    return {material:row.material,release:()=>{if(released)return;released=true;if(--row.users===0&&this.wear===row)this.retireWear();}};
  }
  private retireWear():void {const row=this.wear;this.wear=undefined;row?.stopRefresh();row?.material.dispose();}
  dispose():void {this.retireWear();this.plain.dispose();this.textured.dispose();this.slaughter.dispose();this.fire.dispose();}
}
/** One program per distinct bone set and stroke representation; every
 * species rig of a layer acquires its program here. */
class WildlifeBodyPrograms {
  private readonly programs=new Map<string,WildlifeBodyProgram>();
  constructor(private readonly travelTime:WildlifeLayer['travelTime'],private readonly detail:AnimationDetail,private readonly configure:((m:THREE.MeshStandardNodeMaterial)=>void)|undefined,private readonly style:AnimalSlaughterMarkerStyle){}
  acquire(rig:SpeciesRig,graphics:GraphicsStyleContext,bones:readonly number[],prepared:AffineStrokeOwner|undefined,fireShape:{readonly carried:boolean;readonly scaled:boolean}):WildlifeBodyProgram {
    const key=JSON.stringify([bones,prepared?['prepared',prepared.source.interiorCircle===true]:['source'],fireShape.carried,fireShape.scaled]);
    let program=this.programs.get(key);
    if(!program){program=new WildlifeBodyProgram(rig,this.travelTime,this.detail,this.configure,graphics,bones,prepared,this.style,fireShape);this.programs.set(key,program);}
    program.register(rig);return program;
  }
  get size():number {return this.programs.size;}
  dispose():void {const errors:unknown[]=[];for(const program of this.programs.values())try{program.dispose();}catch(e){errors.push(e);}this.programs.clear();if(errors.length)throw new AggregateError(errors,'Wild animal body programs disposal failed');}
}
/** Resident capacity and node graph. CPU supplies edges/phases at snapshots
 * and segment boundaries; continuous translation and the rig run on the GPU. */
class SpeciesRig {
  readonly mesh:THREE.Mesh;
  readonly flames:THREE.Mesh;
  readonly selection:THREE.Mesh;
  readonly slaughter:THREE.Mesh;
  readonly plainMaterial:THREE.MeshStandardNodeMaterial;
  readonly texturedMaterial:THREE.MeshStandardNodeMaterial;
  origamiWear?:THREE.Mesh;
  private origamiGraphics?:GraphicsStyleContext;
  private texturesEnabled=true;
  readonly sharedModel:AnimalModel;
  private bodyAtlas:ActorAtlasOwner|undefined;
  private readonly atlasRows=new Map<number,number>();private atlasPublishedCount=0;
  private selectSurfaceMaterial():void{if(this.mesh)this.mesh.material=this.texturesEnabled?(this.bodyAtlas?.selectedMaterial(this.texturedMaterial)??this.texturedMaterial):this.plainMaterial;}
  actorAtlasStatus(){return this.bodyAtlas?.status();}
  private observeAtlasRow(id:number,slot:number,geometry:THREE.BufferGeometry):boolean{
    const biology=geometry.getAttribute('aBiology'),state=geometry.getAttribute('aAnimal'),growth=biology.getX(slot),key=(biology.getY(slot)===0?1:0)|(biology.getZ(slot)===0?2:0)|(state.getZ(slot)<.5?4:0)|(growth>0&&growth<=1?8:0)|(actorPoseIsRigid('animal',geometry,slot)?16:0);
    if(this.atlasRows.get(id)===key)return false;this.atlasRows.set(id,key);return true;
  }
  private bodyBakeOptions:((surfacePosition:THREE.Node<'vec3'>)=>SharedPaintSurfaceOptions&{surfacePosition:THREE.Node<'vec3'>})|undefined;
  private pastelFromSample:((sample:THREE.Node<'vec4'>)=>THREE.Node<'vec3'>)|undefined;
  private pastelSourceTexture:THREE.DataTexture|undefined;
  /** A capacity replacement might never be drawn before closure. Retain the
   * old, potentially initialized body so final storage retirement can use its
   * real geometry listener; a never-rendered replacement cannot provide it. */
  private readonly retiredSurfaceGeometries:THREE.BufferGeometry[]=[];
  private wearCleanup:(()=>void)|undefined;
  private releaseFeatureRefresh:(()=>void)|undefined;
  private readonly origamiPartUnions:ActorPartUnionIndex[]=[];
  readonly animationCache:ActorAnimationCache;
  private readonly sampledBones:readonly number[];
  private readonly carrierSlots=new Map<number,number>();
  private readonly actorSlots=new Map<number,number>();
  private readonly animationRoot={x:0,y:0,z:0,yaw:0};
  private readonly linkedRoot={x:0,y:0,z:0,yaw:0};
  private selected:ReadonlySet<number>=new Set();
  readonly blend=uniform(1).setGroup(renderGroup);private time=uniform(0).setGroup(renderGroup);
  private readonly keys=new WildlifeFrameState();private readonly bodyScale=new WildlifeBodyScale();private source:World|undefined;
  private readonly phaseIndices297=new Map<number,number>();
  private readonly rootTweener297=new PawnTweener297();
  private springCapacity297=0;
  private rawFrom297=new THREE.BufferAttribute(new Float32Array(0),4);
  private rawTo297=new THREE.BufferAttribute(new Float32Array(0),4);
  private rawTravel297=new THREE.BufferAttribute(new Float32Array(0),4);
  private springValid297=new Uint8Array(0);
  private springReset297=new Uint8Array(0);
  private springActive297=new Uint8Array(0);
  private readonly springSlots297=new Set<number>();
  private springGait297=new Float32Array(0);
  private springSeed297=new Float32Array(0);
  /** Keyed moving/eating/posture behind the arrival tail, the tail flag and
   * its plan (start phase, residual, target phase, confirmed root x/z). */
  private springState297=new Float32Array(0);
  private springTail297=new Uint8Array(0);
  private springTailPlan297=new Float32Array(0);
  private readonly springTarget297={x:0,y:0,z:0,yaw:0};
  private readonly jolt={x:0,z:0};
  /** Shared by every species rig; owned and fed by the WildlifeLayer. */
  meleeRecoil?:MeleeRecoilTracker;
  private frameCore297=0;
  private readonly playback435=new ActorPlayback435<VisualAnimal>(animal=>animal.carrierId!==undefined||!!animal.corpsePile&&animal.corpsePile.owner.type!=='ground');
  playbackMetrics435(){return this.playback435.snapshot();}
  clearPlayback435():void{this.playback435.clear();}
  private headings=new Map<number,TurnHeading>();
  private readonly gait=new GaitPhaseTracker();
  readonly gaitRate:number;
  /** Idle gestures of this species (actor-idle-gestures.ts), read by the shared body program. */
  readonly idle:AnimalIdleProfile;
  /** Per-species values and resources read by the shared body program. */
  readonly bodyCenter:number;readonly restFloor:number;readonly bloodScale:number;readonly coatTexture:THREE.DataTexture;readonly slaughterHeight:number;
  readonly designationHead=new THREE.Vector3();readonly designationPivot=new THREE.Vector3();
  private huntTargets:ReadonlySet<number>=new Set();private quotaTargets:ReadonlySet<number>=new Set();
  private readonly strokeOwner:AffineStrokeOwner|undefined;
  private readonly bodyProgram:WildlifeBodyProgram;
  get presentationTime():number {return this.time.value;}
  get strokeBuffer():THREE.StorageBufferAttribute {return this.strokeOwner?.buffer??this.sharedModel.strokes.buffer;}
  get strokeIrregularity():number {return this.strokeOwner?.irregularity.value??0;}
  /** What each animal of this species can draw, for the view test of the body and of its wear overlay. */
  private readonly viewBounds:InstanceViewReader;
  private readonly restingHeight:number;
  private readonly restingRadius:number;
  private animals:VisualAnimal[]=[];
  private revision=0;
  private hasFireActors=false;
  companionVisibilityChanged?:(mesh:THREE.Object3D)=>void;
  private surfaces:ReadonlyMap<number,number>=new Map();
  constructor(readonly travelTime:WildlifeLayer['travelTime'],readonly species:string,surfaceTexture:THREE.DataTexture,style:AnimalSlaughterMarkerStyle,private readonly animationDetail:AnimationDetail,configure:((m:THREE.MeshStandardNodeMaterial)=>void)|undefined,models:AnimalModels,programs:WildlifeBodyPrograms) {
    this.animationCache=new ActorAnimationCache(animationDetail);
    this.gaitRate=animalGaitRadiansPerUnit(species);
    this.idle=animalIdleProfile(species,isAnimalSpecies256(species)?animalCore256(species).race.body:undefined,isAnimalSpecies256(species)?String(animalCore256(species).race.foodType):undefined);
    const graphics=currentGraphicsStyle();if(!graphics)throw Error('Animal surfaces require their actual scene texture context');this.origamiGraphics=graphics;
    // The species rig already grows with its own roster. Reserving the entire
    // map's wildlife capacity for legacy species enlarges every pose upload.
    const model=models.get(species);this.sharedModel=model;const geometry=model.instantiate(16);
    geometry.userData.animationCache=this.animationCache;
    const part=geometry.getAttribute('animalPart');this.sampledBones=[...new Set(Array.from({length:part.count},(_,i)=>part.getX(i)))].sort((a,b)=>a-b);
    geometry.computeBoundingBox();
    const bounds=geometry.boundingBox!;
    // A live sleeper or downed animal rolls onto its side around the trunk.
    // The full bind-space width sets its floor and height; no axis is crushed.
    const restFloor=.025-bounds.min.x,bodyCenter=geometry.userData.origamiBodyCenter??animalParts(species)[0]!.center[1];
    this.restingHeight=bounds.max.x+restFloor;
    this.restingRadius=Math.max(Math.abs(bodyCenter-bounds.min.y),Math.abs(bodyCenter-bounds.max.y),Math.abs(bounds.min.z),Math.abs(bounds.max.z))+.1;
    this.slaughterHeight=bounds.max.y;this.bodyCenter=bodyCenter;this.restFloor=restFloor;this.bloodScale=species==='hare'||species==='snow-hare'?2:1;this.coatTexture=surfaceTexture;
    const headBounds=new THREE.Box3(),headPoint=new THREE.Vector3(),position=geometry.getAttribute('position'),pivot=geometry.getAttribute('bindPivot');let headFound=false;
    for(let i=0;i<part.count;i++)if(part.getX(i)===3){headBounds.expandByPoint(headPoint.fromBufferAttribute(position,i));if(!headFound)this.designationPivot.fromBufferAttribute(pivot,i);headFound=true;}
    if(headFound){headBounds.getCenter(this.designationHead);this.designationHead.y=headBounds.max.y;}else this.designationHead.set(0,bounds.max.y,0);
    this.strokeOwner=graphics.preparedStrokes.acquire(model.strokes);
    const program=programs.acquire(this,graphics,this.sampledBones,this.strokeOwner,attachedFireShape(geometry));this.bodyProgram=program;
    this.plainMaterial=program.plain;this.texturedMaterial=program.textured;
    // Atlas preparation renders its own bake programs. They keep this rig's
    // own static resources, never the object-bound ones of the shared program.
    const paint=attribute('animalPaint','vec4'),baseColor=paint.rgb;
    const bloodBind=varying(vec4(attribute('position','vec3'),attribute('animalPart','vec4').z),'v_animalBloodBind');
    const withBlood=(base:THREE.Node<'vec3'>)=>bodyBloodPigment(base,bloodBind.w,this.bloodScale,attribute('animalPart','vec4').w.lessThan(0).select(float(1),float(0)),attribute('aBiology','vec3').y,bloodBind);
    const surfaceUv=attribute('animalSurfaceUv','vec4'),word=paint.w,profile=word.mod(ANIMAL_SURFACE_PROFILE_STRIDE),faceId=word.div(ANIMAL_SURFACE_PROFILE_STRIDE).floor();
    const canonicalStroke=(surfacePosition:THREE.Node<'vec3'>)=>{
      const table=model.strokes,headers=faceStrokeVertexHeaders({table,faceId,enabled:graphics.strokeEncoding.mul(graphics.lineOpacity),opacity:graphics.lineOpacity},'v_animalStrokeHeader'),common={faceId,headers,faceUv:surfaceUv.xy,surfacePosition,enabled:graphics.strokeEncoding.mul(graphics.lineOpacity),opacity:graphics.lineOpacity,brushColor:graphics.brushColor.rgb,samplePigment:(coordinates:THREE.Node<'vec2'>,dx:THREE.Node<'vec2'>,dy:THREE.Node<'vec2'>)=>graphics.sampleStrokePigment(coordinates,dx,dy),sampleDry:(coordinates:THREE.Node<'vec2'>,dx:THREE.Node<'vec2'>,dy:THREE.Node<'vec2'>)=>graphics.sampleStrokeDry(coordinates,dx,dy)};
      return(body:THREE.Node<'vec3'>)=>createFaceStrokeNode(body,{...common,table:model.strokes,width:graphics.edgeWidth,irregularity:graphics.strokeImperfection});
    };
    const pastelFromSample=(sample:THREE.Node<'vec4'>)=>withBlood(baseColor.mul(sample.a.mul(1.08)).add(sample.rgb));
    this.pastelSourceTexture=surfaceTexture;this.pastelFromSample=pastelFromSample;
    this.bodyBakeOptions=surfacePosition=>({context:graphics,base:baseColor,pastel:pastelFromSample(texture(surfaceTexture,surfaceUv.zw)),faceUv:surfaceUv.xy,profile,pigmentDomain:'game-static78',includeGeneric:true,gouacheTransform:withBlood,surfacePosition,stroke:canonicalStroke(surfacePosition)});
    this.mesh=new THREE.Mesh(geometry,this.texturedMaterial);program.binder.attach(this.mesh,this);this.bodyAtlas=new ActorAtlasOwner({key:'animal-full-body:'+this.species+':'+this.mesh.uuid,kind:'animal',context:graphics,readPort:()=>this.bodySurfaceBakeSource(),ownerCount:()=>(this.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount,changed:()=>this.selectSurfaceMaterial(),configure:material=>{configure?.(actorExplorationMaterial256(material));}});this.selectSurfaceMaterial();this.mesh.name=`Wild ${this.species} — GPU rig`;this.viewBounds=actorEdgeBounds(()=>this.mesh.geometry as THREE.InstancedBufferGeometry,bindRadius(position));cullByInstanceBounds(this.mesh,this.viewBounds);this.mesh.castShadow=true; markShadowFamily(this.mesh, 'animals');this.mesh.receiveShadow=true;this.flames=attachedFireMesh(this.mesh.geometry,this,.6,this.animationDetail,program.fire);program.binder.attach(this.flames,this);
    this.selection=pawnSelectionMesh(this.mesh.geometry as THREE.InstancedBufferGeometry,this);this.selection.visible=false;
    (this.selection.geometry as THREE.InstancedBufferGeometry).instanceCount=0;
    this.slaughter=animalSlaughterMarker(this.mesh.geometry as THREE.InstancedBufferGeometry,this,style,this.slaughterHeight,this.bodyProgram.slaughter);this.bodyProgram.binder.attach(this.slaughter,this);
    this.mesh.visible=false;this.flames.visible=false;this.installOrigamiPartUnions();this.refreshWearEffect();this.releaseFeatureRefresh=graphics.trackSharedSurfaceRefresh(()=>this.refreshWearEffect());
  }
  private refreshWearEffect():void{
    const graphics=this.origamiGraphics!;
    if(!graphics.wearEnabled){
      if(this.origamiWear){
        const effect=this.origamiWear,release=this.wearCleanup,errors:unknown[]=[];this.origamiWear=undefined;this.wearCleanup=undefined;
        for(const close of [()=>this.clearOrigamiPartUnions(),()=>release?.(),()=>effect.removeFromParent(),()=>effect.geometry.dispose()])try{close();}catch(e){errors.push(e);}
        // The canonical compiler drops its optional cached wear arrays when
        // asked for the bare model. Existing immutable body arrays stay live.
        let bare:THREE.InstancedBufferGeometry|undefined;
        try{bare=commonAnimalPresentationGeometry(1,this.species,false);}catch(e){errors.push(e);}
        if(bare)for(const resource of [bare,...['origamiLines','origamiWear'].map(key=>bare!.userData[key]).filter((g):g is THREE.BufferGeometry=>g instanceof THREE.BufferGeometry)])try{resource.dispose();}catch(e){errors.push(e);}
        this.installOrigamiPartUnions();this.refreshOrigamiPartUnion();if(errors.length)throw new AggregateError(errors,'Animal physical-wear retirement failed');
      }
      return;
    }
    if(this.origamiWear){graphics.refreshEdgeObject(this.origamiWear,'wear');return;}
    const capacity=this.mesh.geometry.getAttribute('aFrom').count,temporary=commonAnimalPresentationGeometry(capacity,this.species,true);if(!temporary)throw Error('Actual animal wear model is absent');
    let geometry:THREE.InstancedBufferGeometry|undefined,releaseProgram:(()=>void)|undefined,releaseGeometry:(()=>void)|undefined,releaseObject:(()=>void)|undefined,effect:THREE.Mesh|undefined,attached=false;
    try{
      const wear=temporary.userData.origamiWear;if(!(wear instanceof THREE.InstancedBufferGeometry))throw Error('Actual animal physical-wear geometry missing');geometry=wear;
      for(const[name,a]of Object.entries(this.mesh.geometry.attributes))if(a instanceof THREE.InstancedBufferAttribute||a instanceof THREE.InterleavedBufferAttribute&&a.data instanceof THREE.InstancedInterleavedBuffer)geometry.setAttribute(name,a);geometry.instanceCount=(this.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount;geometry.userData.animationCache=this.animationCache;
      const wearProgram=this.bodyProgram.acquireWear(graphics);releaseProgram=wearProgram.release;
      effect=new THREE.Mesh(geometry,wearProgram.material);this.bodyProgram.binder.attach(effect,this);effect.name=`Wild ${this.species} — optional physical paint wear`;cullByInstanceBounds(effect,this.viewBounds);effect.castShadow=false;effect.receiveShadow=true;effect.userData.origamiTexturesEnabled=this.texturesEnabled;
      releaseGeometry=graphics.trackWearGeometry(geometry);releaseObject=graphics.trackEdgeObject(effect,'wear');this.origamiWear=effect;this.mesh.add(effect);
      // This optional real producer adds a nested child after the fixed
      // world-coordinate rig was admitted. Settle that child without reopening
      // every other species' invisible matrix branch.
      if(this.mesh.parent instanceof WorldCoordinateGroup)effect.updateWorldMatrix(true,false);
      this.installOrigamiPartUnions();this.refreshOrigamiPartUnion();
      const freeGeometry=releaseGeometry,freeObject=releaseObject,freeProgram=releaseProgram;
      this.wearCleanup=()=>{try{freeObject();}finally{try{freeGeometry();}finally{freeProgram();}}};attached=true;
    }finally{
      const errors:unknown[]=[];
      const cleanup=[()=>temporary.dispose(),()=>{const lines=temporary.userData.origamiLines;if(lines instanceof THREE.BufferGeometry)lines.dispose();}];
      if(!attached){this.origamiWear=undefined;cleanup.push(()=>releaseObject?.(),()=>releaseGeometry?.(),()=>effect?.removeFromParent(),()=>geometry?.dispose(),()=>releaseProgram?.(),()=>this.installOrigamiPartUnions(),()=>this.refreshOrigamiPartUnion());}
      for(const close of cleanup)try{close();}catch(e){errors.push(e);}if(errors.length)throw new AggregateError(errors,'Animal physical-wear preparation cleanup failed');
    }
  }
  bodySurfaceBakeSource(){if(!this.bodyBakeOptions||!this.pastelFromSample||!this.pastelSourceTexture)return undefined;return{species:this.species,model:this.sharedModel,createGeometry:()=>this.sharedModel.instantiate(1),geometry:this.mesh.geometry as THREE.InstancedBufferGeometry,sourceMaterial:this.texturedMaterial,buildOptions:this.bodyBakeOptions,morphPosition:()=>positionLocal,pastelTexture:this.pastelSourceTexture,pastelUv:attribute('animalSurfaceUv','vec4').zw,pastelFromSample:this.pastelFromSample};}
  get usesSharedSurface():boolean{return !!this.sharedModel;}
  sharedSurfaceStatus(){const model=this.sharedModel;return model?{species:this.species,modelKey:model.key,triangles:model.triangleCount,faces:model.strokes.faceCount,strokeEdges:model.strokes.edgeCount,tableBytes:model.strokes.cpuBytes,geometry:this.mesh.geometry.uuid,material:this.texturedMaterial.uuid,pipeline:'shared-paint',sourceRibbons:false}:undefined;}
  setTexturesEnabled(enabled:boolean,effects=enabled):void {
    this.texturesEnabled=enabled;this.selectSurfaceMaterial();setFireTexturesEnabled(this.flames,effects);
    if(this.origamiWear){this.origamiWear.userData.origamiTexturesEnabled=enabled;this.origamiGraphics!.refreshEdgeObject(this.origamiWear,'wear');}
  }
  graphicsComparisonState(active:boolean):AnimalGraphicsComparisonState|undefined {
    if(!active)return undefined;const material=Array.isArray(this.mesh.material)?this.mesh.material.map(m=>m.uuid).join(','):this.mesh.material.uuid;
    return[this.species,this.mesh.geometry.uuid,material,(active?1:0)|(this.texturesEnabled?2:0)|4];
  }
  /** Static reference streams survive capacity growth; only the common actor
   * buffers are relinked to the newly grown resident allocation. */
  private syncOrigamiInstances():void {
    this.mesh.geometry.userData.animationCache=this.animationCache;
    for(const companion of [this.origamiWear])if(companion){
      companion.geometry.userData.animationCache=this.animationCache;
      for(const [name,attr] of Object.entries(this.mesh.geometry.attributes)){
        if(attr instanceof THREE.InstancedBufferAttribute||attr instanceof THREE.InterleavedBufferAttribute&&attr.data instanceof THREE.InstancedInterleavedBuffer)companion.geometry.setAttribute(name,attr);
      }
    }
    this.refreshOrigamiPartUnion();
  }
  private clearOrigamiPartUnions():void {const unions=this.origamiPartUnions.splice(0),errors:unknown[]=[];for(const union of unions)try{union.dispose();}catch(e){errors.push(e);}if(errors.length)throw new AggregateError(errors,'Animal part-union retirement failed');}
  private installOrigamiPartUnions():void {
    this.clearOrigamiPartUnions();if(!this.mesh.geometry.userData.origamiReference)return;
    for(const geometry of [this.mesh.geometry,this.origamiWear?.geometry])if(geometry)this.origamiPartUnions.push(new ActorPartUnionIndex(geometry as THREE.InstancedBufferGeometry,'animal'));
  }
  private refreshOrigamiPartUnion():void {
    if(!this.origamiPartUnions.length)return;const body=this.mesh.geometry as THREE.InstancedBufferGeometry,state=readAnimalPartUnion(body,body.instanceCount);for(const union of this.origamiPartUnions)union.reconcile(state);
  }
  private setOrigamiCount(count:number):void {
    if(this.origamiWear)(this.origamiWear.geometry as THREE.InstancedBufferGeometry).instanceCount=count;
  }
  disposeOrigamiCompanions():void {
    this.clearOrigamiPartUnions();
    this.releaseFeatureRefresh?.();this.releaseFeatureRefresh=undefined;this.wearCleanup?.();this.wearCleanup=undefined;
    if(this.origamiWear){this.origamiWear.geometry.dispose();this.origamiWear.removeFromParent();this.origamiWear=undefined;}
  }
  retireSurfaceGeometryStorage():void {
    this.bodyAtlas?.attachGpuRetirement([this.mesh.geometry,...this.retiredSurfaceGeometries]);this.bodyAtlas?.dispose();this.bodyAtlas=undefined;this.atlasRows.clear();this.atlasPublishedCount=0;
    this.origamiGraphics?.preparedStrokes.release(this.sharedModel.strokes,[this.mesh.geometry,...this.retiredSurfaceGeometries]);attachFaceStrokeGpuRetirement(this.sharedModel.strokes,[this.mesh.geometry,...this.retiredSurfaceGeometries]);this.bodyBakeOptions=undefined;this.pastelFromSample=undefined;this.pastelSourceTexture=undefined;
    for(const geometry of this.retiredSurfaceGeometries)geometry.dispose();
    this.retiredSurfaceGeometries.length=0;
  }
  setSelected(ids:ReadonlySet<number>):void {
    this.selected=ids;const geometry=this.selection.geometry as THREE.InstancedBufferGeometry,flags=geometry.getAttribute('aSelected') as THREE.InstancedBufferAttribute;
    geometry.instanceCount=this.animals.length;
    if(!ids.size&&!this.selection.visible)return;
    let any=false,changed=false;this.animals.forEach((a,i)=>{const enabled=ids.has(a.id),value=enabled?1:0;if(flags.getX(i)!==value){flags.setX(i,value);changed=true;}any||=enabled;});
    if(changed)flags.needsUpdate=true;this.setCompanionVisibility(this.selection,any);
  }
  private setCompanionVisibility(mesh:THREE.Object3D,visible:boolean):void {
    if(mesh.visible===visible)return;
    mesh.visible=visible;this.companionVisibilityChanged?.(mesh);
  }
  /** Read the same resident edges as the GPU, only on pointer gestures. */
  forEachPose(visit:(id:number,species:string,x:number,y:number,z:number,height:number,radius:number)=>void):void {
    const g=this.mesh.geometry,from=g.getAttribute('aFrom'),to=g.getAttribute('aTo'),times=g.getAttribute('aTravel'),state=g.getAttribute('aAnimal'),scale=g.getAttribute('aScale'),box=g.boundingBox!;
    const radius=Math.max(box.max.x-box.min.x,box.max.z-box.min.z)/2+.1;
    this.animals.forEach((a,i)=>{
      if(a.corpsePile)return;
      const start=times.getX(i),end=times.getY(i),alpha=end>start?THREE.MathUtils.clamp((this.travelTime.value-start)/(end-start),0,1):1;
      const growth=scale.getX(i),posture=state.getZ(i);
      const height=(posture>=1?this.restingHeight:box.max.y)*growth;
      const cached=this.animationCache.presentedRoot(i,from,to,times,this.travelTime.value,this.blend.value);
      visit(a.id,a.species,cached?.x??THREE.MathUtils.lerp(from.getX(i),to.getX(i),alpha),cached?.y??travelHeight(from.getY(i),to.getY(i),THREE.MathUtils.lerp(times.getZ(i),times.getW(i),alpha)),cached?.z??THREE.MathUtils.lerp(from.getZ(i),to.getZ(i),alpha),height,(posture>=1?this.restingRadius:radius)*growth);
    });
  }
  prepare():()=>void {
    const g=this.mesh.geometry as THREE.InstancedBufferGeometry,fire=this.flames.geometry as THREE.InstancedBufferGeometry;
    const marker=this.slaughter.geometry as THREE.InstancedBufferGeometry;
    const n=g.instanceCount,f=fire.instanceCount,s=marker.instanceCount,visible=this.slaughter.visible,bodyVisible=this.mesh.visible,fireVisible=this.flames.visible,revision=this.revision;
    const restoreUnions=this.origamiPartUnions.map(union=>union.prepareForCompile());
    g.instanceCount=Math.max(1,n);fire.instanceCount=Math.max(1,f);
    this.setOrigamiCount(g.instanceCount);
    marker.instanceCount=Math.max(1,s);this.setCompanionVisibility(this.slaughter,true);this.mesh.visible=true;this.setCompanionVisibility(this.flames,true);
    return ()=>{for(const restore of restoreUnions)restore();if(this.revision!==revision)return;g.instanceCount=n;this.setOrigamiCount(n);fire.instanceCount=f;marker.instanceCount=s;this.setCompanionVisibility(this.slaughter,visible);this.mesh.visible=bodyVisible;this.setCompanionVisibility(this.flames,fireVisible);};
  }
  deactivate():void {
    this.revision++;this.source=undefined;this.animals=[];this.hasFireActors=false;this.playback435.clear();if(this.atlasPublishedCount){this.atlasPublishedCount=0;this.atlasRows.clear();this.bodyAtlas?.invalidate();}
    this.keys.clear();this.headings.clear();this.gait.clear();this.carrierSlots.clear();this.actorSlots.clear();this.animationCache.reset();this.resetSpring297();
    for(const mesh of [this.mesh,this.flames,this.selection,this.slaughter]){(mesh.geometry as THREE.InstancedBufferGeometry).instanceCount=0;mesh.visible=false;}
    this.setOrigamiCount(0);
    this.refreshOrigamiPartUnion();
    const fire=this.mesh.geometry.getAttribute('aFire') as THREE.InstancedBufferAttribute;
    if(fire.getX(0)!==0){fire.setX(0,0);fire.needsUpdate=true;}
  }
  adoptPhase297(world:World,animals:readonly NonNullable<World['wildlife']>['animals'][number][]):void {
    const indices:number[]=[];
    for(const animal of animals){const i=this.phaseIndices297.get(animal.id);if(i===undefined)continue;this.animals[i]=animal;this.keys.invalidate(animal.id);indices.push(i);}
    this.source=world;this.playback435.adoptPhase297(world,this.animals,indices);this.refreshDesignationFlags(world,indices);
  }
  private refreshDesignationFlags(world:World,indices?:readonly number[]):void {
    const markers=this.slaughter.geometry as THREE.InstancedBufferGeometry,flags=markers.getAttribute('aSlaughter') as THREE.InstancedBufferAttribute;let dirty=false;
    const update=(index:number)=>{const a=this.animals[index]!;
      const live=a.state!=='dead'&&!a.corpsePile;
      const value=live&&(a.domestic?.slaughter===true||this.quotaTargets.has(a.id))?1:live&&!a.domestic&&this.huntTargets.has(a.id)&&knownPosition256(world,a)?2:live&&!a.domestic&&a.taming?.designated===true&&knownPosition256(world,a)?3:live&&a.domestic?.release364!==undefined?4:0;
      if(flags.getX(index)!==value){flags.setX(index,value);dirty=true;}
    };
    if(indices)for(const index of indices)update(index);else for(let i=0;i<this.animals.length;i++)update(i);
    if(indices&&!dirty)return;
    if(dirty)flags.needsUpdate=true;markers.instanceCount=this.animals.length;
    let any=false;for(let i=0;i<this.animals.length&&!any;i++)any=flags.getX(i)>0;this.setCompanionVisibility(this.slaughter,any);
  }
  private ensureSpring297(count:number):void {
    if(count<=this.springCapacity297)return;const capacity=2**Math.ceil(Math.log2(Math.max(1,count)));
    const copy=(old:THREE.BufferAttribute)=>{const values=new Float32Array(capacity*4);values.set(old.array);return new THREE.BufferAttribute(values,4);};
    this.rawFrom297=copy(this.rawFrom297);this.rawTo297=copy(this.rawTo297);this.rawTravel297=copy(this.rawTravel297);
    const valid=new Uint8Array(capacity),reset=new Uint8Array(capacity),active=new Uint8Array(capacity),gait=new Float32Array(capacity),seed=new Float32Array(capacity);
    valid.set(this.springValid297);reset.set(this.springReset297);active.set(this.springActive297);gait.set(this.springGait297);seed.set(this.springSeed297);
    this.springValid297=valid;this.springReset297=reset;this.springActive297=active;this.springGait297=gait;this.springSeed297=seed;this.springCapacity297=capacity;this.rootTweener297.ensure(count);
    const keyed=new Float32Array(capacity*3),tail=new Uint8Array(capacity),plan=new Float32Array(capacity*5);keyed.set(this.springState297);tail.set(this.springTail297);plan.set(this.springTailPlan297);
    this.springState297=keyed;this.springTail297=tail;this.springTailPlan297=plan;
  }
  private resetSpring297():void {this.rootTweener297.reset();this.springValid297.fill(0);this.springReset297.fill(1);this.springActive297.fill(0);this.springGait297.fill(0);this.springTail297.fill(0);this.springSlots297.clear();}
  private captureSpring297(slot:number,from:THREE.BufferAttribute|THREE.InterleavedBufferAttribute,to:THREE.BufferAttribute|THREE.InterleavedBufferAttribute,travel:THREE.BufferAttribute|THREE.InterleavedBufferAttribute,state:THREE.BufferAttribute|THREE.InterleavedBufferAttribute):void {
    this.rawFrom297.setXYZW(slot,from.getX(slot),from.getY(slot),from.getZ(slot),from.getW(slot));
    this.rawTo297.setXYZW(slot,to.getX(slot),to.getY(slot),to.getZ(slot),to.getW(slot));
    this.rawTravel297.setXYZW(slot,travel.getX(slot),travel.getY(slot),travel.getZ(slot),travel.getW(slot));
    this.springSeed297[slot]=state.getW(slot);this.springValid297[slot]=1;this.springActive297[slot]=1;this.springSlots297.add(slot);
    this.springState297[3*slot]=state.getX(slot);this.springState297[3*slot+1]=state.getY(slot);this.springState297[3*slot+2]=state.getZ(slot);
  }
  /** A confirmed hit pushed this settled animal: its drawn root moves again. */
  wakeSpring297(id:number):void {const slot=this.phaseIndices297.get(id);if(slot!==undefined&&slot<this.springCapacity297&&this.springValid297[slot]){this.springActive297[slot]=1;this.springSlots297.add(slot);}}
  /** The same confirmed-root recurrence as humans. Original edge primitives
   * remain resident; only the displayed streams change. Idle settled roots
   * skip this path, and carrier/corpse streams never enter it. */
  private springPose297(slot:number,animal:VisualAnimal,dt:number,speed:number,from:THREE.BufferAttribute|THREE.InterleavedBufferAttribute,to:THREE.BufferAttribute|THREE.InterleavedBufferAttribute,travel:THREE.BufferAttribute|THREE.InterleavedBufferAttribute,state:THREE.BufferAttribute|THREE.InterleavedBufferAttribute):boolean {
    if(!this.springValid297[slot]||!this.springActive297[slot])return false;
    const target=sampleActorRoot(this.rawFrom297,this.rawTo297,this.rawTravel297,slot,this.travelTime.value,this.blend.value,this.springTarget297);
    const pose=this.rootTweener297.advance(slot,animal.id,target.x,target.y,target.z,dt,speed,this.springReset297[slot]===1);this.springReset297[slot]=0;
    const keyed=3*slot,keyedMoving=this.springState297[keyed]!,keyedEating=this.springState297[keyed+1]!,keyedPosture=this.springState297[keyed+2]!;
    const stepping=keyedMoving>.5;
    // Arrival tail: standing, eating or lying down begins when the drawn body
    // has arrived; an attack keeps its own clock and never walks on.
    const residual=stepping||this.rootTweener297.fresh||keyedEating>1.5||keyedPosture>1.5?0:Math.hypot(target.x-pose.x,target.z-pose.z);
    const tail=residual>ARRIVAL_TAIL_END,plan=5*slot;
    if(tail&&(!this.springTail297[slot]||Math.hypot(this.springTailPlan297[plan+3]!-target.x,this.springTailPlan297[plan+4]!-target.z)>ARRIVAL_TAIL_REPLAN)){
      const phase0=this.springGait297[slot]!,residual0=Math.max(residual,Math.hypot(target.x-pose.x+this.rootTweener297.deltaX,target.z-pose.z+this.rootTweener297.deltaZ));
      this.springTailPlan297[plan]=phase0;this.springTailPlan297[plan+1]=residual0;this.springTailPlan297[plan+2]=arrivalTailTarget(phase0,residual0,this.gaitRate);
      this.springTailPlan297[plan+3]=target.x;this.springTailPlan297[plan+4]=target.z;
    }
    let phase=this.rootTweener297.fresh?0:this.springGait297[slot]!;
    if(tail)phase=arrivalTailPhase(this.springTailPlan297[plan]!,this.springTailPlan297[plan+1]!,this.springTailPlan297[plan+2]!,residual);
    else if(stepping&&speed>0){phase+=Math.hypot(this.rootTweener297.deltaX,this.rootTweener297.deltaZ)*this.gaitRate;if(phase>=Math.PI*2)phase%=Math.PI*2;}
    this.springGait297[slot]=phase;if(this.springGait297[slot]!>=Math.PI*2)this.springGait297[slot]=0;
    const shownPhase=stepping||tail?this.springGait297[slot]!:this.springSeed297[slot]!,yaw=Math.fround(target.yaw);
    // Melee jolt on top of the tweened root, as for humans.
    const jolt=this.jolt;jolt.x=0;jolt.z=0;
    const struck=addMeleeLunge(animal.strike,this.frameCore297,target.yaw,jolt),pushed=!!this.meleeRecoil?.add(animal.id,this.frameCore297,jolt);
    if(struck||pushed)capJolt(jolt);
    const x=Math.fround(pose.x+jolt.x),z=Math.fround(pose.z+jolt.z);
    let changed=from.getX(slot)!==x||from.getY(slot)!==pose.y||from.getZ(slot)!==z||to.getX(slot)!==x||to.getY(slot)!==pose.y||to.getZ(slot)!==z||from.getW(slot)!==yaw||to.getW(slot)!==yaw||travel.getX(slot)!==0||travel.getY(slot)!==0||travel.getZ(slot)!==0||travel.getW(slot)!==2||state.getW(slot)!==shownPhase;
    from.setXYZW(slot,x,pose.y,z,yaw);to.setXYZW(slot,x,pose.y,z,yaw);travel.setXYZW(slot,0,0,0,2);state.setW(slot,shownPhase);
    if(tail){
      if(state.getX(slot)!==1||state.getY(slot)!==0||state.getZ(slot)!==0){state.setX(slot,1);state.setY(slot,0);state.setZ(slot,0);changed=true;}
      this.springTail297[slot]=1;
    }else if(this.springTail297[slot]){
      state.setX(slot,keyedMoving);state.setY(slot,keyedEating);state.setZ(slot,keyedPosture);this.springTail297[slot]=0;changed=true;
    }
    const timed=this.rawTravel297.getY(slot)>this.rawTravel297.getX(slot)&&this.travelTime.value<this.rawTravel297.getY(slot);
    // No epsilon snap: retain the recurrence's actual Float32 terminal pose.
    if(!stepping&&!tail&&!struck&&!pushed&&speed>0&&dt>0&&!timed&&!changed){this.springActive297[slot]=0;this.springSlots297.delete(slot);}
    return changed;
  }
  updateClock(tick:number,pawns?:PawnLayer):void {
    this.time.value=pawns?.time.value??localTimeSeconds(tick)%(2*Math.PI);this.blend.value=pawns?.blend.value??1;
  }
  update(world:World,group:VisualAnimal[],burning:ReadonlyMap<number,number>,timeline:MotionTimeline|undefined,surfaces:ReadonlyMap<number,number>,pileSurface:ReadonlyMap<number,PileSurface>,reset=false,pawns?:PawnLayer,quotaTargets:ReadonlySet<number>=new Set(),pileIdentities?:ReadonlyMap<number,PileSurface>,actorScene?:CoreActorScene297,dt297=0,speed297=0,huntTargets:ReadonlySet<number>=new Set()):boolean {
    const changed=this.source!==world;
    if(changed||reset)this.revision++;
    if(reset){this.headings.clear();this.keys.clear();this.gait.clear();this.resetSpring297();}
    if(changed){this.source=world;this.keys.clear();this.animals=group;this.phaseIndices297.clear();for(let i=0;i<group.length;i++)this.phaseIndices297.set(group[i]!.id,i);this.surfaces=surfaces;this.mesh.visible=group.length>0;
      if(this.animals.length>this.mesh.geometry.getAttribute('aFrom').count){this.clearOrigamiPartUnions();growPawnBuffers([this.mesh,this.flames,this.selection,this.slaughter],this.animals.length,(geometry,mesh)=>{if(mesh===this.mesh)this.retiredSurfaceGeometries.push(geometry);else geometry.dispose();});this.installOrigamiPartUnions();this.syncOrigamiInstances();}
      this.setSelected(this.selected);
      this.huntTargets=huntTargets;this.quotaTargets=quotaTargets;this.refreshDesignationFlags(world);
      const present=new Set(this.animals.map(a=>a.id));for(const id of this.headings.keys())if(!present.has(id)){this.headings.delete(id);this.gait.delete(id);}
    }
    const tick=timeline?.tick??world.tick,origin=Math.floor(tick/1024)*1024;
    this.frameCore297=tick*10;
    this.animationCache.setOrigins(origin);
    const g=this.mesh.geometry as THREE.InstancedBufferGeometry,from=g.getAttribute('aFrom') as THREE.InstancedBufferAttribute,to=g.getAttribute('aTo') as THREE.InstancedBufferAttribute,times=g.getAttribute('aTravel') as THREE.InstancedBufferAttribute,state=g.getAttribute('aAnimal') as THREE.InstancedBufferAttribute,scale=g.getAttribute('aScale') as THREE.InstancedBufferAttribute;
    if(changed){
    const fireSize=this.mesh.geometry.getAttribute('aFire') as THREE.InstancedBufferAttribute;
    const animals=this.animals;
    let fireCount=0;
    animals.forEach((a,i)=>{
      const size=burning.get(a.id);fireSize.setX(i,size===undefined?0:Math.max(.5,size));
      if(size!==undefined)fireCount=i+1;
    });if(!animals.length)fireSize.setX(0,0);fireSize.needsUpdate=true;
    // Keep actor indices intact while omitting every trailing inactive slot.
    (this.flames.geometry as THREE.InstancedBufferGeometry).instanceCount=fireCount;
    this.hasFireActors=fireCount>0;this.setCompanionVisibility(this.flames,this.hasFireActors);
    }
    const animals=this.animals;g.instanceCount=animals.length;this.setOrigamiCount(animals.length);let dirty=false,springDirty=false;
    const spring=isCorePhysicalSchema297(Number(world.schemaVersion));if(spring)this.ensureSpring297(animals.length);
    this.playback435.prepare(world,animals,reset);const playback=this.playback435.beginFrame(timeline);if(this.playback435.retrying)this.keys.clear();
    if(changed||reset){this.carrierSlots.clear();this.springSlots297.clear();if(reset)this.animationCache.reset();}
    const scheduled=playback?this.playback435.frameSlots435(timeline,tick,origin):undefined;
    const updateSlot=(a:VisualAnimal,i:number)=>{
      // These bodies have equal endpoints and no local clocks or handoff.
      // New snapshots (even at the same tick), resets and transferred bodies
      // still refresh their complete primitives through the ordinary path.
      if(!changed&&!reset&&a.corpsePile?.owner.type==='ground'&&a.carrierId===undefined)return;
      const springActor=spring&&!a.corpsePile&&a.carrierId===undefined&&a.state!=='dead'&&a.state!=='downed';
      if(!springActor){this.springValid297[i]=0;this.springActive297[i]=0;this.springReset297[i]=1;this.springSlots297.delete(i);}
      const prepared=playback?this.playback435.select(i,timeline,tick,origin):undefined;
      if(playback&&!prepared){if(springActor)springDirty=this.springPose297(i,a,dt297,speed297,from,to,times,state)||springDirty;return;}
      const blood=g.getAttribute('aBodyBlood'),absent=g.getAttribute('aAbsent'),carrierState=g.getAttribute('aCarrier'),transfer=g.getAttribute('aCorpseHandoff'),transferFrom=g.getAttribute('aCorpseFrom'),transferTo=g.getAttribute('aCorpseTo');
      const corpse=a.corpsePile?.corpse;
      if(corpse&&a.corpsePile){
        const pile=a.corpsePile,carrier=a.carrierId===undefined?undefined:pawns?.animalCorpseCarrier(a.carrierId);
        const held=pile.owner.type==='pawn',handoff=carrier?.handoff?.pile.corpse?.animalId===corpse.animalId?carrier.handoff:undefined;
        const source=carrier?.geometry,index=carrier?.index??0;
        if(held&&carrier)this.carrierSlots.set(i,index);else this.carrierSlots.delete(i);
        const sourceFrom=source?.getAttribute('aFrom'),sourceTo=source?.getAttribute('aTo'),sourceTravel=source?.getAttribute('aTravel'),motion=source?.getAttribute('aMotion');
        const same=this.keys.begin(a.id,1).value(origin).value(held).value(handoff?.start).value(handoff?.end)
          .stream(sourceFrom,index).stream(sourceTo,index).stream(sourceTravel,index).stream(motion,index).unchanged();
        if(same)return;dirty=true;
        const size=this.bodyScale.read(corpse);
        scale.setX(i,size);state.setXYZW(i,0,0,2,0);
        blood.setX(i,bodyBloodWord(corpse.health,part=>corpsePartAbsent(corpse,part)));absent.setX(i,corpseVisualMask(corpse));
        carrierState.setXYZW(i,held&&carrier?1:0,motion?.getZ(index)??0,motion?.getW(index)??0,0);
        if(held&&sourceFrom&&sourceTo&&sourceTravel){
          from.setXYZW(i,sourceFrom.getX(index),sourceFrom.getY(index),sourceFrom.getZ(index),sourceFrom.getW(index));
          to.setXYZW(i,sourceTo.getX(index),sourceTo.getY(index),sourceTo.getZ(index),sourceTo.getW(index));
          times.setXYZW(i,sourceTravel.getX(index),sourceTravel.getY(index),sourceTravel.getZ(index),sourceTravel.getW(index));
        }else{
          const surface=pile.owner.type==='ground'?pileIdentities?.get(pile.id)??pileSurface.get(pile.owner.z*world.width+pile.owner.x):undefined,yaw=corpse.facing??0;
          from.setXYZW(i,a.x+(surface?.x??0),surface?.y??0,a.z+(surface?.z??0),yaw);to.setXYZW(i,from.getX(i),from.getY(i),from.getZ(i),yaw);times.setXYZW(i,0,0,0,1);
          // A corpse keeps its biological proportions even on furniture.
        }
        if(handoff){
          transfer.setXY(i,localTimeSeconds(handoff.start,origin),(handoff.direction==='pickup'?1:-1)*localTimeSeconds(handoff.end,origin));
          const start=handoff.from,end=handoff.to;
          // Cargo anchors include the old proxy's +.15 ground origin and the
          // held proxy's -.16 bind offset; recover the full rig's floor.
          transferFrom.setXYZW(i,start.x,start.y-(handoff.direction==='pickup'?.15:.16*size),start.z,handoff.direction==='pickup'?corpse.facing??0:start.yaw);
          transferTo.setXYZW(i,end.x,end.y-.15,end.z,corpse.facing??0);
        }else transfer.setXY(i,0,0);
        return;
      }
      if(a.carrierId!==undefined){
        const carrier=pawns?.animalCorpseCarrier(a.carrierId),source=carrier?.geometry,index=carrier?.index??0;
        if(carrier)this.carrierSlots.set(i,index);else this.carrierSlots.delete(i);
        const f=source?.getAttribute('aFrom'),t=source?.getAttribute('aTo'),travel=source?.getAttribute('aTravel'),motion=source?.getAttribute('aMotion');
        const same=this.keys.begin(a.id,2).value(i).value(origin).value(a.carrierId).value(a.state).value(a.growthTracker?.value)
          .stream(f,index).stream(t,index).stream(travel,index).stream(motion,index).unchanged();
        if(same)return;dirty=true;
        const growth=this.bodyScale.read(a);
        scale.setX(i,growth);state.setXYZW(i,0,0,1,0);blood.setX(i,bodyBloodWord(a.health));
        absent.setX(i,a.health?corpseVisualMask({animalId:a.id,species:a.species,sex:a.sex,ageTicks:a.ageTicks,health:a.health}):0);
        transfer.setXY(i,0,0);carrierState.setXYZW(i,carrier?1:0,motion?.getZ(index)??0,motion?.getW(index)??0,0);
        if(f&&t&&travel){for(const [destination,attribute] of [[from,f],[to,t],[times,travel]] as const)destination.setXYZW(i,attribute.getX(index),attribute.getY(index),attribute.getZ(index),attribute.getW(index));}
        else {from.setXYZW(i,a.x,0,a.z,0);to.setXYZW(i,a.x,0,a.z,0);times.setXYZW(i,0,0,0,1);}
        return;
      }
      const edge=playback?prepared!.edge:(timeline?.segment(a.id)??a.motion),active=!!edge&&tick>=edge.start&&tick<edge.end;
      const growth=this.bodyScale.read(a);
      const fromFraction=edge&&'fromFraction' in edge?edge.fromFraction as number|undefined:undefined,toFraction=edge&&'toFraction' in edge?edge.toFraction as number|undefined:undefined;
      const same=this.keys.begin(a.id,0).value(i).value(origin).value(edge?.start).value(edge?.end).value(fromFraction).value(toFraction).value(active)
        .value(a.state).value(a.meal?.id).value(a.strike?.atCore).value(a.stun?.untilCore).value(a.threat?.targetId).value(a.predation?.targetId)
        .value(a.manhunter?.targetId).value(a.manhunter?.door?.targetId).value(growth).unchanged();
      if(same){if(springActor)springDirty=this.springPose297(i,a,dt297,speed297,from,to,times,state)||springDirty;return;}dirty=true;
      carrierState.setXYZW(i,0,0,0,0);transfer.setXY(i,0,0);
      blood.setX(i,bodyBloodWord(a.health));
      absent.setX(i,a.health?corpseVisualMask({animalId:a.id,species:a.species,sex:a.sex,ageTicks:a.ageTicks,health:a.health}):0);
      const fallen=a.state==='dead'||a.state==='downed';
      const traveling=!!edge&&(active||a.state==='moving'&&(actorScene?actorScene.core/10:world.tick)<edge.end);
      const f=traveling?edge.from:a,t=traveling?edge.to:a;
      let yaw=edge?Math.atan2(edge.to.x-edge.from.x,edge.to.z-edge.from.z):arrivalRotationYaw256(a)??0;
      if(!traveling&&a.meal){
        const record=actorScene?.byId[a.id],mealTarget=record?.kind==='animal'?record.mealTarget297:undefined;
        const m=a.meal,target=mealTarget!==undefined?mealTarget:m.kind==='plant'?world.resources.find(r=>r.id===m.id):world.piles.find(p=>p.id===m.id)?.owner;
        if(target&&'x' in target&&(target.x!==a.x||target.z!==a.z))yaw=Math.atan2(target.x-a.x,target.z-a.z);
      }
      if(!traveling&&(a.strike||a.threat||a.predation||a.manhunter?.targetId)){const targetId=a.strike?.targetId??a.threat?.targetId??a.predation?.targetId??a.manhunter?.door?.targetId??a.manhunter?.targetId;
        const target=a.strike?.structure??(actorScene&&targetId!==undefined?actorScene.byId[targetId]?.actor:undefined)??world.pawns.find(p=>p.id===targetId)??world.wildlife?.animals.find(p=>p.id===targetId)??world.structures.find(s=>s.id===a.manhunter?.door?.targetId);
        if(target&&(target.x!==a.x||target.z!==a.z))yaw=Math.atan2(target.x-a.x,target.z-a.z);}
      const previous=this.headings.get(a.id);
      let heading=turnToward(previous,yaw,traveling?edge.start:tick);
      if(traveling&&previous&&heading===previous&&previous.startTick!==edge.start)heading={from:headingAt(previous,edge.start),to:previous.to,startTick:edge.start};
      this.headings.set(a.id,heading);
      const fa=traveling&&'fromFraction' in edge?Number(edge.fromFraction??0):0,fb=traveling&&'toFraction' in edge?Number(edge.toFraction??1):1,lerp=THREE.MathUtils.lerp;
      const turning=!traveling&&tick-heading.startTick<TURN_TICKS;
      from.setXYZW(i,lerp(f.x,t.x,fa),this.surfaces.get(f.z*world.width+f.x)??0,lerp(f.z,t.z,fa),traveling||turning?heading.from:heading.to);
      to.setXYZW(i,lerp(f.x,t.x,fb),this.surfaces.get(t.z*world.width+t.x)??0,lerp(f.z,t.z,fb),heading.to);
      const turnStart=localTimeSeconds(heading.startTick,origin);
      times.setXYZW(i,traveling?localTimeSeconds(edge.start,origin):turning?turnStart:0,traveling?localTimeSeconds(edge.end,origin):turning?turnStart+TURN_TICKS/TICKS_PER_SECOND:0,fa,fb);
      const stepping=active&&!fallen&&!a.stun&&(!edge||!('fromFraction' in edge)||!('toFraction' in edge)||edge.fromFraction!==edge.toFraction);
      const gaitPhase=stepping&&edge?this.gait.begin(a.id,{
        start:edge.start,end:edge.end,
        fromX:from.getX(i),fromZ:from.getZ(i),toX:to.getX(i),toZ:to.getZ(i),
      },tick,this.gaitRate):undefined;
      if(!stepping)this.gait.halt(a.id,tick,this.gaitRate);
      const resting=a.state==='downed'||!traveling&&a.state==='sleeping';
      state.setXYZW(i,stepping?1:0,!fallen&&!resting&&!traveling&&a.strike&&!a.stun?2:!traveling&&a.state==='eating'?1:0,
        a.state==='dead'?2:a.state==='downed'?ANIMAL_POSTURE_DOWNED:resting?1:0,
        gaitPhase??(a.strike?coreTimeSeconds(a.strike.atCore,origin):a.state==='downed'?downedWigglePhase(a.id,origin):a.id%30));
      scale.setX(i,growth);
      if(springActor){this.captureSpring297(i,from,to,times,state);springDirty=this.springPose297(i,a,dt297,speed297,from,to,times,state)||springDirty;}
    };
    if(scheduled&&scheduled.endpointCount===animals.length)animals.forEach(updateSlot);
    else if(scheduled){
      if(spring)scheduled.includeSprings(this.springSlots297);
      for(let i=scheduled.next(0);i>=0;i=scheduled.next(i+1)){
        const a=animals[i]!;
        if(scheduled.isEndpoint(i))updateSlot(a,i);
        else if(spring)springDirty=this.springPose297(i,a,dt297,speed297,from,to,times,state)||springDirty;
      }
    }else animals.forEach(updateSlot);
    if(dirty)for(const a of [from,to,times,state,scale,g.getAttribute('aBodyBlood'),g.getAttribute('aAbsent'),g.getAttribute('aCarrier'),g.getAttribute('aCorpseHandoff'),g.getAttribute('aCorpseFrom'),g.getAttribute('aCorpseTo')])a.needsUpdate=true;
    else if(springDirty)for(const a of [from,to,times,state])a.needsUpdate=true;
    if(changed||reset||dirty){
      // With moving animals this block runs at nearly every frame: no string,
      // closure or Map rebuild per animal. The slot of an identity changes
      // only with the list (changed) or a reset.
      const slots=changed||reset;if(slots)this.actorSlots.clear();
      let minScale=1,atlasChanged=this.atlasPublishedCount!==animals.length;
      const carrier=g.getAttribute('aCarrier'),absent=g.getAttribute('aAbsent');
      for(let i=0;i<animals.length;i++){
        const a=animals[i]!,owner=a.corpsePile?.owner.type;
        if(slots)this.actorSlots.set(a.id,i);
        minScale=Math.min(minScale,scale.getX(i));atlasChanged=this.observeAtlasRow(a.id,i,g)||atlasChanged;
        this.animationCache.reconcileNumbers(i,a.id,state.getZ(i),scale.getX(i),absent.getX(i),carrier.getX(i),carrier.getY(i),this.carrierSlots.get(i)??NaN,a.carrierId??NaN,owner===undefined?NaN:ownerCode(owner));
      }
      if(changed||reset){const present=new Set(animals.map(animal=>animal.id));for(const id of this.atlasRows.keys())if(!present.has(id))this.atlasRows.delete(id);}
      this.atlasPublishedCount=animals.length;if(atlasChanged)this.bodyAtlas?.invalidate();
      this.animationCache.setMinimumScale(minScale);this.refreshOrigamiPartUnion();
    }
    if(playback)this.playback435.commit();
    return false;
  }
  cpuPoseForId(id:number){
    const slot=this.actorSlots.get(id);if(slot===undefined)return;
    // Near actors use the original GPU path, which deliberately has no cached
    // CPU pose. Attached presentation samples those same streams and clocks.
    const g=this.mesh.geometry;
    return this.animationCache.presentedRoot(slot,g.getAttribute('aFrom'),g.getAttribute('aTo'),g.getAttribute('aTravel'),this.travelTime.value,this.blend.value)??sampleActorRoot(g.getAttribute('aFrom'),g.getAttribute('aTo'),g.getAttribute('aTravel'),slot,this.travelTime.value,this.blend.value);
  }
  private cargoInputs?:AnimalCargoRenderInputs;
  cargoPresentationTokenForId(id:number):AnimalCargoPresentationToken|undefined {
    if(!this.actorSlots.has(id))return;
    return (this.cargoInputs??=new AnimalCargoRenderInputs()).read(this.mesh.geometry,this.animationCache.texture,this.time.value,this.travelTime.value,this.blend.value,this.revision);
  }
  cpuCargoPoseForId(id:number,result:CargoBodyPose):CargoBodyPose|undefined {
    const slot=this.actorSlots.get(id);if(slot===undefined)return;
    const g=this.mesh.geometry,state=g.getAttribute('aAnimal'),moving=state.getX(slot),eating=state.getY(slot),posture=state.getZ(slot),seed=state.getW(slot),cache=this.animationCache;
    const from=g.getAttribute('aFrom'),to=g.getAttribute('aTo'),travel=g.getAttribute('aTravel');
    const root=cache.presentedRoot(slot,from,to,travel,this.travelTime.value,this.blend.value,result)??sampleActorRoot(from,to,travel,slot,this.travelTime.value,this.blend.value,result);
    result.resting=posture>.5;
    if(cache.cpuClock(slot,'time')!==undefined){
      result.roll=Math.atan2(cache.get(slot,5,3),cache.get(slot,5,2));result.breath=cache.get(slot,6,2);result.wiggle=Math.atan2(cache.get(slot,6,1),cache.get(slot,6,0));result.bob=cache.get(slot,3,0)+cache.get(slot,3,1);
    }else{
      // Near actors have no retained sample. Mirror their original shader at
      // the same clocks; only actual cargo carriers call this scalar reader.
      const time=this.time.value,phase=seed+Math.hypot(root.x-from.getX(slot),root.z-from.getZ(slot))*this.gaitRate;
      const gesture=evaluateAnimalGesture(moving,eating,posture,seed,g.getAttribute('aCarrier').getX(slot),time,this.travelTime.value,this.idle);
      result.roll=gesture.roll;result.breath=gesture.breath;result.wiggle=gesture.wiggle;result.bob=Math.abs(Math.sin(phase))*.08*moving+(moving<.5&&eating<.5&&posture<.5?Math.sin(time+seed)*.006:0);
    }
    return result;
  }
  presentAnimations(pawns?:PawnLayer):void {
    const g=this.mesh.geometry,from=g.getAttribute('aFrom'),to=g.getAttribute('aTo'),travel=g.getAttribute('aTravel');
    if(!this.animationCache.prepareOriginalOnly())for(let i=0;i<this.animals.length;i++){
      const live=sampleActorRoot(from,to,travel,i,this.travelTime.value,this.blend.value,this.animationRoot),owner=this.carrierSlots.get(i);
      const state=g.getAttribute('aAnimal'),carrier=g.getAttribute('aCarrier'),handoff=g.getAttribute('aCorpseHandoff');
      // Standing idle animals breathe; eating and attacks have their own
      // confirmed analytic cycle. Rest/death without cargo is static.
      const continuousMiddle=state.getZ(i)<.5||state.getZ(i)===ANIMAL_POSTURE_DOWNED||state.getX(i)>.5||state.getY(i)>.5||carrier.getX(i)>.5||Math.abs(handoff.getY(i))>.0001;
      const due=owner!==undefined&&pawns?this.animationCache.shouldCaptureLinked(i,pawns.animationCache,owner):this.animationCache.shouldCapture(i,live.x,live.y,live.z,g.getAttribute('aScale').getX(i),continuousMiddle);
      if(!due)continue;
      const root=owner!==undefined&&pawns?.animationCache.readRoot(owner,this.linkedRoot)?this.linkedRoot:live;
      const time=owner===undefined?this.time.value:pawns?.animationCache.cpuClock(owner,'time')??this.time.value;
      const travelTime=owner===undefined?this.travelTime.value:pawns?.animationCache.cpuClock(owner,'travelTime')??this.travelTime.value;
      this.animationCache.setRoot(i,root,time,travelTime,travelTime,this.blend.value);sampleAnimalRig(this.animationCache,i,g,root,time,travelTime,this.gaitRate,this.sampledBones,this.idle);this.animationCache.publish(i);
    }this.animationCache.flush();if(this.hasFireActors)presentAttachedFire(this.flames,g,this,this.animationDetail);
  }
}

/** Resident species batches; prospective species start at16, grow together,
 * and participate in the existing initial shadow preparation. */
export class WildlifeLayer {
  readonly mesh:THREE.Group;readonly flames:THREE.Group;readonly travelTime=uniform(0).setGroup(renderGroup);
  private readonly surfaceTextures={soft:createAnimalCoatTexture('soft'),short:createAnimalCoatTexture('short'),shaggy:createAnimalCoatTexture('shaggy')};
  private readonly releasePersonalizedTextures:(()=>void)[]=[];
  private texturesEnabled=true;
  private readonly models=new AnimalModels();
  private readonly bodyPrograms:WildlifeBodyPrograms;
  /** Distinct body shader programs (one per bone set and stroke representation). */
  get bodyProgramCount():number {return this.bodyPrograms.size;}
  private readonly graphicsContext:GraphicsStyleContext;
  private readonly ownsGraphicsContext:boolean;
  private readonly markerStyle:AnimalSlaughterMarkerStyle;
  private rigs:SpeciesRig[];private source?:World;private surfaces:ReadonlyMap<number,number>=new Map();private pileSurface:ReadonlyMap<number,PileSurface>=new Map();private pileIdentities:ReadonlyMap<number,PileSurface>=new Map();private quotaTargets:ReadonlySet<number>=new Set();
  private huntTargets:ReadonlySet<number>=new Set();
  private activeRigs:SpeciesRig[]=[];
  private readonly mountedRigs=new Set<SpeciesRig>();
  private readonly childOrder=new Map<THREE.Object3D,number>();
  private readonly rigPreparations=new Map<SpeciesRig,{count:number;restore:()=>void}>();
  private prepareAllCount=0;
  private clockTick=0;
  private clockPawns:PawnLayer|undefined;
  private surfaceRevision=0;
  private surfaceClosed=false;
  private groups=new Map<string,VisualAnimal[]>();
  private burning:ReadonlyMap<number,number>=new Map();
  private selected:ReadonlySet<number>=new Set();
  private readonly meleeRecoil=new MeleeRecoilTracker();
  private readonly rigById=new Map<number,SpeciesRig>();
  // Which species model draws an animal, for the asset set this layer was
  // built with: its rigs are built once, so later groups must match them.
  private readonly present=(set=>(species:string)=>animalPresentationSpecies(species,set))(currentAssetSet());
  constructor(configure?:(m:THREE.MeshStandardNodeMaterial)=>void,loadTexture?:SceneTextureLoader,animationDetail=new AnimationDetail(),private readonly ownedGpuMatrices435=false){
    this.mesh=ownedGpuMatrices435?new WorldCoordinateGroup():new THREE.Group();this.flames=ownedGpuMatrices435?new WorldCoordinateGroup():new THREE.Group();
    const graphics=currentGraphicsStyle();this.graphicsContext=graphics??new GraphicsStyleContext();this.ownsGraphicsContext=!graphics;
    for(const coat of Object.keys(this.surfaceTextures) as AnimalCoat[]){
      const map=this.surfaceTextures[coat],painted=map.image.data as Uint8Array;let neutral:Uint8Array|undefined,drawings:Uint8Array|undefined;
      this.releasePersonalizedTextures.push(bindPersonalizedTexture(this.graphicsContext,map,(enabled,mode)=>mode==='drawings'?(drawings??=createAnimalCoatPixels(coat,true,true)):enabled?painted:(neutral??=createAnimalCoatPixels(coat,false))));
    }
    this.markerStyle=new AnimalSlaughterMarkerStyle(loadTexture);
    this.bodyPrograms=new WildlifeBodyPrograms(this.travelTime,animationDetail,configure,this.markerStyle);
    this.rigs=withGraphicsStyle(this.graphicsContext,()=>ANIMAL_SPECIES_IDS.filter(species=>this.present(species)===species).map(species=>new SpeciesRig(this.travelTime,species,this.surfaceTextures[animalCoat(species)],this.markerStyle,animationDetail,configure,this.models,this.bodyPrograms)));
    for(const [index,rig] of this.rigs.entries()){
      this.childOrder.set(rig.mesh,index*3);this.childOrder.set(rig.selection,index*3+1);this.childOrder.set(rig.slaughter,index*3+2);
      this.childOrder.set(rig.flames,index);rig.meleeRecoil=this.meleeRecoil;
      if(ownedGpuMatrices435)rig.companionVisibilityChanged=child=>this.attachCompanion(rig,child);
    }
    if(!ownedGpuMatrices435)this.mountRigs(this.rigs);
  }
  /** Rigs remain resident when detached. A roster change admits only the new
   * species and keeps the existing children, parent matrices and draw order. */
  private mountRigs(rigs:readonly SpeciesRig[]):void {
    const wanted=new Set(rigs);
    for(const rig of this.mountedRigs)if(!wanted.has(rig)){
      this.mesh.remove(rig.mesh,rig.selection,rig.slaughter);this.flames.remove(rig.flames);this.mountedRigs.delete(rig);
    }
    let added=false;
    for(const rig of rigs)if(!this.mountedRigs.has(rig)){
      this.mesh.add(rig.mesh);
      if(!this.ownedGpuMatrices435||rig.selection.visible)this.mesh.add(rig.selection);
      if(!this.ownedGpuMatrices435||rig.slaughter.visible)this.mesh.add(rig.slaughter);
      if(!this.ownedGpuMatrices435||rig.flames.visible)this.flames.add(rig.flames);
      this.mountedRigs.add(rig);added=true;
    }
    if(added){
      const bySpecies=(a:THREE.Object3D,b:THREE.Object3D)=>this.childOrder.get(a)!-this.childOrder.get(b)!;
      this.mesh.children.sort(bySpecies);this.flames.children.sort(bySpecies);
    }
  }
  private attachCompanion(rig:SpeciesRig,child:THREE.Object3D):void {
    if(!this.mountedRigs.has(rig))return;
    const group=child===rig.flames?this.flames:this.mesh;
    if(!child.visible){if(child.parent===group)group.remove(child);return;}
    if(child.parent===group)return;
    group.add(child);
    const children=group.children,order=this.childOrder.get(child)!;
    let slot=children.length-1;
    while(slot>0&&this.childOrder.get(children[slot-1]!)!>order)slot--;
    if(slot!==children.length-1){children.pop();children.splice(slot,0,child);}
  }
  /** Registers each confirmed melee hit on an animal once (attackers: humans,
   * animals and mechanoids) and wakes the settled root it pushes. */
  private observeMeleeHits(world:World,actorScene?:CoreActorScene297,attackers?:ReturnType<ConfirmedStrikeRosters['read']>):void {
    const humans=actorScene?.humans??world.pawns,animals=actorScene?.animals??world.wildlife?.animals??[];
    let index:Map<number,{x:number;z:number}>|undefined;
    const victim=(id:number)=>{if(!index){index=new Map();for(const a of animals)index.set(a.id,a);}return index.get(id);};
    const woken=(id:number|undefined)=>{if(id!==undefined)this.rigById.get(id)?.wakeSpring297(id);};
    if(attackers){this.meleeRecoil.observeRoster(attackers,victim,woken);return;}
    for(const pawn of humans){const strike=pawn.melee?.strike;if(strike)woken(this.meleeRecoil.observe(pawn.id,strike,pawn.x,pawn.z,victim));}
    for(const animal of animals)if(animal.strike)woken(this.meleeRecoil.observe(animal.id,animal.strike,animal.x,animal.z,victim));
    for(const mech of world.mechanoids??[]){const strike=mech.melee?.strike;if(strike)woken(this.meleeRecoil.observe(mech.id,strike,mech.x,mech.z,victim));}
  }
  /** Read-only compatibility for historical evidence pages. This is an honest
   * diagnostic of the shared surface, never a species-atlas preparation API. */
  actorAtlasStatus(){return this.activeRigs.map(rig=>({species:rig.species,status:rig.actorAtlasStatus()}));}
  bodySurfaceBakeSources(){return this.activeRigs.map(rig=>rig.bodySurfaceBakeSource()).filter((source):source is NonNullable<typeof source>=>source!==undefined);}
  bakedStatus(){return{pipeline:'shared-paint',eligible:false,activeSpecies:this.activeRigs.map(rig=>rig.species),bloodBlockedSpecies:[],published:[],pending:false,preparing:false,generation:this.surfaceRevision,cpuBytes:0,gpuBytes:0,fallback:[]};}
  sharedSurfaceStatus(){return{pipeline:'shared-paint',models:this.models.snapshot(),species:this.rigs.flatMap(rig=>{const state=rig.sharedSurfaceStatus();return state?[state]:[];}),positiveEffectsTransitional:this.rigs.some(rig=>!rig.usesSharedSurface)};}
  graphicsComparisonMetadata(){const active=new Set(this.activeRigs),rigs:AnimalGraphicsComparisonState[]=[];for(const rig of this.rigs){const state=rig.graphicsComparisonState(active.has(rig));if(state)rigs.push(state);}return{generation:this.surfaceRevision,eligible:false,pending:false,preparing:false,closed:this.surfaceClosed,rigs};}
  setDesignationMinCellPixels(value:number):void {this.markerStyle.setMinCellPixels(value);}
  presentDesignations(camera:THREE.OrthographicCamera|THREE.PerspectiveCamera,height:number,cellPixels:number):void {this.markerStyle.present(camera,height,cellPixels);}
  setTexturesEnabled(enabled:boolean,effects=enabled):void {if(this.texturesEnabled===enabled&&this.effectsTextured===effects)return;this.texturesEnabled=enabled;this.effectsTextured=effects;for(const rig of this.rigs)rig.setTexturesEnabled(enabled,effects);}
  private effectsTextured=true;
  setSelected(ids:ReadonlySet<number>):void {this.selected=ids;for(const rig of this.activeRigs)rig.setSelected(ids);}
  forEachPose(visit:(id:number,species:string,x:number,y:number,z:number,height:number,radius:number)=>void):void {for(const rig of this.activeRigs)rig.forEachPose(visit);}
  cpuPoseForId(id:number){for(const rig of this.activeRigs){const pose=rig.cpuPoseForId(id);if(pose)return pose;}}
  cargoPresentationTokenForId(id:number):AnimalCargoPresentationToken|undefined {return this.rigById.get(id)?.cargoPresentationTokenForId(id);}
  cpuCargoPoseForId(id:number,result:CargoBodyPose){return this.rigById.get(id)?.cpuCargoPoseForId(id,result);}
  presentedPose(id:number){return this.cpuPoseForId(id);}
  update(world:World,timeline:MotionTimeline|undefined,reset=false,pawns?:PawnLayer,actorScene?:CoreActorScene297,dt297=0,speed297=0,strikeRosters?:ConfirmedStrikeRosters):void {
    if(this.source!==world){
      this.source=world;this.groups=wildlifePresentationGroups(world,pawns?pileId=>pawns.animalCorpseTransferCarrier(pileId):undefined,world.piles,this.present);
      // Retain canonical species order for pointer iteration and submission.
      const active=this.rigs.filter(rig=>this.groups.has(rig.species));
      const rosterChanged=active.length!==this.activeRigs.length||active.some((rig,i)=>rig!==this.activeRigs[i]);
      if(rosterChanged)this.surfaceRevision++;
      for(const rig of active)rig.setSelected(this.selected);
      const present=new Set(active);for(const rig of this.activeRigs)if(!present.has(rig))rig.deactivate();
      this.activeRigs=active;
      if(rosterChanged&&this.ownedGpuMatrices435&&!this.prepareAllCount)this.mountRigs(active);
      this.rigById.clear();for(const rig of active)for(const animal of this.groups.get(rig.species)!)this.rigById.set(animal.id,rig);
      this.surfaces=furnitureSurfaces(world);this.pileSurface=pileSurfaces(world);this.pileIdentities=pileIdentitySurfaces(world);this.quotaTargets=autoSlaughterTargets(world);this.huntTargets=new Set(world.hunting?.targets??[]);
      this.burning=new Map((world.fires?.items??[]).filter(f=>f.attachedAnimalId!==undefined).map(f=>[f.attachedAnimalId!,f.size]));
    }
    const tick=timeline?.tick??world.tick,origin=Math.floor(tick/1024)*1024;
    this.travelTime.value=localTimeSeconds(tick,origin);
    this.clockTick=tick;this.clockPawns=pawns;
    const clockRigs=this.ownedGpuMatrices435&&!this.prepareAllCount?this.activeRigs:this.rigs;
    for(const rig of clockRigs)rig.updateClock(tick,pawns);
    if(isCorePhysicalSchema297(Number(world.schemaVersion))){const attackers=strikeRosters?.read(world,actorScene);if(!attackers||attackers.length)this.observeMeleeHits(world,actorScene,attackers);}
    for(const rig of this.activeRigs)rig.update(world,this.groups.get(rig.species)!,this.burning,timeline,this.surfaces,this.pileSurface,reset,pawns,this.quotaTargets,this.pileIdentities,actorScene,dt297,speed297,this.huntTargets);
  }
  adoptPhase297(world:World,indices:readonly number[],actorScene?:CoreActorScene297,changedActorIds?:ReadonlySet<number>):void {
    const population=actorScene?.animals??world.wildlife?.animals??[],dirty=new Set(indices);
    if(actorScene){const targets=changedActorIds??new Set(indices.map(i=>population[i]!.id));
      population.forEach((a,i)=>{const target=a.strike?.targetId??a.threat?.targetId??a.predation?.targetId??a.manhunter?.door?.targetId??a.manhunter?.targetId;if(target!==undefined&&targets.has(target))dirty.add(i);});}
    const animals=[...dirty].map(i=>{const a=population[i];if(!a)throw Error('Missing resident animal');return a;});
    this.source=world;for(const rig of this.activeRigs)rig.adoptPhase297(world,animals);
  }
  actorPlaybackMetrics435(){return this.activeRigs.map(rig=>({species:rig.species,...rig.playbackMetrics435()}));}
  presentAnimations(pawns?:PawnLayer):void {for(const rig of this.activeRigs)rig.presentAnimations(pawns);}
  /** Temporarily expose the resident programs behind the loading screen. */
  prepare(scope:'all'|'active'='all'):()=>void{
    const all=scope==='all',rigs=all?this.rigs:this.activeRigs,restores:(()=>void)[]=[];
    const releaseMounts=all&&this.ownedGpuMatrices435;
    let restored=false;
    const restore=()=>{
      if(restored)return;restored=true;
      try{for(const done of restores)done();}
      finally{if(releaseMounts&&--this.prepareAllCount===0)this.mountRigs(this.activeRigs);}
    };
    if(releaseMounts)this.prepareAllCount++;
    try{
      if(releaseMounts&&this.prepareAllCount===1)this.mountRigs(this.rigs);
      for(const rig of rigs){
        if(releaseMounts)rig.updateClock(this.clockTick,this.clockPawns);
        let held=this.rigPreparations.get(rig);
        if(!held){held={count:0,restore:rig.prepare()};this.rigPreparations.set(rig,held);}
        held.count++;
        const preparation=held;
        restores.push(()=>{if(--preparation.count===0){this.rigPreparations.delete(rig);preparation.restore();}});
      }
    }catch(error){restore();throw error;}
    return restore;
  }
  /** Resident rigs absent from the current actor roster. */
  inactiveRigs():readonly SpeciesRig[]{
    const active=new Set(this.activeRigs),inactive=this.rigs.filter(rig=>!active.has(rig));
    if(this.ownedGpuMatrices435)for(const rig of inactive)rig.updateClock(this.clockTick,this.clockPawns);
    return inactive;
  }
  dispose():void{
    if(this.surfaceClosed)return;this.surfaceClosed=true;this.surfaceRevision++;
    for(const r of this.rigs){
      r.retireSurfaceGeometryStorage();
      r.clearPlayback435();r.animationCache.dispose();
      r.disposeOrigamiCompanions();
      for(const m of [r.mesh,r.flames,r.selection,r.slaughter])m.geometry.dispose();
      disposeAttachedFireCache(r.flames);
      (r.selection.material as THREE.Material).dispose();
    }
    this.bodyPrograms.dispose();
    for(const release of this.releasePersonalizedTextures)release();this.releasePersonalizedTextures.length=0;
    for(const texture of Object.values(this.surfaceTextures))texture.dispose();
    this.markerStyle.dispose();this.models.dispose();if(this.ownsGraphicsContext)this.graphicsContext.dispose();
  }
}
