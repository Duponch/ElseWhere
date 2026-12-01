import { CylinderGeometry, type BufferGeometry } from 'three/webgpu';

/** A shared eight-sided casting for housings, collars and tubes. All instances
 * retain the facet normals and UVs at any rotation or diagonal scale. */
export function createTurretCastGeometry():BufferGeometry {
  const cylinder=new CylinderGeometry(.5,.5,1,8,1);
  const flat=cylinder.toNonIndexed();cylinder.dispose();
  flat.computeVertexNormals();
  return flat;
}
