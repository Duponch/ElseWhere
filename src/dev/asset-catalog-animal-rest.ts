import * as THREE from 'three/webgpu';
import {animalRestSource} from '../render/origami/animal-geometry';
import {animalParts} from '../render/animal-shape';
import {animalPresentationSpecies} from '../render/animal-presentation-species';

/** Designer export of an animal in its rest pose. The game poses animals on
 * the GPU from a source group compiled once; the same group, before
 * compilation, holds the rest pose. It is placed exactly as the compiler
 * places it (scale, floor, facing +Z). A species drawn with another one's
 * model (chickens as turkeys, geese as ducks, in the historical set) keeps
 * its own adult size. Its
 * meshes are returned with their final matrix and flat colour; the caller
 * merges them. */
export function animalRestMeshes(species:string):{mesh:THREE.Mesh;matrix:THREE.Matrix4;color:THREE.Color|undefined}[]|undefined {
  const source=animalRestSource(species);
  const own=animalParts(species)[0]?.size[2],shown=animalParts(animalPresentationSpecies(species))[0]?.size[2];
  if(!source||!own||!shown)return;
  const scale=source.scale*own/shown;
  // Compiler frame: (x, y, z) → (−z, y − floor, x), times the scale.
  const frame=new THREE.Matrix4().makeRotationY(-Math.PI/2)
    .multiply(new THREE.Matrix4().makeScale(scale,scale,scale))
    .multiply(new THREE.Matrix4().makeTranslation(0,-source.floor,0));
  const meshes:{mesh:THREE.Mesh;matrix:THREE.Matrix4;color:THREE.Color|undefined}[]=[];
  source.root.traverse(object=>{
    const mesh=object as THREE.Mesh;if(!mesh.isMesh||!mesh.visible)return;
    const material=Array.isArray(mesh.material)?mesh.material[0]:mesh.material,color=(material as {color?:THREE.Color}|undefined)?.color;
    meshes.push({mesh,matrix:frame.clone().multiply(mesh.matrixWorld),color:color instanceof THREE.Color?color.clone():undefined});
  });
  return meshes;
}
