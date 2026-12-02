import type { Group, Object3D } from 'three/webgpu';

/** An exclusive group whose producers own all the objects independently of
 * the scene. Update attachment when their existing visibility changes, with
 * the same relative order in every pass. */
export function attachVisibleChildren(group:Group,objects:readonly Object3D[]):void {
  let slot=0;
  for(const object of objects){
    if(!object.visible){
      if(object.parent===group)group.remove(object);
      continue;
    }
    if(object.parent!==group)group.add(object);
    const children=group.children;
    if(children[slot]!==object){
      children.splice(children.indexOf(object),1);
      children.splice(slot,0,object);
    }
    slot++;
  }
}
