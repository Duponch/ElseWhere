/** Pastel's own paper: the generic Gouache face (kraft colour and fill
 * coverage) and, with relief, its heights. One 512² descriptor, baked only
 * while Pastel shows its fill imperfection or its relief. Nothing exists at
 * zero, and Gouache's paint pool is never touched. */
import * as THREE from 'three/webgpu';
import {Fn,mix,texture,vec3,vec4,workingToColorSpace,colorSpaceToWorking} from 'three/tsl';
import {PROTECTED_REFERENCE_PAINT_DESCRIPTORS} from '../origami/reference-profiles';
import {packReferencePaintPixels} from '../origami/reference-paint-library';
import {bakeCheckpointPaintToSink,replayCheckpointMaskR8} from '../origami/checkpoint-paint-baker';

const SIZE=512;
function dataTexture(data:Uint8Array,size:number,format:THREE.PixelFormat,color:boolean,repeat:boolean):THREE.DataTexture{
 const map=new THREE.DataTexture(data,size,size,format);map.flipY=false;map.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace;
 map.wrapS=map.wrapT=repeat?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping;map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;return map;
}
function replaceImage(map:THREE.DataTexture,data:Uint8Array,size:number):void{map.dispose();map.image={data,width:size,height:size};map.needsUpdate=true;}

export interface PastelPaperState {readonly fill:number;readonly relief:boolean}

export class PastelPaper {
 /** rgb: paper colour (sRGB); a: fill coverage of the paint. */
 private face?:THREE.DataTexture;
 /** r: paper height, in face coordinates. */
 private faceHeight?:THREE.DataTexture;
 /** r: paint height, repeating like the Gouache pigment. */
 private paintHeight?:THREE.DataTexture;
 private baked?:{fill:number;relief:boolean;coverageSeed:number;kraft:boolean};
 private pendingFill?:number;
 private fillTimer?:ReturnType<typeof setTimeout>;
 constructor(private readonly changed:()=>void){}

 get state():PastelPaperState|undefined{return this.baked?{fill:this.baked.fill,relief:this.baked.relief}:undefined;}

 /** Bakes on the first use or a relief change; a fill change only replays the
  * coverage mask, after the same short pause as Gouache's fill slider. */
 update(active:boolean,fill:number,relief:boolean):void{
  if(!active){this.dispose();return;}
  if(!this.baked||this.baked.relief!==relief){this.cancelFill();this.bake(fill,relief);return;}
  if(this.baked.fill===fill&&this.pendingFill===undefined)return;
  this.pendingFill=fill;if(this.fillTimer)clearTimeout(this.fillTimer);
  this.fillTimer=setTimeout(()=>{this.fillTimer=undefined;const next=this.pendingFill;this.pendingFill=undefined;if(next!==undefined&&this.baked&&this.face){this.replayFill(next);this.changed();}},60);
 }

