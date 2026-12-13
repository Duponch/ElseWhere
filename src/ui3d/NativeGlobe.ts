import * as THREE from 'three/webgpu';
import {Fn,attribute,float,fwidth,max,smoothstep,vec4} from 'three/tsl';
import {prepareGlobeGeometry,pickGlobeTile,type GlobeGeometry,type GlobeVector} from '../ui/planet-surface';
import {prepareGlobeRivers} from '../ui/planet-river-geometry';
import {prepareGlobeRoads} from '../ui/planet-road-geometry';
import {surfaceVisibilityAxis} from '../sim/world-surface-mesh';
import type {WorldPhysicalSurface} from '../sim/world-surface-geography';
import type {WorldRoadLink} from '../sim/world-roads';
import type {NativeWorldMarker} from './native-world-selection';
import {NativeGlobeFeatureLabels,globeCameraAltitude} from './native-globe-feature-labels';
import {worldSurfaceAverageTileSize} from '../sim/world-surface-distances';
import type {StoredWorldFeatures607} from '../sim/world-features-607';

export interface NativeGlobeMarker {
  tile:number;
  label:string;
  color?:THREE.ColorRepresentation;
}
export type NativeGlobeRoads=readonly (readonly WorldRoadLink[])[];

const PIGMENTS:Readonly<Record<string,readonly [number,number,number]>>={
  ocean:[123,164,180],lake:[133,183,193],'boreal-forest':[135,158,142],
  tundra:[181,186,168],'cold-bog':[143,159,154],'ice-sheet':[223,230,225],
  'sea-ice':[200,221,223],'temperate-forest':[161,184,147],
  'temperate-swamp':[153,175,152],'tropical-rainforest':[124,167,133],
  'tropical-swamp':[129,161,143],'arid-shrubland':[196,187,142],
  desert:[219,194,149],'extreme-desert':[229,201,162],
};
const NO_ROADS:NativeGlobeRoads=Object.freeze([]);
const X_AXIS=new THREE.Vector3(1,0,0),Y_AXIS=new THREE.Vector3(0,1,0),Z_AXIS=new THREE.Vector3(0,0,1);
const LINEAR_BYTES=Uint8Array.from({length:256},(_,value)=>{
  const channel=value/255;
  return Math.round(255*(channel<=.04045?channel/12.92:((channel+.055)/1.055)**2.4));
});
/** Smallest globe: a little below the framed default view. */
const MIN_ZOOM=.65;
/** Deepest zoom shows one cell about this wide on screen (corner to corner). */
const DEEPEST_TILE_PIXELS=46;
/** Ink contour around the paper ball, constant on screen. */
const OUTLINE_PIXELS=2.2;
/** Selection band widths on screen; the ring marker stands in below this. */
const SELECTION_INK_PIXELS=1.6,SELECTION_PAINT_PIXELS=2.8;
const SELECTION_GOLD=new THREE.Color('#ffd35c'),SELECTION_INK=new THREE.Color('#2f241b');
const MAX_CORNERS=12;
/** The small selection ring for distant views: a gold band inside an ink one. */
const RING_RADII=[.017,.025,.025,.031] as const,RING_SEGMENTS=24;
function selectionRingGeometry():THREE.BufferGeometry {
  const positions=new Float32Array(4*RING_SEGMENTS*3),colors=new Float32Array(4*RING_SEGMENTS*3),index:number[]=[];
  for(let ring=0;ring<4;ring++){
    const color=ring<2?SELECTION_GOLD:SELECTION_INK;
    for(let segment=0;segment<RING_SEGMENTS;segment++){
      const angle=segment/RING_SEGMENTS*Math.PI*2,at=(ring*RING_SEGMENTS+segment)*3;
      positions[at]=Math.cos(angle)*RING_RADII[ring];positions[at+1]=Math.sin(angle)*RING_RADII[ring];
      colors[at]=color.r;colors[at+1]=color.g;colors[at+2]=color.b;
    }
  }
  for(const ring of [0,2])for(let segment=0;segment<RING_SEGMENTS;segment++){
    const next=(segment+1)%RING_SEGMENTS,a=ring*RING_SEGMENTS+segment,b=ring*RING_SEGMENTS+next,c=a+RING_SEGMENTS,d=b+RING_SEGMENTS;
    index.push(a,c,b,b,c,d);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
  geometry.setIndex(index);return geometry;
}
interface PreparedSurface {
  readonly source:GlobeGeometry;
  readonly indices:Uint32Array;
  /** Linear pigments; the alpha of face vertices carries the tile-centre weight
   * (255 at the centre, 0 on the polygon edge) for the painted cell borders.
   * Decoration vertices keep their own alpha. */
  readonly linearColors:Uint8Array;
  /** Vertex normals of the indexed surface, computed once per owner. */
  readonly normals:Float32Array;
}
/** Only immutable physical owners and their actual road matrices key this cache. */
const preparedSurfaces=new WeakMap<WorldPhysicalSurface,WeakMap<object,PreparedSurface>>();

function unitHash(a:number,b:number,c:number):number {
  let h=Math.imul(a|0,0x8da6b343)^Math.imul(b|0,0xd8163841)^Math.imul(c|0,0xcb1ab31f);
  h=Math.imul(h^(h>>>13),0x5bd1e995);h^=h>>>15;return (h>>>0)/0xffffffff;
}
/** Smooth lattice value noise in [-1, 1], evaluated once per cell or face on
 * the CPU when a surface is prepared (never per frame, no shader cost). */
function valueNoise(x:number,y:number,z:number):number {
  const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z),fx=x-ix,fy=y-iy,fz=z-iz;
  const ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy),uz=fz*fz*(3-2*fz),lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
  const c=(dx:number,dy:number,dz:number)=>unitHash(ix+dx,iy+dy,iz+dz);
  const near=lerp(lerp(c(0,0,0),c(1,0,0),ux),lerp(c(0,1,0),c(1,1,0),ux),uy);
  const far=lerp(lerp(c(0,0,1),c(1,0,1),ux),lerp(c(0,1,1),c(1,1,1),ux),uy);
  return lerp(near,far,uz)*2-1;
}
/** Gouache on paper, per cell: a broad wash and a paper tooth that neighbours
 * share, plus a tiny stable variation of each cell, so a biome reads as a
 * hand-painted patch. Together they stay well inside the hill steps, and are
 * smooth from cell to cell, so relief and biome edges keep their contrast. */
