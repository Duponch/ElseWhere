import * as THREE from 'three/webgpu';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {BoxMesh} from '../render/BoxMesh';
import type {CatalogItem,CatalogSection} from './asset-catalog-types';
import {animalRestMeshes} from './asset-catalog-animal-rest';
import {isRestPosition} from '../render/rest-pose';

/** Designer export of the development catalog. Each asset becomes one plain
 * mesh with flat vertex colours, in metres, standing on the origin. The
 * painted Gouache/Pastel surfaces and outlines are shader effects and are not
 * part of the exported shapes. Meshes posed by the GPU are exported in their
 * rest pose when it is known: animals from their source model, plants with
 * the wind at zero. The others (humans, corpses) are reported as skipped
 * rather than exported in a wrong pose. */
export interface CatalogExportEntry {
  id:string;
  label:string;
  section:string;
  sectionLabel:string;
  status:'exported'|'skipped';
  reason?:string;
  /** Base64 GLB when exported. */
  glb?:string;
  triangles?:number;
  /** Width, height and depth in metres (game cells). */
  size?:[number,number,number];
}

const GPU_POSED='Modèle mis en forme par la carte graphique (rig animé ou plante au vent) : son export demande une capture dédiée, pas encore disponible.';
const EMPTY='Aucune forme fixe trouvée dans ses limites.';

interface Piece {geometry:THREE.BufferGeometry;center:THREE.Vector3}

/** Keep only position, normal and colour so that every piece merges. */
function colouredPiece(source:THREE.BufferGeometry,matrix:THREE.Matrix4,color:THREE.Color|undefined):THREE.BufferGeometry|undefined {
  const position=source.getAttribute('position');if(!position)return;
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',position.clone());
  const normal=source.getAttribute('normal');
  if(normal&&normal.itemSize===3)geometry.setAttribute('normal',normal.clone());
  if(source.index)geometry.setIndex(source.index.clone());
  const plain=geometry.index?geometry.toNonIndexed():geometry;
  if(!plain.getAttribute('normal'))plain.computeVertexNormals();
  plain.applyMatrix4(matrix);
  const count=plain.getAttribute('position').count,colors=new Float32Array(count*3),own=source.getAttribute('color');
  for(let i=0;i<count;i++){
    // Non-indexed copies keep the vertex order of the index; read colours through it.
    const at=source.index?source.index.getX(i):i;
    const r=color?color.r:own&&own.itemSize>=3?own.getX(at):1,g=color?color.g:own&&own.itemSize>=3?own.getY(at):1,b=color?color.b:own&&own.itemSize>=3?own.getZ(at):1;
    colors[i*3]=r;colors[i*3+1]=g;colors[i*3+2]=b;
  }
  plain.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  return plain;
}

/** A baked mesh may hold many plants. It is cut by the cell under each
 * triangle's centre (generic plants carry a zero wind anchor, so the anchor
 * cannot tell them apart); the pieces of one plant are joined again by their
 * owner item. Flat colours, in the given frame; collapsed triangles (hidden
 * slots) are left out. */
