import type {World} from '../sim/types';
import type {Placement} from './primitives';

type Tunnels=NonNullable<World['infestation461']>['tunnels'];

export function sameInfestationMarkers461(a:Tunnels|undefined,b:Tunnels|undefined):boolean {
  const left=a?.length??0,right=b?.length??0;
  return left===right&&(!left||a!.every((t,i)=>t.id===b![i]!.id&&t.x===b![i]!.x&&t.z===b![i]!.z));
}

/** Split rock and a dark opening in the established resident solid-box batch. */
export function infestationMarkerParts461(tunnels:Tunnels|undefined):Placement[] {
  const parts:Placement[]=[];
  for(const t of tunnels??[]){
    parts.push(
      {x:t.x,z:t.z,y:.045,sx:.76,sy:.09,sz:.63,ry:.27,color:0x40362f,targetId:t.id},
      {x:t.x-.33,z:t.z+.12,y:.12,sx:.22,sy:.24,sz:.47,ry:-.3,color:0x786355,targetId:t.id},
      {x:t.x+.28,z:t.z-.17,y:.15,sx:.34,sy:.30,sz:.34,ry:.45,color:0x927c58,targetId:t.id},
      {x:t.x+.07,z:t.z+.34,y:.09,sx:.47,sy:.18,sz:.19,ry:.14,color:0x6a5546,targetId:t.id},
    );
  }
  return parts;
}
