import * as THREE from 'three/webgpu';
import {referenceSurfaceHit} from './bestiary-presentation';
import {animalMesh, sculptAnimalPart, type AnimalProfile} from './animal-sculpt';

const rounded: AnimalProfile = [[0,.15,.83,.74],[.48,0,1,1],[1,.18,.83,.72]];
const longFace: AnimalProfile = [[0,.15,.87,.80],[.28,0,1,1],[1,.04,.62,.72]];
const broadMuzzle: AnimalProfile = [[0,.14,.87,.86],[.31,0,1,1],[1,.09,.68,.78]];
const fold: AnimalProfile = [[0,0,1,1],[1,.18,.79,.70]];
const mandible: AnimalProfile = [[0,0,1,1],[1,.10,.78,.68]];

const insectoidProfiles = {
  megaspider: {torso:[[0,.15,.78,.73],[.48,0,1,1],[1,.15,.76,.71]], head:broadMuzzle},
  spelopede: {torso:[[0,.15,.75,.61],[.49,0,1,1],[1,.16,.74,.66]], head:longFace},
  megascarab: {torso:[[0,.26,.81,.68],[.53,0,1,1],[1,.19,.78,.80]], head:rounded},
} satisfies Record<string, {torso:AnimalProfile; head:AnimalProfile}>;
type Insectoid = keyof typeof insectoidProfiles;

export function hasInsectoidSilhouette(species: string): species is Insectoid {
  return Object.hasOwn(insectoidProfiles,species);
}

/** The insectoids retain their folded thorax and mandibles. The legs and
 * their six authored pivots are already attached by the presentation builder. */
export function refineInsectoidSilhouette(species: Insectoid, root: THREE.Group): void {
  const [thorax,...shell] = root.children.filter(animalMesh);
  const head = root.userData.headGroup as THREE.Group;
  const [skull,...jaws] = head.children.filter(animalMesh);
  if (!thorax || !skull) throw Error('Missing insectoid thorax or skull: '+species);

  const {torso, head:face} = insectoidProfiles[species];
  sculptAnimalPart(thorax,torso,true);
  for (const plate of shell) {
    if (plate.geometry.getAttribute('position').count===36) sculptAnimalPart(plate,fold,false);
  }

  skull.geometry.computeBoundingBox();
  const center = skull.geometry.boundingBox!.getCenter(new THREE.Vector3());
  sculptAnimalPart(skull,face,false);
  for (const eye of skull.children.filter(animalMesh)) {
    const anchor = eye.userData.referenceEyeSurface as {point:number[];normal:number[]};
    const sample = new THREE.Vector3().fromArray(anchor.point);
    sample.x = center.x + (sample.x - center.x) * .70;
    sample.y = center.y + (sample.y - center.y) * .64;
    const hit = referenceSurfaceHit(THREE,skull.geometry,2,Math.sign(anchor.normal[2]!),sample);
    eye.geometry.computeBoundingBox();
    const depth = eye.geometry.boundingBox!.getSize(new THREE.Vector3()).z;
    const clearance = .001;
    eye.position.copy(hit.point).addScaledVector(hit.normal,depth*.5 + clearance);
    eye.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),hit.normal);
    eye.userData.referenceEyeSurface = {point:hit.point.toArray(),normal:hit.normal.toArray(),clearance};
  }
  for (const jaw of jaws) sculptAnimalPart(jaw,mandible,false);
}
