import * as THREE from 'three/webgpu';
import {attribute,texture,uv,vec4} from 'three/tsl';
import type {StoredWorldFeatures607} from '../sim/world-features-607';

/** Region names on the world globe, as RimWorld draws them (`WorldFeatures`,
 * `WorldFeatureTextMesh_TextMeshPro`, Core 1.6.4871), in one resident mesh:
 * - each name is wrapped once at its most balanced space when it is wider
 *   than 150 « Medium » pixels (`WordWrapAt`), measured with the interface
 *   font at the game's Medium size;
 * - its letters lie flat on the planet around the region's draw centre,
 *   baseline toward the east and top toward the north (`LookRotation` on the
 *   centre, turned by the saved draw angle), each glyph corner brought back
 *   onto the sphere a little above the ground (`WrapAroundPlanetSurface`);
 * - its font size is the region's effective size (the game's curve of
 *   `maxDrawSizeInTiles`) × the average tile size, at TextMeshPro's tenth of
 *   a world unit per point;
 * - a name shows only while the display setting is on and its centre faces
 *   the camera (`HiddenBehindTerrainNow`), and fades in or out at five per
 *   second according to the camera altitude (`GoodCameraAltitudeFor`).
 * Adaptation: the game writes white at 30 % opacity on its dark planet; the
 * paper globe takes dark ink with a paper halo, more opaque.
 *
 * The glyphs come from one small atlas of the characters actually used; the
 * geometry is built when the regions change, never per frame. A frame only
 * rewrites the per-vertex opacity while a name is fading. Region names come
 * from saves: they are only drawn into the atlas canvas, never into the DOM. */

/** `WorldFeature.EffectiveDrawSizeCurve`. */
export const FEATURE_DRAW_SIZE_CURVE:readonly (readonly [number,number])[]=[[10,15],[25,40],[50,90],[100,150],[200,200]];
export function featureEffectiveDrawSize(maxDrawSizeInTiles:number):number {
  const curve=FEATURE_DRAW_SIZE_CURVE;
  if(!(maxDrawSizeInTiles>curve[0]![0]))return curve[0]![1];
  for(let i=1;i<curve.length;i++){
    const [x1,y1]=curve[i]!;if(maxDrawSizeInTiles>x1)continue;
    const [x0,y0]=curve[i-1]!;return y0+(y1-y0)*(maxDrawSizeInTiles-x0)/(x1-x0);
  }
  return curve[curve.length-1]![1];
}
/** `WorldCameraDriver`: altitudes and the « very close » zoom range. */
export const WORLD_CAMERA_MIN_ALTITUDE=125,WORLD_CAMERA_MAX_ALTITUDE=1100;
const ALPHA_SCALE=30,VISIBLE_MINIMUM=.04,VISIBLE_MAXIMUM=1;
/** `WorldFeatures.AlphaChangeSpeed`, opacity per second. */
export const FEATURE_FADE_PER_SECOND=5;
/** `WorldFeatures.GoodCameraAltitudeFor`, the planet layer being selected. */
export function featureGoodAtAltitude(effectiveDrawSize:number,altitude:number):boolean {
  const percent=THREE.MathUtils.clamp((altitude-WORLD_CAMERA_MIN_ALTITUDE)/(WORLD_CAMERA_MAX_ALTITUDE-WORLD_CAMERA_MIN_ALTITUDE),0,1);
  const scaled=altitude/ALPHA_SCALE,size=effectiveDrawSize/(scaled*scaled);
  if(percent<.025&&size>=.56)return false;
  if(size<VISIBLE_MINIMUM)return percent<=.07;
  if(size>VISIBLE_MAXIMUM)return percent>=.35;
  return true;
}
/** The game camera's altitude that shows the planet (radius 100) as large in
 * its 20° field as the globe fills its window: `shown` is the globe's radius
 * over the window's half extent. */
export function globeCameraAltitude(shown:number):number {
  const angle=Math.atan(Math.max(shown,1e-6)*Math.tan(THREE.MathUtils.degToRad(10)));
  return THREE.MathUtils.clamp(100/Math.sin(angle),WORLD_CAMERA_MIN_ALTITUDE,WORLD_CAMERA_MAX_ALTITUDE);
}
/** `GenText.WordWrapAt`: unchanged below the width or without a space, else
 * cut at the space whose two sides are the closest in width. */
