import { appendIncidentTale580 } from './history-407.ts';
import { appendStructureEntries, captureStructureNavigation, structuresOfKind } from './structure-navigation.ts';
import { constructionSpeed } from './skills.ts';
import { physicalWorkFactor, pawnBody } from './health-rules.ts';
import { backgroundWorkRefusal } from './colonist-backgrounds.ts';
import { snowyCells } from './snow-surface.ts';
import { temperatureAt } from './temperature.ts';
import { damageStructure } from './thing-damage.ts';
import { cellIndex, routeCost, routeToCell, type Reachability } from './pathfinding.ts';
import { viewArtTouchCell366 } from './view-art-366.ts';
import { lightSpeedFactor } from './light-environment.ts';
import { workSpeedInspirationFactor360 } from './inspirations-360.ts';
import { workSpeedGlobal361 } from './traits.ts';
import { glowIgnoredByBlindPawn } from './glow-rules-301.ts';
import type { OrdinaryRecreationTask } from './recreation-rules.ts';
import type { Cell, Pawn, Structure, World } from './types.ts';

/* RimWorld 1.6.4871, schema 623: JoyGiver_BuildSnowman, JobDriver_BuildSnowman,
 * the Snowman building (Buildings_Art.xml) and its CompMelter. The Meditative
 * joy giver (JoyGivers.xml: baseChance 0.75, Manipulation, outdoors enjoyable)
 * asks a colonist who may construct to roll a snowman at a cell of at least 0.5
 * of snow, from a map holding 200 of snow in all, no nearer than 12 cells to
 * another snowman. The builder works 2300 Core ticks at ConstructionSpeed x 1.7,
 * the joy of the activity paid on every tick, and the snowman (50 hit points,
 * Beauty 4, pass-through, path cost 30) melts with the weather. Below 623 none
 * of this exists and the draws of the joy givers are unchanged. */
export const SNOWMAN_SCHEMA_623 = 623;
export const isSnowman623 = (version: unknown): boolean => Number(version) >= SNOWMAN_SCHEMA_623;

export const SNOWMAN_623 = Object.freeze({
  /** JoyGiverDef baseChance. */
  baseChance: 0.75,
  /** JobDriver_BuildSnowman.BaseWorkAmount (Core ticks of work) and the ConstructionSpeed multiplier. */
  workCore: 2300,
  speedFactor: 1.7,
  /** One local tick is ten Core ticks of work. */
  coreTicksPerLocalTick: 10,
  /** JoyGiver_BuildSnowman: MinSnowmanDepth, MinSnowDepth (sum over the map) and MinDistBetweenSnowmen. */
  minCellDepth: 0.5,
  minTotalDepth: 200,
  spacing: 12,
  /** Region search of the joy giver: five random cells of each of at most thirty regions, here the 12 by 12 blocks. */
  span: 12,
  rings: 2,
  tries: 5,
  /** ThingDef Snowman: MaxHitPoints, Beauty, pathCost, fillPercent. */
  maxHitPoints: 50,
  beauty: 4,
  pathCost: 30,
  fill: 0.35,
  /** CompMelter: damage RoundRandom(0.15 x temperature / 10) every rare tick (250 Core ticks, 25 local). */
  meltPerTenDegrees: 0.15,
  rareInterval: 25,
  /** Save bound on the number of ticks a builder may have been at work. */
  maxElapsed: 200000,
});

/** What a builder keeps of its snowman: the cell it raises it on and, once it stands by it, the work left (Core ticks). */
export interface SnowmanWork623 { x: number; z: number; left?: number }

const NEIGHBOURS: readonly (readonly [number, number])[] = Object.freeze([[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]] as const);

/** SnowGrid.TotalDepth >= MinSnowDepth, summing only the cells that hold snow and stopping as soon as the sum is reached. */
export function snowTotalDepthReaches623(world: World, limit: number = SNOWMAN_623.minTotalDepth): boolean {
  if (!world.snow) return false;
  let total = 0;
  for (const index of snowyCells(world)) {
    total += world.tiles[index]?.snowDepth ?? 0;
    if (total >= limit) return true;
  }
  return false;
}

