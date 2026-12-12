import {isConduitKind} from './conduit-kinds-382.ts';
import {addHarvestJobQueueCells429,harvestResourcesById429,harvestQueueResources429} from './harvest-queue-429.ts';
import {caveRadialPattern256} from './local-cave-radial-256.ts';
import {RoomTopologyCache} from './room-topology.ts';
import {plantHarvestWorkCore} from './construction-plants.ts';
import {captureAllowedArea,allowedAreaAllows} from './allowed-area-state.ts';
import {resetWork} from './work-progress.ts';
import { resourceArrayDelta } from './resource-array-delta.ts';
import {markResourceArrayChanged} from './resource-mutation-journal.ts';
import {extractTreeDefinition} from './tree-transfer-rules.ts';
import {clearingDuration,prospectivePlantWorkCore256} from './gathering.ts';
import {terrainGroundFertility256,terrainHasProspectiveRules256} from './natural-terrain-runtime-256.ts';
import {workOutputPending} from './construction-plants.ts';
import { furnitureDuration,packedAt } from './furniture-rules.ts';
import { constructionRecipe } from './construction-materials.ts';
import { deconstructionDuration } from './deconstruction-rules.ts';
import { footprintCells, footprintContains, JOB_DURATION, STRUCTURE_DEFINITIONS } from './definitions.ts';
import { captureStructureNavigation,type StructureNavigationGeometry } from './structure-navigation.ts';
import {geyserBlocksPlantOrFloor256} from './local-geyser-state-256.ts';
import { isCrop, isPlant, plantGrowth, PLANT_DEFINITIONS, sowingTemperatureAllowed } from './plants.ts';
import { TemperatureView, outdoorTemperature,temperatureAt } from './temperature.ts';
import { releaseWork, type DropPlan } from './work-release.ts';
import { isGrowingTerrain } from './soil.ts';
import { createPlantLife } from './plant-life.ts';
import { sowPottedFlower441 } from './flower-pot.ts';
import { plantSkill } from './plant-skills.ts';
import { hydroponicBasinAt,hydroponicCropAllowed,hydroponicSowingAllowed } from './hydroponics.ts';
import {isRoofed} from './roof-rules.ts';
import {FLORA_DEFINITIONS} from './biome-flora.ts';
import {choppable,plantCanYieldNow,harvestable} from './plants.ts';
import {isForestrySpecies291,forestSowingChoices291,growingPlantMinFertility291,growingPlantSowSkill291,growingPlantSowTicks291} from './forestry-content-291.ts';
import {isDeadStump382} from './native-special-plants-382.ts';
import {groundFire} from './fire-rules.ts';
import {structureById} from './structure-navigation.ts';
import type { GrowingZone, Job, JobKind, Pawn, Resource, World } from './types.ts';

export const FARM_SCAN_INTERVAL = 10;
export const FARM_SCAN_BUDGET = 512;
export const FARM_QUEUE_LIMIT = 128;
const index = (world: World, cell: { x: number; z: number }) => cell.z * world.width + cell.x;

// Derived indices contain no continuation state. Producers replace the arrays;
// save/resume reconstructs these indices and retains the serialized scan cursor.
interface ResourceCellsCache { source: Resource[]; length: number; width: number; cells: Map<number, Resource>; counts?: Uint16Array }
const resourcesCache = new WeakMap<World, ResourceCellsCache>();
export const resourceAt = (world: World, cell: number): Resource | undefined => resourceCells(world).get(cell);
/* The map is only read cell by cell (get), within calls that do not replace
 * world.resources, so a new array that only drops resources and appends
 * others (resourceArrayDelta) updates it in place: appended resources win
 * their cell as they would in a rebuild (last wins); a dropped winner whose
 * cell keeps another resource, a cell outside the map or a count overflow
 * rebuilds. `counts` holds the resources per in-map cell. */
