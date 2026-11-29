import * as THREE from 'three/webgpu';
import {animalMesh,type AnimalMesh} from './animal-sculpt';
import {referenceSurfaceHit} from './bestiary-presentation';
import {REFERENCE_WEAR_SURFACE_OFFSET} from './reference-edges';

const neckPrisms = new Set([
  'gazelle', 'alpaca', 'deer', 'elk', 'dromedary', 'donkey', 'caribou', 'horse',
  'thrumbo', 'ostrich', 'emu', 'cassowary', 'turkey', 'duck',
]);
const fusedNecks = new Set(['ibex', 'goat', 'boomalope']);

/** Move the lowest ring into the shoulder, with the throat meeting the front
 * of the chest. On a head with an integral neck, only its lower nape moves. */
export function extendAnimalNeck(species: string, root: THREE.Group): void {
  const fused = fusedNecks.has(species);
  if (!fused && !neckPrisms.has(species)) return;

  const head = root.userData.headGroup as THREE.Group;
  const torso = root.children.find(animalMesh);
  const neck = head.children.filter(animalMesh).find(part =>
    (part.userData.referenceAnatomyRole ?? part.name) === (fused ? 'head' : 'neck'));
  if (!torso || !neck) throw Error('Missing neck or shoulder for '+species);

  root.updateMatrixWorld(true);
  torso.geometry.computeBoundingBox();
  extendNeckBase(neck,torso,fused,fused ? .59 : .64);
  // The deer's mane is a second collar over the same joint.
  const ruff = head.children.filter(animalMesh).find(part=>part.name==='neckRuff');
  if (ruff) extendNeckBase(ruff,torso,false,.55);
}

function extendNeckBase(neck: AnimalMesh, torso: AnimalMesh, fused: boolean, height: number): void {
  neck.geometry.computeBoundingBox();
  const chest = torso.geometry.boundingBox!;
  const bounds = neck.geometry.boundingBox!;
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const chestSize = chest.getSize(new THREE.Vector3());
  const shoulder = chest.getCenter(new THREE.Vector3());
  shoulder.y = chest.min.y + chestSize.y * height;

  const neckToChest = new THREE.Matrix4().copy(torso.matrixWorld).invert().multiply(neck.matrixWorld);
  const chestToNeck = neckToChest.clone().invert();
  const halfWidth = Math.min(size.z * .5 * Math.abs(neckToChest.elements[10]!), chestSize.z * .30);
  // A front corner must be inside the actual faceted skin at the cap's width.
  shoulder.z += halfWidth;
  const front = referenceSurfaceHit(THREE,torso.geometry,0,1,shoulder).point.x;
  const throat = front - chestSize.x * .045;
  const nape = throat - Math.min(size.x * .70, chestSize.x * .20);
  const p = neck.geometry.getAttribute('position');
  const point = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    point.fromBufferAttribute(p,i);
    if (point.y >= center.y || (fused && point.x >= center.x)) continue;
    const x = fused ? nape : point.x < center.x ? nape : throat;
    const z = (point.z - center.z) / (size.z * .5) * halfWidth;
    point.set(x, shoulder.y, shoulder.z - halfWidth + z).applyMatrix4(chestToNeck);
    p.setXYZ(i,point.x,point.y,point.z);
  }
  neck.geometry.computeVertexNormals();
  neck.geometry.computeBoundingBox();
  // The cap follows the existing torso bone. The neck above it still uses the
  // original head pivot, including when the animal grazes or strikes.
  neck.userData.referenceNeckBase = new THREE.Plane(new THREE.Vector3(0,1,0), -shoulder.y).applyMatrix4(chestToNeck);
}

export function isAnimalNeckBase(plane: unknown, point: THREE.Vector3, wearNormal?: THREE.Vector3): boolean {
  if (!(plane instanceof THREE.Plane)) return false;
  const offset = wearNormal ? REFERENCE_WEAR_SURFACE_OFFSET * plane.normal.dot(wearNormal) : 0;
  return Math.abs(plane.distanceToPoint(point) - offset) < 1e-5;
}