/** JoyGiverDef requiredCapacities: Manipulation (a pawn without a body record is whole). */
export function snowmanCapable623(pawn: Pawn): boolean {
  return pawnBody(pawn).capacities.manipulation > 0;
}
/** JoyGiver_BuildSnowman.TryGiveJob: a pawn that cannot do Construction work builds nothing. */
export function snowmanAllowed623(pawn: Pawn): boolean {
  return !backgroundWorkRefusal(pawn, 'build');
}

export interface SnowmanIo623 {
  /** The decision-local standability of recreation cells. */
  standable(cell: Cell): boolean;
  /** Not forbidden for this pawn: inside its allowed area. */
  allowed(cell: Cell): boolean;
  /** Cell indices that hold a structure or a planned job (an edifice, a blueprint or a frame). */
  occupied: ReadonlySet<number>;
  /** Cell indices reserved by other pawns' recreation or service tasks. */
  reserved: ReadonlySet<number>;
  /** The cells another pawn is about to raise a snowman on, as claimed by their tasks. */
  claimed: ReadonlySet<number>;
  random(): number;
  search(goals: ReadonlySet<number>): Reachability | null;
}

/** The snowmen of the map, as cells. */
function snowmenCells(world: World): Cell[] {
  return structuresOfKind(world, 'snowman').map(s => ({ x: s.x, z: s.z }));
}

/** A ground pile or a plant already lies on the cell: the clone keeps every cell to one occupant. */
function groundBusy(world: World, cell: Cell): boolean {
  for (const pile of world.piles) if (pile.owner.type === 'ground' && pile.owner.x === cell.x && pile.owner.z === cell.z) return true;
  for (const resource of world.resources) if (resource.x === cell.x && resource.z === cell.z) return true;
  return false;
}

/** JoyGiver_BuildSnowman.IsGoodSnowmanCell, in order: 0.5 of snow, not fogged, no edifice, not forbidden, the
 * nine cells around it in the map, standable and not reserved, and no other snowman within 12 cells. */
export function isGoodSnowmanCell623(world: World, cell: Cell, io: SnowmanIo623, snowmen: readonly Cell[]): boolean {
  if (cell.x < 0 || cell.z < 0 || cell.x >= world.width || cell.z >= world.height) return false;
  const index = cellIndex(world, cell.x, cell.z), tile = world.tiles[index]!;
  if ((tile.snowDepth ?? 0) < SNOWMAN_623.minCellDepth || tile.fogged || io.occupied.has(index) || !io.allowed(cell)) return false;
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    const near = { x: cell.x + dx, z: cell.z + dz };
    if (near.x < 0 || near.z < 0 || near.x >= world.width || near.z >= world.height || !io.standable(near)) return false;
    const key = cellIndex(world, near.x, near.z);
    if (io.reserved.has(key) || io.claimed.has(key)) return false;
  }
  const limit = SNOWMAN_623.spacing * SNOWMAN_623.spacing;
  for (const other of snowmen) if ((other.x - cell.x) ** 2 + (other.z - cell.z) ** 2 <= limit) return false;
  return !groundBusy(world, cell);
}

export interface SnowmanChoice623 { task: OrdinaryRecreationTask; path: Cell[] }

/** JoyGiver_BuildSnowman.TryGiveJob after the weather check: 200 of snow on the map, then the first good cell of
 * the blocks around the pawn (five random cells in each, the clone's stand-in for a region), then the walk to a cell
 * touching it. 'pending' waits for the shared navigation budget; null gives no snowman. */
