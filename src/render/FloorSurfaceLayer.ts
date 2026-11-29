import * as THREE from 'three/webgpu';
import {attribute,float,texture,varying,vec2} from 'three/tsl';
import type {FloorKind} from '../sim/flooring';
import type {Placement} from './primitives';
import {currentGraphicsStyle} from './graphics-style';
import {createSurfaceMaterial} from './SurfaceMaterials';
import {solidExplorationMaterial256} from './ExplorationMask256';
import {createStylizedSurfaceTexture} from './stylized-surfaces';
import {ChunkedSurfaceMesh,emptySurfaceSoup,type SurfaceSoup} from './ChunkedSurfaceMesh';
import {naturalStroke,SURFACE_STROKE_UV} from './surfaces/NaturalSurfaceModels';
import {applySharedPaintSurface} from './surfaces/SharedPaintSurface';
import {physicalFaceMaskAxisNode} from './surfaces/PhysicalFaceMask';
import {SpatialInstanceRanges379,type SpatialInstanceRange379} from './SpatialInstanceRanges379';
import {retainFixedLocalMatrix} from './scene-matrix-pass';

export type FloorSurfaceKind=FloorKind|'bridge';
/** These surfaces are poured or woven as one field. Planks, straw strips and
 * masonry keep their deliberately authored joints. Different carpet colours
 * remain different surfaces, even when their RGB happens to be identical. */
export const continuousFloorPaint=(floor:FloorSurfaceKind):boolean=>floor.startsWith('carpet-')||floor==='burned-carpet'||floor==='ancient-concrete'||floor==='broken-asphalt';
const FIELDS={normal:3,color:3,floorPaper:4} as const;
type P=readonly[number,number,number];
type Paper=readonly[number,number,number,number];
export interface FloorSurfaceSoup extends SurfaceSoup {readonly ranges:SpatialInstanceRange379[];partsCount:number}

/** Geometry and paper domain share the actual floor topology. A rectangle
 * decomposition alone would leave false paper edges in L-shaped rooms. */
