import * as THREE from 'three/webgpu';
import {currentAssetSet} from '../render/asset-set';
import {buildKitAnimal,hasKitRecipe} from '../render/new-assets/animal-kit';
import {buildBestiaryAnimal} from '../render/origami/bestiary-registry';
import {ORIGAMI_ANIMAL_REFERENCES} from '../render/origami/animal-geometry';
import {buildOrigamiAnimalPresentation} from '../render/origami/animal-presentation';
import {animalParts} from '../render/animal-shape';
import {animalPresentationSpecies403} from '../render/wildlife-presentation-groups';

/** Designer export of an animal in its rest pose. The game poses animals on
 * the GPU from a source group (the kit's or the bestiary's), compiled once;
 * the same group, before compilation, holds the rest pose. It is scaled to
 * the adult torso length the game uses and turned to face +Z like every
 * other asset of the kit. Its meshes are returned with their world matrix
 * and flat colour; the caller merges them. */
export function animalRestMeshes(species:string):{mesh:THREE.Mesh;matrix:THREE.Matrix4;color:THREE.Color|undefined}[]|undefined {
  // The game draws some species with another one's model (chickens as
  // turkeys, geese as ducks); the kit shows what the game shows, at the
  // species' own adult size.
  const shown=animalPresentationSpecies403(species);
  const kit=currentAssetSet()==='new'&&hasKitRecipe(shown)?buildKitAnimal(shown):undefined;
  const reference=ORIGAMI_ANIMAL_REFERENCES[shown];
  const root:THREE.Object3D|undefined=kit??(reference?buildOrigamiAnimalPresentation(reference):buildBestiaryAnimal(shown,true));
  const adult=animalParts(species)[0]?.size[2];
  if(!root||!adult)return;
  root.updateMatrixWorld(true);
  // Torso length: the kit's is one; otherwise the meshes outside the legs,
  // head and tail groups, as the bestiary compiler measures it.
  const skip=new Set<THREE.Object3D>([...(root.userData.legs as THREE.Object3D[]|undefined??[]),root.userData.headGroup,root.userData.tailGroup].filter(Boolean));
  const torso=new THREE.Box3();
  if(!kit)root.traverse(object=>{
    for(let node:THREE.Object3D|null=object;node;node=node.parent)if(skip.has(node))return;
    if((object as THREE.Mesh).isMesh&&!['tail','neck','left-wing','right-wing'].includes(String(object.userData.referenceAnatomyRole)))torso.expandByObject(object);
  });
  const length=kit?1:torso.isEmpty()?new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3()).x*.6:torso.max.x-torso.min.x;
  const frame=new THREE.Matrix4().makeRotationY(-Math.PI/2).multiply(new THREE.Matrix4().makeScale(adult/length,adult/length,adult/length));
  const meshes:{mesh:THREE.Mesh;matrix:THREE.Matrix4;color:THREE.Color|undefined}[]=[];
  root.traverse(object=>{
    const mesh=object as THREE.Mesh;if(!mesh.isMesh||!mesh.visible)return;
    const material=Array.isArray(mesh.material)?mesh.material[0]:mesh.material,color=(material as {color?:THREE.Color}|undefined)?.color;
    meshes.push({mesh,matrix:frame.clone().multiply(mesh.matrixWorld),color:color instanceof THREE.Color?color.clone():undefined});
  });
  return meshes;
}