export function planSnowman623(world: World, pawn: Pawn, io: SnowmanIo623): SnowmanChoice623 | 'pending' | null {
  if (!snowTotalDepthReaches623(world)) return null;
  const snowmen = snowmenCells(world);
  const span = SNOWMAN_623.span, bx = Math.floor(pawn.x / span), bz = Math.floor(pawn.z / span);
  const blocksX = Math.ceil(world.width / span), blocksZ = Math.ceil(world.height / span);
  let site: Cell | undefined;
  for (let ring = 0; ring <= SNOWMAN_623.rings && !site; ring++) {
    for (let dz = -ring; dz <= ring && !site; dz++) for (let dx = -ring; dx <= ring && !site; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== ring) continue;
      const x0 = bx + dx, z0 = bz + dz;
      if (x0 < 0 || z0 < 0 || x0 >= blocksX || z0 >= blocksZ) continue;
      for (let attempt = 0; attempt < SNOWMAN_623.tries && !site; attempt++) {
        const cell = { x: x0 * span + Math.floor(io.random() * span), z: z0 * span + Math.floor(io.random() * span) };
        if (isGoodSnowmanCell623(world, cell, io, snowmen)) site = cell;
      }
    }
  }
  if (!site) return null;
  // PathEndMode.Touch: the eight cells around, a corner only when its corner touch is open.
  const mark = { id: 0, kind: 'snowman', x: site.x, z: site.z, orientation: 0, footprint: 'standard' } as Structure;
  const stands = NEIGHBOURS.map(([dx, dz]) => ({ x: site!.x + dx, z: site!.z + dz })).filter(c => io.allowed(c) && viewArtTouchCell366(world, mark, c));
  if (!stands.length) return null;
  const reach = io.search(new Set(stands.map(c => cellIndex(world, c.x, c.z))));
  if (!reach) return 'pending';
  let best: { stand: Cell; path: Cell[]; cost: number } | undefined;
  for (const stand of stands) {
    const path = routeToCell(world, stand, reach);
    if (!path) continue;
    const cost = routeCost(world, path, reach);
    if (!best || cost < best.cost) best = { stand, path, cost };
  }
  if (!best) return null;
  return { task: { activity: 'build-snowman', buildingId: null, target: best.stand, phase: 'travel', elapsed: 0, snowman623: { x: site.x, z: site.z } }, path: best.path };
}

/** The cells that builders are working on, for the ones who choose after them (Reserve on TargetA). */
export function snowmanClaims623(world: World, except?: number): Set<number> {
  const claimed = new Set<number>();
  for (const p of world.pawns) {
    const task = p.recreation?.task;
    if (p.id !== except && task?.activity === 'build-snowman' && task.snowman623) claimed.add(cellIndex(world, task.snowman623.x, task.snowman623.z));
  }
  return claimed;
}

/** A running or saved build: the builder stands on a cell touching the snowman's, and that cell is still free of any
 * structure (and, every ten ticks, of any plan). */
export function snowmanSiteValid623(world: World, task: OrdinaryRecreationTask): boolean {
  const site = task.snowman623;
  if (!isSnowman623(world.schemaVersion) || !site) return false;
  if (site.x < 0 || site.z < 0 || site.x >= world.width || site.z >= world.height) return false;
  if (Math.max(Math.abs(task.target.x - site.x), Math.abs(task.target.z - site.z)) !== 1) return false;
  if (captureStructureNavigation(world).at(site).length) return false;
  if (world.tick % 10 === 0 && world.jobs.some(j => j.x === site.x && j.z === site.z)) return false;
  return true;
}

/** JobDriver_BuildSnowman: work is set when the builder reaches the cell, and every tick takes
 * ConstructionSpeed x 1.7 of it per Core tick; 'done' when it is used up (the snowman is raised by the caller). */
export function advanceSnowmanWork623(world: World, pawn: Pawn, task: OrdinaryRecreationTask, glow?: number): 'working' | 'done' {
  const site = task.snowman623!;
  site.left ??= SNOWMAN_623.workCore;
  // ConstructionSpeed with WorkSpeedGlobal: the darkness factor (a blind builder ignores it), inspiration and traits.
  const light = glow === undefined || glowIgnoredByBlindPawn(world, pawn) ? 1 : lightSpeedFactor(glow);
  const speed = light * constructionSpeed(pawn) * physicalWorkFactor(pawn, 'build') * workSpeedInspirationFactor360(pawn) * workSpeedGlobal361(pawn);
  site.left -= SNOWMAN_623.speedFactor * speed * SNOWMAN_623.coreTicksPerLocalTick;
  return site.left <= 0 ? 'done' : 'working';
}