export function wrapFeatureName(name:string,maxWidth:number,width:(text:string)=>number):string[] {
  if(width(name)<maxWidth)return [name];
  let best=-1,gap=Infinity;
  for(let i=0;i<name.length;i++){
    if(name[i]!==' ')continue;
    const difference=Math.abs(width(name.slice(0,i))-width(name.slice(i+1)));
    if(difference<gap){gap=difference;best=i;}
  }
  return best<0?[name]:[name.slice(0,best),name.slice(best+1)];
}

/** `WorldFeatures.TextWrapThreshold`, pixels of the Medium font. */
export const FEATURE_WRAP_WIDTH=150;
const MEDIUM_PIXELS=21;
/** TextMeshPro: one point of font size is a tenth of a world unit. */
const UNITS_PER_POINT=.1,PLANET_RADIUS=100;
/** `WrapAroundPlanetSurface` lifts the text 0.4 above the 100 radius. */
const LABEL_RADIUS=(PLANET_RADIUS+.4)/PLANET_RADIUS;
const ATLAS_FONT=48,ATLAS_PAD=10,ATLAS_COLUMNS=24,MAX_GLYPHS=1024,LINE_SPACING=1.15;
const INK='#2f241b',HALO='rgba(247,239,222,.92)',MAX_OPACITY=.62;
const Y_AXIS=new THREE.Vector3(0,1,0),X_AXIS=new THREE.Vector3(1,0,0);

interface Atlas {map:THREE.Texture;cell:{width:number;height:number;baseline:number};columns:number;rows:number;glyphs:Map<string,{index:number;advance:number}>}
function canvas2d(width:number,height:number){
  const canvas=typeof document!=='undefined'?document.createElement('canvas'):typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(1,1):undefined;
  if(canvas){canvas.width=width;canvas.height=height;}
  const context=canvas?.getContext('2d') as CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D|null|undefined;
  return {canvas,context};
}
function buildAtlas(characters:readonly string[],font:string):Atlas {
  const probe=canvas2d(1,1).context;if(probe)probe.font=font;
  const advance=(c:string)=>probe?probe.measureText(c).width:ATLAS_FONT*.55;
  const widest=Math.max(ATLAS_FONT*.6,...characters.map(advance));
  const cell={width:Math.ceil(widest+ATLAS_PAD*2),height:Math.ceil(ATLAS_FONT*1.32+ATLAS_PAD*2),baseline:Math.ceil(ATLAS_PAD+ATLAS_FONT*1.02)};
  const columns=Math.max(1,Math.min(ATLAS_COLUMNS,characters.length)),rows=Math.max(1,Math.ceil(characters.length/columns));
  const {canvas,context}=canvas2d(columns*cell.width,rows*cell.height),glyphs=new Map<string,{index:number;advance:number}>();
  if(context){context.font=font;context.textBaseline='alphabetic';context.lineJoin='round';context.lineWidth=ATLAS_FONT*.2;context.strokeStyle=HALO;context.fillStyle=INK;}
  characters.forEach((character,index)=>{
    glyphs.set(character,{index,advance:advance(character)});
    if(!context)return;
    const x=(index%columns)*cell.width+ATLAS_PAD,y=Math.floor(index/columns)*cell.height+cell.baseline;
    context.strokeText(character,x,y);context.fillText(character,x,y);
  });
  const map=context&&canvas?new THREE.CanvasTexture(canvas as HTMLCanvasElement):new THREE.DataTexture(new Uint8Array(4),1,1,THREE.RGBAFormat,THREE.UnsignedByteType);
  map.colorSpace=THREE.SRGBColorSpace;map.minFilter=THREE.LinearFilter;map.magFilter=THREE.LinearFilter;map.generateMipmaps=false;map.needsUpdate=true;
  return {map,cell,columns,rows,glyphs};
}