function cellPieces(source:THREE.BufferGeometry,matrix:THREE.Matrix4,color:THREE.Color|undefined):THREE.BufferGeometry[] {
  const position=source.getAttribute('position'),normal=source.getAttribute('normal'),own=source.getAttribute('color'),index=source.index;
  const total=index?index.count:position.count,start=source.drawRange.start,end=Math.min(total,start+source.drawRange.count);
  const groups=new Map<string,number[]>(),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
  const vertex=(corner:number)=>index?index.getX(corner):corner;
  for(let t=start;t+2<end;t+=3){
    a.fromBufferAttribute(position,vertex(t));b.fromBufferAttribute(position,vertex(t+1));c.fromBufferAttribute(position,vertex(t+2));
    const key=`${Math.round((a.x+b.x+c.x)/3)},${Math.round((a.z+b.z+c.z)/3)}`;
    if(b.sub(a).cross(c.sub(a)).lengthSq()<1e-12)continue;
    let list=groups.get(key);if(!list)groups.set(key,list=[]);list.push(t);
  }
  const pieces:THREE.BufferGeometry[]=[];
  for(const triangles of groups.values()){
    const n=triangles.length*3,positions=new Float32Array(n*3),colors=new Float32Array(n*3),normals=normal&&normal.itemSize===3?new Float32Array(n*3):undefined;
    let k=0;
    for(const t of triangles)for(let corner=0;corner<3;corner++,k++){
      const v=vertex(t+corner);
      positions[k*3]=position.getX(v);positions[k*3+1]=position.getY(v);positions[k*3+2]=position.getZ(v);
      if(normals){normals[k*3]=normal!.getX(v);normals[k*3+1]=normal!.getY(v);normals[k*3+2]=normal!.getZ(v);}
      colors[k*3]=color?color.r:own&&own.itemSize>=3?own.getX(v):1;colors[k*3+1]=color?color.g:own&&own.itemSize>=3?own.getY(v):1;colors[k*3+2]=color?color.b:own&&own.itemSize>=3?own.getZ(v):1;
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    if(normals)geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geometry.applyMatrix4(matrix);if(!normals)geometry.computeVertexNormals();
    pieces.push(geometry);
  }
  return pieces;
}

function centerOf(geometry:THREE.BufferGeometry):THREE.Vector3 {
  geometry.computeBoundingBox();return geometry.boundingBox!.getCenter(new THREE.Vector3());
}

function materialColor(material:THREE.Material|THREE.Material[]):THREE.Color|undefined {
  const m=Array.isArray(material)?material[0]:material;
  const color=(m as {color?:THREE.Color}|undefined)?.color;
  return color instanceof THREE.Color?color.clone():undefined;
}

/** Fixed shapes of one section, in the section group's own frame. */
function sectionPieces(section:CatalogSection):{pieces:Piece[];gpuPosed:THREE.Box3[]} {
  const pieces:Piece[]=[],gpuPosed:THREE.Box3[]=[];
  section.group.updateMatrixWorld(true);
  const toSection=section.group.matrixWorld.clone().invert(),matrix=new THREE.Matrix4(),instance=new THREE.Matrix4(),color=new THREE.Color();
  section.group.traverse(object=>{
    if(!(object as THREE.Mesh).isMesh||!object.visible)return;
    const mesh=object as THREE.Mesh,local=new THREE.Matrix4().multiplyMatrices(toSection,mesh.matrixWorld);
    if(mesh instanceof BoxMesh){
      for(let i=0;i<mesh.activeCount;i++){
        mesh.getMatrixAt(i,instance);matrix.multiplyMatrices(local,instance);
        color.fromArray(mesh.colorBuffer.array as Float32Array,i*3);
        const geometry=colouredPiece(mesh.geometry,matrix,color);if(geometry)pieces.push({geometry,center:centerOf(geometry)});
      }
      return;
    }
    const material=mesh.material as THREE.Material&{positionNode?:unknown};
    // Painted edges are a shader effect, never part of the shape.
    if(!Array.isArray(mesh.material)&&material.userData.origamiContour)return;
    // Wind is zero at rest: those meshes are read as their stored shape.
    if(Array.isArray(mesh.material)||material.positionNode&&!isRestPosition(material.positionNode)){
      // Placed by the shader: remember where it stands so its item reports a skip.
      mesh.geometry.computeBoundingBox?.();
      const box=mesh.geometry.boundingBox;if(box&&!box.isEmpty())gpuPosed.push(box.clone().applyMatrix4(local));
      return;
    }
    if((mesh as THREE.InstancedMesh).isInstancedMesh){
      const instanced=mesh as THREE.InstancedMesh;
      for(let i=0;i<instanced.count;i++){
        instanced.getMatrixAt(i,instance);matrix.multiplyMatrices(local,instance);
        const tint=instanced.instanceColor?new THREE.Color().fromArray(instanced.instanceColor.array as Float32Array,i*3):materialColor(mesh.material);
        const geometry=colouredPiece(mesh.geometry,matrix,mesh.geometry.getAttribute('color')?undefined:tint);if(geometry)pieces.push({geometry,center:centerOf(geometry)});
      }
      return;
    }
    const tint=mesh.geometry.getAttribute('color')?undefined:materialColor(mesh.material);
    if(mesh.geometry.getAttribute('windRoot')){for(const geometry of cellPieces(mesh.geometry,local,tint))pieces.push({geometry,center:centerOf(geometry)});return;}
    const geometry=colouredPiece(mesh.geometry,local,tint);
    if(geometry)pieces.push({geometry,center:centerOf(geometry)});
  });
  return {pieces,gpuPosed};
}

/** The smallest item whose bounds contain the point owns it. */
function owner(items:readonly CatalogItem[],point:THREE.Vector3):CatalogItem|undefined {
  let best:CatalogItem|undefined,volume=Infinity;
  for(const item of items){
    const box=item.bounds.clone().expandByScalar(.02);if(!box.containsPoint(point))continue;
    const size=item.bounds.getSize(new THREE.Vector3()),v=size.x*size.y*size.z;if(v<volume){volume=v;best=item;}
  }
  return best;
}

/** An animal's rest-pose pieces, or undefined when its source is unknown. */
function animalRestParts(species:string):THREE.BufferGeometry[]|undefined {
  const meshes=animalRestMeshes(species);if(!meshes)return;
  const parts:THREE.BufferGeometry[]=[];
  for(const {mesh,matrix,color} of meshes){const piece=colouredPiece(mesh.geometry,matrix,color);if(piece)parts.push(piece);mesh.geometry.dispose();}
  return parts;
}

const exporter=new GLTFExporter();
function toBase64(buffer:ArrayBuffer):string {
  const bytes=new Uint8Array(buffer);let binary='';
  for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));
  return btoa(binary);
}