/** GenSpawn.Spawn of the Snowman, faction of the builder (the colony's: no owner mark), on the free cell. */
export function spawnSnowman623(world: World, cell: Cell): Structure | undefined {
  if (!isSnowman623(world.schemaVersion) || !Number.isSafeInteger(world.nextId + 1)) return undefined;
  if (cell.x < 0 || cell.z < 0 || cell.x >= world.width || cell.z >= world.height || captureStructureNavigation(world).at(cell).length) return undefined;
  const s: Structure = { id: world.nextId++, kind: 'snowman', x: cell.x, z: cell.z, orientation: 0, footprint: 'standard' };
  appendStructureEntries(world, s);
  return s;
}

/** JobDef BuildSnowman taleOnCompletion BuiltSnowman (Tale_SinglePawn), recorded when the job succeeds: the
 * snowman is raised, or the builder's joy is full. */
export function appendSnowmanTale623(world: World, builder: Pawn): void {
  if (isSnowman623(world.schemaVersion)) appendIncidentTale580(world, 'BuiltSnowman', builder);
}

/** A uniform draw of [0, 1) fixed by the world, the tick and the snowman: CompMelter keeps no stream of its own. */
function meltRandom623(world: World, id: number): number {
  let h = (Math.imul(world.seed | 0, 0x9e3779b1) ^ Math.imul(world.tick | 0, 0x85ebca6b) ^ Math.imul(id | 0, 0xc2b2ae35)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d); h = Math.imul(h ^ (h >>> 15), 0x846ca68b); h ^= h >>> 16;
  return (h >>> 0) / 0x100000000;
}

/** Rand.RoundRandom: the whole part, plus one with the probability of the fraction. */
export const roundRandom623 = (value: number, unit: number): number => Math.floor(value) + (unit < value - Math.floor(value) ? 1 : 0);

/** CompMelter.CompTickRare: nothing below freezing (the ambient temperature must be at least 0), otherwise the
 * Rotting damage RoundRandom(0.15 x temperature / 10) for a uniform draw in [0, 1). */
export function snowmanMelt623(temperature: number, unit: number): number {
  return temperature < 0 ? 0 : roundRandom623(SNOWMAN_623.meltPerTenDegrees * (temperature / 10), unit);
}

/** CompMelter.CompTickRare, once every 25 local ticks for each snowman (offset by its identity): above freezing the
 * ambient temperature wears it down by RoundRandom(0.15 x T / 10) of Rotting damage; at 50 it is gone. */
export function advanceSnowmen623(world: World, readTemperature: (cell: Cell) => number = cell => temperatureAt(world, cell)): void {
  if (!isSnowman623(world.schemaVersion)) return;
  const snowmen = structuresOfKind(world, 'snowman');
  if (!snowmen.length) return;
  for (const s of [...snowmen]) {
    if ((world.tick + s.id) % SNOWMAN_623.rareInterval !== 0) continue;
    const amount = snowmanMelt623(readTemperature(s), meltRandom623(world, s.id));
    if (amount > 0) damageStructure(world, s, amount, 'rot');
  }
}

/** Save check of the snowmen: from 623 only, whole cells, nothing but the damage they have taken. */
export function validateSnowmen623(world: World, version: number): string[] {
  const errors: string[] = [];
  const seen = new Set<number>();
  for (const s of world.structures) {
    if (s.kind !== 'snowman') continue;
    const key = s.z * world.width + s.x;
    const damage = (s as { damage?: unknown }).damage;
    if (version < SNOWMAN_SCHEMA_623 || s.orientation !== 0 || s.footprint !== 'standard' || seen.has(key)
      || Object.keys(s).some(k => !['id', 'kind', 'x', 'z', 'orientation', 'footprint', 'damage'].includes(k))
      || !Number.isInteger(s.x) || !Number.isInteger(s.z) || s.x < 0 || s.z < 0 || s.x >= world.width || s.z >= world.height
      || damage !== undefined && (!Number.isInteger(damage) || (damage as number) < 1 || (damage as number) >= SNOWMAN_623.maxHitPoints))
      errors.push('Invalid or future snowman.');
    seen.add(key);
  }
  return errors;
}
