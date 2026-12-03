import type {MeteoriteIncoming465} from '../sim/meteorite-state-465';
import type {Placement} from './primitives';

export function meteoriteParts465(incoming:readonly MeteoriteIncoming465[]|undefined):Placement[] {
  const placements:Placement[]=[];
  for(const fall of incoming??[]){
    const x=fall.cell.x+.5,z=fall.cell.z+(fall.reflected?-.5:.5);
    placements.push({x,z,y:.05,sx:1.75,sy:.1,sz:1.7,ry:.2,color:0x50372e,targetId:fall.id});
    if(fall.roofHit)placements.push({x,z,y:.68,sx:1.22,sy:1.02,sz:1.08,ry:.36,color:0xa2613f,targetId:fall.id});
  }
  return placements;
}

export function sameMeteoriteParts465(before:readonly MeteoriteIncoming465[]|undefined,after:readonly MeteoriteIncoming465[]|undefined):boolean {
  return before===after||(before?.length??0)===(after?.length??0)&&(before??[]).every((a,i)=>{
    const b=after![i]!;
    return a.id===b.id&&a.roofHit===b.roofHit&&a.cell.x===b.cell.x&&a.cell.z===b.cell.z&&a.reflected===b.reflected;
  });
}