 private bake(fill:number,relief:boolean):void{
  const descriptor=PROTECTED_REFERENCE_PAINT_DESCRIPTORS[0]!,scratch=new Uint8Array(SIZE*SIZE*4);
  let face:Uint8Array|undefined,faceHeight:Uint8Array|undefined,paintHeight:Uint8Array|undefined,coverageSeed=-1;
  bakeCheckpointPaintToSink([descriptor],fill,(_index,color,bump,paper)=>{
   packReferencePaintPixels(paper.paperColorRgba??color,paper.paperBumpRgba??bump,SIZE,SIZE,1,scratch);
   face=new Uint8Array(scratch);
   if(relief){faceHeight=new Uint8Array(SIZE*SIZE);for(let pixel=0;pixel<SIZE*SIZE;pixel++)faceHeight[pixel]=scratch[pixel*4+3]!;}
   // Same row order as Gouache's coverage layer.
   for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++)face[((SIZE-1-y)*SIZE+x)*4+3]=paper.coverageRgba[(y*SIZE+x)*4+3]!;
   if(relief){packReferencePaintPixels(color,bump,SIZE,SIZE,1,scratch);paintHeight=new Uint8Array(SIZE*SIZE);for(let pixel=0;pixel<SIZE*SIZE;pixel++)paintHeight[pixel]=scratch[pixel*4+3]!;}
   coverageSeed=paper.coverageSeed;
  },{includeHeight:relief});
  if(!face||(relief&&(!faceHeight||!paintHeight)))throw Error('Pastel paper bake returned no face');
  this.bindings(relief);
  replaceImage(this.face!,face,SIZE);
  if(relief){replaceImage(this.faceHeight!,faceHeight!,SIZE);replaceImage(this.paintHeight!,paintHeight!,SIZE);}
  else{this.faceHeight?.dispose();this.paintHeight?.dispose();this.faceHeight=this.paintHeight=undefined;}
  this.baked={fill,relief,coverageSeed,kraft:descriptor.config.kraftEdgeWear??true};
 }

 private replayFill(fill:number):void{
  const baked=this.baked!,mask=Number.isSafeInteger(baked.coverageSeed)&&baked.coverageSeed>=0?replayCheckpointMaskR8(baked.coverageSeed,fill,baked.kraft):undefined;
  if(!mask){this.bake(fill,baked.relief);return;}
  const data=this.face!.image.data as Uint8Array,next=new Uint8Array(data);
  for(let pixel=0;pixel<SIZE*SIZE;pixel++)next[pixel*4+3]=mask[pixel]!;
  replaceImage(this.face!,next,SIZE);baked.fill=fill;
 }

 /** Texture bindings for graph construction; 1×1 placeholders until baked. */
 private bindings(relief:boolean):void{
  this.face??=dataTexture(new Uint8Array([0,0,0,255]),1,THREE.RGBAFormat,true,false);
  if(relief){this.faceHeight??=dataTexture(new Uint8Array([0]),1,THREE.RedFormat,false,false);this.paintHeight??=dataTexture(new Uint8Array([0]),1,THREE.RedFormat,false,true);}
 }

 /** Pastel colour over the paper: the paint fills the face as far as its
  * coverage, then the kraft paper (tinted like a Gouache generic face) shows.
  * Mixed in encoded sRGB, as the Gouache face paint does. */
 colorNode(pastel:THREE.Node<'vec3'>,base:THREE.Node<'vec3'>,faceUv:THREE.Node<'vec2'>):THREE.Node<'vec3'>{
  this.bindings(this.baked?.relief??false);const face=this.face!;
  return Fn(()=>{
   const paper=texture(face,faceUv).toVar();
   const paperEncoded=vec4(workingToColorSpace(vec4(paper.rgb.mul(base),1),THREE.SRGBColorSpace) as unknown as THREE.Node<'vec4'>).rgb,pastelEncoded=vec4(workingToColorSpace(vec4(pastel,1),THREE.SRGBColorSpace) as unknown as THREE.Node<'vec4'>).rgb;
   return vec3(vec4(colorSpaceToWorking(vec4(mix(paperEncoded,pastelEncoded,paper.a),1),THREE.SRGBColorSpace) as unknown as THREE.Node<'vec4'>).rgb);
  })();
 }

 /** Height for the relief bump: paper where the paint does not reach, paint
  * elsewhere, as in the Gouache face. */
 heightNode(faceUv:THREE.Node<'vec2'>,paintUv:THREE.Node<'vec2'>):THREE.Node<'float'>{
  this.bindings(true);
  return mix(texture(this.faceHeight!,faceUv).r,texture(this.paintHeight!,paintUv).r,texture(this.face!,faceUv).a);
 }

 private cancelFill():void{if(this.fillTimer)clearTimeout(this.fillTimer);this.fillTimer=undefined;this.pendingFill=undefined;}
 dispose():void{this.cancelFill();for(const map of [this.face,this.faceHeight,this.paintHeight])map?.dispose();this.face=this.faceHeight=this.paintHeight=undefined;this.baked=undefined;}
}
