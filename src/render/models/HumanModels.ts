/** Shared human bind models. Geometry and face-stroke provenance depend only
 * on resident model features; texture styles and palette rows never enter keys. */
import * as THREE from 'three/webgpu';
import {origamiHumanGeometry} from '../origami/human-geometry';
import {indexExactStaticVertices} from '../origami/static-index';
import {compileFaceStrokeTable,type FaceStrokeTable} from '../surfaces/FaceStrokeTable';

/** hats353: the schema 353 cowboy and bowler hats, added once one is worn. */
export interface HumanModelFeatures {readonly smithing:boolean;readonly mace:boolean;readonly longsword:boolean;readonly spear:boolean;readonly hats353?:boolean;readonly utility417?:boolean}
export interface HumanModel {readonly key:string;readonly strokes:FaceStrokeTable;readonly cpuBytes:number;createGeometry():THREE.InstancedBufferGeometry;assertCurrent():void}
type HumanModelEntry={model:HumanModel;master:THREE.InstancedBufferGeometry};
class HumanModelBudgetRefusal extends Error {}
const modelKey=(features:HumanModelFeatures)=>JSON.stringify(['shared-human-model-v1',features.smithing,features.mace,features.longsword,features.spear,...features.hats353?['hats353']:[],...features.utility417?['utility417']:[]]);

/** Optional physical wear is an effect of the existing bind model. No cache
 * survives wear0, and no style identity participates in its preparation. */
