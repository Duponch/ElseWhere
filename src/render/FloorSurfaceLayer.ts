import * as THREE from 'three/webgpu';
import {attribute} from 'three/tsl';
import type {FloorKind} from '../sim/flooring';
import {isRoadFloor256} from '../sim/road-ground-256';
import type {Placement} from './primitives';
import {currentGraphicsStyle} from './graphics-style';
import {createSurfaceMaterial} from './SurfaceMaterials';
import {solidExplorationMaterial256} from './ExplorationMask256';
import {ChunkedSurfaceMesh,emptySurfaceSoup,type SurfaceSoup} from './ChunkedSurfaceMesh';
import {naturalStroke,SURFACE_STROKE_UV} from './surfaces/NaturalSurfaceModels';
import {applySharedPaintSurface} from './surfaces/SharedPaintSurface';
import {continuousPaintMaskUvNode} from './surfaces/PhysicalFaceMask';
import {SpatialInstanceRanges379,type SpatialInstanceRange379} from './SpatialInstanceRanges379';
import {retainFixedLocalMatrix} from './scene-matrix-pass';
import {createPastelSurfaceTexture,pastelSurfaceNode} from './pastel-surface-texture';

export type FloorSurfaceKind=FloorKind|'bridge';
/** Partition the ink by real joints. This never partitions the paint fill. */
const seamlessFloor=(floor:FloorSurfaceKind):boolean=>floor.startsWith('carpet-')||floor==='burned-carpet'||floor==='ancient-concrete'||floor==='concrete'||floor==='broken-asphalt';
const FIELDS={normal:3,color:3} as const;
type P=readonly[number,number,number];
export interface FloorSurfaceSoup extends SurfaceSoup {
 readonly ranges:SpatialInstanceRange379[];
 readonly paintLayout:{width:number;height:number;panels:Map<number,readonly number[]>};
 partsCount:number;
}

function floorTint(tint:THREE.Color,part:Placement,x:number,z:number,panel:number,shaded:boolean):void{
 tint.setHex(part.color??0xffffff);
 // Colour of the same authored panel in both the full writer and paint edits.
 if(shaded)tint.multiplyScalar(((x+z+panel)&1)===0?1.03:.97);
}