const RESOURCE_CELLS_DELTA_LIMIT = 256;
function deriveResourceCells(world: World, cached: ResourceCellsCache): boolean {
  const counts = cached.counts, size = world.width * world.height;
  if (!counts || cached.width !== world.width || counts.length !== size || cached.source.length !== cached.length) return false;
  const next = world.resources, delta = resourceArrayDelta(cached.source, next, RESOURCE_CELLS_DELTA_LIMIT);
  if (!delta) return false;
  const at = (r: Resource) => { const i = index(world, r); return Number.isInteger(i) && i >= 0 && i < size ? i : -1; };
  const dropped = new Map<number, number>(), appended = new Set<number>();
  for (const r of delta.removed) { const i = at(r); if (i < 0) return false; dropped.set(i, (dropped.get(i) ?? 0) + 1); }
  for (let k = delta.appendedFrom; k < next.length; k++) { const i = at(next[k]!); if (i < 0 || counts[i]! + 1 > 65535) return false; appended.add(i); }
  for (const r of delta.removed) { const i = at(r); if (cached.cells.get(i) === r && counts[i]! - dropped.get(i)! > 0 && !appended.has(i)) return false; }
  for (const r of delta.removed) { const i = at(r); counts[i]!--; if (cached.cells.get(i) === r && !appended.has(i)) cached.cells.delete(i); }
  for (let k = delta.appendedFrom; k < next.length; k++) { const r = next[k]!, i = at(r); counts[i]!++; cached.cells.set(i, r); }
  cached.source = next; cached.length = next.length;
  return true;
}
function resourceCells(world: World): Map<number, Resource> {
  let cached = resourcesCache.get(world);
  if (!cached || cached.source !== world.resources) {
    if (cached && deriveResourceCells(world, cached)) return cached.cells;
    // Same last-wins cell map, without an intermediate [cell, resource] pair per plant.
    const cells = new Map<number, Resource>(), size = world.width * world.height;
    let counts: Uint16Array | undefined = new Uint16Array(size);
    for (const r of world.resources) {
      const i = index(world, r); cells.set(i, r);
      if (counts) { if (Number.isInteger(i) && i >= 0 && i < size && counts[i]! < 65535) counts[i]!++; else counts = undefined; }
    }
    cached = { source: world.resources, length: world.resources.length, width: world.width, cells, counts };
    resourcesCache.set(world, cached);
  }
  return cached.cells;
}
const zonesCache = new WeakMap<World, { source: GrowingZone[]; entries: { zone: GrowingZone; cell: number }[]; byCell: Map<number, GrowingZone>; byId: Map<number,GrowingZone> }>();
function zoneCells(world: World) {
  let cached = zonesCache.get(world);
  if (!cached || cached.source !== world.growingZones) {
    const entries = world.growingZones.flatMap(zone => zone.cells.map(cell => ({ zone, cell })));
    cached = { source: world.growingZones, entries, byCell: new Map(entries.map(e => [e.cell, e.zone])), byId:new Map(world.growingZones.map(zone=>[zone.id,zone])) };
    zonesCache.set(world, cached);
  }
  return cached;
}
export const growingZoneAt = (world: World, cell: number): GrowingZone | undefined => zoneCells(world).byCell.get(cell);
// Index all sowing intentions once; the live reservation on each Job remains
// authoritative. A planner can accept another job during this same tick.
const sowIndices=new WeakMap<World,{source:Job[];length:number;cells:Map<number,Job[]>}>();
function sowCells(world:World):Map<number,Job[]>{
 let entry=sowIndices.get(world);if(!entry||entry.source!==world.jobs||entry.length!==world.jobs.length){
  const cells=new Map<number,Job[]>();for(const job of world.jobs)if(job.kind==='sow'&&job.growingZoneId!==undefined){const cell=index(world,job),rows=cells.get(cell)??[];rows.push(job);cells.set(cell,rows);}
  entry={source:world.jobs,length:world.jobs.length,cells};sowIndices.set(world,entry);
 }return entry.cells;
}
function adjacentCells291(world:World,cell:number):number[]{
 const x=cell%world.width,z=Math.floor(cell/world.width),cells:number[]=[];
 for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)if(dx||dz){const nx=x+dx,nz=z+dz;if(nx>=0&&nz>=0&&nx<world.width&&nz<world.height)cells.push(nz*world.width+nx);}return cells;
}
export const sameGrowingPlant291=(resource:Resource,zone:GrowingZone):boolean=>isForestrySpecies291(zone.plant)?resource.kind==='tree'&&resource.species===zone.plant:resource.kind===zone.plant;
/** Trees block their neighbours. A newly planted tree additionally respects
 * every cultivated crop and the actual sown provenance of transplanted trees. */
function sowBlocker291(world:World,zone:GrowingZone,cell:number,resources:Map<number,Resource>,sows:Map<number,Job[]>,ownJob?:number):{cell:number;resource?:Resource}|undefined{
 const forest=isForestrySpecies291(zone.plant);
 for(const next of adjacentCells291(world,cell)){
  const resource=resources.get(next);
  if(resource&&(resource.kind==='tree'||isDeadStump382(resource.species)||forest&&(isCrop(resource)||resource.sown291===true)))return {cell:next,resource};
  for(const job of sows.get(next)??[]){if(job.id===ownJob||job.reservedBy===null)continue;const other=zoneCells(world).byId.get(job.growingZoneId!);if(other&&(forest||isForestrySpecies291(other.plant)))return {cell:next};}
 }return;
}
/** Admission only: accepted work keeps its captured reservation even if the
 * worker later loses a level. Clearing and harvesting have no sowing minimum. */
/** Schema 581: WorkGiver_Grower.PotentialWorkCellsGlobal offers no cell of a
 * growing zone that ContainsStaticFire (a fire not attached to a pawn on one
 * of its cells; Core rescans the zone at each call) nor of a burning plant
 * grower (flower pot): no sowing, harvesting or clearing work is planned
 * there while a fire burns. A player's forced order asks the giver's job on
 * the cell directly and is not concerned. */