export function createHumanWearGeometry(features:HumanModelFeatures):THREE.InstancedBufferGeometry{
 const source=origamiHumanGeometry(features.smithing,features.mace,features.longsword,features.spear,true,true,!!features.hats353,!!features.utility417),wear=source.userData.origamiWear as THREE.InstancedBufferGeometry|undefined;
 try{
  if(!wear)throw Error('Actual human physical-wear source missing');
  const count=wear.getAttribute('position').count,values=new Float32Array(count*19),packed=new THREE.InterleavedBuffer(values,19),result=new THREE.InstancedBufferGeometry();
  for(const[name,size,offset]of [['position',3,0],['normal',3,3],['color',3,6],['boneId',1,9],['dye',1,10],['origamiMaterialProfile',1,11],['bindPivot',4,13],['uv',2,17]] as const){const a=wear.getAttribute(name);for(let v=0;v<count;v++)for(let c=0;c<size;c++)values[v*19+offset+c]=a.getComponent(v,c);result.setAttribute(name,new THREE.InterleavedBufferAttribute(packed,size,offset));}
  // The paired triangles of a physical strip share their diagonal even
  // after expansion. Keep the authored order and shade those two vertices once.
  const indices=count>65535?new Uint32Array(count):new Uint16Array(count);
  for(let i=0;i<count;i+=6){
   indices[i]=i;indices[i+1]=i+1;indices[i+2]=i+2;indices[i+3]=i;indices[i+4]=i+2;indices[i+5]=i+5;
  }
  result.setIndex(new THREE.BufferAttribute(indices,1));
  result.setAttribute('pawnRigTraits',new THREE.InterleavedBufferAttribute(packed,4,9));result.setAttribute('origamiPaintUv',result.getAttribute('uv'));result.userData={...wear.userData};result.instanceCount=0;return result;
 }finally{source.dispose();wear?.dispose();const lines=source.userData.origamiLines;if(lines instanceof THREE.BufferGeometry)lines.dispose();}
}
function byteSize(g:THREE.BufferGeometry){const buffers=new Set<ArrayBufferLike>();for(const a of Object.values(g.attributes))buffers.add(a.array.buffer);if(g.index)buffers.add(g.index.array.buffer);return[...buffers].reduce((n,b)=>n+b.byteLength,0);}
export class HumanModels {
 private readonly entries=new Map<string,HumanModelEntry>();private prepared?:HumanModelEntry;private bytes=0;private closed=false;
 constructor(private readonly maxCpuBytes=64*1024*1024){if(!Number.isSafeInteger(maxCpuBytes)||maxCpuBytes<1)throw Error('Explicit shared-human model budget required');}
 get(features:HumanModelFeatures):HumanModel{
  if(this.closed)throw Error('Shared human model library retired');const key=modelKey(features),cached=this.entries.get(key);if(cached)return cached.model;
  const prepared=this.prepared?.model.key===key?this.prepared:undefined;
  if(prepared)this.prepared=undefined;else this.retirePrepared();
  const entry=prepared??this.build(key,features);
  this.entries.set(key,entry);this.bytes+=entry.model.cpuBytes;return entry.model;
 }
 /** One detached, exact model. A different first extension releases it before
  * admission so speculation cannot consume the budget of a real model. */
 prepare(features:HumanModelFeatures):HumanModel|undefined{
  if(this.closed)throw Error('Shared human model library retired');
  const key=modelKey(features),cached=this.entries.get(key)??this.prepared;
  if(cached?.model.key===key)return cached.model;
  this.retirePrepared();
  try{this.prepared=this.build(key,features);return this.prepared.model;}
  catch(error){if(!(error instanceof HumanModelBudgetRefusal))throw error;return undefined;}
 }
 private disposeEntry({model,master}:HumanModelEntry,errors:unknown[]):void{
  try{master.dispose();}catch(error){errors.push(error);}
  try{model.strokes.dispose();}catch(error){errors.push(error);}
 }
 private retirePrepared():void{
  const entry=this.prepared;if(!entry)return;
  this.prepared=undefined;const errors:unknown[]=[];this.disposeEntry(entry,errors);
  if(errors.length)throw new AggregateError(errors,'Prepared human model cleanup failed');
 }
 private build(key:string,features:HumanModelFeatures):HumanModelEntry{
  const source=origamiHumanGeometry(features.smithing,features.mace,features.longsword,features.spear,false,false,!!features.hats353,!!features.utility417);let strokes:FaceStrokeTable|undefined,geometry:THREE.InstancedBufferGeometry|undefined,delivered=false;
  try{
   indexExactStaticVertices(source);
   const pivot=source.getAttribute('bindPivot') as THREE.InterleavedBufferAttribute;
   // The fourth component deforms individual vertices. Face grouping uses
   // only the actual pivot so the fitted front keeps the original paint face.
   source.setAttribute('bindPivot',new THREE.InterleavedBufferAttribute(pivot.data,3,pivot.offset));
   strokes=compileFaceStrokeTable(source,{maxCpuBytes:32*1024*1024,maxTriangles:10000,uvAttribute:'uv'});
   const count=strokes.sourceVertex.length,data=new Float32Array(count*19),packed=new THREE.InterleavedBuffer(data,19);geometry=new THREE.InstancedBufferGeometry();
   const position=source.getAttribute('position'),normal=source.getAttribute('normal'),color=source.getAttribute('color'),traits=source.getAttribute('pawnRigTraits'),uv=source.getAttribute('uv');
   for(let vertex=0;vertex<count;vertex++){const old=strokes.sourceVertex[vertex]!,at=vertex*19;data.set([position.getX(old),position.getY(old),position.getZ(old),normal.getX(old),normal.getY(old),normal.getZ(old),color.getX(old),color.getY(old),color.getZ(old),traits.getX(old),traits.getY(old),traits.getZ(old),strokes.faceIds[vertex]!,pivot.getX(old),pivot.getY(old),pivot.getZ(old),pivot.getW(old),uv.getX(old),uv.getY(old)],at);}
   for(const[name,size,offset]of [['position',3,0],['normal',3,3],['color',3,6],['boneId',1,9],['dye',1,10],['origamiMaterialProfile',1,11],['pawnRigTraits',4,9],['bindPivot',4,13]] as const)geometry.setAttribute(name,new THREE.InterleavedBufferAttribute(packed,size,offset));
   const authorUv=new THREE.InterleavedBufferAttribute(packed,2,17);geometry.setAttribute('uv',authorUv);geometry.setAttribute('origamiPaintUv',authorUv);geometry.setIndex(new THREE.BufferAttribute(count>65535?strokes.sourceIndex:Uint16Array.from(strokes.sourceIndex),1));geometry.instanceCount=0;geometry.userData={...source.userData,sharedHumanModel:key};geometry.computeBoundingBox();geometry.computeBoundingSphere();
   const cpuBytes=byteSize(geometry)+strokes.cpuBytes;if(this.bytes+cpuBytes>this.maxCpuBytes)throw new HumanModelBudgetRefusal('Shared human model retention budget refused');const master=geometry,table=strokes,assertCurrent=()=>{if(this.closed)throw Error('Shared human model library retired');table.assertCurrent();},model:HumanModel={key,strokes:table,cpuBytes,assertCurrent,createGeometry:()=>{assertCurrent();return master.clone();}};
   delivered=true;return{master,model};
  }finally{source.dispose();if(!delivered){geometry?.dispose();strokes?.dispose();}}
 }
 snapshot(){return{models:this.entries.size+Number(!!this.prepared),cpuBytes:this.bytes+(this.prepared?.model.cpuBytes??0),scope:'Shared bind geometry and scalar edge provenance only; no palette raster or renderer'};}
 dispose(){if(this.closed)return;this.closed=true;const errors:unknown[]=[];for(const entry of this.entries.values())this.disposeEntry(entry,errors);if(this.prepared)this.disposeEntry(this.prepared,errors);this.prepared=undefined;this.entries.clear();this.bytes=0;if(errors.length)throw new AggregateError(errors,'Shared human model cleanup failed');}
}