export class NativeGlobeFeatureLabels extends THREE.Mesh<THREE.BufferGeometry,THREE.MeshBasicNodeMaterial> {
  private atlas:Atlas|undefined;
  private source:StoredWorldFeatures607|undefined;
  private sourceKey='';
  /** Per region: effective draw size, unit centre, fade, first vertex, vertex count. */
  private sizes=new Float32Array(0);
  private centres=new Float32Array(0);
  private alpha=new Float32Array(0);
  private shownAlpha=new Float32Array(0);
  private starts=new Uint32Array(0);
  private counts=new Uint32Array(0);
  private vertexAlpha=new Float32Array(0);
  private disposed=false;

  constructor(){
    super(new THREE.BufferGeometry(),new THREE.MeshBasicNodeMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false,toneMapped:false,
      polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));
    this.name='Region names';this.renderOrder=3;this.frustumCulled=false;this.visible=false;
  }

  /** Rebuilds the names when the regions, the tile size or the font change. */
  setFeatures(features:StoredWorldFeatures607|undefined,averageTileSize:number,font:(pixels:number)=>string):void {
    if(this.disposed)return;
    const atlasFont=font(ATLAS_FONT),key=`${averageTileSize}|${atlasFont}`;
    if(features===this.source&&key===this.sourceKey)return;
    this.source=features;this.sourceKey=key;
    const list=features?.features??[];
    const measure=canvas2d(1,1).context;if(measure)measure.font=font(MEDIUM_PIXELS);
    const width=(text:string)=>measure?measure.measureText(text).width:text.length*MEDIUM_PIXELS*.5;
    const lines=list.map(feature=>wrapFeatureName(feature.name,FEATURE_WRAP_WIDTH,width));
    const characters:string[]=[];const seen=new Set<string>();
    for(const label of lines)for(const line of label)for(const character of line)if(character!==' '&&!seen.has(character)&&characters.length<MAX_GLYPHS){seen.add(character);characters.push(character);}
    if(!characters.includes('?'))characters.push('?');
    this.atlas?.map.dispose();
    const atlas=buildAtlas(characters,atlasFont);this.atlas=atlas;
    const glyphCount=lines.reduce((sum,label)=>sum+label.reduce((n,line)=>n+[...line].filter(c=>c!==' ').length,0),0);
    const positions=new Float32Array(glyphCount*4*3),uvs=new Float32Array(glyphCount*4*2),alphas=new Float32Array(glyphCount*4),indices=new Uint32Array(glyphCount*6);
    this.sizes=new Float32Array(list.length);this.centres=new Float32Array(list.length*3);this.alpha=new Float32Array(list.length);this.shownAlpha=new Float32Array(list.length).fill(-1);
    this.starts=new Uint32Array(list.length);this.counts=new Uint32Array(list.length);
    const centre=new THREE.Vector3(),east=new THREE.Vector3(),north=new THREE.Vector3(),baseline=new THREE.Vector3(),up=new THREE.Vector3(),point=new THREE.Vector3();
    const cellWidth=atlas.cell.width/ATLAS_FONT,cellHeight=atlas.cell.height/ATLAS_FONT,above=atlas.cell.baseline/ATLAS_FONT,pad=ATLAS_PAD/ATLAS_FONT;
    const atlasWidth=atlas.columns*atlas.cell.width,atlasHeight=atlas.rows*atlas.cell.height;
    let vertex=0,index=0;
    list.forEach((feature,label)=>{
      const size=featureEffectiveDrawSize(feature.maxDrawSizeInTiles);this.sizes[label]=size;
      centre.fromArray(feature.drawCenter);if(!(centre.lengthSq()>0))centre.set(0,0,1);centre.normalize();
      this.centres.set([centre.x,centre.y,centre.z],label*3);
      // LookRotation(cross(n, up), n): text in the tangent plane, read from outside.
      east.crossVectors(Y_AXIS,centre);if(east.lengthSq()<1e-10)east.crossVectors(X_AXIS,centre).negate();east.normalize();
      north.crossVectors(centre,east).normalize();
      const angle=THREE.MathUtils.degToRad(feature.drawAngle??0),cos=Math.cos(angle),sin=Math.sin(angle);
      baseline.copy(east).multiplyScalar(cos).addScaledVector(north,sin);up.copy(north).multiplyScalar(cos).addScaledVector(east,-sin);
      const em=size*averageTileSize*UNITS_PER_POINT,rows=lines[label]!;
      this.starts[label]=vertex;
      rows.forEach((line,row)=>{
        const glyphs=[...line].map(c=>atlas.glyphs.get(c)??atlas.glyphs.get('?')!),total=glyphs.reduce((sum,g)=>sum+g.advance,0)/ATLAS_FONT;
        // Middle-centre alignment of the block; the line box centre is a third of an em above the baseline.
        const base=((rows.length-1)/2-row)*LINE_SPACING-.33;let pen=-total/2;
        [...line].forEach((character,at)=>{
          const glyph=glyphs[at]!;
          if(character!==' '){
            const left=pen-pad,right=left+cellWidth,top=base+above,bottom=top-cellHeight;
            const column=glyph.index%atlas.columns,cellRow=Math.floor(glyph.index/atlas.columns);
            const u0=column*atlas.cell.width/atlasWidth,u1=(column+1)*atlas.cell.width/atlasWidth,v1=1-cellRow*atlas.cell.height/atlasHeight,v0=1-(cellRow+1)*atlas.cell.height/atlasHeight;
            const corners=[[left,bottom,u0,v0],[right,bottom,u1,v0],[right,top,u1,v1],[left,top,u0,v1]] as const;
            for(const [x,y,u,v] of corners){
              point.copy(centre).multiplyScalar(PLANET_RADIUS).addScaledVector(baseline,x*em).addScaledVector(up,y*em).setLength(LABEL_RADIUS);
              positions.set([point.x,point.y,point.z],vertex*3);uvs.set([u,v],vertex*2);vertex++;
            }
            const first=vertex-4;indices.set([first,first+1,first+2,first,first+2,first+3],index);index+=6;
          }
          pen+=glyph.advance/ATLAS_FONT;
        });
      });
      this.counts[label]=vertex-this.starts[label]!;
    });
    this.vertexAlpha=alphas;
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
    geometry.setAttribute('uv',new THREE.BufferAttribute(uvs,2));
    geometry.setAttribute('labelAlpha',new THREE.BufferAttribute(alphas,1).setUsage(THREE.DynamicDrawUsage));
    geometry.setIndex(new THREE.BufferAttribute(indices,1));
    geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(),LABEL_RADIUS*1.01);
    this.geometry.dispose();this.geometry=geometry;
    const ink=texture(atlas.map,uv());
    this.material.colorNode=vec4(ink.rgb,ink.a.mul(attribute('labelAlpha','float')).mul(MAX_OPACITY));
    this.material.needsUpdate=true;
    this.visible=glyphCount>0;
  }

  /** One frame: `camera` is the eye in this mesh's frame (unit planet),
   * `altitude` the equivalent game camera altitude. Returns true while a
   * name is still fading. */
  step(dt:number,shown:boolean,camera:THREE.Vector3,altitude:number):boolean {
    if(this.disposed||!this.source)return false;
    const count=this.sizes.length,instant=!Number.isFinite(dt);let fading=false,changed=false;
    for(let label=0;label<count;label++){
      const at=label*3,facing=this.centres[at]!*camera.x+this.centres[at+1]!*camera.y+this.centres[at+2]!*camera.z>=LABEL_RADIUS;
      const active=shown&&facing;
      if(active){
        const target=featureGoodAtAltitude(this.sizes[label]!,altitude)?1:0,before=this.alpha[label]!;
        const next=instant?target:THREE.MathUtils.clamp(before+(target?1:-1)*FEATURE_FADE_PER_SECOND*dt,0,1);
        this.alpha[label]=next;if(next!==target)fading=true;
      }
      const display=active?this.alpha[label]!:0;
      if(display!==this.shownAlpha[label]){
        this.shownAlpha[label]=display;changed=true;
        this.vertexAlpha.fill(display,this.starts[label]!,this.starts[label]!+this.counts[label]!);
      }
    }
    if(changed){const attribute=this.geometry.getAttribute('labelAlpha') as THREE.BufferAttribute|undefined;if(attribute)attribute.needsUpdate=true;}
    return fading||changed;
  }

  dispose():void {
    if(this.disposed)return;this.disposed=true;
    this.geometry.dispose();this.material.dispose();this.atlas?.map.dispose();this.atlas=undefined;this.source=undefined;
  }
}