const burningGrowers581=new WeakMap<World,{items:readonly unknown[];length:number;tick:number;zones:Set<number>;cells:Set<number>}>();
export function growingWorkBurning581(world:World,job:Pick<Job,'growingZoneId'|'flowerPotId'>):boolean {
  if(job.growingZoneId===undefined&&job.flowerPotId===undefined||Number(world.schemaVersion)<581)return false;
  const items=world.fires?.items;if(!items?.length)return false;
  let state=burningGrowers581.get(world);
  if(!state||state.items!==items||state.length!==items.length||state.tick!==world.tick){
    const cells=new Set<number>(),zones=new Set<number>(),byCell=zoneCells(world).byCell;
    for(const f of items)if(groundFire(f)){const cell=f.z*world.width+f.x;cells.add(cell);const zone=byCell.get(cell);if(zone)zones.add(zone.id);}
    state={items,length:items.length,tick:world.tick,zones,cells};burningGrowers581.set(world,state);
  }
  if(job.growingZoneId!==undefined)return state.zones.has(job.growingZoneId);
  const pot=structureById(world,job.flowerPotId!);
  return !!pot&&footprintCells(pot).some(c=>state!.cells.has(c.z*world.width+c.x));
}
export function sowingJobAllowed(world:World,pawn:Pawn,job:Pick<Job,'kind'|'growingZoneId'>):boolean {
  if(job.kind!=='sow'||job.growingZoneId===undefined)return true;
  const zone=zoneCells(world).byId.get(job.growingZoneId);
  if(!zone)return true;
  if(!hydroponicSowingAllowed(world,zone)||plantSkill(pawn).level<growingPlantSowSkill291(zone.plant))return false;
  if(world.schemaVersion<291)return true;
  const actual=job as Job,cell=index(world,actual);
  if(isForestrySpecies291(zone.plant)){
    if(!forestSowingChoices291(world).includes(zone.plant)||isRoofed(world,cell))return false;
    const temperature=temperatureAt(world,actual);if(!(temperature>0&&temperature<FLORA_DEFINITIONS[zone.plant].maxGrowthTemperature))return false;
  }
  return !sowBlocker291(world,zone,cell,resourceCells(world),sowCells(world),actual.id);
}
/** Presentation may supply the already captured target; omission keeps the
 * simulation's existing spatial cache. null means the target is absent. */
export function jobDuration(world: World, job: Job, capturedResource?:Resource|null): number {
  if(job.tree?.kind==='extract')return extractTreeDefinition(world.resources.find(r=>r.id===job.tree!.resourceId)??{kind:'tree'})?.workCore??800;
  if(job.tree?.kind==='replant')return job.tree.durationCore??800;
  if(job.flowerPotId!==undefined&&job.kind==='sow')return world.structures.find(s=>s.id===job.flowerPotId)?.flower?.selectedSpecies==='rose'?75:54;
  if(job.kind==='sow'&&job.growingZoneId!==undefined&&zoneCells(world).byId.get(job.growingZoneId)?.plant==='rose')return 75;
  if(world.schemaVersion>=455&&job.kind==='sow'&&job.growingZoneId!==undefined&&zoneCells(world).byId.get(job.growingZoneId)?.plant==='daylily')return 54;
  if(job.kind==='sow'&&job.growingZoneId!==undefined&&zoneCells(world).byId.get(job.growingZoneId)?.plant==='haygrass')return 17;
  if(job.kind==='sow'&&job.growingZoneId!==undefined&&zoneCells(world).byId.get(job.growingZoneId)?.plant==='healroot')return 80;
  // Schema 358: Core Plant_Devilstrand sowWork 400 (only sown from 358).
  if(job.kind==='sow'&&job.growingZoneId!==undefined&&zoneCells(world).byId.get(job.growingZoneId)?.plant==='devilstrand')return growingPlantSowTicks291('devilstrand');
  if(world.schemaVersion>=382&&job.kind==='sow'&&job.growingZoneId!==undefined&&zoneCells(world).byId.get(job.growingZoneId)?.plant==='tinctoria')return growingPlantSowTicks291('tinctoria');
  if(world.schemaVersion>=291&&job.kind==='sow'&&job.growingZoneId!==undefined){const plant=zoneCells(world).byId.get(job.growingZoneId)?.plant;if(plant&&isForestrySpecies291(plant))return growingPlantSowTicks291(plant);}
  if(job.kind==='build-bridge'||job.kind==='remove-bridge'||job.kind==='lay-floor'||job.kind==='remove-floor'||job.kind==='grave')return constructionRecipe(job).work;
  if(job.kind==='mine'&&job.pickTicks!==undefined)return job.pickTicks/10;
  if(job.furniture)return furnitureDuration(world,job);
  if(job.kind==='repair')return job.repair?.warmed?20:80;
  if(job.kind==='deconstruct')return deconstructionDuration(job);
  if(job.material!==undefined)return constructionRecipe(job).work;
  if(world.schemaVersion>=256&&job.flowerPotId===undefined&&['harvest','cut','chop'].includes(job.kind)){
    const source=capturedResource===undefined?resourceCells(world).get(index(world,job)):capturedResource;
    const core=source&&prospectivePlantWorkCore256(source);if(core!==undefined&&core!==null)return core/10;
  }
  if(job.kind==='harvest'||job.kind==='cut'){
    const resource=capturedResource===undefined?resourceCells(world).get(index(world,job)):capturedResource;
    // Only a paid ground CUT boundary keeps its healthy duration after an
    // actual infection. Nonterminal and historical blighted work stays literal.
    if(world.schemaVersion>=235&&job.kind==='cut'&&job.flowerPotId===undefined&&resource?.blight&&workOutputPending(job,clearingDuration(resource)))return clearingDuration(resource);
    if(job.kind==='cut'&&resource?.blight)return (resource.kind==='healroot'?40:20)/(3.3-2.3*plantGrowth(world,resource));
    if(job.kind==='harvest'&&(resource?.species==='healroot-wild'||resource?.kind==='healroot'))return 40;
    if(isCrop(resource??{kind:'rock'}))return 20;
  }
  return JOB_DURATION[job.kind];
}
interface CellSet { has(cell:number):boolean }
interface Context { resources: Map<number, Resource>; fixed: CellSet; hydroBlocked?:CellSet; temperatures:TemperatureView;sows:Map<number,Job[]>;forestry:ReadonlySet<string> }
const notConduit=(s:World['structures'][number])=>!isConduitKind(s.kind),notConduitOrBasin=(s:World['structures'][number])=>!isConduitKind(s.kind)&&s.kind!=='hydroponics-basin';
/* The placed structures' cells for each of the two predicates above, per
 * shared structure geometry: it stands for one membership of the structures
 * array, whose kinds and footprints never change. Never mutated; the planned
 * jobs' cells are a separate per-call set. Read only through has(). */
