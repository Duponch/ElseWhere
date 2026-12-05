import * as THREE from 'three/webgpu';
import type {Placement} from '../primitives';
import {cylinderShape,taperShape,type PropShape} from './prop-shapes';

/** Reference material class of an authored part. Only the model is kept: the
 * game paints every part with its own Pastel/Gouache surfaces. The class
 * still decides which parts take the structure's stuff colour and how the
 * reference's screens, glass and lights read without their textures. */
export type PartMaterial='matte'|'wood'|'metal'|'emissive'|'glass'|'solar'|'hazard'|'bp'|'screen'|'radar'|'vitals'|'tv'|'chess';
export interface PartOptions {pos?:readonly number[];rot?:readonly number[];scale?:readonly number[];mat?:PartMaterial;edges?:boolean;edgeAngle?:number;stuff?:boolean}
export interface ModelPart {readonly shape:PropShape|undefined;readonly matrix:THREE.Matrix4;readonly color:number;readonly mat:PartMaterial;readonly stuff:boolean}

const euler=new THREE.Euler(),quaternion=new THREE.Quaternion(),position=new THREE.Vector3(),scale=new THREE.Vector3();
const FLIP=new THREE.Matrix4().makeRotationX(Math.PI);

/** Same calls as the reference page (box, cyl, cone, taper, ico, oct, dod,
 * tor, anim), recorded as resident primitives in model space: x across the
 * footprint, z along it (front towards +z), y up, 1 unit per cell. */
export class ModelBuilder {
  readonly parts:ModelPart[]=[];
  /** `animated:false` leaves out the reference's animated groups, when the
   * game draws that motion with its own layer (flames, rotors). */
  constructor(private readonly origin:readonly [number,number,number]=[0,0,0],private readonly animated=true){}

  private base(opts:PartOptions={}):THREE.Matrix4 {
    const p=opts.pos??[0,0,0],r=opts.rot??[0,0,0],s=opts.scale??[1,1,1];
    position.set(p[0]!+this.origin[0],p[1]!+this.origin[1],p[2]!+this.origin[2]);
    quaternion.setFromEuler(euler.set(r[0]!,r[1]!,r[2]!,'XYZ'));scale.set(s[0]!,s[1]!,s[2]!);
    return new THREE.Matrix4().compose(position,quaternion,scale);
  }
  private push(shape:PropShape|undefined,matrix:THREE.Matrix4,color:number,opts:PartOptions={}):void {
    const mat=opts.mat??'matte';
    this.parts.push({shape,matrix,color,mat,stuff:opts.stuff??mat==='wood'});
  }