function paperShade(id:number,x:number,y:number,z:number):number {
  return 1+valueNoise(x*6.5,y*6.5,z*6.5)*.03+valueNoise(x*52+17,y*52,z*52)*.018+(unitHash(id,7,11)-.5)*.024;
}

function prepare(surface:WorldPhysicalSurface,roads:NativeGlobeRoads):PreparedSurface {
  let owners=preparedSurfaces.get(surface);
  const cached=owners?.get(roads);
  if(cached)return cached;
  if(surface.revision!==3||surface.radius!==100||!surface.tiles.length)
    throw Error('La surface géographique du globe est invalide.');
  if(roads.length!==0&&roads.length!==surface.tiles.length)
    throw Error('Le réseau routier du globe ne correspond pas à sa surface.');
  const corners=(tile:number):readonly GlobeVector[]=>{
    const value=surface.tiles[tile];
    if(!value||value.id!==tile)throw Error('Le polygone géographique est absent.');
    return value.corners;
  };
  const source=prepareGlobeGeometry({
    tiles:surface.tiles,radius:100,corners,
    decorations:[...prepareGlobeRivers(surface.tiles,corners,100),
      ...roads.length?[prepareGlobeRoads(surface,roads)]:[]],
    pigment:id=>{
      const tile=surface.tiles[id]!,base=PIGMENTS[tile.biome]??[183,176,165];
      const shade=(tile.hilliness==='impassable'?.66:tile.hilliness==='mountainous'?.77:
        tile.hilliness==='large-hills'?.88:tile.hilliness==='small-hills'?.95:1)*
        paperShade(id,tile.center[0]/100,tile.center[1]/100,tile.center[2]/100);
      return base.map(value=>Math.min(255,Math.round(value*shade))) as [number,number,number];
    },
  });
  // The canonical polygons also serve the exact picker. GPU winding is an
  // independent copied index array: neither that picker nor World is changed.
  const indices=source.indices.slice(),faceRange=source.ranges[0]!;
  let inward=false;
  for(let index=faceRange.start;index<faceRange.start+faceRange.count;index+=3){
    const a=indices[index]!*3,b=indices[index+1]!*3,c=indices[index+2]!*3,p=source.positions;
    const abx=p[b]!-p[a]!,aby=p[b+1]!-p[a+1]!,abz=p[b+2]!-p[a+2]!;
    const acx=p[c]!-p[a]!,acy=p[c+1]!-p[a+1]!,acz=p[c+2]!-p[a+2]!;
    const dot=(aby*acz-abz*acy)*p[a]!+(abz*acx-abx*acz)*p[a+1]!+(abx*acy-aby*acx)*p[a+2]!;
    if(Math.abs(dot)<1e-15)continue;
    inward=dot<0;break;
  }
  if(inward)for(let index=faceRange.start;index<faceRange.start+faceRange.count;index+=3){
    const swap=indices[index+1]!;indices[index+1]=indices[index+2]!;indices[index+2]=swap;
  }
  // Pigments are authored in sRGB. Three's resident vertex attributes hold
  // linear channels; keep their compact byte representation.
  const rows=source.tileIds.length,faceVertices=source.starts[rows-1]!+source.counts[rows-1]!+1;
  const linearColors=new Uint8Array(source.colors.length);
  for(let i=0,vertex=0;i<linearColors.length;i+=4,vertex++){
    linearColors[i]=LINEAR_BYTES[source.colors[i]!]!;
    linearColors[i+1]=LINEAR_BYTES[source.colors[i+1]!]!;
    linearColors[i+2]=LINEAR_BYTES[source.colors[i+2]!]!;
    linearColors[i+3]=vertex<faceVertices?source.edges[vertex]!:source.colors[i+3]!;
  }
  const normalSource=new THREE.BufferGeometry();
  normalSource.setAttribute('position',new THREE.BufferAttribute(source.positions,3));normalSource.setIndex(new THREE.BufferAttribute(indices,1));
  normalSource.computeVertexNormals();
  const normals=(normalSource.getAttribute('normal') as THREE.BufferAttribute).array as Float32Array;
  const result={source,indices,linearColors,normals};
  if(!owners){owners=new WeakMap();preparedSurfaces.set(surface,owners);}
  owners.set(roads,result);return result;
}

/** Prepares a surface ahead (e.g. behind the loading screen) so that the
 * first page showing it does not build its geometry. Pure cache warm-up. */
export function prewarmNativeGlobe(surface:WorldPhysicalSurface,roads:NativeGlobeRoads=NO_ROADS):void {prepare(surface,roads);}

/** Painted cells keep their pigment; only their borders are inked, and only
 * where a cell is wide enough on screen to be told apart (never a dark veil
 * over a distant ball). The alpha holds the cell-centre weight. */
function inkedCellBorders(){
  return Fn(()=>{
    const pigment=attribute('color','vec4'),edge=pigment.a,width=max(fwidth(edge),float(.0001));
    const line=float(1).sub(smoothstep(float(0),width.mul(1.2),edge));
    const legible=float(1).sub(smoothstep(float(.1),float(.3),width));
    return vec4(pigment.rgb.mul(float(1).sub(line.mul(legible).mul(.32))),1);
  })();
}
/** The part of the ball outside the generated coverage is bare cardboard:
 * each folded facet gets its own mottled kraft tone, once. */
