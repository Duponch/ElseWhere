import * as THREE from 'three/webgpu';
import {attribute,float,normalView,positionLocal,positionViewDirection,uint,vec3} from 'three/tsl';
import {pawnPresentationPose,type PresentationPoseClock} from './pawn-presentation';
import {actorExplorationMaterial256} from './ExplorationMask256';

const channels=['aFrom','aTo','aTravel'] as const;
const instanceAttributes=[...channels,'aRadius','aPawnSlot'] as const;

/** One translucent shell of painted facets per wearer, submitted together.
 * The shared pose clock follows the same travel edge as the body on the GPU. */
export class ShieldBeltLayer396 {
  private readonly geometry=new THREE.InstancedBufferGeometry();
  private readonly material=new THREE.MeshBasicNodeMaterial({
    color:0x9ad9ca,transparent:true,depthWrite:false,side:THREE.FrontSide,
  });
  private readonly mesh=new THREE.Mesh(this.geometry,this.material);
  private capacity=0;
  private count=0;
  constructor(parent:THREE.Group,clock:PresentationPoseClock,configure?:(material:THREE.NodeMaterial)=>void){
    const facets=new THREE.IcosahedronGeometry(1,1);
    for(const name of ['position','normal'] as const)this.geometry.setAttribute(name,facets.getAttribute(name));
    facets.dispose();
    const pose=pawnPresentationPose(clock,uint(attribute('aPawnSlot','float')));
    this.material.positionNode=positionLocal.mul(attribute('aRadius','float')).add(pose.xyz).add(vec3(0,.71,0));
    const rim=normalView.dot(positionViewDirection).abs().oneMinus();
    this.material.opacityNode=float(.13).add(rim.mul(rim).mul(.32));
    configure?.(actorExplorationMaterial256(this.material));
    this.mesh.name='bulles des ceintures boucliers';
    this.mesh.visible=false;
    this.mesh.frustumCulled=false;
    this.geometry.instanceCount=0;
    parent.add(this.mesh);
  }
  begin(maximum:number):void {
    this.count=0;
    if(maximum<=this.capacity)return;
    this.capacity=Math.max(4,Math.ceil(maximum*1.5));
    for(const name of channels)this.geometry.setAttribute(name,new THREE.InstancedBufferAttribute(new Float32Array(this.capacity*4),4).setUsage(THREE.DynamicDrawUsage));
    this.geometry.setAttribute('aRadius',new THREE.InstancedBufferAttribute(new Float32Array(this.capacity),1).setUsage(THREE.DynamicDrawUsage));
    this.geometry.setAttribute('aPawnSlot',new THREE.InstancedBufferAttribute(new Float32Array(this.capacity),1).setUsage(THREE.DynamicDrawUsage));
  }
  add(source:THREE.BufferGeometry,pawnSlot:number,energy:number):void {
    const slot=this.count++;
    for(const name of channels){
      const a=source.getAttribute(name);
      this.geometry.getAttribute(name).setXYZW(slot,a.getX(pawnSlot),a.getY(pawnSlot),a.getZ(pawnSlot),a.getW(pawnSlot));
    }
    this.geometry.getAttribute('aRadius').setX(slot,.60+.175*Math.min(1,energy));
    this.geometry.getAttribute('aPawnSlot').setX(slot,pawnSlot);
  }
  end():void {
    this.mesh.visible=this.count>0;
    this.geometry.instanceCount=this.count;
    if(this.count===0)return;
    for(const name of instanceAttributes){
      const attribute=this.geometry.getAttribute(name) as THREE.InstancedBufferAttribute;
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0,this.count*attribute.itemSize);
      attribute.needsUpdate=true;
    }
  }
  clear():void {this.count=0;this.end();}
  dispose():void {this.mesh.removeFromParent();this.geometry.dispose();this.material.dispose();}
}
