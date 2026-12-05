/** One opaque surface graph, with texture encoding published as data. Geometry,
 * pose, lighting and material ownership never depend on a texture-style name. */
import type * as THREE from 'three/webgpu';
import {Fn,If,float,normalView,uv,varying,vec2,vec3} from 'three/tsl';
import type {GraphicsStyleContext} from '../graphics-style';
import {GENERIC_REFERENCE_PROFILE} from '../origami/reference-profiles';
import {physicalPaintMetric,applyPhysicalPaintMetric,referencePaintBumpNormal} from '../origami/paint-metric';
import {installGlobalReliefLod} from '../origami/relief-lod';
import {physicalFaceMaskUvNode} from './PhysicalFaceMask';

export interface SharedPaintSurfaceOptions {
 readonly context:GraphicsStyleContext|undefined;
 /** Untouched, authored base RGB. Generic paint modulates this value only. */
 readonly base:THREE.Node<'vec3'>;
 /** Complete original Pastel color expression, including its original UV map. */
 readonly pastel:THREE.Node<'vec3'>;
 readonly faceUv?:THREE.Node<'vec2'>;
 /** The UV components already travel in a producer's interpolated value. */
 readonly faceUvInterpolated?:boolean;
 readonly profile?:THREE.Node<'float'>;
 /** The fixed game palette is admitted into bank0 before any dynamic human
  * pigments. Caller must use only those proven static virtual profiles. */
 readonly pigmentDomain?:'game-static78';
 readonly includeGeneric?:boolean;
 /** An exact caller-supplied vertex mapping may replace the rendered-triangle
  * metric. Non-affine wind/morphs keep the actual fragment metric by default. */
 readonly pigmentUv?:THREE.Node<'vec2'>;
 /** The face UV spans exactly one planar rectangle per face (unit boxes, door
  * leaves, capsule panels). Its paper/fill mask is then read in world
  * proportions instead of being stretched by the face aspect ratio. A node
  * restricts it to the rectangular faces of a shared vocabulary. */
 readonly physicalFaceMask?:boolean|THREE.Node<'bool'>;
 /** Exact world width/height of the face when already known at the vertex
  * stage; otherwise the fragment metric of the actual triangle is used. */
 readonly faceSize?:THREE.Node<'vec2'>;
 /** Explicit per-fragment paper/fill mask coordinate, for producers that
  * already know the visible surface in world units (linked walls). */
 readonly faceMaskUv?:(raw:THREE.Node<'vec2'>)=>THREE.Node<'vec2'>;
 /** Preparation-only rasterizers retain the real post-morph 3D surface here
  * while their clip positions address an atlas. Ordinary draws use view space. */
 readonly surfacePosition?:THREE.Node<'vec3'>;
 /** Optional post-morph geometric normal for the painted surface. */
 readonly surfaceNormal?:THREE.Node<'vec3'>;
 /** Optional exact coverage in the actual face domain. Pigment/paper RGB and
  * their original UVs remain unchanged; bump probes query their shifted UV. */
 readonly coverage?:(faceUv:THREE.Node<'vec2'>,faceProfile:THREE.Node<'float'>,probe?:'x'|'y')=>THREE.Node<'float'>;
 /** Clinical recoloring belongs to the body, before the painted stroke. */
 readonly gouacheTransform?:(body:THREE.Node<'vec3'>)=>THREE.Node<'vec3'>;
 /** Optional authored detail, applied before clinical/multiplier transforms.
  * When disabled it is absent from the compiled Source program. */
 readonly personalizedGouacheTransform?:(body:THREE.Node<'vec3'>)=>THREE.Node<'vec3'>;
 readonly stroke?:(body:THREE.Node<'vec3'>)=>THREE.Node<'vec3'>;
}

function faceMaskAt(options:SharedPaintSurfaceOptions,raw:THREE.Node<'vec2'>,metric:THREE.Node<'vec3'>):THREE.Node<'vec2'>{
 if(options.faceMaskUv)return options.faceMaskUv(raw);
 const flag=options.physicalFaceMask;if(!flag)return raw;
 const physical=physicalFaceMaskUvNode(raw,options.faceSize?vec3(options.faceSize.x,0,options.faceSize.y):metric);
 return flag===true?physical:flag.select(physical,raw);
}
function paintInputs(options:SharedPaintSurfaceOptions){
 const context=options.context!,suppliedUv=options.faceUv??uv(),raw=options.faceUvInterpolated||Reflect.get(suppliedUv,'isVaryingNode')===true?suppliedUv:varying(suppliedUv),resolved=options.profile?context.resolvedPaintIdsNode(options.profile):undefined,ids=resolved
  ?varying(Fn(()=>{const value=vec2(0).toVar();If(context.surfaceEncoding.greaterThan(0),()=>{value.assign(resolved);});return value;})()).setInterpolation('flat')
  :context.genericPaintIdsNode(true);
 const metric=physicalPaintMetric(raw,options.surfacePosition).toVar(),density=metric.x.mul(metric.z).max(1e-20).sqrt().reciprocal(),pigment=options.pigmentUv??applyPhysicalPaintMetric(raw,metric,density);
 return{raw,mask:faceMaskAt(options,raw,metric),ids,metric,density,pigment,genericOnly:options.profile===undefined,gameStaticBank0:options.pigmentDomain==='game-static78'};
}