  box(w:number,h:number,d:number,color:number,opts?:PartOptions):void {
    this.push(undefined,this.base(opts).multiply(new THREE.Matrix4().makeScale(w,h,d)),color,opts);
  }
  cyl(rt:number,rb:number,h:number,seg:number,color:number,opts?:PartOptions):void {
    let matrix=this.base(opts),top=rt,bottom=rb;
    // The resident frustums narrow upwards. A wider top is the same solid
    // turned over; a pointed bottom is a turned cone.
    if(bottom<=1e-6||top/bottom>2.2){matrix=matrix.multiply(FLIP);[top,bottom]=[bottom,top];}
    if(bottom<=1e-6)return;
    this.push(cylinderShape(seg,top/bottom),matrix.multiply(new THREE.Matrix4().makeScale(bottom*2,h,bottom*2)),color,opts);
  }
  cone(r:number,h:number,seg:number,color:number,opts?:PartOptions):void {this.cyl(0,r,h,seg,color,opts);}
  taper(wt:number,dt:number,wb:number,db:number,h:number,color:number,opts?:PartOptions):void {
    const ratio=Math.sqrt((wt/wb)*(dt/db));
    this.push(taperShape(ratio),this.base(opts).multiply(new THREE.Matrix4().makeScale(wb,h,db)),color,opts);
  }
  ico(r:number,_detail:number,color:number,opts?:PartOptions):void {this.push('prop-ico',this.base(opts).multiply(new THREE.Matrix4().makeScale(r*2,r*2,r*2)),color,opts);}
  oct(r:number,color:number,opts?:PartOptions):void {this.push('prop-oct',this.base(opts).multiply(new THREE.Matrix4().makeScale(r*2,r*2,r*2)),color,opts);}
  dod(r:number,color:number,opts?:PartOptions):void {this.push('prop-dod',this.base(opts).multiply(new THREE.Matrix4().makeScale(r*2,r*2,r*2)),color,opts);}
  /** A ring of flat segments in the XY plane, like the reference torus. */
  tor(r:number,tube:number,_rs:number,ts:number,color:number,opts?:PartOptions):void {
    const s=opts?.scale,uniform=s?Math.cbrt(Math.abs(s[0]!*s[1]!*s[2]!)):1;
    const ring=this.base({...opts,scale:[uniform,uniform,uniform]}),n=Math.max(6,Math.min(10,ts)),length=2*r*Math.sin(Math.PI/n)*1.12;
    for(let i=0;i<n;i++){
      const a=i/n*Math.PI*2;
      const segment=new THREE.Matrix4().compose(position.set(Math.cos(a)*r,Math.sin(a)*r,0),quaternion.setFromEuler(euler.set(0,0,a+Math.PI/2)),scale.set(length,tube*2,tube*2));
      this.push(undefined,ring.clone().multiply(segment),color,opts);
    }
  }
  /** Animated groups of the reference are kept in their rest pose; the
   * reference animation callback is accepted and not run. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  anim(pivot:readonly number[],build:(sub:ModelBuilder)=>void,_animate?:(...args:any[])=>void):void {
    if(!this.animated)return;
    const sub=new ModelBuilder([this.origin[0]+pivot[0]!,this.origin[1]+pivot[1]!,this.origin[2]+pivot[2]!]);
    build(sub);this.parts.push(...sub.parts);
  }
}

/** State of a placed structure read by its new model. */
export interface PartState {
  /** Structure's stuff colour, for parts made of it. */
  readonly stuff:number|undefined;
  /** Authored colours that represent the structure's own material. */
  readonly stuffColors?:ReadonlySet<number>;
  /** False when a powered structure is off: lights and screens go dark. */
  readonly lit:boolean;
}
const GLOWING:ReadonlySet<PartMaterial>=new Set(['emissive','screen','radar','vitals','tv']);

/** Neutral reading of the reference's textured materials, painted like
 * every other part of the game. */
const SCREEN_COLORS:Partial<Record<PartMaterial,number>>={screen:0x2d6874,radar:0x245c4b,vitals:0x234f40,tv:0x8eb2c1,solar:0x345673,hazard:0xd9a126,bp:0xefe5cf,chess:0xd8cfb9};
function partColor(part:ModelPart,state:PartState):number {
  const color=litColor(part);
  if(!state.lit&&GLOWING.has(part.mat))return new THREE.Color(color).multiplyScalar(.3).lerp(new THREE.Color(0x3a4046),.5).getHex();
  const stuff=state.stuff;
  if((part.stuff||state.stuffColors?.has(part.color))&&stuff!==undefined){
    // Same light/dark relief as the authored part, in the actual stuff. The
    // relief is read on the authored sRGB values: wood references are
    // mid-dark, stone ones light; each part keeps its own brightness ratio.
    const reference=part.stuff?.38:srgbLuminance([...state.stuffColors!][0]!);
    const factor=Math.max(.45,Math.min(1.35,srgbLuminance(part.color)/reference));
    return scaleSrgb(stuff,factor);
  }
  return color;
}
function srgbLuminance(hex:number):number {return (.299*(hex>>16&255)+.587*(hex>>8&255)+.114*(hex&255))/255;}
function scaleSrgb(hex:number,factor:number):number {
  const channel=(shift:number)=>Math.min(255,Math.round((hex>>shift&255)*factor));
  return channel(16)<<16|channel(8)<<8|channel(0);
}
function litColor(part:ModelPart):number {
  const fixed=SCREEN_COLORS[part.mat];
  if(fixed!==undefined&&part.color===0xffffff)return fixed;
  if(part.mat==='glass')return new THREE.Color(part.color).lerp(new THREE.Color(0xdcecf2),.55).getHex();
  return part.color;
}

const world=new THREE.Matrix4(),placed=new THREE.Matrix4(),order=new THREE.Euler();
/** Write a model's parts at a structure: boxes join the furniture batch,
 * other primitives the shape batch. */
export function placeModel(parts:readonly ModelPart[],x:number,y:number,z:number,rotationY:number,targetId:number|undefined,state:PartState,boxes:Placement[],shapes:Placement[]):void {
  world.compose(position.set(x,y,z),quaternion.setFromEuler(euler.set(0,rotationY,0)),scale.set(1,1,1));
  for(const part of parts){
    placed.multiplyMatrices(world,part.matrix).decompose(position,quaternion,scale);
    order.setFromQuaternion(quaternion,'YXZ');
    const p:Placement={x:position.x,y:position.y,z:position.z,sx:scale.x,sy:scale.y,sz:scale.z,color:partColor(part,state),targetId};
    if(Math.abs(order.x)>1e-6)p.rx=order.x;
    if(Math.abs(order.y)>1e-6)p.ry=order.y;
    if(Math.abs(order.z)>1e-6)p.rz=order.z;
    // Batches turn in YXZ order; offline portraits need to know it.
    if(p.rx!==undefined||p.rz!==undefined)p.yxz=true;
    if(part.shape){p.shape=part.shape;shapes.push(p);}else boxes.push(p);
  }
}
