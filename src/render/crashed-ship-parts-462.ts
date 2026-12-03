import {isCrashedShipKind462,type CrashedShipIncoming462} from '../sim/crashed-ship-state-462';
import type {World} from '../sim/types';
import type {Placement} from './primitives';

/** Original folded hull, vents and a visible sensor head in the furniture batch. */
export function crashedShipParts462(world:Pick<World,'structures'|'shipCrashHistory462'>):Placement[] {
  if(!world.shipCrashHistory462)return [];
  const parts:Placement[]=[];
  for(const ship of world.structures){
    if(!isCrashedShipKind462(ship.kind))continue;
    const angle=(ship.orientation??0)*Math.PI*.5,c=Math.cos(angle),s=Math.sin(angle);
    const metal=ship.kind==='defoliator-ship-part'?0x99916d:0x85819a;
    const plate=(x:number,y:number,z:number,sx:number,sy:number,sz:number,color:number,ry=0)=>{
      parts.push({x:ship.x+x*c+z*s,z:ship.z-x*s+z*c,y,sx,sy,sz,color,ry:ry+angle,targetId:ship.id});
    };
    plate(.45,.16,0,4.75,.31,2.38,0x443f38,-.045);
    plate(-.59,.52,0,2.75,.65,2.14,metal,.05);
    plate(1.55,.61,-.14,1.77,.91,1.72,0x6a6b63,-.12);
    plate(.23,1.05,.07,2.14,.20,1.63,metal,.08);
    for(let i=0;i<4;i++)plate(1.28+i*.30,.82,-.93,.15,.25,.23,0x343937,-.12);
    plate(-1.51,.71,.87,.61,.29,.20,ship.kind==='defoliator-ship-part'?0x819059:0xad851c,.11);
    if(ship.kind==='psychic-droner-ship-part'){
      plate(-.75,1.42,.06,.24,.64,.26,0x69667a);
      plate(-.75,1.76,.06,1.05,.18,.72,0xaab3bf,.2);
    }
  }
  return parts;
}

export function incomingShipParts462(incoming:readonly CrashedShipIncoming462[]|undefined):Placement[] {
  const placements:Placement[]=[];
  for(const arrival of incoming??[]){
    if(arrival.part)placements.push({x:arrival.cell.x+.5,z:arrival.cell.z,y:.06,sx:5.7,sy:.12,sz:2.7,color:0xb26b40});
    for(const pod of arrival.pods)if(pod.openedAtCore===undefined)
      placements.push({x:pod.cell.x,z:pod.cell.z,y:pod.roofHit?.39:.10,sx:.65,sy:pod.roofHit?.78:.20,sz:.65,color:0x9a654b});
  }
  return placements;
}

export function sameIncomingShipParts462(before:readonly CrashedShipIncoming462[]|undefined,after:readonly CrashedShipIncoming462[]|undefined):boolean {
  if(before===after)return true;
  return (before?.length??0)===(after?.length??0)&&(before??[]).every((a,i)=>{
    const b=after![i]!;
    return a.id===b.id&&!!a.part===!!b.part&&a.pods.length===b.pods.length&&a.pods.every((pod,j)=>{
      const compared=b.pods[j]!;
      return pod.mechId===compared.mechId&&pod.roofHit===compared.roofHit&&pod.openedAtCore===compared.openedAtCore;
    });
  });
}