/** The pigment domain is the map plane, including along an authored joint. */
export function floorSurfaceSoup(width:number,height:number,floors:ReadonlyMap<number,FloorSurfaceKind>,parts:(floor:FloorSurfaceKind,x:number,z:number)=>readonly Placement[]):FloorSurfaceSoup {
 const soup:FloorSurfaceSoup={...emptySurfaceSoup(Object.keys(FIELDS)),ranges:[],paintLayout:{width,height,panels:new Map()},partsCount:0};
 const normal=soup.fields.normal!,color=soup.fields.color!;
 const tint=new THREE.Color();
 type Cell={i:number;x:number;z:number;floor:FloorSurfaceKind};
 const pages=new Map<number,Cell[]>(),columns=Math.ceil(width/32);
 for(const [i,floor] of floors){
  const x=i%width,z=Math.floor(i/width),page=(x>>>5)+(z>>>5)*columns;
  const cell={i,x,z,floor};
  const bucket=pages.get(page);
  if(bucket)bucket.push(cell);else pages.set(page,[cell]);
 }
 const same=(cell:Cell,neighbor:number)=>floors.get(neighbor)===cell.floor;
 const quad=(corners:readonly P[],n:P,seam:number)=>{
  // Top corners are laid out clockwise seen from above. The sides and
  // the underside already have outward winding in the same corner order.
  const order=n[1]===1?[0,2,1,0,3,2]:[0,1,2,0,2,3];
  for(const k of order){
   const p=corners[k]!;
   soup.position.push(...p);
   normal.push(...n);
   color.push(tint.r,tint.g,tint.b);
   soup.faceUv.push(n[0]!==0?p[2]:p[0],n[1]!==0?p[2]:p[1]);
   soup.partition.push(seam);
  }
  soup.triangles+=2;
 };
 const families=new Map<FloorSurfaceKind,number>();let nextJoint=1000;
 for(const page of [...pages.keys()].sort((a,b)=>a-b)){
  const first=soup.position.length;
  for(const cell of pages.get(page)!){
   const {i,x,z,floor}=cell,seamless=seamlessFloor(floor);
   let family=families.get(floor);
   if(family===undefined){family=families.size;families.set(floor,family);}
   const offsets=[color.length];
   for(const [panel,p] of parts(floor,x,z).entries()){
    soup.partsCount++;
    const sx=p.sx??1,sy=p.sy??1,sz=p.sz??1;
    const w=p.x-sx/2,e=p.x+sx/2,n=p.z-sz/2,s=p.z+sz/2;
    const top=p.y+sy/2,bottom=p.y-sy/2;
    const seam=seamless?family:nextJoint++;
    floorTint(tint,p,x,z,panel,!seamless&&floor!=='bridge');
    const corners=[[w,top,n],[e,top,n],[e,top,s],[w,top,s]] as const;
    quad(corners,[0,1,0],seam);
    // A tessellated deck only exposes its outer sides. Inset flagstones and
    // bridge supports have actual gaps, so keep their thickness.
    const inset=floor==='bridge'?sz<1:isRoadFloor256(floor)&&floor!=='broken-asphalt';
    const atEdge=(a:number,b:number)=>Math.abs(a-b)<1e-6;
    const sides=[
     {show:inset||atEdge(w,x-.5)&&(x===0||!same(cell,i-1)),a:corners[3],b:corners[0],normal:[-1,0,0] as const},
     {show:inset||atEdge(e,x+.5)&&(x+1===width||!same(cell,i+1)),a:corners[1],b:corners[2],normal:[1,0,0] as const},
     {show:inset||atEdge(n,z-.5)&&(z===0||!same(cell,i-width)),a:corners[0],b:corners[1],normal:[0,0,-1] as const},
     {show:inset||atEdge(s,z+.5)&&(z+1===height||!same(cell,i+width)),a:corners[2],b:corners[3],normal:[0,0,1] as const},
    ];
    for(const side of sides)if(side.show){
     const {a,b}=side;
     quad([a,b,[b[0],bottom,b[2]],[a[0],bottom,a[2]]],side.normal,seam);
    }
    // A bridge has air/water below its deck. Keep the underside for low views.
    if(floor==='bridge')quad([[w,bottom,n],[e,bottom,n],[e,bottom,s],[w,bottom,s]],[0,-1,0],seam);
    offsets.push(color.length);
   }
   soup.paintLayout.panels.set(i,offsets);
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
 private readonly context=currentGraphicsStyle();
 private readonly painted=createSurfaceMaterial('diffuse',0xffffff);
 private readonly plain=createSurfaceMaterial('diffuse',0xffffff);
 private readonly pastel=createPastelSurfaceTexture(this.context);
 private spatial:SpatialInstanceRanges379|undefined;
 private paintLayout:FloorSurfaceSoup['paintLayout']|undefined;
 private warm:THREE.BufferGeometry|undefined;
 private enabled=true;
 constructor(configure?:(material:THREE.NodeMaterial)=>void){
  for(const material of [this.painted,this.plain]){solidExplorationMaterial256(material);configure?.(material);material.userData.rendererOwned=true;}
  const context=this.context,base=attribute('color','vec3'),address=attribute(SURFACE_STROKE_UV,'vec3');
  // The contour address already carries these exact world-plane coordinates.
  // Reuse them for pigment: no position/normal selection in the fragment.
  // Pastel paints a floor with the generic Pastel texture of objects and
  // walls, not the mottled stone wash of rock masses (Saf, 5 December).
  const planar=address.xy;
  const publish=()=>applySharedPaintSurface(this.painted,{context,base,pastel:base.mul(pastelSurfaceNode(this.pastel.map,planar)),faceUv:planar,faceMaskUv:continuousPaintMaskUvNode,pigmentUv:planar,stroke:naturalStroke(context,this.surface.bank,address.z,planar,true)});
  this.surface.bank.setPreparedRepresentationPublisher(()=>{publish();this.painted.needsUpdate=true;});publish();this.plain.vertexColors=false;this.plain.colorNode=base;
  this.mesh=retainFixedLocalMatrix(new THREE.Mesh(this.surface.geometry,this.painted));
  this.mesh.name='continuous-floor-surface';this.mesh.receiveShadow=true;this.mesh.visible=false;
 }
 setTexturesEnabled(enabled:boolean):void{if(this.enabled===enabled)return;this.enabled=enabled;this.mesh.material=enabled?this.painted:this.plain;}
 update(soup:FloorSurfaceSoup,confirmed=false):void{
  this.paintLayout=undefined;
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
  this.paintLayout=soup.paintLayout;
 }
 updatePaint(width:number,height:number,changed:readonly number[],floors:ReadonlyMap<number,FloorSurfaceKind>,parts:(floor:FloorSurfaceKind,x:number,z:number)=>readonly Placement[]):boolean{
  const layout=this.paintLayout;
  if(!layout||layout.width!==width||layout.height!==height||this.mesh.geometry!==this.surface.geometry)return false;
  const tint=new THREE.Color(),patches:{first:number;values:Float32Array}[]=[];
  for(const id of changed){
   const floor=floors.get(id);if(!floor)continue;
   const offsets=layout.panels.get(id);if(!offsets)return false;
   const x=id%width,z=Math.floor(id/width),pieces=parts(floor,x,z);
   if(pieces.length+1!==offsets.length)return false;
   const shaded=!seamlessFloor(floor)&&floor!=='bridge';
   const first=offsets[0]!,values=new Float32Array(offsets.at(-1)!-first);
   for(let panel=0;panel<pieces.length;panel++){
    floorTint(tint,pieces[panel]!,x,z,panel,shaded);
    for(let at=offsets[panel]!-first;at<offsets[panel+1]!-first;at+=3){values[at]=tint.r;values[at+1]=tint.g;values[at+2]=tint.b;}
   }
   patches.push({first,values});
  }
  return this.surface.patchField(0,'color',patches);
 }
 prepareForCompile():()=>void{
  if(this.surface.triangles||this.warm)return()=>{};
  const soup=floorSurfaceSoup(1,1,new Map([[0,'carpet-red']]),()=>[{x:0,y:0,z:0,sx:1,sy:.038,sz:1,color:0x927064}]),geometry=new THREE.BufferGeometry();
  for(const[name,values]of Object.entries(ChunkedSurfaceMesh.data(soup,FIELDS,0)))geometry.setAttribute(name,new THREE.BufferAttribute(values,FIELDS[name as keyof typeof FIELDS]??3));
  geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(),2);this.warm=geometry;this.mesh.geometry=geometry;this.mesh.visible=true;
  return()=>{if(this.warm!==geometry)return;this.warm=undefined;geometry.dispose();this.mesh.geometry=this.surface.geometry;this.mesh.visible=this.surface.triangles>0;};
 }
 dispose():void{this.spatial?.dispose();this.surface.dispose();this.warm?.dispose();this.painted.dispose();this.plain.dispose();this.pastel.release();this.pastel.map.dispose();}
}