const placedCells=new WeakMap<StructureNavigationGeometry,Map<(s:World['structures'][number])=>boolean,ReadonlySet<number>>>();
function placedAndPlannedCells(world:World,planned:readonly Job[],placed:(s:World['structures'][number])=>boolean):CellSet {
  const geometry=captureStructureNavigation(world);
  let byPredicate=placedCells.get(geometry);if(!byPredicate){byPredicate=new Map();placedCells.set(geometry,byPredicate);}
  let structures=byPredicate.get(placed);
  if(!structures){const cells=new Set<number>();for(const {structure,cells:footprint} of geometry.entries)if(placed(structure))for(const i of footprint)cells.add(i);structures=cells;byPredicate.set(placed,cells);}
  const jobs=new Set<number>();
  for(const job of planned)for(const c of footprintCells(job))jobs.add(index(world,c));
  const fixed=structures;
  return {has:cell=>fixed.has(cell)||jobs.has(cell)};
}
function context(world: World, queriedCells?:readonly number[],lazyPoints=false): Context {
  const planned=world.jobs.filter(j => j.kind==='replant-tree'||j.kind==='install'||!isConduitKind(j.kind)&&j.kind in STRUCTURE_DEFINITIONS);
  // Placed footprints come from the shared structure index (same cells as
  // footprintCells/footprintContains); only planned jobs are scanned here.
  // Validation asks about at most five cells: point queries, no expansion.
  const geometry=captureStructureNavigation(world),cellOf=(i:number)=>({x:i%world.width,z:Math.floor(i/world.width)});
  const occupiedAt=(i:number,placed:(s:World['structures'][number])=>boolean)=>{const c=cellOf(i);return geometry.at(c).some(placed)||planned.some(j=>footprintContains(j,c));};
  // One synchronous batch can ask about several cells more than once. Keep
  // the exact point-query result only until that admission returns; unrelated
  // cells, footprints and future decisions are never precomputed or retained.
  const points=(placed:(s:World['structures'][number])=>boolean):CellSet=>{const values=new Map<number,boolean>();return {has:cell=>{let value=values.get(cell);if(value===undefined){value=occupiedAt(cell,placed);values.set(cell,value);}return value;}};};
  const fixed=lazyPoints?points(notConduit):queriedCells?new Set(queriedCells.filter(i=>occupiedAt(i,notConduit))):placedAndPlannedCells(world,planned,notConduit);
  const hydroBlocked=world.growingZones.some(z=>z.basinId!==undefined)
    ?(lazyPoints?points(notConduitOrBasin):queriedCells?new Set(queriedCells.filter(i=>occupiedAt(i,notConduitOrBasin))):placedAndPlannedCells(world,planned,notConduitOrBasin)):undefined;
  let temperatures:TemperatureView|undefined,forestry:ReadonlySet<string>|undefined;
  return {
    resources: resourceCells(world),
    get temperatures(){return temperatures??=new TemperatureView(world);},get forestry(){return forestry??=new Set(forestSowingChoices291(world));},fixed,hydroBlocked,sows:sowCells(world),
  };
}
function intention(world: World, zone: GrowingZone, cell: number, ctx: Context, committed=false,ownJob?:number): { kind: JobKind; cell: number } | null {
  const position={x:cell%world.width,z:Math.floor(cell/world.width)};
  if(geyserBlocksPlantOrFloor256(world,position))return null;
  const basin=zone.basinId===undefined?undefined:hydroponicBasinAt(world,position);
  if(zone.basinId!==undefined&&(!basin||basin.id!==zone.basinId||!hydroponicCropAllowed(zone.plant)))return null;
  if (ctx.fixed.has(cell)&&(!basin||ctx.hydroBlocked?.has(cell))||!basin&&(world.tiles[cell]!.floor||world.tiles[cell]!.bridge&&terrainHasProspectiveRules256(world.tiles[cell]!.terrain,world))) return null;
  const plant = ctx.resources.get(cell);
  if(plant?.blight)return zone.allowCut?{kind:'cut',cell}:null;
  if(isDeadStump382(plant?.species))return zone.allowSow&&zone.allowCut?{kind:'cut',cell}:null;
  const forest=world.schemaVersion>=291&&isForestrySpecies291(zone.plant);
  if(plant?.species==='cocoa'&&(sameGrowingPlant291(plant,zone)||zone.allowCut)&&plantGrowth(world,plant)>.999&&plantCanYieldNow(world,plant))return {kind:'harvest',cell};
  if(world.schemaVersion>=291&&plant?.kind==='tree'&&plant.species!=='cocoa'&&(sameGrowingPlant291(plant,zone)||zone.allowCut)&&plantGrowth(world,plant)>.999&&plantCanYieldNow(world,plant))return {kind:'chop',cell};
  if(forest&&plant&&sameGrowingPlant291(plant,zone))return null;
  if (plant?.kind === zone.plant || (!zone.allowSow && zone.allowCut && plant && isPlant(plant)&&(world.schemaVersion<291||plant.kind!=='tree'))) {
    // Core WorkGiver_GrowerHarvest asks both HarvestableNow and
    // CanYieldNow; WorkGiver_GrowerSow skips a zone with allowSow=false.
    // Mature non-yielding wild flora (grass/brambles/etc.) is therefore
    // neither harvested nor cleared solely because allowCut is enabled.
    // Check the same product and quantity facts before the growth read:
    // no extra terrain walk, resource scan, or allocation on this path.
    if(plant.species?FLORA_DEFINITIONS[plant.species].product===null:plant.kind==='wild-plant')return null;
    if(plant.amount<=0)return null;
    return plantGrowth(world, plant) >= 1 ? { kind: 'harvest', cell } : null;
  }
  if (!zone.allowSow) return null;
  if(forest&&(!ctx.forestry.has(zone.plant)||!committed&&isRoofed(world,cell)))return null;
  const soil=world.tiles[cell]!;
  if(!basin&&(forest||terrainHasProspectiveRules256(soil.terrain,world))&&terrainGroundFertility256(soil)<growingPlantMinFertility291(zone.plant))return null;
  // Temperature gates new sowing work, not harvesting or an accepted job.
  if(!committed){const temperature=ctx.temperatures.at(world,position);if(forest?!(temperature>0&&temperature<FLORA_DEFINITIONS[zone.plant as import('./forestry-content-291.ts').ForestrySpecies291].maxGrowthTemperature):!sowingTemperatureAllowed(temperature))return null;}
  if (plant) return zone.allowCut && plant.kind !== 'rock' ? { kind: plant.kind === 'tree'&&(world.schemaVersion<291||choppable(world,plant)) ? 'chop' : 'cut', cell } : null;
  // A sowing intention stays pending while its floor items are hauled aside.
  if (!basin&&!isGrowingTerrain(world.tiles[cell]!.terrain)||basin&&!hydroponicSowingAllowed(world,zone)) return null;
  if(world.schemaVersion>=291){
    const blocker=sowBlocker291(world,zone,cell,ctx.resources,ctx.sows,ownJob);if(!blocker)return {kind:'sow',cell};
    if(!blocker.resource||!zone.allowCut)return null;
    const other=growingZoneAt(world,blocker.cell);if(other&&sameGrowingPlant291(blocker.resource,other))return null;
    return {kind:blocker.resource.kind==='tree'&&choppable(world,blocker.resource)?'chop':'cut',cell:blocker.cell};
  }
  const x = cell % world.width, z = Math.floor(cell / world.width);
  for (const [dx, dz] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
    const nx = x + dx!, nz = z + dz!;
    if (nx < 0 || nz < 0 || nx >= world.width || nz >= world.height) continue;
    const neighbor = nz * world.width + nx;
    if (ctx.resources.get(neighbor)?.kind !== 'tree') continue;
    const other = growingZoneAt(world, neighbor);
    if (!zone.allowCut || (other && !other.allowCut)) return null;
    return { kind: 'chop', cell: neighbor };
  }
  return { kind: 'sow', cell };
}

