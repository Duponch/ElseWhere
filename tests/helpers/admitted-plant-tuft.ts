import type * as THREE from 'three/webgpu';
import type {GraphicsStyleContext} from '../../src/render/graphics-style';
import type {PlantClusterLayer} from '../../src/render/PlantClusterLayer';
import {createOrigamiGroundTuftGeometry} from '../../src/render/origami/flora';
import {PlantAtlasSurface} from '../../src/render/origami/baked/plants/PlantAtlasSurface';
import {compileNaturalSurfaceModels,interleaveNaturalSurfaceFields} from '../../src/render/surfaces/NaturalSurfaceModels';

/** Use the actual admitted tuft for cold ABI and writer checks. The layer's
 * decor model exceeds the address domain since b0abaecc. Keep the real slot
 * storage, writer, wind and lighting while supplying the admitted model. */
export function attachAdmittedPlantTuft(layer:PlantClusterLayer,context:GraphicsStyleContext,pastel:THREE.DataTexture){
  const source=createOrigamiGroundTuftGeometry();
  const models=compileNaturalSurfaceModels([source]);
  source.dispose();
  const geometry=models.geometries[0]!;
  interleaveNaturalSurfaceFields(geometry);
  const mesh=Reflect.get(layer,'mesh') as THREE.InstancedMesh;
  const sourceMaterial=Reflect.get(layer,'windTextured') as THREE.NodeMaterial;
  const decorGeometry=mesh.geometry;
  const decorAtlas=Reflect.get(layer,'plantAtlas') as PlantAtlasSurface|undefined;
  const surface=new PlantAtlasSurface(context,geometry,models.stroke,sourceMaterial,pastel,()=>{});
  for(const name of ['windYaw','windBasis','plantAtlasBins'])geometry.setAttribute(name,decorGeometry.getAttribute(name));
  Reflect.set(layer,'geometry',geometry);
  Reflect.set(layer,'plantAtlas',surface);
  mesh.geometry=geometry;
  return {surface,sourceMaterial,mesh,release(){
    mesh.geometry=decorGeometry;
    Reflect.set(layer,'geometry',decorGeometry);
    Reflect.set(layer,'plantAtlas',decorAtlas);
    surface.dispose();
    models.dispose();
  }};
}
