import * as THREE from 'three/webgpu';

interface Binding {
  isSampledTexture?: boolean;
  visibility: number;
  texture?: THREE.Texture;
}
interface BuilderPort {
  scene: THREE.Scene;
  camera: THREE.Camera;
  material: THREE.Material;
  lightsNode: THREE.LightsNode;
  build(): void;
  getBindings(): {bindings: Binding[]}[];
}

/** Build the real shader graph on the CPU. Lazy TSL nodes declare a texture
 * only at build time, after the draw's own object bindings are installed. */
export function actorFragmentTextureReader(): (mesh:THREE.Mesh,material:THREE.Material)=>THREE.Texture[] {
  const renderer=new THREE.WebGPURenderer({canvas:{width:960,height:600,style:{}} as HTMLCanvasElement});
  renderer.init=async()=>{throw Error('An offline shader test must not open a GPU device');};
  renderer.hasFeature=()=>false;
  Reflect.set(renderer.backend,'device',{features:new Set<string>(),limits:{maxUniformBufferBindingSize:65536}});
  Reflect.set(renderer.backend,'renderer',renderer);
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-3,3,2,-2,.1,100);
  const sun=new THREE.DirectionalLight(),sky=new THREE.HemisphereLight();
  scene.add(sun,sky);scene.updateMatrixWorld(true);
  camera.position.set(3,4,6);camera.lookAt(0,1,0);camera.updateMatrixWorld();
  const Builder=THREE.WGSLNodeBuilder as unknown as new(mesh:THREE.Mesh,renderer:THREE.WebGPURenderer)=>BuilderPort;
  return (mesh,material)=>{
    const graph=new Builder(mesh,renderer);
    graph.scene=scene;graph.camera=camera;graph.material=material;
    graph.lightsNode=new THREE.LightsNode().setLights([sun,sky]);
    graph.build();
    return graph.getBindings().flatMap(group=>group.bindings.flatMap(binding=>
      binding.isSampledTexture&&(binding.visibility&2)&&binding.texture?[binding.texture]:[]));
  };
}
