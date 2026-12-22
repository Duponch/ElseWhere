import * as THREE from 'three/webgpu';

/** Above floors, rugs and shallow relief; walls and actors still hide it. */
const LIFT=.13;
/** One flat quad over the map and one texel per cell: fertility, terrain
 * support and temperature. Built on first use, uploaded only when a colour
 * changed, never read per frame. */
export class MapDataOverlay657 {
  private readonly material=new THREE.MeshBasicNodeMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,toneMapped:false});
  readonly mesh=new THREE.Mesh(new THREE.BufferGeometry(),this.material);
  private texture:THREE.DataTexture|undefined;
  private size='';
  constructor(){this.material.userData.explorationIntent=true;this.mesh.name='map-data-overlay';this.mesh.frustumCulled=false;this.mesh.renderOrder=5.5;this.mesh.visible=false;}
  /** `pixels` is RGBA, row by row from the north-west cell; null hides it. */
  update(width:number,height:number,pixels:Uint8Array|null):void {
    if(!pixels){this.mesh.visible=false;return;}
    const size=`${width}:${height}`;
    if(size!==this.size||!this.texture){
      this.size=size;this.texture?.dispose();
      const texture=this.texture=new THREE.DataTexture(pixels as Uint8Array<ArrayBuffer>,width,height,THREE.RGBAFormat,THREE.UnsignedByteType);
      texture.colorSpace=THREE.SRGBColorSpace;texture.minFilter=texture.magFilter=THREE.NearestFilter;texture.generateMipmaps=false;texture.flipY=false;texture.needsUpdate=true;
      this.material.map=texture;this.material.needsUpdate=true;
      const w=-.5,n=-.5,e=width-.5,s=height-.5,geometry=new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.Float32BufferAttribute([w,LIFT,n,e,LIFT,n,e,LIFT,s,w,LIFT,s],3));
      geometry.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));geometry.setIndex([0,2,1,0,3,2]);
      this.mesh.geometry.dispose();this.mesh.geometry=geometry;
    }else{
      const before=this.texture.image.data as Uint8Array;let same=before.length===pixels.length;
      for(let i=0;same&&i<pixels.length;i++)same=before[i]===pixels[i];
      if(!same){before.set(pixels);this.texture.needsUpdate=true;}
    }
    this.mesh.visible=true;
  }
  dispose():void {this.mesh.removeFromParent();this.mesh.geometry.dispose();this.material.dispose();this.texture?.dispose();this.texture=undefined;}
}