function surfaceColor(options:SharedPaintSurfaceOptions,inputs:ReturnType<typeof paintInputs>):THREE.Node<'vec3'>{
 const context=options.context!,sample=context.facePaintNode(inputs.pigment,inputs.mask,inputs.ids.x,inputs.ids.y,context.reliefEnabled,true,inputs.genericOnly,inputs.gameStaticBank0,options.coverage?.(inputs.mask,inputs.ids.y)).toVar();
 let body:THREE.Node<'vec3'>=options.profile&&options.includeGeneric===false?sample.rgb:sample.rgb.mul(inputs.ids.x.equal(GENERIC_REFERENCE_PROFILE).select(options.base,vec3(1)));
 if(context.personalizedTextures&&options.personalizedGouacheTransform)body=options.personalizedGouacheTransform(body);
 if(options.gouacheTransform)body=options.gouacheTransform(body);
 return body;
}

/** The stroke follows the style select, behind its own uniform switch:
 * Gouache keeps exactly the same arithmetic (its switch is always on), and
 * Pastel draws ink only once its own contours are raised. At zero the Pastel
 * colour is the untouched selected value. */
function inkedColor(context:GraphicsStyleContext,options:SharedPaintSurfaceOptions,selected:THREE.Node<'vec3'>):THREE.Node<'vec3'>{
 const stroke=options.stroke;if(!stroke)return selected;
 return Fn(()=>{const result=vec3(0).toVar();result.assign(selected);If(context.strokeEncoding.greaterThan(0),()=>{result.assign(stroke(result));});return result;})();
}

/** Pastel's colour, over its own generic paper once its fill imperfection or
 * relief is raised (a feature boundary). At zero it is the untouched value.
 * The paper reads its own metric and mask: a fragment variable initialized in
 * the Gouache branch must not be shared with the Pastel branch. */
function pastelColor(context:GraphicsStyleContext,options:SharedPaintSurfaceOptions,raw:THREE.Node<'vec2'>):THREE.Node<'vec3'>{
 if(!context.pastelPaperEnabled)return options.pastel;
 return context.pastelPaper.colorNode(options.pastel,options.base,faceMaskAt(options,raw,physicalPaintMetric(raw,options.surfacePosition)));
}

/** Actor callers can use the expression without changing their material class.
 * The uniform branch selects data encoding, not a renderer or model factory. */
export function sharedPaintColorNode(options:SharedPaintSurfaceOptions):THREE.Node<'vec3'>{
 if(!options.context)return options.pastel;
 const inputs=paintInputs(options);
 return inkedColor(options.context,options,paintColorForEncoding(options.context,pastelColor(options.context,options,inputs.raw),surfaceColor(options,inputs)));
}

/** One live style selector, also used by opaque surfaces without a paper face. */
export function paintColorForEncoding(context:GraphicsStyleContext,pastel:THREE.Node<'vec3'>,painted:THREE.Node<'vec3'>):THREE.Node<'vec3'>{
 return Fn(()=>{const result=vec3(0).toVar();If(context.surfaceEncoding.equal(0),()=>{result.assign(pastel);}).Else(()=>{result.assign(painted);});return result;})();
}

/** Keep the caller's position, exploration, shadow and lighting nodes intact.
 * Strict zero builds no bump graph or height lookup. Positive effects use the
 * same surface family and the original source height response. */