/** One GLB per item of the given sections. Nothing in the scene is changed. */
export async function exportCatalogSections(sections:readonly CatalogSection[]):Promise<CatalogExportEntry[]> {
  const results:CatalogExportEntry[]=[];
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0});
  try{
    for(const section of sections){
      const {pieces,gpuPosed}=sectionPieces(section),byItem=new Map<CatalogItem,THREE.BufferGeometry[]>();
      for(const piece of pieces){const item=owner(section.items,piece.center);if(!item){piece.geometry.dispose();continue;}const list=byItem.get(item)??[];list.push(piece.geometry);byItem.set(item,list);}
      for(const item of section.items){
        const base={id:item.id,label:item.label,section:section.id,sectionLabel:section.label};
        let parts=byItem.get(item);
        // Animals are posed by the GPU: export the rest pose of their source.
        if(!parts?.length&&item.id.startsWith('animal:'))parts=animalRestParts(item.id.slice(7));
        if(!parts?.length){
          const posed=gpuPosed.some(box=>box.intersectsBox(item.bounds));
          results.push({...base,status:'skipped',reason:posed?GPU_POSED:EMPTY});continue;
        }
        const merged=mergeGeometries(parts,false);for(const part of parts)part.dispose();
        if(!merged){results.push({...base,status:'skipped',reason:EMPTY});continue;}
        merged.computeBoundingBox();const box=merged.boundingBox!,center=box.getCenter(new THREE.Vector3());
        // Stand the asset on the origin: centred on X/Z, its lowest point at Y=0.
        merged.translate(-center.x,-box.min.y,-center.z);merged.computeBoundingBox();
        const size=merged.boundingBox!.getSize(new THREE.Vector3());
        const mesh=new THREE.Mesh(merged,material);mesh.name=item.label;mesh.userData={id:item.id,section:section.id};
        const glb=await exporter.parseAsync(mesh,{binary:true}) as ArrayBuffer;
        results.push({...base,status:'exported',glb:toBase64(glb),triangles:merged.getAttribute('position').count/3,size:[size.x,size.y,size.z]});
        merged.dispose();
      }
    }
  }finally{material.dispose();}
  return results;
}
