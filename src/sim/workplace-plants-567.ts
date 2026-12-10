import {WILD_PLANT_GENERATION_FACTS_256} from './wild-plant-generation-data-256.ts';
import type {StagingGeometryReader} from './staging-validation.ts';
import type {Cell,Resource,World} from './types.ts';

/** Schema 567. Core reaches a bill giver's interaction cell and stages its
 * ingredients on Standable cells (GenGrid.Standable): only a thing whose
 * passability is PassThroughOnly or Impassable denies a cell. Grass, brambles,
 * bushes and every crop inherit PlantBase's Standable passability; trees and
 * stumps (TreeBase, PassThroughOnly) do not. Elsewhere used to refuse any
 * plant there, which left a butcher spot on brambles unusable. */
export const WORKPLACE_PLANTS_SCHEMA_567=567;
const PASS_THROUGH_567=new Set<string>([
 ...Object.values(WILD_PLANT_GENERATION_FACTS_256).filter(row=>row.passability==='PassThroughOnly').map(row=>row.species),
 'timbershroom','burned-stump','chopped-stump','smashed-stump',
]);
export function resourceDeniesStanding567(resource:Resource):boolean {
 if(resource.kind==='rock'||resource.kind==='tree')return true;
 return resource.species!==undefined&&PASS_THROUGH_567.has(resource.species);
}
/** A resource that occupies a workplace or staging cell. Earlier worlds keep
 * their historical rule (any resource) and its geometry reader. */
export function workplaceResourceAt567(world:World,cell:Cell,geometry?:StagingGeometryReader):boolean {
 if(world.schemaVersion<WORKPLACE_PLANTS_SCHEMA_567)return geometry?geometry.hasResource(cell):world.resources.some(r=>r.x===cell.x&&r.z===cell.z);
 if(geometry&&!geometry.hasResource(cell))return false;
 return world.resources.some(r=>r.x===cell.x&&r.z===cell.z&&resourceDeniesStanding567(r));
}
