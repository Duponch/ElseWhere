import { Euler, Matrix4, Quaternion, Sphere, Vector3, type Group } from 'three/webgpu';
import type { Structure, World } from '../sim/types';
import { miniTurretTargets, miniTurretView } from '../sim/mini-turret-presentation';
import { isPowerActive } from '../sim/power-rules';
import { BoxMesh } from './BoxMesh';
import type { BoxBatches } from './BoxBatches';
import { hasAimingTurretModel, hasTurretModel, miniTurretFacing, miniTurretTopColor, miniTurretTopPartsForStructure, turretFootprintCenter, projectileGunTurret, type TurretTopView } from './mini-turret-parts';
import type { Placement } from './primitives';
import type { AnimationDetail,AnimationSampleHandle } from './AnimationDetail';
import { drawsNewModel } from './new-assets/catalog';
import { isNewTurretKind, newTurretHeadParts } from './new-assets/turret-heads';

/** Where a turret layer reads its heads. The historical heads turn by yaw and
 * pitch; the new asset set's heads keep their full authored rotation. */
export interface TurretHeadSource {
  readonly key:string;
  includes(s:Structure):boolean;
  /** Head parts at rest (facing +z) for this view. */
  parts(s:Structure,view:TurretTopView):Placement[];
  readonly fullRotation:boolean;
}
export const CLASSIC_TURRET_HEADS:TurretHeadSource={key:'turret-top',fullRotation:false,
  includes:s=>hasTurretModel(s.kind)&&!drawsNewModel(s),parts:(s,view)=>miniTurretTopPartsForStructure(s,view,0)};
export const NEW_TURRET_HEADS:TurretHeadSource={key:'turret-top-new',fullRotation:true,
  includes:s=>isNewTurretKind(s.kind)&&drawsNewModel(s),parts:(s,view)=>newTurretHeadParts(s,turretFootprintCenter(s),view.active)};

type LocalPart = { x:number;y:number;z:number;sx:number;sy:number;sz:number;ry:number;cos:number;sin:number;pitchCos:number;pitchSin:number;local?:Matrix4 };
const headMatrix=new Matrix4(),headStep=new Matrix4(),headOut=new Matrix4(),headQuaternion=new Quaternion(),headEuler=new Euler(),headPosition=new Vector3(),headScale=new Vector3();
type Pose = {
  id:number;x:number;z:number;color:number;angle:number;target:number;seen:number;moving:boolean;
  parts:LocalPart[];placed:Placement[];start:number;queued:number;range:{start:number;count:number};radius:number;
  sample?:AnimationSampleHandle;sampledAt:number;recoil:number;lastShot:number;
};
const EPSILON=1e-5;
const RESPONSE_SECONDS=.055;
export function miniTurretShortAngle(from:number,to:number):number {return Math.atan2(Math.sin(to-from),Math.cos(to-from));}

/** One resident top batch. Adoption captures primitive goals and model changes;
 * RAF only touches matrices for heads that are still turning. No World, actor,
 * material, colour, rebuilt model or per-frame target census is retained. */
export class MiniTurretLayer {
  private readonly byId=new Map<number,Pose>();
  private poses:Pose[]=[];
  private readonly moving:Pose[]=[];
  private generation=0;
  private uploadGeneration=0;
  private resident=false;
  private mesh:BoxMesh|undefined;
  private readonly fullRange={start:0,count:0};
  private readonly bound=new Sphere(new Vector3(),0);
  constructor(private readonly detail?:AnimationDetail,private readonly source:TurretHeadSource=CLASSIC_TURRET_HEADS){}

