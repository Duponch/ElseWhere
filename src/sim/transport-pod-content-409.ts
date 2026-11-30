import type {Cell,Orientation,Structure,World} from './types.ts';

export type TransportBuilding409='pod-launcher'|'transport-pod';
export const isTransportBuilding409=(kind:unknown):kind is TransportBuilding409=>kind==='pod-launcher'||kind==='transport-pod';
export const POD_FUEL_CAPACITY_409=150;
export const POD_MASS_GRAMS_409=150_000;
const directions=[[0,1],[1,0],[0,-1],[-1,0]] as const;

/** Building_PodLauncher is anchored at Thing.Position. Reflection of Core's
 * clockwise FuelingPortUtility rotation gives the preceding local direction. */
export function podLauncherPort409(launcher:Cell&{orientation:Orientation}):Cell {
  const [dx,dz]=directions[(launcher.orientation+3)%4]!;
  return {x:launcher.x+dx,z:launcher.z+dz};
}

export function podLauncherFarCell409(launcher:Cell,orientation:Orientation):Cell {
  const [dx,dz]=directions[orientation]!;
  return {x:launcher.x+dx,z:launcher.z+dz};
}

export function launcherAtPod409(world:Pick<World,'structures'>,pod:Cell):Structure|undefined {
  return world.structures.find(s=>{
    if(s.kind!=='pod-launcher')return false;
    const port=podLauncherPort409(s);
    return port.x===pod.x&&port.z===pod.z;
  });
}