function bareCardboard(geometry:THREE.BufferGeometry):void {
  const position=geometry.getAttribute('position') as THREE.BufferAttribute,colors=new Float32Array(position.count*3);
  const kraft=new THREE.Color('#9f8566');
  for(let face=0;face<position.count;face+=3){
    let x=0,y=0,z=0;for(let corner=0;corner<3;corner++){x+=position.getX(face+corner);y+=position.getY(face+corner);z+=position.getZ(face+corner);}
    x/=3;y/=3;z/=3;
    const tone=1+valueNoise(x*5,y*5,z*5)*.05+valueNoise(x*40,y*150,z*40)*.035+(unitHash(face,3,5)-.5)*.03;
    for(let corner=0;corner<3;corner++){const at=(face+corner)*3;colors[at]=kraft.r*tone;colors[at+1]=kraft.g*tone;colors[at+2]=kraft.b*tone;}
  }
  geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
}

/** A resident Three globe inside the existing native scene. This class creates
 * no canvas, renderer, DOM node, SVG, CSS layout, or simulation owner.
 *
 * The parent places and sizes it (its radius is one local unit); `setViewport`
 * gives the screen rectangle it may paint into. Zooming widens the ball only
 * across the screen: its depth keeps the framed size, so it never grows toward
 * the camera over other paper, and four planes through the eye clip it exactly
 * to its rectangle at every zoom. While the ball overflows that rectangle, a
 * thin ink frame drawn just outside it closes the cut edges. */
export class NativeGlobe extends THREE.Group {
  private readonly clip=new THREE.ClippingGroup();
  private readonly zoomFrame=new THREE.Group();
  private readonly body=new THREE.Group();
  private readonly matte=new THREE.MeshStandardNodeMaterial({
    roughness:1,metalness:0,flatShading:true,side:THREE.FrontSide,fog:false,
  });
  private readonly decorationMatte=new THREE.MeshStandardMaterial({
    color:0xffffff,vertexColors:true,roughness:1,metalness:0,flatShading:true,
    transparent:true,opacity:1,depthWrite:false,side:THREE.DoubleSide,
    forceSinglePass:true,polygonOffset:true,polygonOffsetFactor:-1,
    polygonOffsetUnits:-1,alphaTest:.001,fog:false,
  });
  private readonly surfaceMesh=new THREE.Mesh<THREE.BufferGeometry,THREE.Material[]>(
    new THREE.BufferGeometry(),[this.matte,this.decorationMatte]);
  // Uncovered portions remain plain material, with no fabricated tiles. This
  // shell also occludes the back of markers and the retained coverage cap.
  private readonly backingGeometry=new THREE.IcosahedronGeometry(.997,4);
  private readonly backingMaterial=new THREE.MeshStandardMaterial({
    color:0xffffff,vertexColors:true,roughness:1,metalness:0,flatShading:true,fog:false,
  });
  private readonly backing=new THREE.Mesh(this.backingGeometry,this.backingMaterial);
  // A finer contour encloses both the rotating kraft facets and the much denser
  // painted cells, so daylight cannot show between the paper and its ink.
  private readonly outlineGeometry=new THREE.IcosahedronGeometry(1,10);
  private readonly outlineMaterial=new THREE.MeshBasicMaterial({color:'#33271d',side:THREE.BackSide,fog:false});
  private readonly outline=new THREE.Mesh(this.outlineGeometry,this.outlineMaterial);
  private readonly selectionGeometry=selectionRingGeometry();
  /** One unlit, vertex-coloured material (one pipeline) for both selection marks. */
  private readonly selectionMaterial=new THREE.MeshBasicMaterial({
    vertexColors:true,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,
    polygonOffsetUnits:-3,fog:false,
  });
  private readonly selectionMarker=new THREE.Mesh(this.selectionGeometry,this.selectionMaterial);
  /** The selected cell's own polygon: a painted band inside an ink edge. */
  private readonly cellPositions=new Float32Array(MAX_CORNERS*4*3);
  private readonly cellColors=new Float32Array(MAX_CORNERS*4*3);
  private readonly cellGeometry=new THREE.BufferGeometry();
  private readonly selectionCell=new THREE.Mesh(this.cellGeometry,this.selectionMaterial);
  private cellZoom=NaN;
  /** Viewport frame, in world coordinates (its matrix cancels the parent's). */
  private readonly framePositions=new Float32Array(8*3);
  private readonly frameGeometry=new THREE.BufferGeometry();
  private readonly frameMaterial=new THREE.MeshBasicMaterial({color:'#6b5845',side:THREE.DoubleSide,fog:false});
  private readonly frame=new THREE.Mesh(this.frameGeometry,this.frameMaterial);
  /** Distance from the centre to the nearest viewport edge, in radii given by
   * the parent (0 until known), and the share of it the default view uses. */
  private fitRadius=0;
  private fit=1;
  private readonly pinGeometry=new THREE.ConeGeometry(.012,.036,5);
  private readonly pinMaterial=new THREE.MeshStandardMaterial({
    color:0xffffff,roughness:1,metalness:0,flatShading:true,fog:false,
  });
  private pins:THREE.InstancedMesh|undefined;
  private pinCapacity=0;
  private pinTiles:number[]=[];
  private route:THREE.Mesh<THREE.BufferGeometry,THREE.MeshBasicMaterial>|undefined;
  private routePaths:readonly (readonly number[])[]|undefined;
  private readonly routeAcross=new THREE.Vector3();
  private pinScaleApplied=NaN;
  private requestedMarkers:readonly NativeGlobeMarker[]=[];
  private markerSignature='';
  private surface:WorldPhysicalSurface|undefined;
  private roads:NativeGlobeRoads=NO_ROADS;
  private prepared:PreparedSurface|undefined;
  private selected:number|null=null;
  private yaw=0;
  private pitch=0;
  private zoomFactor=1;
  private maxZoom=2.2;
  /** Radius given by the parent, on screen, in logical pixels (0 when unknown);
   * the default view (zoom 1) shows `fit` of it. */
  private radiusPixels=0;
  private disposed=false;
  private readonly viewportPlanes=[new THREE.Plane(),new THREE.Plane(),new THREE.Plane(),new THREE.Plane()];
  private readonly inverse=new THREE.Matrix4();
  private readonly localRay=new THREE.Ray();
  private readonly unitSphere=new THREE.Sphere(new THREE.Vector3(),1);
  private readonly point=new THREE.Vector3();
  private readonly anchor=new THREE.Vector3();
  private readonly worldPoint=new THREE.Vector3();
  private readonly direction=new THREE.Vector3();
  private readonly cornerPoint=new THREE.Vector3();
  private readonly pitchRotation=new THREE.Quaternion();
  private readonly yawRotation=new THREE.Quaternion();
  private readonly pinMatrix=new THREE.Matrix4();
  private readonly pinRotation=new THREE.Quaternion();
  private readonly pinPosition=new THREE.Vector3();
  private readonly pinScale=new THREE.Vector3(1,1,1);
  private readonly pinColor=new THREE.Color();
  /** Region names (schema 607), drawn on the planet like the game's. */
  private readonly featureLabels=new NativeGlobeFeatureLabels();
  private featuresShown=true;
  private averageTileSize:{surface:WorldPhysicalSurface;size:number}|undefined;
  private readonly eye=new THREE.Vector3();

