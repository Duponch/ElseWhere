import { markShadowFamily } from './shadow-casters';
import {CORE_STARTING_ARRIVAL_PROFILE_256} from '../sim/starting-pod-state-256';
import * as THREE from 'three/webgpu';
import { Fn,abs,attribute,clamp,cos,float,fract,mat4,max,normalLocal,positionLocal,sin,smoothstep,texture,transformNormal,uniform,uv,vec3,vec4 } from 'three/tsl';
import type { Cell,World } from '../sim/types';
import { BoxMesh } from './BoxMesh';
import { material } from './primitives';
import { capsulePaintUv, createMechanicalSurfaceTexture, mechanicalPaint, mechanicalSurfacePixels } from './mechanical-surface-art';
import type { AnimationDetail } from './AnimationDetail';
import {currentGraphicsStyle} from './graphics-style';
import {OwnedStrokeModel} from './surfaces/OwnedStrokeModel';
import {naturalStroke} from './surfaces/NaturalSurfaceModels';
import {applySharedPaintSurface} from './surfaces/SharedPaintSurface';
import {bindPersonalizedTexture} from './texture-personalization';
import {
  CAPSULE_COM_Y, CAPSULE_DEFAULT_ENTRY_DZ, CAPSULE_ENTRY_HEIGHT, CAPSULE_ENTRY_VY_FRACTION,
  CAPSULE_HALF_X, CAPSULE_HALF_Y, CAPSULE_HALF_Z,
  CAPSULE_IMPACT_1_U, CAPSULE_IMPACT_2_U, CAPSULE_IMPACT_3_U, CAPSULE_SETTLE_U,
} from './starting-capsule-physics';

export const STARTING_ARRIVAL_CAPSULES=3;
export const STARTING_ARRIVAL_PARTS=8;
export const STARTING_ARRIVAL_HEIGHT=24;
export const STARTING_ARRIVAL_OPENING_TICKS=3;
// Original painted shell, reinforced ends, hinged lids and their dark windows.
// Every capsule uses these same eight resident pieces; no held actor is drawn.
export const STARTING_ARRIVAL_BOX_PARTS=[
  [0,.40,0,1.02,.68,1.76,0xa9beb1,0],
  [0,.08,0,1.18,.16,1.88,0x526c70,0],
  [0,.40,-.66,1.12,.74,.13,0xcfaa7f,0],
  [0,.40,.66,1.12,.74,.13,0xcfaa7f,0],
  [-.28,.81,0,.56,.17,1.82,0xeee0bd,-1],
  [.28,.81,0,.56,.17,1.82,0xeee0bd,1],
  [-.28,.91,0,.34,.025,.60,0x567078,-1],
  [.28,.91,0,.34,.025,.60,0x567078,1],
] as const;
const PARTS=STARTING_ARRIVAL_BOX_PARTS;
type Phase='none'|'incoming'|'landed'|'opening'|'retired';

/** Read-only projection of the durable arrival owner and its visual receipt.
 * Neither the deadline nor this shader can release a person or possession. */
export class StartingArrivalLayer {
  readonly group=new THREE.Group();
  readonly mesh:BoxMesh;
  readonly tick=uniform(0);
  readonly opening=uniform(new THREE.Vector2());
  /** Normalized horizontal throw origin direction (from thrower toward landing cell). */
  readonly throwDirection=uniform(new THREE.Vector2(0,1));
  private readonly times=uniform(new THREE.Vector2(0,15));
  private readonly landed=uniform(0);
  private readonly coreArrival=uniform(0);
  private readonly coreCells=new Set<string>();
  private readonly coreOpenings=new Map<string,{cell:Cell;openedAt:number}>();
  private readonly surfaceModel=new OwnedStrokeModel(new THREE.BoxGeometry(1,1,1));
  private readonly base=this.surfaceModel.geometry;
  private readonly paint=createMechanicalSurfaceTexture();
  get surfaceTexture():THREE.Texture{return this.paint;}
  private readonly plain=material(0xffffff,{transparent:true,depthWrite:false,forceSinglePass:true});
  private readonly painted=material(0xffffff,{transparent:true,depthWrite:false,forceSinglePass:true});
  private key='';
  private revision=0;
  private phase:Phase='none';
  private confirmedTick=0;
  private fadeUntil:number|undefined;
  private texturesEnabled=true;
  private cellsKey='';