/** Cancel generated work and zone-bound clearance; independent designations survive. */
export function cancelGrowingJobs(world: World, zoneIds: ReadonlySet<number>,drops?:DropPlan): void {
  const cells=new Set(world.growingZones.filter(z=>zoneIds.has(z.id)).flatMap(z=>z.cells));
  const ids = new Set(world.jobs.filter(j => j.growingZoneId !== undefined && zoneIds.has(j.growingZoneId)||harvestQueueResources429(world,j).some(r=>cells.has(index(world,r)))).map(j => j.id));
  for (const pawn of world.pawns) if (pawn.jobId !== null && ids.has(pawn.jobId)||pawn.haul?.destination.type==='aside'&&zoneIds.has(pawn.haul.destination.growingZoneId??-1)) releaseWork(world, pawn,drops);
  for(const pawn of world.pawns)pawn.orders.queue=pawn.orders.queue.filter(o=>typeof o==='number'||!('destination' in o)||o.destination.type!=='aside'||!zoneIds.has(o.destination.growingZoneId??-1));
  world.jobs = world.jobs.filter(j => !ids.has(j.id));
}
export function growingJobValid(world: World, job: Job, shared?:Context): boolean {
  if(job.flowerPotId!==undefined){if(geyserBlocksPlantOrFloor256(world,job))return false;const pot=world.structures.find(s=>s.id===job.flowerPotId&&s.kind==='flower-pot'&&s.x===job.x&&s.z===job.z);return !!pot&&(job.kind==='sow'?!!pot.flower?.allowSow&&!pot.flower.plant:job.kind==='cut'&&!!pot.flower?.plant);}
  if (job.growingZoneId === undefined) return job.kind !== 'sow';
  const zone = world.growingZones.find(z => z.id === job.growingZoneId);
  if (!zone) return false;
  const target = index(world, job);
  // Tree clearing can originate in a neighbouring cell outside the zone.
  const origins = world.schemaVersion>=291&&(job.kind==='chop'||job.kind==='cut')?[target,...adjacentCells291(world,target)]:job.kind === 'chop' ? [target, target - world.width, target + 1, target + world.width, target - 1] : [target];
  const ctx=shared??context(world,origins);
  return origins.some(cell => growingZoneAt(world, cell)?.id === zone.id && (() => {
    const desired = intention(world, zone, cell, ctx,job.reservedBy!==null,job.id);
    return desired?.kind === job.kind && desired.cell === target;
  })());
}

