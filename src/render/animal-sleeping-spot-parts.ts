import {buildingMaterialColor} from './building-material-color';
import {isAnimalBedKind440} from '../sim/animal-bed-kinds-440';
import {bedSheetColor} from './bed-sheet-color';
import type { World } from '../sim/types';
import type { Placement } from './primitives';

/** A floor outline with a paw, or a medical cross: never a padded bed. */
export function animalSleepingSpotParts(world:World):Placement[] {
  const parts:Placement[]=[];
  for(const s of world.structures)if(isAnimalBedKind440(s.kind)){
    const color=bedSheetColor(s);
    if(s.kind!=='animal-sleeping-spot'){
      const box=s.kind==='animal-sleeping-box',frame=box?buildingMaterialColor(s.material,0xb6956f)??0xb6956f:buildingMaterialColor(s.material,color)??color;
      parts.push({targetId:s.id,x:s.x,z:s.z,y:box?.09:.10,sx:.90,sy:box?.16:.20,sz:.90,color:frame},
        {targetId:s.id,x:s.x,z:s.z,y:box?.18:.21,sx:.66,sy:.08,sz:.66,color});
      if(box)for(const d of [-1,1])parts.push({targetId:s.id,x:s.x+d*.40,z:s.z,y:.22,sx:.10,sy:.30,sz:.90,color:frame},{targetId:s.id,x:s.x,z:s.z+d*.40,y:.22,sx:.72,sy:.30,sz:.10,color:frame});
      if(s.medical)parts.push({targetId:s.id,x:s.x,z:s.z,y:box?.23:.26,sx:.35,sy:.02,sz:.10,color:0xe9efe5},{targetId:s.id,x:s.x,z:s.z,y:box?.23:.26,sx:.10,sy:.02,sz:.35,color:0xe9efe5});
      continue;
    }
    for(const x of [-1,1])for(const z of [-1,1]){
      parts.push({targetId:s.id,x:s.x+x*.30,z:s.z+z*.42,y:.032,sx:.27,sy:.022,sz:.045,color},
        {targetId:s.id,x:s.x+x*.42,z:s.z+z*.30,y:.032,sx:.045,sy:.022,sz:.27,color});
    }
    if(s.medical)parts.push({targetId:s.id,x:s.x,z:s.z,y:.038,sx:.30,sy:.022,sz:.09,color},
      {targetId:s.id,x:s.x,z:s.z,y:.038,sx:.09,sy:.022,sz:.30,color});
    else {
      parts.push({targetId:s.id,x:s.x,z:s.z+.075,y:.038,sx:.19,sy:.022,sz:.16,color,ry:Math.PI/4});
      for(const [dx,dz] of [[-.135,-.045],[-.045,-.13],[.045,-.13],[.135,-.045]])
        parts.push({targetId:s.id,x:s.x+dx!,z:s.z+dz!,y:.038,sx:.065,sy:.022,sz:.08,color,ry:Math.PI/4});
    }
  }
  return parts;
}
