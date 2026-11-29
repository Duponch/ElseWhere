import {footprintCells} from '../sim/definitions';
import {strokeBounds,type DesignationStroke} from '../sim/designation-stroke';
import {canDesignate} from '../sim/engine';
import {foggedCell256} from '../sim/exploration-state-256';
import type {DesignateCommand,World} from '../sim/types';

/** A minifiable building is one target even if the stroke meets several of
 * its footprint cells. Submit the same command as the individual gizmo. */
export function uninstallStrokeTargets(world:World,stroke:DesignationStroke):{commands:DesignateCommand[];cells:number[]} {
  const {minX,maxX,minZ,maxZ}=strokeBounds(stroke),commands:DesignateCommand[]=[],cells=new Set<number>();
  for(const structure of world.structures){
    const hits=footprintCells(structure).filter(({x,z})=>x>=minX&&x<=maxX&&z>=minZ&&z<=maxZ&&!foggedCell256(world,z*world.width+x));
    if(!hits.length)continue;
    const command={type:'designate',kind:'uninstall',targetId:structure.id,...hits[0]!} as const;
    if(!canDesignate(world,command).ok)continue;
    commands.push(command);
    for(const {x,z} of hits)cells.add(z*world.width+x);
  }
  return {commands,cells:[...cells]};
}