  constructor(configure?:(surface:THREE.MeshStandardNodeMaterial)=>void,_detail?:AnimationDetail){
    // Only three transient shells: keep ballistic throw, rigid-body LEGO tumble,
    // multi-bounce clatter and hinged lids on the shared fractional presentation clock.
    // Reuse center Y as a signed clock: positive fall duration in local ticks,
    // zero grounded, negative -(confirmed opening tick + 1).
    const centerAttr=attribute('arrivalCenter','vec3');
    const clock=centerAttr.y;
    const coreOpeningAt=clock.negate().sub(1);
    const coreOpen=smoothstep(coreOpeningAt,coreOpeningAt.add(STARTING_ARRIVAL_OPENING_TICKS),this.tick).mul(clock.lessThan(0).select(1,0));
    const legacyOpen=smoothstep(this.opening.x,this.opening.x.add(STARTING_ARRIVAL_OPENING_TICKS),this.tick).mul(this.opening.y);
    const open=this.coreArrival.greaterThan(.5).select(coreOpen,legacyOpen);
    const coreIncoming=clock.greaterThan(0);
    const coreU=coreIncoming.select(clamp(this.tick.div(clock.max(.001)),0,1),float(1));
    const legacyU=this.landed.greaterThan(.5).select(float(1),clamp(this.tick.sub(this.times.x).div(this.times.y.sub(this.times.x).max(.001)),0,1));
    const u=this.coreArrival.greaterThan(.5).select(coreU,legacyU);
    const angle=open.mul(-Math.PI*.56);
    const basis=vec4(open,u,cos(angle),sin(angle)).toVar();

    const position=Fn(()=>{
      const transform=mat4(attribute('boxMatrix0','vec4'),attribute('boxMatrix1','vec4'),attribute('boxMatrix2','vec4'),attribute('boxMatrix3','vec4')).toVar();
      const side=attribute('arrivalLidSide','float'),c=float(1).add(basis.z.sub(1).mul(side.mul(side))),s=basis.w.mul(side);
      const hinge=vec3(side.mul(.56),.80,0),local=transform.mul(positionLocal).xyz.sub(hinge);
      const lidPoint=vec3(local.x.mul(c).sub(local.y.mul(s)),local.x.mul(s).add(local.y.mul(c)),local.z).add(hinge);
      const baseNormal=transformNormal(normalLocal,transform);
      const lidNormal=vec3(baseNormal.x.mul(c).sub(baseNormal.y.mul(s)),baseNormal.x.mul(s).add(baseNormal.y.mul(c)),baseNormal.z);

      // Deterministic per-capsule hash mirroring capsuleThrowProfile() bit-for-bit.
      const cx=centerAttr.x,cz=centerAttr.z;
      const cellHash=(salt:number)=>fract(sin(cx.mul(12.9898).add(cz.mul(78.233)).add(salt*37.719)).mul(43758.5453));
      const h0=cellHash(1).toVar(),h1=cellHash(2).toVar(),h2=cellHash(3).toVar(),h3=cellHash(4).toVar(),h4=cellHash(5).toVar();

      const nx=this.throwDirection.x,nz=this.throwDirection.y;
      const px=nz,pz=nx.negate();
      const entryDist=float(CAPSULE_DEFAULT_ENTRY_DZ).mul(float(.88).add(h0.mul(.24)));
      const latSpread=h1.sub(.5).mul(4.2);
      const entryDx=nx.mul(entryDist).add(px.mul(latSpread)).toVar();
      const entryDz=nz.mul(entryDist).add(pz.mul(latSpread)).toVar();

      const skid1Dist=float(1.65).add(h2.mul(.75));
      const skid1Lat=h3.sub(.5).mul(.65);
      const impact1Dx=nx.mul(skid1Dist).add(px.mul(skid1Lat)).toVar();
      const impact1Dz=nz.mul(skid1Dist).add(pz.mul(skid1Lat)).toVar();
      const impact2Dx=impact1Dx.mul(.28).add(px.mul(h4.sub(.5).mul(.14))).toVar();
      const impact2Dz=impact1Dz.mul(.28).add(pz.mul(h4.sub(.5).mul(.14))).toVar();

      const bounce1H=float(2.9).add(h3.mul(1.15));
      const bounce2H=float(.78).add(h4.mul(.34));
      const bounce3H=float(.16).add(h0.mul(.08));
      const restYaw=h1.sub(.5).mul(.56).toVar();

      const signX=h2.greaterThanEqual(.5).select(float(1),float(-1)).toVar();
      const signZ=h4.greaterThanEqual(.5).select(float(1),float(-1)).toVar();
      const tumbleX=signX.mul(float(Math.PI).mul(float(2.5).add(h0.mul(1.4))));
      const tumbleY=h3.sub(.5).mul(Math.PI*2.2);
      const tumbleZ=signZ.mul(float(Math.PI).mul(float(1.8).add(h1.mul(1.2))));
      const bounce1SpinX=signX.mul(float(Math.PI).mul(float(.85).add(h4.mul(.45)))).toVar();
      const bounce1SpinZ=signZ.negate().mul(float(Math.PI).mul(float(.65).add(h0.mul(.35)))).toVar();
      const bounce2SpinX=signX.negate().mul(float(.42).add(h1.mul(.26))).toVar();
      const bounce2SpinZ=signZ.mul(float(.34).add(h2.mul(.22))).toVar();
      const rockPitch=signX.mul(float(.16).add(h3.mul(.08))).toVar();
      const rockRoll=signZ.negate().mul(float(.18).add(h4.mul(.09))).toVar();

      const prog=basis.y;
      const in0=prog.lessThan(CAPSULE_IMPACT_1_U);
      const in1=prog.greaterThanEqual(CAPSULE_IMPACT_1_U).and(prog.lessThan(CAPSULE_IMPACT_2_U));
      const in2=prog.greaterThanEqual(CAPSULE_IMPACT_2_U).and(prog.lessThan(CAPSULE_IMPACT_3_U));
      const in3=prog.greaterThanEqual(CAPSULE_IMPACT_3_U).and(prog.lessThan(CAPSULE_SETTLE_U));

      const s0=clamp(prog.div(CAPSULE_IMPACT_1_U),0,1);
      const s1=clamp(prog.sub(CAPSULE_IMPACT_1_U).div(CAPSULE_IMPACT_2_U-CAPSULE_IMPACT_1_U),0,1);
      const s2=clamp(prog.sub(CAPSULE_IMPACT_2_U).div(CAPSULE_IMPACT_3_U-CAPSULE_IMPACT_2_U),0,1);
      const s3=clamp(prog.sub(CAPSULE_IMPACT_3_U).div(CAPSULE_SETTLE_U-CAPSULE_IMPACT_3_U),0,1);
      const s4=clamp(prog.sub(CAPSULE_SETTLE_U).div(1-CAPSULE_SETTLE_U),0,1);

      const rem0=float(1).sub(s0),rem1=float(1).sub(s1),rem2=float(1).sub(s2);
      const env4=float(1).sub(s4).mul(float(1).sub(s4));

      const dx0=entryDx.add(impact1Dx.sub(entryDx).mul(s0));
      const dz0=entryDz.add(impact1Dz.sub(entryDz).mul(s0));
      const y0=float(CAPSULE_ENTRY_HEIGHT).mul(float(1).sub(s0.mul(CAPSULE_ENTRY_VY_FRACTION)).sub(s0.mul(s0).mul(1-CAPSULE_ENTRY_VY_FRACTION)));
      const rx0=bounce1SpinX.add(tumbleX.mul(rem0));
      const ry0=restYaw.add(tumbleY.mul(rem0));
      const rz0=bounce1SpinZ.add(tumbleZ.mul(rem0));

      const dx1=impact1Dx.add(impact2Dx.sub(impact1Dx).mul(s1));
      const dz1=impact1Dz.add(impact2Dz.sub(impact1Dz).mul(s1));
      const y1=bounce1H.mul(4).mul(s1).mul(rem1);
      const rx1=bounce2SpinX.add(bounce1SpinX.sub(bounce2SpinX).mul(rem1));
      const ry1=restYaw.add(bounce1SpinZ.mul(.25).mul(rem1));
      const rz1=bounce2SpinZ.add(bounce1SpinZ.sub(bounce2SpinZ).mul(rem1));

      const dx2=impact2Dx.mul(rem2);
      const dz2=impact2Dz.mul(rem2);
      const y2=bounce2H.mul(4).mul(s2).mul(rem2);
      const rx2=rockPitch.add(bounce2SpinX.sub(rockPitch).mul(rem2));
      const rz2=rockRoll.add(bounce2SpinZ.sub(rockRoll).mul(rem2));

      const y3=bounce3H.mul(4).mul(s3).mul(float(1).sub(s3));
      const damp3=float(1).sub(s3.mul(.45));
      const rx3=rockPitch.mul(damp3).mul(cos(s3.mul(Math.PI)));
      const rz3=rockRoll.mul(damp3).mul(cos(s3.mul(Math.PI*1.15)));

      const rx4=rockPitch.negate().mul(.55).mul(env4).mul(cos(s4.mul(Math.PI*2.5)));
      const rz4=rockRoll.negate().mul(.55).mul(env4).mul(cos(s4.mul(Math.PI*2.8)));

      const offX=in0.select(dx0,in1.select(dx1,in2.select(dx2,float(0))));
      const offZ=in0.select(dz0,in1.select(dz1,in2.select(dz2,float(0))));
      const bounceY=in0.select(y0,in1.select(y1,in2.select(y2,in3.select(y3,float(0)))));
      const rotX=in0.select(rx0,in1.select(rx1,in2.select(rx2,in3.select(rx3,rx4)))).toVar();
      const rotY=in0.select(ry0,in1.select(ry1,restYaw)).toVar();
      const rotZ=in0.select(rz0,in1.select(rz1,in2.select(rz2,in3.select(rz3,rz4)))).toVar();

      // Intrinsic Y-X-Z Euler rotation around capsule center of mass (Rz -> Rx -> Ry).
      const cxr=cos(rotX),sxr=sin(rotX),cyr=cos(rotY),syr=sin(rotY),czr=cos(rotZ),szr=sin(rotZ);
      const rotateYxz=(v:THREE.Node<'vec3'>)=>{
        const x1=v.x.mul(czr).sub(v.y.mul(szr));
        const y1v=v.x.mul(szr).add(v.y.mul(czr));
        const z1=v.z;
        const y2v=y1v.mul(cxr).sub(z1.mul(sxr));
        const z2=y1v.mul(sxr).add(z1.mul(cxr));
        return vec3(x1.mul(cyr).add(z2.mul(syr)),y2v,x1.negate().mul(syr).add(z2.mul(cyr)));
      };

      const com=vec3(0,CAPSULE_COM_Y,0);
      const rotatedPoint=rotateYxz(lidPoint.sub(com)).add(com);
      normalLocal.assign(rotateYxz(lidNormal));

      // Exact rotated-box ground support lift so tilted corners kiss y = 0 cleanly.
      const rawLift=abs(cxr.mul(szr)).mul(CAPSULE_HALF_X).add(abs(cxr.mul(czr)).mul(CAPSULE_HALF_Y)).add(abs(sxr).mul(CAPSULE_HALF_Z)).sub(CAPSULE_COM_Y);
      const supportLift=prog.lessThan(1).select(max(rawLift,float(0)),float(0));
      return rotatedPoint.add(vec3(cx.add(offX),bounceY.add(supportLift),cz.add(offZ)));
    })();
    for(const surface of [this.plain,this.painted]){
      configure?.(surface);surface.userData.rendererOwned=true;surface.positionNode=position;
      surface.colorNode=attribute('boxColor','vec3');surface.opacityNode=float(1).sub(basis.x);
    }
    const paintedPanel=texture(this.paint,capsulePaintUv(STARTING_ARRIVAL_PARTS,mechanicalPaint.landing)).rgb;
    this.painted.colorNode=attribute('boxColor','vec3').mul(paintedPanel);
    const capacity=STARTING_ARRIVAL_CAPSULES*STARTING_ARRIVAL_PARTS;
    this.mesh=new BoxMesh(this.base,this.painted,capacity);this.mesh.name='starting-arrival-capsules';
    this.mesh.castShadow=true; markShadowFamily(this.mesh, 'buildings');this.mesh.receiveShadow=true;
    const centers=new THREE.InstancedBufferAttribute(new Float32Array(capacity*3),3);
    const sides=new THREE.InstancedBufferAttribute(new Float32Array(capacity),1);
    this.mesh.geometry.setAttribute('arrivalCenter',centers);this.mesh.geometry.setAttribute('arrivalLidSide',sides);
    const object=new THREE.Object3D(),color=new THREE.Color();
    for(let capsule=0;capsule<STARTING_ARRIVAL_CAPSULES;capsule++)PARTS.forEach(([x,y,z,sx,sy,sz,tint,side],part)=>{
      const index=capsule*STARTING_ARRIVAL_PARTS+part;
      object.position.set(x,y,z);object.scale.set(sx,sy,sz);object.updateMatrix();
      this.mesh.setMatrixAt(index,object.matrix);this.mesh.setColorAt(index,color.setHex(tint));sides.setX(index,side);
    });
    this.mesh.instanceMatrix.needsUpdate=this.mesh.colorBuffer.needsUpdate=sides.needsUpdate=true;
    this.mesh.activeCount=0;this.group.add(this.mesh);
    const context=currentGraphicsStyle();
    bindPersonalizedTexture(context,this.paint,mechanicalSurfacePixels);
    this.painted.roughness=.88;this.painted.metalness=.02;
    applySharedPaintSurface(this.painted,{context,base:attribute('boxColor','vec3'),pastel:this.painted.colorNode as THREE.Node<'vec3'>,faceUv:uv(),physicalFaceMask:true,personalizedGouacheTransform:body=>body.mul(paintedPanel),stroke:naturalStroke(context,this.surfaceModel.stroke)});
  }