  update(world:World,group:Group,batches:BoxBatches,reset=false):boolean {
    if(reset){this.byId.clear();this.poses=[];this.moving.length=0;this.resident=false;this.mesh=undefined;}
    const generation=++this.generation,order:Pose[]=[];
    let targets:ReturnType<typeof miniTurretTargets>|undefined,rebuild=reset,changed=false;
    const shots=new Map<number,number>();
    for(const projectile of world.projectiles??[]){
      if(Math.ceil(projectile.emittedAtCore/10)!==world.tick||!projectileGunTurret(projectile))continue;
      const owner=projectile.flight.launcherKey;
      if(owner.startsWith('structure:'))shots.set(Number(owner.slice(10)),projectile.id);
    }
    for(const structure of world.structures){
      if(!this.source.includes(structure))continue;
      if(hasAimingTurretModel(structure.kind))targets??=miniTurretTargets(world);
      const view=(targets&&miniTurretView(world,structure,targets))??{
        active:structure.kind==='mortar'||isPowerActive(structure),holdFire:false,shots:1,aim:null,
      };
      const target=miniTurretFacing(structure,view),color=miniTurretTopColor(view);
      let pose=this.byId.get(structure.id);
      if(!pose){
        pose=this.createPose(structure,view,target,generation);pose.lastShot=shots.get(pose.id)??0;
        this.byId.set(pose.id,pose);rebuild=true;
      }else{
        pose.seen=generation;
        const {x,z}=turretFootprintCenter(structure);
        if(pose.x!==x||pose.z!==z){pose.x=x;pose.z=z;pose.angle=target;if(pose.sample)this.detail?.invalidate(pose.sample);rebuild=true;}
        if(pose.color!==color){this.captureParts(pose,structure,view);rebuild=true;}
        if(pose.target!==target){pose.target=target;changed=true;}
        const shot=shots.get(pose.id);
        if(shot!==undefined&&shot!==pose.lastShot){
          pose.lastShot=shot;pose.recoil=structure.kind==='mini-turret'?.06:.12;changed=true;
        }
        if((pose.recoil>EPSILON||Math.abs(miniTurretShortAngle(pose.angle,target))>EPSILON)&&!pose.moving){pose.moving=true;this.moving.push(pose);}
      }
      if(this.poses[order.length]!==pose)rebuild=true;
      order.push(pose);
    }
    if(order.length!==this.poses.length)rebuild=true;
    for(const [id,pose] of this.byId)if(pose.seen!==generation){this.byId.delete(id);rebuild=true;}
    // Remove retired poses at adoption, so the frame loop has only live heads.
    for(let i=0;i<this.moving.length;){
      const pose=this.moving[i]!;
      if(pose.seen===generation){i++;continue;}
      pose.moving=false;this.moving[i]=this.moving.at(-1)!;this.moving.pop();
    }
    this.poses=order;
    if(!order.length&&!this.resident)return false;
    if(!rebuild)return changed;
    const parts:Placement[]=[];
    for(const pose of order){
      pose.start=parts.length;pose.range.start=pose.start*16;pose.range.count=pose.parts.length*16;
      this.placeParts(pose);parts.push(...pose.placed);
    }
    batches.set(group,this.source.key,parts);this.resident=true;
    const mesh=group.getObjectByName(this.source.key);
    this.mesh=mesh instanceof BoxMesh?mesh:undefined;
    // Full authored rotations are written as matrices, not decomposed.
    if(this.mesh&&this.source.fullRotation)for(const pose of order)this.writePose(pose,this.mesh);
    if(this.mesh){
      // An all-angle sphere is established once; aiming cannot move the batch
      // outside its culling bound or require an O(all instances) sphere fold.
      this.mesh.boundingSphere.makeEmpty();
      for(const pose of order){this.bound.center.set(pose.x,1.04,pose.z);this.bound.radius=pose.radius+.12;this.mesh.boundingSphere.union(this.bound);}
      const matrix=this.mesh.instanceMatrix;
      matrix.clearUpdateRanges();this.fullRange.count=parts.length*16;
      if(this.fullRange.count)matrix.updateRanges.push(this.fullRange);
      this.uploadGeneration++;
    }
    return true;
  }

  /** Returns whether a caster matrix changed, for the existing shadow cache.
   * Pause settles once to the authoritative goal; reset/load is immediate in
   * update. Range objects and matrices are reused, even while culled. */
  present(dt:number,paused=false):boolean {
    const mesh=this.mesh;if(!mesh||!this.moving.length||(!paused&&(!Number.isFinite(dt)||dt<=0)))return false;
    const matrix=mesh.instanceMatrix;
    if(matrix.updateRanges.length===0)this.uploadGeneration++;
    const full=matrix.updateRanges[0]===this.fullRange;
    const blend=paused?1:-Math.expm1(-Math.min(dt,.05)/RESPONSE_SECONDS);
    let changed=false;
    for(let i=0;i<this.moving.length;){
      const pose=this.moving[i]!;
      if(pose.sample&&!this.detail!.shouldSample(pose.sample,pose.x,1.04,pose.z)){i++;continue;}
      const elapsed=this.detail&&pose.sample?.level===1?Math.max(0,(this.detail.now-pose.sampledAt)/1000):dt;
      if(this.detail)pose.sampledAt=this.detail.now;
      const poseBlend=pose.sample?.level===1&&!paused?-Math.expm1(-elapsed/RESPONSE_SECONDS):blend;
      const delta=miniTurretShortAngle(pose.angle,pose.target);
      if(paused||Math.abs(delta)<EPSILON)pose.angle=pose.target;
      else pose.angle+=delta*poseBlend;
      if(paused)pose.recoil=0;
      this.writePose(pose,mesh);changed=true;
      pose.recoil=paused?0:pose.recoil*Math.exp(-Math.max(elapsed,.001)/.045);
      pose.moving=!paused&&(Math.abs(delta)>=EPSILON||pose.recoil>=EPSILON);
      if(!pose.moving&&pose.recoil>0){pose.recoil=0;this.writePose(pose,mesh);}
      if(!full&&pose.queued!==this.uploadGeneration){
        // WebGL merges adjacent ranges in place. Restore this head's own span
        // only after that upload has cleared the queue, never while culled.
        pose.range.start=pose.start*16;pose.range.count=pose.parts.length*16;
        matrix.updateRanges.push(pose.range);pose.queued=this.uploadGeneration;
      }
      if(pose.moving){i++;continue;}
      this.moving[i]=this.moving.at(-1)!;this.moving.pop();
    }
    if(changed){matrix.needsUpdate=true;mesh.commitOwnedOpaque435();}
    return changed;
  }

