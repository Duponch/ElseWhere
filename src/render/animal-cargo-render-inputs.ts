import type {BufferAttribute,BufferGeometry,InterleavedBuffer,Texture} from 'three/webgpu';

export interface AnimalCargoPresentationToken {readonly revision:number}
const STREAMS=['aFrom','aTo','aTravel','aAnimal','aCarrier','aScale'] as const;

/** Lazy, renderer-owned token for cargo readers. Buffer versions describe the
 * inputs actually uploaded to the resident body, not the identity of a World
 * or a uniform node. Repeated publication of equal clock values stays equal.
 * Cache texture identity/version also captures retained-pose and LOD changes. */
export class AnimalCargoRenderInputs implements AnimalCargoPresentationToken {
 revision=0;
 private geometry?:BufferGeometry;
 private texture?:Texture;
 private textureVersion=-1;
 private rigRevision=-1;
 private time=NaN;
 private travelTime=NaN;
 private blend=NaN;
 private readonly buffers:(BufferAttribute|InterleavedBuffer)[]=[];
 private readonly versions:number[]=[];
 read(geometry:BufferGeometry,texture:Texture,time:number,travelTime:number,blend:number,rigRevision:number):AnimalCargoPresentationToken {
  let changed=this.geometry!==geometry||this.texture!==texture||this.textureVersion!==texture.version||this.rigRevision!==rigRevision||this.time!==time||this.travelTime!==travelTime||this.blend!==blend;
  for(let i=0;i<STREAMS.length;i++){
   const attribute=geometry.getAttribute(STREAMS[i]!);
   const buffer='data' in attribute?attribute.data:attribute;
   if(this.buffers[i]!==buffer||this.versions[i]!==buffer.version){changed=true;this.buffers[i]=buffer;this.versions[i]=buffer.version;}
  }
  if(changed){this.geometry=geometry;this.texture=texture;this.textureVersion=texture.version;this.rigRevision=rigRevision;this.time=time;this.travelTime=travelTime;this.blend=blend;this.revision++;}
  return this;
 }
}