  /** Hide while the intro cinematic holds and throws the capsules in room space.
   * Restores immediately on handoff without mutating mesh.visible or buffers. */
  setIntroSuppressed(suppressed:boolean):void {
    this.group.visible=!suppressed;
  }

  /** Align incoming ballistic throw angle with the intro thrower's position. */
  setThrowDirection(dirX:number,dirZ:number):void {
    const length=Math.hypot(dirX,dirZ);
    if(length>1e-4)this.throwDirection.value.set(dirX/length,dirZ/length);
    else this.throwDirection.value.set(0,1);
  }

  /** Renderer-only preview callers must synchronize after writing instance streams. */
  syncContours():void {}

  get presentation():Readonly<{phase:Phase;capsules:number;visible:boolean}> {
    return {phase:this.phase,capsules:this.mesh.activeCount/STARTING_ARRIVAL_PARTS,visible:this.mesh.visible};
  }

  adopt(world:World,reset=false):boolean {
    try{return this.adoptBody(world,reset);}finally{this.syncContours();}
  }
  private adoptBody(world:World,reset=false):boolean {
    const arrival=world.startingArrival;this.confirmedTick=world.tick;
    if(reset){this.key='';this.cellsKey='';this.coreCells.clear();this.coreOpenings.clear();}
    const core=arrival?.profile===CORE_STARTING_ARRIVAL_PROFILE_256?arrival:undefined;this.coreArrival.value=core?1:0;
    if(!arrival){
      const changed=this.mesh.activeCount>0;this.key='';this.cellsKey='';this.phase='none';this.fadeUntil=undefined;this.coreCells.clear();this.coreOpenings.clear();
      if(changed||reset){this.mesh.activeCount=0;this.revision++;}return changed;
    }
    // The durable receipt remains in saves. Once its short animation is over,
    // ordinary snapshots do not build keys, arrays or retained-pose work.
    if(arrival.phase==='opened'&&world.tick>=arrival.openedAt+STARTING_ARRIVAL_OPENING_TICKS){
      const changed=this.mesh.activeCount>0;
      if(changed||reset||this.phase!=='retired'){
        this.key='retired';this.mesh.activeCount=0;this.phase='retired';this.fadeUntil=undefined;this.coreCells.clear();this.coreOpenings.clear();this.revision++;
      }return changed;
    }
    const rows:{cell:Cell;clock:number}[]=[];
    if(core){
      const opened=core.phase==='opened'?core.cells:core.openedCells;
      // Removal may be destruction. Only an actual opened cell authorizes a
      // visual receipt, at its confirmed adoption tick. Pending saves have no
      // per-cell opening timestamps, so already opened cells are not replayed.
      const restoreReceipt=core.phase==='opened'&&this.coreCells.size===0&&this.coreOpenings.size===0&&this.key==='';
      for(const cell of opened){const key=`${cell.x}:${cell.z}`;
        if((this.coreCells.has(key)||restoreReceipt)&&!this.coreOpenings.has(key))this.coreOpenings.set(key,{cell:{...cell},openedAt:core.phase==='opened'?core.openedAt:world.tick});
      }
      this.coreCells.clear();
      if(core.phase!=='opened')for(const pod of core.pods){
        this.coreCells.add(`${pod.cell.x}:${pod.cell.z}`);
        rows.push({cell:pod.cell,clock:pod.phase==='incoming'&&pod.remainingCore>0?pod.fallCore/10:0});
      }
      for(const [key,receipt] of this.coreOpenings){
        if(world.tick>=receipt.openedAt+STARTING_ARRIVAL_OPENING_TICKS)this.coreOpenings.delete(key);
        else rows.push({cell:receipt.cell,clock:-(receipt.openedAt+1)});
      }
    }else {
      this.coreCells.clear();this.coreOpenings.clear();
      for(const cell of arrival.phase==='opened'?arrival.cells:arrival.pods.map(pod=>pod.cell))rows.push({cell,clock:0});
    }
    const cellsKey=rows.map(({cell,clock})=>`${cell.x}:${cell.z}:${clock}`).join('|');
    const key=`${arrival.phase}:${arrival.start}:${arrival.landAt}:${arrival.openAt}:${arrival.phase==='opened'?arrival.openedAt:''}:${cellsKey}`;
    if(key===this.key)return false;
    this.key=key;this.revision++;this.tick.value=world.tick;
    this.times.value.set(arrival.start,arrival.landAt);this.landed.value=arrival.phase==='incoming'?0:1;
    this.opening.value.set(arrival.phase==='opened'?arrival.openedAt:0,arrival.phase==='opened'?1:0);
    this.fadeUntil=arrival.phase==='opened'?arrival.openedAt+STARTING_ARRIVAL_OPENING_TICKS:undefined;
    this.phase=arrival.phase==='opened'?'opening':arrival.phase;
    if(cellsKey!==this.cellsKey){
      this.cellsKey=cellsKey;const centers=this.mesh.geometry.getAttribute('arrivalCenter') as THREE.InstancedBufferAttribute;
      this.mesh.boundingSphere.makeEmpty();
      rows.forEach(({cell,clock},capsule)=>{
        for(let part=0;part<STARTING_ARRIVAL_PARTS;part++)centers.setXYZ(capsule*STARTING_ARRIVAL_PARTS+part,cell.x,clock,cell.z);
        this.mesh.boundingSphere.union(new THREE.Sphere(new THREE.Vector3(cell.x,18,cell.z),38));
      });centers.needsUpdate=true;
    }
    this.mesh.activeCount=rows.length*STARTING_ARRIVAL_PARTS;
    return true;
  }

