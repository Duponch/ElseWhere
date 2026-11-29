import * as THREE from 'three/webgpu';

type Point = readonly [number, number, number];
/** Position along the contour, bottom and top heights, and full width,
 * expressed as fractions of the source part's axis-aligned dimensions. */
type AnimalSection = readonly [at: number, bottom: number, top: number, width: number];
export type AnimalProfile = readonly AnimalSection[];
export type AnimalMesh = THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;

const hexagon = [[-.62, 0], [.62, 0], [1, .46], [.60, 1], [-.60, 1], [-1, .46]] as const;
const rectangle = [[-1, 0], [1, 0], [1, 1], [-1, 1]] as const;
const swatchV = [0, 0, .46, 1, 1, .46] as const;

/** One closed faceted skin from transverse sections. Keep a lengthwise
 * pigment chart on each flank, with V running belly to back as on the source
 * box. Bevels share geometric corners even where the paint charts split. */
function animalSectionMesh(
  sections: readonly (readonly Point[])[],
  cuts: readonly number[],
): THREE.BufferGeometry {
  const positions: number[] = [], uv: number[] = [];
  const count = sections[0]!.length;
  const sideV = count === 6 ? swatchV : [0, 0, 1, 1];
  const emit = (section: number, corner: number, u: number, v: number) => {
    positions.push(...sections[section]![corner]!);
    uv.push(u, v);
  };
  for (let s = 0; s < sections.length - 1; s++) {
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count;
      // Top and sole need the transverse coordinate to give their chart area.
      const a = sideV[i] === sideV[j] ? 0 : sideV[i]!;
      const b = sideV[i] === sideV[j] ? 1 : sideV[j]!;
      const start = cuts[s]!, end = cuts[s + 1]!;
      emit(s, i, start, a); emit(s, j, start, b); emit(s + 1, j, end, b);
      emit(s, i, start, a); emit(s + 1, j, end, b); emit(s + 1, i, end, a);
    }
  }
  for (const end of [0, 1] as const) {
    const s = end ? sections.length - 1 : 0, ring = sections[s]!;
    const min = Math.min(...ring.map(point => point[1]));
    const span = Math.max(...ring.map(point => point[1])) - min;
    const width = Math.max(...ring.map(point => point[2])) - Math.min(...ring.map(point => point[2]));
    const left = Math.min(...ring.map(point => point[2]));
    for (let i = 1; i < count - 1; i++) {
      for (const corner of end ? [0, i, i + 1] : [0, i + 1, i]) {
        const point = ring[corner]!;
        emit(s, corner, (point[2] - left) / width, (point[1] - min) / span);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  return geometry;
}

export function sculptAnimalPart(
  mesh: AnimalMesh, profile: AnimalProfile, bevel: boolean,
): void {
  mesh.geometry.computeBoundingBox();
  const bounds = mesh.geometry.boundingBox!;
  const size = bounds.getSize(new THREE.Vector3());
  const middle = bounds.getCenter(new THREE.Vector3()).z;
  const form = bevel ? hexagon : rectangle;
  const sections = profile.map(([at, bottom, top, width]) => {
    const along = bounds.min.x + at * size.x;
    return form.map(([z, v]): Point => {
      const across = bounds.min.y + (bottom + v * (top - bottom)) * size.y;
      const flank = middle + z * width * size.z * .5;
      // Each ring turns counterclockwise looking towards the negative axis.
      return [along, across, -flank + 2 * middle];
    });
  });
  mesh.geometry.dispose();
  mesh.geometry = animalSectionMesh(sections, profile.map(section => section[0]));
  // Keep chalk around the creases, while the shallow sculpting facets receive
  // the ordinary face pigment. This trades box edges for actual folds.
  mesh.userData.referenceEdgeAngle = bevel ? 59 : 35;
}

export function animalMesh(object: THREE.Object3D | undefined): object is AnimalMesh {
  return object instanceof THREE.Mesh && object.material instanceof THREE.MeshBasicMaterial;
}

// Eyes sit directly on the skull. The visible face of the paper mark is
// sufficient; its hidden box walls do not describe an anatomical volume.
export function animalEyeCard(source: THREE.BufferGeometry): THREE.BufferGeometry {
  source.computeBoundingBox();
  const bounds = source.boundingBox!, size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const indexed = new THREE.PlaneGeometry(size.x,size.y);
  indexed.translate(center.x,center.y,bounds.max.z);
  const card = indexed.toNonIndexed();
  indexed.dispose();
  return card;
}