  constructor(private readonly onSelect:(tileId:number)=>void){
    super();this.name='Native geography globe';this.body.name='Native globe surface frame';
    this.zoomFrame.name='Native globe zoom frame';
    this.surfaceMesh.name='Canonical geographic surface';this.surfaceMesh.visible=false;
    this.backing.name='Uncovered globe backing';this.selectionMarker.name='Selected geographic tile';
    this.outline.name='Globe ink contour';this.selectionCell.name='Selected geographic cell';
    this.selectionMarker.visible=false;this.selectionCell.visible=false;
    this.matte.colorNode=inkedCellBorders();
    bareCardboard(this.backingGeometry);
    this.cellGeometry.setAttribute('position',new THREE.BufferAttribute(this.cellPositions,3));
    this.cellGeometry.setAttribute('color',new THREE.BufferAttribute(this.cellColors,3));
    const cellIndex:number[]=[];
    for(let corner=0;corner<MAX_CORNERS;corner++){
      const next=(corner+1)%MAX_CORNERS;
      for(const ring of [0,2]){
        const a=ring*MAX_CORNERS+corner,b=ring*MAX_CORNERS+next,c=(ring+1)*MAX_CORNERS+corner,d=(ring+1)*MAX_CORNERS+next;
        cellIndex.push(a,c,b,b,c,d);
      }
    }
    this.cellGeometry.setIndex(cellIndex);this.cellGeometry.setDrawRange(0,0);
    this.cellGeometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1.01);
    this.frameGeometry.setAttribute('position',new THREE.BufferAttribute(this.framePositions,3));
    // Outer ring 0–3, inner ring 4–7: four quads around the rectangle.
    this.frameGeometry.setIndex([0,1,5,0,5,4,1,2,6,1,6,5,2,3,7,2,7,6,3,0,4,3,4,7]);
    this.frame.name='Globe viewport frame';this.frame.matrixAutoUpdate=false;this.frame.visible=false;this.frame.frustumCulled=false;
    this.body.add(this.backing,this.surfaceMesh,this.selectionCell,this.selectionMarker,this.featureLabels);
    this.zoomFrame.add(this.body,this.outline);this.clip.add(this.zoomFrame);this.add(this.clip,this.frame);
    this.userData.nativeGlobe=true;this.updatePose();
  }

  /** Current zoom and its bounds (diagnostics, pointer rates). */
  get zoomLevel():number{return this.zoomFactor;}
  get zoomRange():readonly [number,number]{return [MIN_ZOOM,this.maxZoom];}

  setSurface(surface:WorldPhysicalSurface,roads:NativeGlobeRoads=NO_ROADS,focus?:number):void {
    if(this.disposed)throw Error('Le globe a été fermé.');
    if(surface===this.surface&&roads===this.roads)return;
    // Validate/prepare before evicting the accepted resident surface.
    const prepared=prepare(surface,roads),geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(prepared.source.positions,3));
    geometry.setAttribute('color',new THREE.BufferAttribute(prepared.linearColors,4,true));
    geometry.setIndex(new THREE.BufferAttribute(prepared.indices,1));
    for(const range of prepared.source.ranges)
      if(range.count)geometry.addGroup(range.start,range.count,range.transparent?1:0);
    geometry.setAttribute('normal',new THREE.BufferAttribute(prepared.normals,3));
    geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1.003);
    geometry.boundingBox=new THREE.Box3(new THREE.Vector3(-1.003,-1.003,-1.003),new THREE.Vector3(1.003,1.003,1.003));
    const changedOwner=surface!==this.surface,previous=this.surfaceMesh.geometry;
    this.surfaceMesh.geometry=geometry;this.surfaceMesh.visible=true;
    this.surface=surface;this.roads=roads;this.prepared=prepared;previous.dispose();
    this.updateLimits();
    if(changedOwner){
      const axis=surfaceVisibilityAxis(surface.settings.coverage),norm=Math.hypot(...axis);
      this.yaw=Math.atan2(axis[0],axis[2]);this.pitch=Math.asin(axis[1]/norm);
      this.zoomFactor=1;
      if(focus!==undefined&&this.tileDirection(focus,this.direction)){
        this.yaw=Math.atan2(this.direction.x,this.direction.z);
        this.pitch=Math.asin(this.direction.y);
      }
    }
    this.cellZoom=NaN;this.updatePose();
    this.markerSignature='new-surface';this.updateMarkers();
  }

  /** The planet's named regions and the display setting (`showWorldFeatures`).
   * Built once per regions, tile size and font; `font` gives a CSS font at a
   * pixel size. */
  setFeatures(features:StoredWorldFeatures607|undefined,shown:boolean,font:(pixels:number)=>string):void {
    if(this.disposed||!this.surface)return;
    if(this.averageTileSize?.surface!==this.surface)this.averageTileSize={surface:this.surface,size:worldSurfaceAverageTileSize(this.surface.tiles)};
    this.featureLabels.setFeatures(features,this.averageTileSize.size,font);this.featuresShown=shown;
  }

  /** One frame of the region names' fades (`dt` in seconds, Infinity to
   * jump). True while a name still changes: the caller keeps drawing. */
  stepFeatureLabels(dt:number,camera:THREE.Camera):boolean {
    if(this.disposed||!this.featureLabels.visible)return false;
    camera.getWorldPosition(this.eye);this.body.updateWorldMatrix(true,false);this.body.worldToLocal(this.eye);
    // The globe fills its window as the game's planet fills its 20° view.
    const shown=this.zoomFactor*this.fit/(this.fitRadius||1.25);
    return this.featureLabels.step(dt,this.featuresShown,this.eye,globeCameraAltitude(shown));
  }

  /** The screen rectangle given by the page: its four corners in world space
   * (clockwise or not) and the eye. Planes through the eye clip the ball to
   * exactly that rectangle on screen, whatever its depth. `radiusPixels` is
   * the framed radius at zoom 1, used for constant on-screen sizes and rates. */
  setViewport(corners:readonly THREE.Vector3[],eye:THREE.Vector3,radiusPixels:number):void {
    if(this.disposed)return;
    const planes=this.viewportPlanes;
    let valid=corners.length===4&&corners.every(corner=>Number.isFinite(corner.x)&&Number.isFinite(corner.y)&&Number.isFinite(corner.z));
    const centre=this.cornerPoint.set(0,0,0);
    if(valid){
      for(const corner of corners)centre.add(corner);centre.multiplyScalar(.25);
      for(let index=0;index<4&&valid;index++){
        const plane=planes[index]!;plane.setFromCoplanarPoints(eye,corners[index]!,corners[(index+1)%4]!);
        if(!(plane.normal.lengthSq()>.5)||!Number.isFinite(plane.constant))valid=false;
        else if(plane.distanceToPoint(centre)<0)plane.negate();
      }
    }
    // An unusable rectangle never leaves the ball unclipped over other paper.
    if(!valid)for(const plane of planes)plane.set(X_AXIS,-1e6);
    if(this.clip.clippingPlanes!==planes)this.clip.clippingPlanes=planes;
    const pixels=Number.isFinite(radiusPixels)&&radiusPixels>0?radiusPixels:0;
    this.fitRadius=0;let fit=1;
    this.updateWorldMatrix(true,false);
    const radiusWorld=this.getWorldScale(this.worldPoint).x;
    if(valid&&pixels>0&&radiusWorld>0){
      // The planes pass through the eye: the ball's silhouette touches an edge
      // on screen exactly when its centre is one radius from that plane. The
      // default view keeps the whole ball and its contour inside, off-axis
      // perspective included.
      this.getWorldPosition(this.worldPoint);
      this.fitRadius=Math.min(...planes.map(plane=>plane.distanceToPoint(this.worldPoint)))/radiusWorld;
      fit=THREE.MathUtils.clamp(this.fitRadius-(OUTLINE_PIXELS+1.5)/pixels,.3,1);
      // A 1.6 px ink ring just outside the rectangle, slid toward the eye along
      // its own sight lines (same place on screen, in front of the page paper).
      const a=corners[0]!,b=corners[1]!,d=corners[3]!;
      const grow=1.6*radiusWorld/pixels;
      for(let index=0;index<4;index++){
        const corner=corners[index]!,outer=this.point.copy(corner).sub(centre);
        const u=this.anchor.copy(b).sub(a).normalize(),v=this.direction.copy(d).sub(a).normalize();
        const du=Math.sign(outer.dot(u))*grow,dv=Math.sign(outer.dot(v))*grow;
        for(const [ring,offset] of [[0,1],[1,0]] as const){
          this.pinPosition.copy(corner).addScaledVector(u,du*offset).addScaledVector(v,dv*offset);
          this.pinPosition.lerp(eye,.01).toArray(this.framePositions,(ring*4+index)*3);
        }
      }
      (this.frameGeometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate=true;
      this.frameGeometry.computeBoundingSphere();
      this.frame.matrix.copy(this.matrixWorld).invert();this.frame.matrixWorldNeedsUpdate=true;
    }
    if(pixels!==this.radiusPixels||fit!==this.fit){this.radiusPixels=pixels;this.fit=fit;this.updateLimits();this.cellZoom=NaN;}
    this.updatePose();
  }

  setSelected(tile:number|null):void {
    if(this.disposed)return;
    if(tile!==null&&(!Number.isSafeInteger(tile)||tile<0))throw Error('Case sélectionnée invalide.');
    if(tile===this.selected)return;this.selected=tile;this.cellZoom=NaN;this.updateSelection();
  }

  setMarkers(markers:readonly NativeGlobeMarker[]):void {
    if(this.disposed)return;
    if(markers.some(marker=>!Number.isSafeInteger(marker.tile)||marker.tile<0||typeof marker.label!=='string'))
      throw Error('Marqueur géographique invalide.');
    this.requestedMarkers=markers.map(marker=>({...marker,
      color:marker.color instanceof THREE.Color?marker.color.clone():marker.color}));
    this.updateMarkers();
  }

  /** Project the actual pin centres only during a selection gesture. */
  projectMarkers(markers:readonly NativeWorldMarker[],camera:THREE.Camera):{marker:NativeWorldMarker;x:number;y:number}[]{
    if(!this.admitted())return [];
    this.body.updateWorldMatrix(true,false);
    camera.updateWorldMatrix(true,false);
    this.inverse.copy(this.body.matrixWorld).invert();
    this.anchor.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(this.inverse);
    const result:{marker:NativeWorldMarker;x:number;y:number}[]=[];
    for(const marker of markers){
      if(!this.tileDirection(marker.tile,this.direction)||this.direction.dot(this.anchor)<=1)continue;
      this.worldPoint.copy(this.direction).multiplyScalar(1+.018*this.pinScaleApplied).applyMatrix4(this.body.matrixWorld);
      if(this.clip.clippingPlanes.some(plane=>plane.distanceToPoint(this.worldPoint)<0))continue;
      this.worldPoint.project(camera);
      result.push({marker,x:this.worldPoint.x,y:this.worldPoint.y});
    }
    return result;
  }

  /** A single clipped stroke replaces the tile highlight while previewing. */
  setRoutePreview(paths:readonly (readonly number[])[]|undefined):boolean {
    if(this.disposed||paths===this.routePaths)return false;
    this.routePaths=paths;
    const segments=paths?.reduce((total,path)=>total+Math.max(0,path.length-1),0)??0;
    if(!segments&&!this.route?.visible)return false;
    if(segments){
      if(!this.route){
        this.route=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial({color:0xf1ad45,side:THREE.DoubleSide,
          polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,fog:false}));
        this.route.name='Caravan route preview';
        this.route.frustumCulled=false;
        this.body.add(this.route);
      }
      let geometry=this.route.geometry;
      let positions=geometry.getAttribute('position') as THREE.BufferAttribute|undefined;
      if(!positions||positions.count<6*segments){
        geometry.dispose();
        geometry=this.route.geometry=new THREE.BufferGeometry();
        positions=new THREE.BufferAttribute(new Float32Array(18*2**Math.ceil(Math.log2(segments))),3).setUsage(THREE.DynamicDrawUsage);
        geometry.setAttribute('position',positions);
      }
      this.layoutRoute(positions);
    }else if(this.route)this.route.visible=false;
    this.updateSelection();
    return true;
  }

  private layoutRoute(positions:THREE.BufferAttribute):void {
    const halfWidth=1.3/(this.shownPixels()*this.zoomFactor);
    let vertex=0;
    const write=(point:THREE.Vector3,side:number)=>positions.setXYZ(vertex++,
      point.x+this.routeAcross.x*side,point.y+this.routeAcross.y*side,point.z+this.routeAcross.z*side);
    for(const path of this.routePaths!){
      for(let index=1;index<path.length;index++){
        if(!this.tileDirection(path[index-1]!,this.anchor)||!this.tileDirection(path[index]!,this.direction))continue;
        this.routeAcross.crossVectors(this.anchor,this.direction).setLength(halfWidth);
        this.anchor.multiplyScalar(1.006);this.direction.multiplyScalar(1.006);
        write(this.anchor,1);write(this.anchor,-1);write(this.direction,1);
        write(this.direction,1);write(this.anchor,-1);write(this.direction,-1);
      }
    }
    positions.addUpdateRange(0,vertex*3);positions.needsUpdate=true;
    this.route!.geometry.setDrawRange(0,vertex);this.route!.visible=vertex>0;
  }

  /** Angular deltas in radians. */
  rotate(dx:number,dy:number):void {
    if(this.disposed)return;
    if(!Number.isFinite(dx)||!Number.isFinite(dy))return;
    this.yaw=(this.yaw+dx)%(Math.PI*2);
    this.pitch=THREE.MathUtils.clamp(this.pitch+dy,-Math.PI*.49,Math.PI*.49);
    this.updatePose();
  }

  /** A drag of logical pixels: the surface under the pointer follows it, in
   * both directions and at every zoom, instead of spinning faster as the ball
   * gets closer. (A positive yaw turns the facing side toward screen left.) */
  drag(dxPixels:number,dyPixels:number):void {
    const radius=this.shownPixels()*this.zoomFactor;
    this.rotate(-dxPixels/radius,dyPixels/radius);
  }

  /** Logarithmic zoom delta: positive values bring the ball closer. With a
   * raycaster, the point under the pointer stays under it (when the pitch
   * limit allows), like a map. Bounded so that the deepest zoom shows one cell
   * a few tens of pixels wide. */
  zoom(delta:number,raycaster?:THREE.Raycaster):void {
    if(this.disposed||!Number.isFinite(delta))return;
    const next=THREE.MathUtils.clamp(this.zoomFactor*Math.exp(THREE.MathUtils.clamp(delta,-2,2)),MIN_ZOOM,this.maxZoom);
    if(next===this.zoomFactor)return;
    const anchored=!!raycaster&&this.rayPoint(raycaster,this.body,this.anchor);
    this.zoomFactor=next;this.updatePose();
    if(anchored&&this.rayPoint(raycaster!,this.zoomFrame,this.direction))this.turnTo(this.anchor,this.direction);
  }

  /** Query only, for hover/drag admission: the tile under the ray, -1 on the
   * bare cardboard (no tile), null when the ray misses the visible ball. */
  probe(raycaster:THREE.Raycaster):number|null {
    if(!this.admitted()||!this.rayPoint(raycaster,this.body,this.point))return null;
    return pickGlobeTile(this.prepared!.source,[this.point.x,this.point.y,this.point.z])??-1;
  }

  /** Query only. Coverage holes and clipped parts return null. */
  hitTest(raycaster:THREE.Raycaster):number|null {
    const tile=this.probe(raycaster);return tile===null||tile<0?null:tile;
  }

  /** Commit a deliberate click. Drag/hover callers use probe instead. */
  pick(raycaster:THREE.Raycaster):number|null {
    const tile=this.hitTest(raycaster);
    if(tile!==null){this.setSelected(tile);this.onSelect(tile);}return tile;
  }

  dispose():void {
    if(this.disposed)return;this.disposed=true;
    this.surfaceMesh.geometry.dispose();this.matte.dispose();this.decorationMatte.dispose();
    this.backingGeometry.dispose();this.backingMaterial.dispose();
    this.outlineGeometry.dispose();this.outlineMaterial.dispose();
    this.selectionGeometry.dispose();this.selectionMaterial.dispose();
    this.cellGeometry.dispose();this.frameGeometry.dispose();this.frameMaterial.dispose();
    this.route?.geometry.dispose();this.route?.material.dispose();
    if(this.pins){this.body.remove(this.pins);this.pins.dispose();this.pins=undefined;}
    this.featureLabels.dispose();this.averageTileSize=undefined;
    this.pinGeometry.dispose();this.pinMaterial.dispose();
    this.surface=undefined;this.prepared=undefined;this.requestedMarkers=[];this.pinTiles=[];
    this.markerSignature='';this.body.clear();this.zoomFrame.clear();this.clip.clear();this.clear();
  }

  private admitted():boolean {
    if(this.disposed||!this.prepared||!this.surfaceMesh.visible)return false;
    for(let owner:THREE.Object3D|null=this;owner;owner=owner.parent)if(!owner.visible)return false;
    return true;
  }

  /** The ray's first point on the unit sphere of `frame`, as a unit vector of
   * that frame, if it lies inside the viewport and the ray's range. */
  private rayPoint(raycaster:THREE.Raycaster,frame:THREE.Object3D,target:THREE.Vector3):boolean {
    frame.updateWorldMatrix(true,false);
    this.inverse.copy(frame.matrixWorld).invert();
    this.localRay.copy(raycaster.ray).applyMatrix4(this.inverse);
    if(!this.localRay.intersectSphere(this.unitSphere,target))return false;
    this.worldPoint.copy(target).applyMatrix4(frame.matrixWorld);
    const distance=this.worldPoint.distanceTo(raycaster.ray.origin);
    if(distance<raycaster.near||distance>raycaster.far)return false;
    for(const plane of this.clip.clippingPlanes)if(!(plane.distanceToPoint(this.worldPoint)>=0))return false;
    target.normalize();return true;
  }

  /** Turns the planet so that its unit vector `from` faces the view direction
   * `to` (zoom frame coordinates), under the yaw/pitch convention. */
  private turnTo(from:THREE.Vector3,to:THREE.Vector3):void {
    const qx=to.x,qy=from.y,rest=1-qx*qx-qy*qy;
    if(rest<0)return;
    let best:[number,number]|undefined,bestCost=Infinity;
    for(const sign of [1,-1]){
      const qz=sign*Math.sqrt(rest);
      const yaw=Math.atan2(from.x,from.z)-Math.atan2(qx,qz);
      let pitch=Math.atan2(to.z,to.y)-Math.atan2(qz,qy);
      pitch=Math.atan2(Math.sin(pitch),Math.cos(pitch));
      if(Math.abs(pitch)>Math.PI*.49)continue;
      const cost=Math.abs(pitch-this.pitch)+Math.abs(Math.atan2(Math.sin(yaw-this.yaw),Math.cos(yaw-this.yaw)));
      if(cost<bestCost){bestCost=cost;best=[yaw,pitch];}
    }
    if(!best)return;
    this.yaw=best[0]%(Math.PI*2);this.pitch=best[1];this.updatePose();
  }

  private updateLimits():void {
    const radius=this.prepared?Math.sqrt(this.prepared.source.pickRadiusSq):0;
    this.maxZoom=radius>0&&this.radiusPixels>0?
      THREE.MathUtils.clamp(DEEPEST_TILE_PIXELS/(2*radius*this.shownPixels()),2.2,64):2.2;
    this.zoomFactor=THREE.MathUtils.clamp(this.zoomFactor,MIN_ZOOM,this.maxZoom);
  }

  /** On-screen radius of the default view, in logical pixels. */
  private shownPixels():number {return (this.radiusPixels||236)*this.fit;}

  private updatePose():void {
    // Match the canonical globe's Rx(pitch) × Ry(−yaw) convention. The parent
    // owns placement/scale in the panel; zoom widens the frame across the
    // screen only (see the class note).
    this.pitchRotation.setFromAxisAngle(X_AXIS,this.pitch);
    this.yawRotation.setFromAxisAngle(Y_AXIS,-this.yaw);
    this.body.quaternion.copy(this.pitchRotation).multiply(this.yawRotation);this.body.updateMatrix();
    const zoom=this.zoomFactor;
    const fit=this.fit,lateral=zoom*fit;
    this.zoomFrame.scale.set(lateral,lateral,Math.min(zoom,1)*fit);this.zoomFrame.updateMatrix();
    // The frame closes the cut edges only while the ball (and its contour)
    // overflows the rectangle.
    this.frame.visible=this.fitRadius>0&&lateral+OUTLINE_PIXELS/(this.radiusPixels||236)>this.fitRadius;
    const pixels=this.shownPixels()*zoom;
    this.outline.scale.setScalar(1+OUTLINE_PIXELS/pixels);this.outline.updateMatrix();
    // Markers stay a readable size instead of growing with the ball.
    const marker=zoom**-.8,pin=zoom**-.6;
    if(this.selectionMarker.scale.x!==marker){this.selectionMarker.scale.setScalar(marker);this.selectionMarker.updateMatrix();}
    if(pin!==this.pinScaleApplied)this.layoutPins();
    if(zoom!==this.cellZoom)this.updateSelection();
  }

  private tileRow(tile:number):number {
    const geometry=this.prepared?.source;if(!geometry)return -1;
    return geometry.tileIds[tile]===tile?tile:geometry.tileIds.indexOf(tile);
  }

  private tileDirection(tile:number,target:THREE.Vector3):boolean {
    const geometry=this.prepared?.source,row=this.tileRow(tile);
    if(!geometry||row<0)return false;
    target.fromArray(geometry.centres,row*3).normalize();return true;
  }

  private updateSelection():void {
    const geometry=this.prepared?.source,row=this.selected===null?-1:this.tileRow(this.selected);
    const visible=!!geometry&&row>=0&&this.tileDirection(this.selected!,this.direction);
    this.cellZoom=this.zoomFactor;
    if(!visible||this.route?.visible){this.selectionMarker.visible=false;this.selectionCell.visible=false;return;}
    // The selected cell's polygon, at a readable band width whatever the zoom.
    const first=geometry.starts[row]!,count=Math.min(MAX_CORNERS,geometry.counts[row]!),p=geometry.positions;
    let corner=0;for(let index=0;index<count;index++){const at=(first+index+1)*3;corner+=Math.hypot(p[at]!-this.direction.x,p[at+1]!-this.direction.y,p[at+2]!-this.direction.z);}
    const shown=this.shownPixels()*this.zoomFactor,cellPixels=corner/count*shown;
    const ink=Math.min(.2,SELECTION_INK_PIXELS/Math.max(cellPixels,1e-6)),paint=Math.min(.32,SELECTION_PAINT_PIXELS/Math.max(cellPixels,1e-6));
    const fractions=[1-ink-paint,1-ink,1-ink,1],colors=[SELECTION_GOLD,SELECTION_GOLD,SELECTION_INK,SELECTION_INK];
    for(let ring=0;ring<4;ring++)for(let index=0;index<MAX_CORNERS;index++){
      const source=(first+Math.min(index,count-1)+1)*3,t=fractions[ring]!,out=(ring*MAX_CORNERS+index)*3;
      this.point.set(p[source]!,p[source+1]!,p[source+2]!).sub(this.direction).multiplyScalar(t).add(this.direction).setLength(1.0015);
      this.cellPositions[out]=this.point.x;this.cellPositions[out+1]=this.point.y;this.cellPositions[out+2]=this.point.z;
      const color=colors[ring]!;this.cellColors[out]=color.r;this.cellColors[out+1]=color.g;this.cellColors[out+2]=color.b;
    }
    // Unused corners repeat the last one (zero-area triangles).
    (this.cellGeometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate=true;
    (this.cellGeometry.getAttribute('color') as THREE.BufferAttribute).needsUpdate=true;
    this.cellGeometry.setDrawRange(0,MAX_CORNERS*12);
    this.selectionCell.visible=true;this.selectionCell.userData.tile=this.selected;
    // The ring encloses a cell too small to outline; it gives way to the
    // outline once the cell would fill it.
    this.selectionMarker.visible=cellPixels+1<RING_RADII[0]*this.zoomFactor**-.8*shown;
    this.selectionMarker.position.copy(this.direction).multiplyScalar(1.003);
    this.selectionMarker.quaternion.setFromUnitVectors(Z_AXIS,this.direction);
    this.selectionMarker.userData.tile=this.selected;
    this.selectionMarker.updateMatrix();
  }

  private updateMarkers():void {
    if(!this.prepared)return;
    const markers=this.requestedMarkers.filter(marker=>this.tileDirection(marker.tile,this.direction));
    const signature=markers.map(marker=>{
      this.pinColor.set(marker.color??'#7e5247');
      return `${marker.tile}:${marker.label}:${this.pinColor.getHexString()}`;
    }).join('|');
    if(signature===this.markerSignature)return;
    this.markerSignature=signature;this.pinTiles=markers.map(marker=>marker.tile);
    if(!markers.length){if(this.pins)this.pins.count=0;this.userData.markers=[];return;}
    if(markers.length>this.pinCapacity){
      this.pinCapacity=2**Math.ceil(Math.log2(Math.max(8,markers.length)));
      if(this.pins){this.body.remove(this.pins);this.pins.dispose();}
      this.pins=new THREE.InstancedMesh(this.pinGeometry,this.pinMaterial,this.pinCapacity);
      this.pins.name='Geographic object pins';this.pins.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.pins.frustumCulled=false;this.body.add(this.pins);
    }
    const pins=this.pins!;
    for(let index=0;index<markers.length;index++){this.pinColor.set(markers[index]!.color??'#7e5247');pins.setColorAt(index,this.pinColor);}
    if(pins.instanceColor)pins.instanceColor.needsUpdate=true;
    this.layoutPins();
    this.userData.markers=markers.map(({tile,label})=>({tile,label}));
  }

  /** Pin matrices for the current marker scale (on marker or zoom changes). */
  private layoutPins():void {
    const scale=this.zoomFactor**-.6;this.pinScaleApplied=scale;
    const pins=this.pins;if(!pins)return;
    this.pinScale.setScalar(scale);
    for(let index=0;index<this.pinTiles.length;index++){
      if(!this.tileDirection(this.pinTiles[index]!,this.direction))continue;
      this.pinPosition.copy(this.direction).multiplyScalar(1+.018*scale);
      this.pinRotation.setFromUnitVectors(Y_AXIS,this.direction);
      this.pinMatrix.compose(this.pinPosition,this.pinRotation,this.pinScale);
      pins.setMatrixAt(index,this.pinMatrix);
    }
    pins.count=this.pinTiles.length;pins.instanceMatrix.needsUpdate=true;
  }
}