  private createPose(structure:Structure,view:TurretTopView,angle:number,seen:number):Pose {
    const pose:Pose={id:structure.id,...turretFootprintCenter(structure),color:miniTurretTopColor(view),angle,target:angle,seen,moving:false,
      parts:[],placed:[],start:0,queued:-1,range:{start:0,count:0},radius:0,sample:this.detail?.createHandle(),sampledAt:this.detail?.now??0,recoil:0,lastShot:0};
    this.captureParts(pose,structure,view);return pose;
  }
  private captureParts(pose:Pose,structure:Structure,view:TurretTopView):void {
    pose.color=miniTurretTopColor(view);pose.radius=0;
    const parts=this.source.parts(structure,view),full=this.source.fullRotation;
    pose.parts=parts.map(part=>{
      const x=part.x-pose.x,z=part.z-pose.z,sx=part.sx??1,sy=part.sy??1,sz=part.sz??1;
      pose.radius=Math.max(pose.radius,Math.hypot(x,part.y-1.04,z)+Math.hypot(sx,sy,sz)/2);
      const ry=part.ry??0,pitch=part.rx??0;
      const local=full?new Matrix4().compose(headPosition.set(x,part.y,z),headQuaternion.setFromEuler(headEuler.set(part.rx??0,ry,part.rz??0,'YXZ')),headScale.set(sx,sy,sz)):undefined;
      return {x,y:part.y,z,sx,sy,sz,ry,cos:Math.cos(ry),sin:Math.sin(ry),pitchCos:Math.cos(pitch),pitchSin:Math.sin(pitch),...local?{local}:{}};
    });
    pose.placed=parts;
  }
  private placeParts(pose:Pose):void {
    const sin=Math.sin(pose.angle),cos=Math.cos(pose.angle);
    for(let i=0;i<pose.parts.length;i++){
      const local=pose.parts[i]!,part=pose.placed[i]!;
      part.x=pose.x+cos*local.x+sin*(local.z-pose.recoil);part.z=pose.z-sin*local.x+cos*(local.z-pose.recoil);part.ry=pose.angle+local.ry;
    }
  }
  private writePose(pose:Pose,mesh:BoxMesh):void {
    const sin=Math.sin(pose.angle),cos=Math.cos(pose.angle),array=mesh.instanceMatrix.array;
    if(this.source.fullRotation){
      // Head frame: footprint centre, current aim, recoil along the barrel.
      headMatrix.makeRotationY(pose.angle).setPosition(pose.x-sin*pose.recoil,0,pose.z-cos*pose.recoil);
      for(let i=0;i<pose.parts.length;i++){
        const local=pose.parts[i]!.local;if(!local)continue;
        headOut.multiplyMatrices(headMatrix,local).toArray(array,(pose.start+i)*16);
      }
      return;
    }
    for(let i=0;i<pose.parts.length;i++){
      const part=pose.parts[i]!,offset=(pose.start+i)*16,c=cos*part.cos-sin*part.sin,s=sin*part.cos+cos*part.sin;
      array[offset]=c*part.sx;array[offset+1]=0;array[offset+2]=-s*part.sx;array[offset+3]=0;
      array[offset+4]=s*part.pitchSin*part.sy;array[offset+5]=part.pitchCos*part.sy;array[offset+6]=c*part.pitchSin*part.sy;array[offset+7]=0;
      array[offset+8]=s*part.pitchCos*part.sz;array[offset+9]=-part.pitchSin*part.sz;array[offset+10]=c*part.pitchCos*part.sz;array[offset+11]=0;
      const z=part.z-pose.recoil;
      array[offset+12]=pose.x+cos*part.x+sin*z;array[offset+13]=part.y;array[offset+14]=pose.z-sin*part.x+cos*z;array[offset+15]=1;
    }
  }
}