/** Reserve a real automatic Harvest tail, without manufacturing player orders
 * or additional active jobs. Imported continuations use the same admission. */
export function reserveHarvestQueue429(world:World,pawn:Pawn,head:Job,targets:readonly number[],shared?:Context):number[] {
 if(world.schemaVersion<429||!targets.length||head.kind!=='harvest'||head.status!=='active'||head.reservedBy!==pawn.id||pawn.jobId!==head.id||head.flowerPotId!==undefined||head.tree||head.clearance||pawn.orders.active===head.id)return [];
 const byId=harvestResourcesById429(world),policy=captureAllowedArea(world,pawn),claimed=new Set<number>();
 for(const a of world.wildlife?.animals??[])if(a.meal?.kind==='plant')claimed.add(a.meal.id);
 const jobsAt=new Map<number,Job[]>();
 for(const j of world.jobs)if(j.id!==head.id){
  const cell=index(world,j),local=jobsAt.get(cell);
  if(local)local.push(j);else jobsAt.set(cell,[j]);
  if(j.reservedBy!==null){if(j.plantTarget)claimed.add(j.plantTarget.resourceId);else {const r=resourceAt(world,cell);if(r)claimed.add(r.id);}for(const id of j.harvestQueue429??[])claimed.add(id);}
 }
 const queuedOrders=new Set(world.pawns.flatMap(p=>p.orders.queue.filter((o):o is number=>typeof o==='number'))),accepted:number[]=[],remove=new Set<number>();
 const canReplace=(j:Job)=>j.kind==='harvest'&&j.growingZoneId!==undefined&&j.reservedBy===null&&!queuedOrders.has(j.id);
 const headRivals=jobsAt.get(index(world,head));
 if(headRivals){if(!headRivals.every(canReplace))return [];for(const j of headRivals)remove.add(j.id);}
 // No world write occurs until admission ends. All targets observe exactly
 // the same resources, structures, plans and sowing claims as separate reads.
 const ctx=shared??context(world,undefined,true);
 const seen=new Set<number>([head.plantTarget?.resourceId??resourceAt(world,index(world,head))?.id??-1]);
 for(const id of targets.slice(0,39)){
  if(seen.has(id)||claimed.has(id))continue;seen.add(id);
  const r=byId.get(id);if(!r||!harvestable(world,r)||policy&&!allowedAreaAllows(world,pawn,r,policy))continue;
  const zone=growingZoneAt(world,index(world,r));
  const target:Job={...head,x:r.x,z:r.z,plantTarget:{resourceId:id},...zone?{growingZoneId:zone.id}:{}};
  if(!zone)delete target.growingZoneId;
  if(!growingJobValid(world,target,ctx))continue;
  const rivals=jobsAt.get(index(world,r));
  if(rivals){if(!rivals.every(canReplace))continue;for(const j of rivals)remove.add(j.id);}
  accepted.push(id);
 }
 if(accepted.length){const source=resourceAt(world,index(world,head));if(!head.plantTarget&&source)head.plantTarget={resourceId:source.id};head.harvestQueue429=accepted;if(remove.size)world.jobs=world.jobs.filter(j=>!remove.has(j.id));}
 return accepted;
}