export function floorSurfaceSoup(width:number,height:number,floors:ReadonlyMap<number,FloorSurfaceKind>,parts:(floor:FloorSurfaceKind,x:number,z:number)=>readonly Placement[]):FloorSurfaceSoup {
 const soup:FloorSurfaceSoup={...emptySurfaceSoup(Object.keys(FIELDS)),ranges:[],partsCount:0};
 const normal=soup.fields.normal!,color=soup.fields.color!,paper=soup.fields.floorPaper!;
 const tint=new THREE.Color();
 type Cell={i:number;x:number;z:number;floor:FloorSurfaceKind;west:number;east:number;north:number;south:number};
 const cells=new Map<number,Cell>(),pages=new Map<number,Cell[]>(),columns=Math.ceil(width/32);
 for(const [i,floor] of floors){
  const x=i%width,z=Math.floor(i/width),page=(x>>>5)+(z>>>5)*columns;
  const cell={i,x,z,floor,west:x,east:x+1,north:z,south:z+1};
  cells.set(i,cell);
  const bucket=pages.get(page);
  if(bucket)bucket.push(cell);else pages.set(page,[cell]);
 }
 const same=(cell:Cell,neighbor:number)=>floors.get(neighbor)===cell.floor;
 // Visit each occupied run only from its beginning. Each occupied cell is
 // assigned once per axis: O(F), independent of the area of an empty map.
 for(const c of cells.values())if(continuousFloorPaint(c.floor)){
  if(c.x===0||!same(c,c.i-1)){
   let end=c.x+1;while(end<width&&same(c,c.z*width+end))end++;
   for(let x=c.x;x<end;x++){const member=cells.get(c.z*width+x)!;member.west=c.x;member.east=end;}
  }
  if(c.z===0||!same(c,c.i-width)){
   let end=c.z+1;while(end<height&&same(c,end*width+c.x))end++;
   for(let z=c.z;z<end;z++){const member=cells.get(z*width+c.x)!;member.north=c.z;member.south=end;}
  }
 }
 const quad=(corners:readonly P[],n:P,seam:number,uvs:readonly Paper[])=>{
  // Top corners are laid out clockwise seen from above. The sides and
  // the underside already have outward winding in the same corner order.
  const order=n[1]===1?[0,2,1,0,3,2]:[0,1,2,0,2,3];
  for(const k of order){
   const p=corners[k]!;
   soup.position.push(...p);
   normal.push(...n);
   color.push(tint.r,tint.g,tint.b);
   paper.push(...uvs[k]!);
   soup.faceUv.push(n[0]!==0?p[2]:p[0],n[1]!==0?p[2]:p[1]);
   soup.partition.push(seam);
  }
  soup.triangles+=2;
 };
 const families=new Map<FloorSurfaceKind,number>();let nextJoint=1000;
 for(const page of [...pages.keys()].sort((a,b)=>a-b)){
  const first=soup.position.length;
  for(const cell of pages.get(page)!){
   const {i,x,z,floor}=cell,continuous=continuousFloorPaint(floor);
   let family=families.get(floor);
   if(family===undefined){family=families.size;families.set(floor,family);}
   for(const [panel,p] of parts(floor,x,z).entries()){
    soup.partsCount++;
    const sx=p.sx??1,sy=p.sy??1,sz=p.sz??1;
    const w=p.x-sx/2,e=p.x+sx/2,n=p.z-sz/2,s=p.z+sz/2;
    const top=p.y+sy/2,bottom=p.y-sy/2;
    const seam=continuous?family:nextJoint++;
    tint.setHex(p.color??0xffffff);
    // Pastel has no ink outline. A small pigment shift makes the authored
    // boards and slabs readable there, with no fragment or draw added.
    if(!continuous&&floor!=='bridge')tint.multiplyScalar(((x+z+panel)&1)===0?1.03:.97);
    const x0=continuous?cell.west-.5:w,x1=continuous?cell.east-.5:e;
    const z0=continuous?cell.north-.5:n,z1=continuous?cell.south-.5:s;
    const corners=[[w,top,n],[e,top,n],[e,top,s],[w,top,s]] as const;
    quad(corners,[0,1,0],seam,corners.map(v=>[v[0]-x0,x1-x0,v[2]-z0,z1-z0]));
    // Only the real outer edge of a continuous field has paper thickness.
    const sides=[
     {show:!continuous||x===0||!same(cell,i-1),a:corners[3],b:corners[0],normal:[-1,0,0] as const},
     {show:!continuous||x+1===width||!same(cell,i+1),a:corners[1],b:corners[2],normal:[1,0,0] as const},
     {show:!continuous||z===0||!same(cell,i-width),a:corners[0],b:corners[1],normal:[0,0,-1] as const},
     {show:!continuous||z+1===height||!same(cell,i+width),a:corners[2],b:corners[3],normal:[0,0,1] as const},
    ];
    for(const side of sides)if(side.show){
     const {a,b}=side,length=Math.abs(a[0]-b[0])+Math.abs(a[2]-b[2]);
     quad([a,b,[b[0],bottom,b[2]],[a[0],bottom,a[2]]],side.normal,seam,
       [[0,length,sy,sy],[length,length,sy,sy],[length,length,0,sy],[0,length,0,sy]]);
    }
    // A bridge has air/water below its deck. Keep the underside for low views.
    if(floor==='bridge')quad([[w,bottom,n],[e,bottom,n],[e,bottom,s],[w,bottom,s]],[0,-1,0],seam,
      [[0,sx,0,sz],[sx,sx,0,sz],[sx,sx,sz,sz],[0,sx,sz,sz]]);
   }
  }
  const bounds=new THREE.Box3(),point=new THREE.Vector3();
  for(let v=first;v<soup.position.length;v+=3)bounds.expandByPoint(point.set(Math.fround(soup.position[v]!),Math.fround(soup.position[v+1]!),Math.fround(soup.position[v+2]!)));
  soup.ranges.push({first:first/3,count:(soup.position.length-first)/3,bounds});
 }
 return soup;
}

/** Replaces the existing single floor draw, including jointed floors and
 * bridges. Resident geometry and contour data change only at floor adoption. */