function configureSharedPaintSurface(material:THREE.NodeMaterial,options:SharedPaintSurfaceOptions):void{
 material.vertexColors=false;
 if(!options.context){material.colorNode=options.pastel;if(options.surfaceNormal)material.normalNode=options.surfaceNormal;return;}
 const context=options.context,inputs=paintInputs(options),painted=surfaceColor(options,inputs);
 material.colorNode=inkedColor(context,options,paintColorForEncoding(context,pastelColor(context,options,inputs.raw),painted));
 if(context.reliefEnabled||context.pastelReliefEnabled){
  // Color and normal are independently built/gated graphs. Share their vertex
  // inputs, but not a lazily initialized fragment variable owned by the other
  // graph's branch. Each positive-relief probe shares this local metric.
  const metric=physicalPaintMetric(inputs.raw,options.surfacePosition).toVar(),density=metric.x.mul(metric.z).max(1e-20).sqrt().reciprocal(),pigment=options.pigmentUv??applyPhysicalPaintMetric(inputs.raw,metric,density);
  const mask=faceMaskAt(options,inputs.raw,metric),maskX=faceMaskAt(options,inputs.raw.add(inputs.raw.dFdx()),metric),maskY=faceMaskAt(options,inputs.raw.add(inputs.raw.dFdy()),metric);
  const dx=applyPhysicalPaintMetric(inputs.raw.dFdx(),metric,density),dy=applyPhysicalPaintMetric(inputs.raw.dFdy(),metric,density),normal=options.surfaceNormal??normalView;
  // Gouache relief: its paint and paper heights. Pastel relief: the same
  // probes over Pastel's own generic paper. Each style shows only its own.
  const gouache=context.reliefEnabled?(()=>{
   const sample=context.facePaintNode(pigment,mask,inputs.ids.x,inputs.ids.y,true,true,inputs.genericOnly,inputs.gameStaticBank0,options.coverage?.(mask,inputs.ids.y)),
    hx=context.faceHeightNode(pigment.add(dx),maskX,inputs.ids.x,inputs.ids.y,inputs.genericOnly,inputs.gameStaticBank0,options.coverage?.(maskX,inputs.ids.y,'x')),hy=context.faceHeightNode(pigment.add(dy),maskY,inputs.ids.x,inputs.ids.y,inputs.genericOnly,inputs.gameStaticBank0,options.coverage?.(maskY,inputs.ids.y,'y'));
   return referencePaintBumpNormal(sample.a,hx,hy,context.impasto.mul(.035),normal);
  })():undefined;
  // Pastel builds its own metric: the variables above are initialized inside
  // the Gouache branch that reads them first.
  const pastel=context.pastelReliefEnabled?(()=>{
   const own=physicalPaintMetric(inputs.raw,options.surfacePosition),ownDensity=own.x.mul(own.z).max(1e-20).sqrt().reciprocal(),paint=options.pigmentUv??applyPhysicalPaintMetric(inputs.raw,own,ownDensity);
   const ownDx=applyPhysicalPaintMetric(inputs.raw.dFdx(),own,ownDensity),ownDy=applyPhysicalPaintMetric(inputs.raw.dFdy(),own,ownDensity),paper=context.pastelPaper;
   return referencePaintBumpNormal(paper.heightNode(faceMaskAt(options,inputs.raw,own),paint),paper.heightNode(faceMaskAt(options,inputs.raw.add(inputs.raw.dFdx()),own),paint.add(ownDx)),paper.heightNode(faceMaskAt(options,inputs.raw.add(inputs.raw.dFdy()),own),paint.add(ownDy)),context.impasto.mul(.035),normal);
  })():undefined;
  material.normalNode=Fn(()=>{const result=vec3(normal).toVar(),gate=If(context.surfaceEncoding.greaterThan(float(0)),()=>{if(gouache)result.assign(gouache);});if(pastel)gate.Else(()=>{result.assign(pastel);});return result;})();
  installGlobalReliefLod(material,context.reliefLod!);
 }else{material.normalNode=options.surfaceNormal??null;Reflect.set(material,'normalMap',null);Reflect.set(material,'bumpMap',null);}
}

const installed=new WeakMap<THREE.NodeMaterial,{options:SharedPaintSurfaceOptions;release:()=>void}>();
/** Feature boundaries can rebuild this same material's optional graph while
 * texture-style changes publish only uniforms/images. Disposal releases the
 * refresh callback; the context never retains a retired producer material. */
export function applySharedPaintSurface(material:THREE.NodeMaterial,options:SharedPaintSurfaceOptions):void{
 configureSharedPaintSurface(material,options);
 const previous=installed.get(material);
 if(previous&&previous.options.context===options.context){previous.options=options;return;}
 previous?.release();
 if(!options.context){installed.delete(material);return;}
 const entry={options,release:()=>{}};
 const refresh=()=>{configureSharedPaintSurface(material,entry.options);material.needsUpdate=true;};
 const unsubscribe=options.context.trackSharedSurfaceRefresh(refresh);
 let personalized=options.context.personalizedTextures;
 const unsubscribePersonalization=options.context.trackPersonalizedTextures(enabled=>{
  if(enabled===personalized)return;
  personalized=enabled;
  if(entry.options.personalizedGouacheTransform)refresh();
 });
 const dispose=()=>{if(installed.get(material)!==entry)return;entry.release();installed.delete(material);};
 entry.release=()=>{unsubscribe();unsubscribePersonalization();material.removeEventListener('dispose',dispose);};
 installed.set(material,entry);
 material.addEventListener('dispose',dispose);
}