  present(tick:number,confirmedTick=this.confirmedTick):boolean {
    try{return this.presentBody(tick,confirmedTick);}finally{this.syncContours();}
  }
  private presentBody(tick:number,confirmedTick:number):boolean {
    if(!this.mesh.activeCount)return false;
    // Scene supplies the latest received confirmed frontier. Its bounded shared
    // timeline may be fractionally ahead of the last applied scene snapshot.
    // Standalone callers retain the adopted-tick guard; no wall clock advances.
    this.tick.value=Math.min(tick,confirmedTick);
    if(this.fadeUntil!==undefined&&this.tick.value>=this.fadeUntil){
      this.mesh.activeCount=0;this.phase='retired';this.fadeUntil=undefined;this.coreCells.clear();this.coreOpenings.clear();this.revision++;return true;
    }
    return false;
  }

  setTexturesEnabled(enabled:boolean):void {if(enabled!==this.texturesEnabled){this.texturesEnabled=enabled;this.mesh.material=enabled?this.painted:this.plain;this.syncContours();}}

  prepareForCompile():()=>void {
    const mesh=this.mesh,visible=mesh.visible,culled=mesh.frustumCulled,count=mesh.activeCount,revision=this.revision;
    const buffer=mesh.instanceMatrix,first=count===0?buffer.array.slice(0,16):undefined;
    if(first){buffer.array.fill(0,0,16);buffer.array[15]=1;buffer.needsUpdate=true;mesh.activeCount=1;}
    const version=buffer.version;mesh.visible=true;mesh.frustumCulled=false;this.syncContours();
    return()=>{
      mesh.frustumCulled=culled;if(mesh.instanceMatrix!==buffer||buffer.version!==version)return;
      if(first){buffer.array.set(first,0);buffer.needsUpdate=true;}
      if(this.revision===revision){mesh.activeCount=count;mesh.visible=visible;}
      this.syncContours();
    };
  }

  dispose():void {this.mesh.removeFromParent();this.mesh.dispose();this.surfaceModel.dispose();this.plain.dispose();this.painted.dispose();this.paint.dispose();this.coreCells.clear();this.coreOpenings.clear();this.group.clear();}
}