const harvestRooms429=new WeakMap<World,RoomTopologyCache>();
/** WorkGiver_GrowerHarvest: first 40 Core radial cells, same room, wanted
 * plant on later cells, 2400 work budget, distance sorting for 3+ targets. */
export function startHarvestBatch429(world:World,pawn:Pawn,head:Job):boolean {
 if(world.schemaVersion<429||head.kind!=='harvest'||head.growingZoneId===undefined||head.progress!==0||head.workRemainder||head.harvestQueue429)return false;
 const first=resourceAt(world,index(world,head));if(!first)return false;
 let cache=harvestRooms429.get(world);if(!cache){cache=new RoomTopologyCache();harvestRooms429.set(world,cache);}const rooms=cache.read(world),room=rooms.at(head.x,head.z);
 if(room?.kind!=='space')return false;
 const pattern=caveRadialPattern256(4).offsets,found:Resource[]=[];let work=0;
 const ctx=context(world,undefined,true);
 const claimed=new Set<number>();for(const j of world.jobs)if(j.id!==head.id&&j.reservedBy!==null){if(j.plantTarget)claimed.add(j.plantTarget.resourceId);else{const r=resourceAt(world,index(world,j));if(r)claimed.add(r.id);}for(const id of j.harvestQueue429??[])claimed.add(id);}
 for(const a of world.wildlife?.animals??[])if(a.meal?.kind==='plant')claimed.add(a.meal.id);
 const policy=captureAllowedArea(world,pawn);
 for(let i=0;i<40;i++){
  const [dx,dz]=pattern[i]!,x=first.x+dx,z=first.z-dz;if(x<0||z<0||x>=world.width||z>=world.height||rooms.at(x,z)!==room)continue;
  const r=resourceAt(world,z*world.width+x);if(!r||claimed.has(r.id)||!harvestable(world,r)||plantGrowth(world,r)<1||policy&&!allowedAreaAllows(world,pawn,r,policy))continue;
  const zone=growingZoneAt(world,index(world,r));if(r.id!==first.id&&(!zone||!sameGrowingPlant291(r,zone)))continue;
  const target={...head,x,z,...zone?{growingZoneId:zone.id}:{}};if(!zone)delete target.growingZoneId;if(!growingJobValid(world,target,ctx))continue;
  work+=plantHarvestWorkCore(r);if(r.id!==first.id&&work>2400)break;found.push(r);
 }
 if(found.length<2||!found.some(r=>r.id===first.id))return false;
 if(found.length>=3)found.sort((a,b)=>(a.x-pawn.x)**2+(a.z-pawn.z)**2-((b.x-pawn.x)**2+(b.z-pawn.z)**2));
 const next=found[0]!,before={x:head.x,z:head.z,plantTarget:head.plantTarget,growingZoneId:head.growingZoneId};
 head.x=next.x;head.z=next.z;head.plantTarget={resourceId:next.id};head.growingZoneId=growingZoneAt(world,index(world,next))?.id;
 if(!reserveHarvestQueue429(world,pawn,head,found.slice(1).map(r=>r.id),ctx).length){Object.assign(head,before);if(before.plantTarget===undefined)delete head.plantTarget;if(before.growingZoneId===undefined)delete head.growingZoneId;return false;}
 return next.id!==first.id;
}

/** Extract invalidated references until a live, still permitted target remains.
 * The owner and Job ID are unchanged; each plant starts with zero paid work. */
export function continueHarvestBatch429(world:World,pawn:Pawn,head:Job):boolean {
 const queue=head.harvestQueue429;if(!queue)return false;
 const byId=harvestResourcesById429(world),policy=captureAllowedArea(world,pawn);
 while(queue.length){
  const id=queue.shift()!,r=byId.get(id);if(!r||!harvestable(world,r)||policy&&!allowedAreaAllows(world,pawn,r,policy))continue;
  const zone=growingZoneAt(world,index(world,r)),target={...head,x:r.x,z:r.z,plantTarget:{resourceId:id},...zone?{growingZoneId:zone.id}:{}};if(!zone)delete target.growingZoneId;
  if(!growingJobValid(world,target))continue;
  head.x=r.x;head.z=r.z;head.plantTarget={resourceId:id};if(zone)head.growingZoneId=zone.id;else delete head.growingZoneId;
  if(!queue.length)delete head.harvestQueue429;resetWork(head);delete head.pickTicks;pawn.path=[];pawn.state='moving';pawn.planCooldown=0;return true;
 }
 delete head.harvestQueue429;return false;
}

