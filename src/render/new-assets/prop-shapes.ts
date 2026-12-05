import * as THREE from 'three/webgpu';

/** Low-poly primitives of the new asset set, beside the unit box. Every shape
 * is a unit volume (radius .5, height 1) with flat faces, so the painted
 * contours follow each facet like the box edges. Frustums and tapers are
 * quantized: one resident model per ratio, never one per authored size. */
export const PROP_CYLINDER_SEGMENTS=[6,8,12] as const;
export const PROP_FRUSTUM_RATIOS=[50,75,133,200] as const;
export const PROP_TAPER_RATIOS=[60,80,125,160] as const;
export const PROP_SHAPES=[
  'prop-cyl6','prop-cyl8','prop-cyl12',
  'prop-cyl6-50','prop-cyl6-75','prop-cyl6-133','prop-cyl6-200',
  'prop-cyl8-50','prop-cyl8-75','prop-cyl8-133','prop-cyl8-200',
  'prop-cone4','prop-cone6','prop-cone8',
  'prop-ico','prop-oct','prop-dod',
  'prop-taper-60','prop-taper-80','prop-taper-125','prop-taper-160',
] as const;
export type PropShape=typeof PROP_SHAPES[number];
export const isPropShape=(value:unknown):value is PropShape=>typeof value==='string'&&(PROP_SHAPES as readonly string[]).includes(value);

function flat(geometry:THREE.BufferGeometry):THREE.BufferGeometry {
  const result=geometry.index?geometry.toNonIndexed():geometry;
  if(result!==geometry)geometry.dispose();
  result.deleteAttribute('normal');result.computeVertexNormals();
  if(!result.getAttribute('uv'))result.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(result.getAttribute('position').count*2),2));
  result.computeBoundingBox();result.computeBoundingSphere();
  return result;
}

export function createPropGeometry(shape:PropShape):THREE.BufferGeometry {
  const cylinder=/^prop-cyl(\d+)(?:-(\d+))?$/.exec(shape);
  if(cylinder){
    const segments=Number(cylinder[1]),ratio=cylinder[2]?Number(cylinder[2])/100:1;
    return flat(new THREE.CylinderGeometry(.5*ratio,.5,1,segments,1,false));
  }
  const cone=/^prop-cone(\d+)$/.exec(shape);
  if(cone)return flat(new THREE.ConeGeometry(.5,1,Number(cone[1]),1,false));
  const taper=/^prop-taper-(\d+)$/.exec(shape);
  if(taper){
    const ratio=Number(taper[1])/100,geometry=new THREE.BoxGeometry(1,1,1),position=geometry.getAttribute('position');
    for(let i=0;i<position.count;i++)if(position.getY(i)>0)position.setXYZ(i,position.getX(i)*ratio,position.getY(i),position.getZ(i)*ratio);
    return flat(geometry);
  }
  if(shape==='prop-ico')return flat(new THREE.IcosahedronGeometry(.5,0));
  if(shape==='prop-oct')return flat(new THREE.OctahedronGeometry(.5,0));
  return flat(new THREE.DodecahedronGeometry(.5,0));
}

const nearest=<T extends number>(values:readonly T[],value:number):T=>values.reduce((best,v)=>Math.abs(Math.log(v/100)-Math.log(value))<Math.abs(Math.log(best/100)-Math.log(value))?v:best,values[0]!);

/** Cylinder shape for an authored top/bottom ratio (bottom radius > 0). */
export function cylinderShape(segments:number,ratio:number):PropShape {
  if(ratio<.12)return segments<=4?'prop-cone4':segments<=6?'prop-cone6':'prop-cone8';
  const seg=segments<=6?6:segments>=10&&Math.abs(Math.log(ratio))<.12?12:8;
  if(Math.abs(Math.log(ratio))<.12)return `prop-cyl${seg as 6|8|12}`;
  const bucket=nearest(PROP_FRUSTUM_RATIOS,ratio);
  return `prop-cyl${seg===12?8:seg as 6|8}-${bucket}`;
}

/** Taper shape for a top/bottom ratio, or undefined when a box is closer. */
export function taperShape(ratio:number):PropShape|undefined {
  if(Math.abs(Math.log(ratio))<.1)return;
  return `prop-taper-${nearest(PROP_TAPER_RATIOS,ratio)}`;
}
