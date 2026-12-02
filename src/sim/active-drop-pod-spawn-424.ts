import {footprintCells} from './definitions.ts';
import {START_STRUCTURE_PHYSICS_256} from './player-start-physics-256.ts';
import {groundPilesAt,nearbyGround} from './ground-placement.ts';
import {groundOccupancyAllows} from './occupancy.ts';
import {releaseStructureMelee} from './melee-state.ts';
import type {Structure,World} from './types.ts';

/** Resolved Core surfaceType, independent of passability. GenSpawn's
 * CheckMoveItemsAside excludes all Item/Eat surfaces and standable Things. */
const SURFACES:ReadonlySet<Structure['kind']>=new Set(['table-large','fueled-smithy','electric-smithy','brewery',
  'shelf','small-shelf','electric-crematorium','electric-smelter','biofuel-refinery','hopper','drug-lab','art-bench',
  'machining-table','fabrication-bench','hi-tech-research-bench','fueled-stove','electric-stove','butcher-table',
  'butcher-spot','research-bench','tailor-bench','electric-tailor-bench','crafting-spot','table','table-square',
  'table-long','end-table','dresser','stonecutter']);
export const spawnMovesNullPods424=(s:Structure):boolean=>START_STRUCTURE_PHYSICS_256[s.kind].passability!==0&&!SURFACES.has(s.kind);

/** Called only at a physical spawn append, with the original candidates in
 * its footprint. Keep identity, age, health and null contents on a successful
 * Near move. An impossible Near placement calls Destroy(Vanish): no slag.
 * Existing local Near ordering is retained; no additional random stream. */
export function moveNullPodsForSpawn424(w:World,pods:readonly Structure[],spawned:readonly Structure[]):void {
  if(!pods.length)return;
  const excluded=new Set(spawned.filter(spawnMovesNullPods424).flatMap(s=>footprintCells(s).map(c=>c.z*w.width+c.x)));
  const removed=new Set(pods),changed=new Map<number,Structure>();
  const view:World={...w,structures:[...w.structures.filter(s=>!removed.has(s)),...spawned]};
  for(const pod of pods){
    const cell=nearbyGround(view,pod).find(c=>!excluded.has(c.z*w.width+c.x)&&groundOccupancyAllows(view,c)
      &&!groundPilesAt(view,c).length&&!view.packed.some(p=>p.owner.type==='ground'&&p.owner.x===c.x&&p.owner.z===c.z)
      &&!view.structures.some(s=>s.kind==='active-mech-drop-pod'&&s.x===c.x&&s.z===c.z));
    if(cell){const moved={...pod,x:cell.x,z:cell.z};changed.set(pod.id,moved);view.structures=[...view.structures,moved];}
    else releaseStructureMelee(w,pod.id);
  }
  w.structures=w.structures.flatMap(s=>!removed.has(s)?[s]:changed.has(s.id)?[changed.get(s.id)!]:[]);
}