/** Bounded rotating discovery; work execution and reservations use the ordinary planner. */
export function scheduleGrowing(world: World): void {
  // Discard stale sowing/preparation intents before a planner can accept one.
  // Accepted work keeps its own interruption contract, including queued orders.
  if((!sowingTemperatureAllowed(outdoorTemperature(world))||world.thermal?.regions.some(r=>!sowingTemperatureAllowed(r.temperature))||world.growingZones.some(z=>z.basinId!==undefined&&!hydroponicSowingAllowed(world,z)))
    &&world.jobs.some(j=>j.growingZoneId!==undefined&&j.reservedBy===null)) {
    const ctx=context(world);
    const allowed=(j:Job)=>j.growingZoneId===undefined||j.reservedBy!==null||growingJobValid(world,j,ctx);
    if(world.jobs.some(j=>!allowed(j)))world.jobs=world.jobs.filter(allowed);
  }
  if (!world.growingZones.length || world.tick % FARM_SCAN_INTERVAL) return;
  const { entries } = zoneCells(world);
  if (!entries.length) return;
  let count = world.jobs.filter(j => j.growingZoneId !== undefined).length;
  if (count >= FARM_QUEUE_LIMIT) {
    if (world.tick % 100) return;
    // Unreachable intentions must not monopolize the bounded queue forever.
    // Keep owned work; rescan unclaimed automatic work from the saved cursor.
    world.jobs = world.jobs.filter(j => j.growingZoneId === undefined || j.reservedBy !== null);
    count = world.jobs.filter(j => j.growingZoneId !== undefined).length;
  }
  const ctx = context(world), occupied = new Set<number>();
  for(const job of world.jobs){occupied.add(index(world,job));if(job.harvestQueue429)addHarvestJobQueueCells429(world,job,occupied);}
  const budget = Math.min(FARM_SCAN_BUDGET, entries.length);
  for (let n = 0; n < budget && count < FARM_QUEUE_LIMIT; n++) {
    const { zone, cell } = entries[world.growingCursor % entries.length]!;
    world.growingCursor = (world.growingCursor + 1) % entries.length;
    const desired = intention(world, zone, cell, ctx);
    if (!desired || occupied.has(desired.cell)) continue;
    if (!Number.isSafeInteger(world.nextId + 1)) return;
    world.jobs.push({ id: world.nextId++, growingZoneId: zone.id, kind: desired.kind, x: desired.cell % world.width, z: Math.floor(desired.cell / world.width), orientation: 0, footprint: 'standard', status: 'pending', reservedBy: null, progress: 0, escrow: { wood: 0, food: 0 } });
    occupied.add(desired.cell); count++;
    for (const pawn of world.pawns) if (pawn.jobId === null && !pawn.haul) pawn.planCooldown = 0;
  }
}
export function finishSowing(world: World, job: Job): void {
  if(geyserBlocksPlantOrFloor256(world,job))return;
  if(job.flowerPotId!==undefined){const pot=world.structures.find(s=>s.id===job.flowerPotId&&s.kind==='flower-pot');if(pot?.flower&&!pot.flower.plant)pot.flower={...pot.flower,plant:sowPottedFlower441(world.tick,pot.flower.selectedSpecies??'daylily')};return;}
  const zone=world.growingZones.find(z=>z.id===job.growingZoneId);
  if(!zone||zone.basinId!==undefined&&(!hydroponicSowingAllowed(world,zone)||!zone.cells.includes(index(world,job))))return;
  const kind=zone.plant;
  if(world.schemaVersion>=291&&(!growingJobValid(world,job)||packedAt(world,job)||world.piles.some(p=>p.owner.type==='ground'&&p.owner.x===job.x&&p.owner.z===job.z)||!Number.isSafeInteger(world.nextId+1)))return;
  const forest=world.schemaVersion>=291&&isForestrySpecies291(kind);
  const plant:Resource={ id: world.nextId++, kind:forest?'tree':kind as import('./crops.ts').CropKind,...(forest?{species:kind as import('./forestry-content-291.ts').ForestrySpecies291,sown291:true as const}:{}), x: job.x, z: job.z, amount:forest?FLORA_DEFINITIONS[kind as import('./forestry-content-291.ts').ForestrySpecies291].yield:PLANT_DEFINITIONS[kind as import('./crops.ts').CropKind].yield, growth: .0001, growthTick: world.tick };
  if(world.climate||forest)plant.plantLife=createPlantLife(world,plant,true);
  const beforeResources=world.resources;world.resources = [...world.resources,plant];markResourceArrayChanged(world,beforeResources,[plant],[]);
}