export class FloorSurfaceLayer {
 readonly mesh:THREE.Mesh;
 private readonly surface=new ChunkedSurfaceMesh(FIELDS);
 private readonly painted=createSurfaceMaterial('diffuse',0xffffff);
 private readonly plain=createSurfaceMaterial('diffuse',0xffffff);
 private readonly pastel=createStylizedSurfaceTexture('stone');
 private spatial:SpatialInstanceRanges379|undefined;
 private warm:THREE.BufferGeometry|undefined;
 private enabled=true;
 constructor(configure?:(material:THREE.NodeMaterial)=>void){
  for(const material of [this.painted,this.plain]){solidExplorationMaterial256(material);configure?.(material);material.userData.rendererOwned=true;}
  const context=currentGraphicsStyle(),base=attribute('color','vec3'),paper=attribute('floorPaper','vec4'),span=varying(paper.yw),raw=paper.xz,reference=float(1),address=attribute(SURFACE_STROKE_UV,'vec3');
  // The contour address already carries these exact world-plane coordinates.
  // Reuse them for pigment: no position/normal selection in the fragment.
  const planar=address.xy,pastelUv=varying(planar.mul(.25));
  const publish=()=>applySharedPaintSurface(this.painted,{context,base,pastel:base.mul(texture(this.pastel,pastelUv).rgb),faceUv:raw,faceMaskUv:uv=>vec2(physicalFaceMaskAxisNode(uv.x,span.x,reference),physicalFaceMaskAxisNode(uv.y,span.y,reference)),pigmentUv:planar,stroke:naturalStroke(context,this.surface.bank,address.z,planar,true)});
  this.surface.bank.setPreparedRepresentationPublisher(()=>{publish();this.painted.needsUpdate=true;});publish();this.plain.vertexColors=false;this.plain.colorNode=base;
  this.mesh=retainFixedLocalMatrix(new THREE.Mesh(this.surface.geometry,this.painted));
  this.mesh.name='continuous-floor-surface';this.mesh.receiveShadow=true;this.mesh.visible=false;
 }
 setTexturesEnabled(enabled:boolean):void{if(this.enabled===enabled)return;this.enabled=enabled;this.mesh.material=enabled?this.painted:this.plain;}
 update(soup:FloorSurfaceSoup,confirmed=false):void{
  const bounds=new THREE.Box3();
  for(const range of soup.ranges)bounds.union(range.bounds);
  this.surface.setBounds(bounds.getBoundingSphere(new THREE.Sphere()));
  this.surface.set(0,soup);this.surface.commit();
  this.warm?.dispose();this.warm=undefined;this.mesh.geometry=this.surface.geometry;this.mesh.visible=soup.triangles>0;
  const count=soup.triangles*3,geometry=this.mesh.geometry;
  // Identity indices allow the existing native index-range culler to select
  // the same 32-cell pages as the old box instances. Reserve the identity
  // index with its geometry and exclude unused capacity from the draw.
  if(!geometry.index){
   const capacity=geometry.getAttribute('position').count;
   const indices=capacity>65536?new Uint32Array(capacity):new Uint16Array(capacity);
   for(let i=0;i<capacity;i++)indices[i]=i;
   geometry.setIndex(new THREE.BufferAttribute(indices,1));
  }
  geometry.setDrawRange(0,count);
  if(confirmed&&soup.partsCount>=256&&soup.ranges.length>=2){this.spatial??=new SpatialInstanceRanges379(this.mesh,'indices');this.spatial.setRanges(soup.ranges);}
  else{this.spatial?.dispose();this.spatial=undefined;}
 }
 prepareForCompile():()=>void{
  if(this.surface.triangles||this.warm)return()=>{};
  const soup=floorSurfaceSoup(1,1,new Map([[0,'carpet-red']]),()=>[{x:0,y:0,z:0,sx:1,sy:.038,sz:1,color:0x927064}]),geometry=new THREE.BufferGeometry();
  for(const[name,values]of Object.entries(ChunkedSurfaceMesh.data(soup,FIELDS,0)))geometry.setAttribute(name,new THREE.BufferAttribute(values,FIELDS[name as keyof typeof FIELDS]??3));
  geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(),2);this.warm=geometry;this.mesh.geometry=geometry;this.mesh.visible=true;
  return()=>{if(this.warm!==geometry)return;this.warm=undefined;geometry.dispose();this.mesh.geometry=this.surface.geometry;this.mesh.visible=this.surface.triangles>0;};
 }
 dispose():void{this.spatial?.dispose();this.surface.dispose();this.warm?.dispose();this.painted.dispose();this.plain.dispose();this.pastel.dispose();}
}
