import { SCHEMA_VERSION } from '../src/sim/types';
import { describe, expect, test,vi } from 'vitest';
import { HarvestPotentialLedger } from './scenarios/harvest-potential-ledger.ts';
import { coreNeedPulseAt,hungerBeforeNextMeal } from './scenarios/needs-cadence.ts';
import { depletedHumanRest,humanRestFall395 } from '../src/sim/human-need-rates.ts';
import { addGroundMaterial, applyCommand, createWorld, deserializeWorld, hashWorld, refreshStock, serializeWorld, stepWorld, validateWorld } from '../src/sim/index.ts';
import type { Command, ResourceKind, World } from '../src/sim/index.ts';
import { registeredCampaign, registeredMapId } from '../src/sim/world-map-context.ts';
import legacyFixture from './fixtures/schema-1-active-construction.json';
import materialFixture from './fixtures/schema-2-needs-haul.json';

const berryHarvestProbe=vi.hoisted(()=>({active:false,records:[] as {world:unknown;id:number;quantity:number|null}[]}));
vi.mock('../src/sim/gathering.ts',async importOriginal=>{
  const actual=await importOriginal<typeof import('../src/sim/gathering.ts')>();
  return {...actual,gatherResource:(...args:Parameters<typeof actual.gatherResource>)=>{
    const id=args[1].id,kind=args[1].kind,quantity=actual.gatherResource(...args);
    if(berryHarvestProbe.active&&kind==='berries')berryHarvestProbe.records.push({world:args[0],id,quantity});
    return quantity;
  }};
});

function fixture(pawnCount = 3): World {
  const world = createWorld(42, 16, 16);
  world.foodRules = 'legacy'; world.restRules = 'legacy';
  // Historical needs contracts remain covered alongside the new adult schedule scenarios.
  world.pawns.forEach(p => p.schedule.fill('anything'));
  world.tiles = world.tiles.map(() => ({ terrain: 'grass' }));
  world.resources = []; world.piles = []; world.stockpiles = [];
  world.pawns = world.pawns.slice(0, pawnCount);
  world.pawns.forEach((pawn, index) => { pawn.x = 2 + index; pawn.z = 2; pawn.hunger = 100; pawn.rest = 100; });
  addGroundMaterial(world, 'wood', 12, { x: 1, z: 5 });
  addGroundMaterial(world, 'food', 18, { x: 1, z: 6 }); refreshStock(world);
  return world;
}
function resource(world: World, x: number, z: number, kind: ResourceKind, amount = 12): void {
  world.resources.push({ id: world.nextId++, x, z, kind, amount });
}
function command(world: World, order: Command): void {
  expect(applyCommand(world, order), JSON.stringify(order)).toEqual(order.type==='stockpile'&&!order.enabled?{ok:true,affected:1,skipped:0}:{ok:true});
}
function order(world: World, kind: 'chop' | 'harvest' | 'wall' | 'bed', x: number, z: number, orientation: 0 | 1 | 2 | 3 = 0): void {
  command(world, { type: 'designate', kind, x, z, orientation });
}
function zone(world: World, x: number, z: number, capacity = 75, wood = true, food = false): void {
  command(world, { type: 'stockpile', x, z, enabled: true, filters: { wood, food }, capacity, priority: 4 });
}
// Independent material oracle: fixture building costs are intentionally not imported from the engine.
function woodMass(world: World): number {
  return world.piles.reduce((sum, pile) => sum + (pile.kind === 'wood' ? pile.quantity : 0), 0)
    + world.resources.reduce((sum, item) => sum + (item.kind === 'tree' ? item.amount : 0), 0)
    + world.structures.reduce((sum, item) => sum + (item.kind === 'bed' ? (item.material===undefined?8:45) : 5), 0);
}
function foodMass(world: World): number {
  return world.piles.reduce((sum, pile) => sum + (pile.kind === 'food' ? pile.quantity : 0), 0)
    + world.resources.reduce((sum, item) => sum + (item.kind === 'berries' && item.growth === undefined ? item.amount : 0), 0);
}
function groundAt(world: World, x: number, z: number): number {
  return world.piles.reduce((sum, pile) => sum + (pile.owner.type === 'ground' && pile.owner.x === x && pile.owner.z === z ? pile.quantity : 0), 0);
}
function audit(world: World, expectedWood: number): void {
  const context = `seed=${world.seed} tick=${world.tick}`;
  expect(woodMass(world), context).toBe(expectedWood); expect(validateWorld(world), context).toEqual([]);
  const free = { wood: 0, food: 0 };
  for (const pile of world.piles) if ((pile.kind === 'wood' || pile.kind === 'food') && pile.owner.type !== 'job') free[pile.kind] += pile.quantity;
  expect(world.stock, context).toEqual(free);
  const overcommitted = world.piles.filter(pile => {
    const reserved = world.pawns.reduce((sum, pawn) => {
      const task=pawn.haul,meal=pawn.need;
      const haul=task?.constructionBatch379?task.constructionBatch379.sources.filter(source=>source.pileId===pile.id).reduce((n,source)=>n+source.quantity,0):
        task?.phase==='pickup'&&task.sourcePileId===pile.id?task.haulOpportunity379?.quantity??task.quantity:0;
      return sum+haul+(meal?.kind==='eat'&&meal.phase==='pickup'&&meal.sourcePileId===pile.id?meal.quantity:0);
    },0);
    return reserved > pile.quantity;
  }).map(pile => pile.id);
  expect(overcommitted, `${context} overcommitted piles`).toEqual([]);
}
function until(world: World, predicate: () => boolean, description: string, limit = 2000): void {
  const mass = woodMass(world);
  for (let tick = 0; tick < limit && !predicate(); tick++) { stepWorld(world); audit(world, mass); }
  expect(predicate(), `${description}; tick=${world.tick}; pawns=${JSON.stringify(world.pawns)}; jobs=${JSON.stringify(world.jobs)}`).toBe(true);
}
function checkedTicks(world: World, ticks: number): void {
  const mass = woodMass(world);
  for (let tick = 0; tick < ticks; tick++) { stepWorld(world); audit(world, mass); }
}
// Captured from the schema-1 engine before migration; the border bed exercises legacy footprints.
function legacySave(): string { return JSON.stringify(legacyFixture); }

describe('deterministic colony simulation', () => {
  test('replay and saves at pickup, carrying, delivery and construction resume exactly', () => {
    expect(hashWorld(createWorld(9))).toBe(hashWorld(createWorld(9))); expect(hashWorld(createWorld(9))).not.toBe(hashWorld(createWorld(10)));
    function scenario(): World {
      const world = fixture(1); addGroundMaterial(world,'wood',37,{x:1,z:5}); resource(world, 13, 13, 'tree'); resource(world, 10, 10, 'berries');
      world.pawns[0]!.priorities.haul = 1;
      order(world, 'chop', 13, 13); order(world, 'harvest', 10, 10); order(world, 'bed', 7, 8, 1); return world;
    }
    const original = scenario(); const replay = scenario(); const captures = new Map<string, string>(); const mass = woodMass(original);
    for (let tick = 0; tick < 1400; tick++) {
      stepWorld(original); audit(original, mass);
      const pawn = original.pawns[0]!;
      const stage = pawn.haul?.phase ?? (original.jobs.some(job => job.progress > 0 && job.kind === 'bed') ? 'construction' : null);
      if (stage && !captures.has(stage)) captures.set(stage, serializeWorld(original));
      if (!captures.has('delivered') && original.piles.some(pile => pile.owner.type === 'job')) captures.set('delivered', serializeWorld(original));
    }
    expect([...captures.keys()].sort()).toEqual(['construction', 'deliver', 'delivered', 'pickup']);
    for (const saved of captures.values()) {
      const resumed = deserializeWorld(saved); stepWorld(resumed, original.tick - resumed.tick); expect(hashWorld(resumed)).toBe(hashWorld(original));
    }
    for (const chunk of [111, 300, 7, 482, 500]) stepWorld(replay, chunk);
    expect(hashWorld(original)).toBe(hashWorld(replay)); expect(original.jobs).toHaveLength(0);
    expect(original.resources).toMatchObject([{kind: 'berries',growth:.3}]); expect(original.structures).toHaveLength(1);
    const before = hashWorld(original); stepWorld(original, 0); expect(hashWorld(original)).toBe(before);
    for (const ticks of [-1, 0.1, Infinity, 100001]) expect(() => stepWorld(original, ticks)).toThrow();
  });

  test('shared piles, partial capacities and interruptions preserve matter at every transfer boundary', () => {
    // Chapters 9/10/32, SYS-041..061: G0 portion of scene A, before recipes and electricity.
    const shared = fixture(); shared.piles = []; refreshStock(shared);
    addGroundMaterial(shared, 'wood', 20, { x: 1, z: 6 }); refreshStock(shared);
    addGroundMaterial(shared, 'wood', 3, { x: 12, z: 8 });
    shared.pawns.forEach(pawn => { pawn.priorities = {handle:0,clean:0,firefight:0,warden:0,basic:3,hunt:0,research:0, patient:0,bedrest:0,doctor:0,art:0,craft:2,mine:2, gather: 0, build: 0, haul: 1, grow: 0 , cook: 0 }; });
    zone(shared, 12, 8, 8); zone(shared, 12, 10, 7); stepWorld(shared); audit(shared, 23);
    expect(shared.pawns.filter(pawn => pawn.haul !== null)).toHaveLength(2);
    expect(shared.pawns.reduce((sum, pawn) => sum + (pawn.haul?.quantity ?? 0), 0)).toBe(12);
    expect(new Set(shared.pawns.filter(pawn => pawn.haul).map(pawn => pawn.haul!.sourcePileId)).size).toBe(1);
    expect(shared.piles.some(pile => pile.owner.type === 'ground' && pile.quantity === 20)).toBe(true);
    until(shared, () => shared.pawns.every(pawn => pawn.haul === null) && groundAt(shared, 12, 8) === 8 && groundAt(shared, 12, 10) === 7, 'two fractional deliveries');
    expect(groundAt(shared, 1, 6)).toBe(8); checkedTicks(shared, 60);
    expect(groundAt(shared, 12, 8)).toBe(8); expect(groundAt(shared, 12, 10)).toBe(7);
    expect(shared.piles.filter(pile => pile.owner.type === 'ground' && pile.owner.x === 12 && pile.owner.z === 8)).toHaveLength(1);
    for (const boundary of ['pickup', 'deliver'] as const) for (const interruption of ['disable', 'filter', 'remove'] as const) {
      const world = fixture(1); world.piles = []; refreshStock(world);
      addGroundMaterial(world, 'wood', 12, { x: 1, z: 6 }); refreshStock(world);
      world.pawns[0]!.priorities = {handle:0,clean:0,firefight:0,warden:0,basic:3,hunt:0,research:0, patient:0,bedrest:0,doctor:0,art:0,craft:2,mine:2, gather: 0, build: 0, haul: 1, grow: 0 , cook: 0 }; zone(world, 13, 12, 8);
      until(world, () => world.pawns[0]!.haul?.phase === boundary, `${interruption} during ${boundary}`);
      expect(world.piles.some(pile => pile.owner.type === 'pawn')).toBe(boundary === 'deliver');
      const snapshot = serializeWorld(world);
      const change: Command = interruption === 'disable' ? { type: 'priority', pawnId: world.pawns[0]!.id, work: 'haul', value: 0 }
        : { type: 'stockpile', x: 13, z: 12, enabled: interruption !== 'remove', filters: { wood: false, food: true }, capacity: 8, priority: 4 };
      command(world, change); audit(world, 12); const resumed = deserializeWorld(snapshot); command(resumed, change);
      checkedTicks(world, 120); stepWorld(resumed, 120); expect(hashWorld(resumed)).toBe(hashWorld(world));
      expect(world.pawns[0]!.haul).toBeNull(); expect(groundAt(world, 13, 12)).toBe(0);
      expect(world.piles.every(pile => pile.owner.type === 'ground')).toBe(true);
      if (boundary === 'pickup') expect(groundAt(world, 1, 6)).toBe(12);
      command(world, { type: 'priority', pawnId: world.pawns[0]!.id, work: 'haul', value: 1 }); zone(world, 13, 12, 8);
      until(world, () => groundAt(world, 13, 12) === 8, 'interrupted cargo remains usable');
    }
    for (const boundary of ['pickup', 'deliver'] as const) {
      const world = fixture(1); order(world, 'bed', 10, 10);
      until(world, () => world.pawns[0]!.haul?.phase === boundary, `cancel construction during ${boundary}`);
      const snapshot = serializeWorld(world); command(world, { type: 'cancel', x: 10, z: 11 });
      const resumed = deserializeWorld(snapshot); command(resumed, { type: 'cancel', x: 10, z: 11 });
      checkedTicks(world, 120); stepWorld(resumed, 120); expect(hashWorld(resumed)).toBe(hashWorld(world));
      expect(world.jobs).toHaveLength(0); expect(world.pawns[0]!.haul).toBeNull();
      expect(world.piles.every(pile => pile.owner.type === 'ground')).toBe(true); expect(world.stock.wood).toBe(12);
      if (boundary === 'pickup') expect(groundAt(world, 1, 5)).toBe(12);
    }
    const construction = fixture(1); order(construction, 'bed', 10, 10);
    until(construction, () => construction.piles.some(pile => pile.owner.type === 'job'), 'actual delivery');
    expect(construction.piles.filter(pile => pile.owner.type === 'job').reduce((sum, pile) => sum + pile.quantity, 0)).toBe(12);
    expect(construction.stock.wood).toBe(0); command(construction, { type: 'cancel', x: 10, z: 11 });
    audit(construction, 12); expect(construction.jobs).toHaveLength(0); expect(construction.stock.wood).toBe(12);
    expect(construction.piles.every(pile => pile.owner.type === 'ground')).toBe(true);
    // Cancellation releases local material; a replacement cannot silently consume a pile under its footprint.
    order(construction, 'wall', 11, 10); until(construction, () => construction.structures.length === 1, 'released material can supply another plan');
    const partial = fixture(1); partial.piles = []; refreshStock(partial);
    addGroundMaterial(partial, 'wood', 3, { x: 1, z: 5 }); order(partial, 'bed', 10, 10);
    until(partial, () => partial.jobs[0]!.escrow.wood === 3, 'partial delivery remains at the frame');
    checkedTicks(partial, 80); expect(partial.jobs[0]!.progress).toBe(0); expect(partial.stock.wood).toBe(0);
    const partialResumed = deserializeWorld(serializeWorld(partial)); const resumeTick = partial.tick;
    for (const copy of [partial, partialResumed]) addGroundMaterial(copy, 'wood', 42, { x: 13, z: 3 });
    until(partial, () => partial.structures.length === 1, 'later source completes the same partially supplied frame');
    stepWorld(partialResumed, partial.tick - resumeTick); expect(hashWorld(partialResumed)).toBe(hashWorld(partial));
    expect(partial.stock.wood).toBe(0); audit(partial, 45);
    const surplus = fixture(2); surplus.piles = []; refreshStock(surplus);
    addGroundMaterial(surplus, 'wood', 20, { x: 1, z: 5 }); zone(surplus, 1, 5, 20); zone(surplus, 12, 8, 12);
    checkedTicks(surplus, 80); expect(groundAt(surplus, 1, 5)).toBe(20); expect(groundAt(surplus, 12, 8)).toBe(0);
    command(surplus, { type: 'stockpile', x: 12, z: 8, enabled: true, priority: 5 });
    until(surplus, () => groundAt(surplus, 1, 5) === 8 && groundAt(surplus, 12, 8) === 12 && surplus.pawns.every(pawn => !pawn.haul), 'better storage accepts only what fits');
    checkedTicks(surplus, 80); expect(groundAt(surplus, 1, 5)).toBe(8); expect(groundAt(surplus, 12, 8)).toBe(12);
  });

  test('eligibility, rotated footprints and congestion preserve reachable work and atomic commands', () => {
    const prioritized = fixture(1); prioritized.pawns[0]!.priorities = {handle:0,clean:0,firefight:0,warden:0,basic:3,hunt:0,research:0, patient:0,bedrest:0,doctor:0,art:0,craft:2,mine:2, gather: 1, build: 4, haul: 4, grow: 0 , cook: 0 };
    resource(prioritized, 10, 10, 'berries'); order(prioritized, 'harvest', 10, 10); order(prioritized, 'wall', 2, 3);
    stepWorld(prioritized); expect(prioritized.jobs.find(job => job.id === prioritized.pawns[0]!.jobId)!.kind).toBe('harvest');
    const world = fixture(1); addGroundMaterial(world,'wood',37,{x:1,z:5}); resource(world, 5, 5, 'berries'); resource(world, 10, 4, 'tree');
    for (const [x, z] of [[4, 5], [6, 5], [5, 4], [5, 6]]) world.tiles[z! * world.width + x!] = { terrain: 'water' };
    order(world, 'harvest', 5, 5); order(world, 'chop', 10, 4); order(world, 'bed', 12, 12, 1);
    const occupiedByPlant=deserializeWorld(serializeWorld(world));
    order(occupiedByPlant,'wall',10,4);
    expect(occupiedByPlant.jobs.filter(j=>j.x===10&&j.z===4).map(j=>j.kind)).toEqual(['chop','wall']);
    expect(occupiedByPlant.resources.some(r=>r.x===10&&r.z===4&&r.kind==='tree')).toBe(true);
    expect(validateWorld(occupiedByPlant)).toEqual([]);
    const before = hashWorld(world);
    const invalid = [
      { type: 'designate', kind: 'wall', x: 4, z: 5 },
      { type: 'designate', kind: 'chop', x: 10, z: 4 },
      { type: 'designate', kind: 'wall', x: 13, z: 12 }, { type: 'designate', kind: 'bed', x: 15, z: 15, orientation: 1 },
      { type: 'designate', kind: 'bed', x: 14, z: 14, orientation: 4 }, { type: 'designate', kind: 'harvest', x: 1, z: 1 },
      { type: 'designate', kind: 'wall', x: -1, z: 0 }, { type: 'designate', kind: 'wall', x: 1.5, z: 0 }, { type: 'cancel', x: 1, z: 1 },
      { type: 'priority', pawnId: -1, work: 'gather', value: 2 }, { type: 'priority', pawnId: world.pawns[0]!.id, work: 'build', value: 5 },
      { type: 'stockpile', x: 1, z: 7, enabled: true, capacity: 0 }, { type: 'stockpile', x: 1, z: 7, enabled: true, filters: null },
      { type: 'explode' }, null,
    ];
    for (const rejected of invalid) { expect(applyCommand(world, rejected as Command).ok, JSON.stringify(rejected)).toBe(false); expect(hashWorld(world)).toBe(before); }
    checkedTicks(world, 800); expect(world.resources.map(item => item.kind)).toEqual(['berries']);
    expect(world.jobs).toHaveLength(1); expect(world.jobs[0]!.status).toBe('pending'); expect(world.jobs[0]!.reservedBy).toBeNull();
    expect(world.pawns[0]!.jobId).toBeNull(); expect(world.structures).toHaveLength(1);
    const corridor = fixture(2); corridor.piles = []; refreshStock(corridor); corridor.tiles = corridor.tiles.map(() => ({ terrain: 'rock' }));
    for (let x = 1; x <= 12; x++) corridor.tiles[4 * corridor.width + x] = { terrain: 'grass' };
    corridor.pawns[0]!.x = 1; corridor.pawns[0]!.z = 4; corridor.pawns[1]!.x = 3; corridor.pawns[1]!.z = 4;
    corridor.pawns[1]!.priorities = {handle:0,clean:0,firefight:0,warden:0,basic:3,hunt:0,research:0, patient:0,bedrest:0,doctor:0,art:0,craft:2,mine:2, gather: 0, build: 0, haul: 0, grow: 0 , cook: 0 };
    command(corridor,{type:'draft',pawnIds:[corridor.pawns[1]!.id],enabled:true});
    resource(corridor, 10, 4, 'tree'); order(corridor, 'chop', 10, 4); checkedTicks(corridor, 500);
    expect(corridor.jobs).toHaveLength(0); expect(corridor.resources).toHaveLength(0); expect(corridor.pawns[1]!.x).toBe(3);
    // Transit through a stationed colonist must leave that colonist on post.
    const deliveryCorridor = fixture(2); deliveryCorridor.piles = []; refreshStock(deliveryCorridor);
    deliveryCorridor.tiles = deliveryCorridor.tiles.map(() => ({ terrain: 'rock' }));
    for (let x = 1; x <= 12; x++) deliveryCorridor.tiles[4 * deliveryCorridor.width + x] = { terrain: 'grass' };
    deliveryCorridor.tiles[5 * deliveryCorridor.width + 4] = { terrain: 'grass' };
    deliveryCorridor.pawns[0]!.x = 1; deliveryCorridor.pawns[0]!.z = 4;
    deliveryCorridor.pawns[1]!.x = 4; deliveryCorridor.pawns[1]!.z = 4;
    deliveryCorridor.pawns[1]!.priorities = {handle:0,clean:0,firefight:0,warden:0,basic:3,hunt:0,research:0, patient:0,bedrest:0,doctor:0,art:0,craft:2,mine:2, gather: 0, build: 0, haul: 0, grow: 0 , cook: 0 };
    command(deliveryCorridor,{type:'draft',pawnIds:[deliveryCorridor.pawns[1]!.id],enabled:true});
    addGroundMaterial(deliveryCorridor, 'wood', 10, { x: 1, z: 4 }); zone(deliveryCorridor, 12, 4);
    until(deliveryCorridor, () => groundAt(deliveryCorridor, 12, 4) === 10, 'delivery passes a stationary colonist', 500);
    expect(deliveryCorridor.pawns[1]).toMatchObject({x:4,z:4});
    // The only eligible source is last in storage order. The Core giver finds it
    // on its first pass and selects the nearest accepting cell.
    const windowed = createWorld(42,32,32); windowed.pawns=windowed.pawns.slice(0,2);
    windowed.pawns.forEach(p=>{p.hunger=100;p.rest=100;});windowed.foodRules='legacy';
    windowed.tiles=windowed.tiles.map(()=>({terrain:'grass'}));windowed.resources=[];windowed.piles=[];windowed.stockpiles=[];
    for (let i = 0; i < 200; i++) windowed.piles.push({ id: windowed.nextId++, kind: i === 199 ? 'wood' : 'food', item: i === 199 ? 'wood' : 'legacy-portion', quantity: 1, owner: { type: 'ground', x:i%32, z:Math.floor(i/32) } });
    for (let index = 0; windowed.stockpiles.length < 200; index++) {
      const x = index % 32, z = 8+Math.floor(index / 32);
      windowed.stockpiles.push({ id: windowed.nextId++, x, z, filters: { wood: true, food: false }, capacity: 75, priority: 4 });
    }
    const storedWood=windowed.piles.find(pile=>pile.item==='wood')!;
    const nearestStorage=windowed.stockpiles.find(cell=>cell.x===7&&cell.z===8)!;
    refreshStock(windowed); stepWorld(windowed); expect(windowed.logisticsCursor).toBe(0);
    expect(windowed.pawns.flatMap(pawn=>pawn.haul?[pawn.haul]:[])).toMatchObject([
      {phase:'pickup',sourcePileId:storedWood.id,quantity:1,destination:{type:'stockpile',stockpileId:nearestStorage.id}},
    ]);
    const cursorResume = deserializeWorld(serializeWorld(windowed));
    stepWorld(windowed, 100); stepWorld(cursorResume, 100);
    expect(hashWorld(windowed)).toBe(hashWorld(cursorResume)); audit(windowed, 1);
    expect(groundAt(windowed,7,8)).toBe(1);
    const crowded = createWorld(7, 24, 24); crowded.tiles = crowded.tiles.map(() => ({ terrain: 'grass' })); crowded.resources = [];
    const template = crowded.pawns[0]!;
    crowded.pawns = Array.from({ length: 40 }, (_, index) => ({ ...structuredClone(template), id: crowded.nextId++, x: 1 + (index % 10) * 2,
      z: 1 + Math.floor(index / 10) * 2, path: [], priorities: {handle:0,clean:0,firefight:0,warden:0,basic:3,hunt:0,research:0, patient:0,bedrest:0,doctor:0,art:0,craft:2,mine:2, gather: 2, build: 0, haul: 0, grow: 0 , cook: 0 } }));
    for (let index = 0; index < 40; index++) {
      const x = 1 + (index % 10) * 2; const z = 13 + Math.floor(index / 10) * 2;
      resource(crowded, x, z, 'tree'); order(crowded, 'chop', x, z);
    }
    stepWorld(crowded); expect(crowded.jobs.filter(job => job.status === 'active').length).toBeLessThanOrEqual(8);
    checkedTicks(crowded, 1000); expect(crowded.jobs).toHaveLength(0); expect(crowded.resources).toHaveLength(0);
  },90_000);

  test('sleep preserves delivered material; only an occupied bed improves recovery, with exclusive ownership and exact resumption', () => {
    const world = fixture(1); order(world, 'wall', 8, 8); until(world, () => world.jobs[0]!.progress >= 5, 'construction started');
    const builder=world.pawns[0]!,site=world.jobs[0]!,progress=site.progress,before=world.stock.wood;
    builder.rest=20;stepWorld(world);
    expect(site.reservedBy).toBe(builder.id);expect(builder.state).toBe('working');expect(site.progress).toBeGreaterThan(progress);expect(world.stock.wood).toBe(before);
    expect(world.piles.filter(pile => pile.owner.type === 'job').reduce((sum, pile) => sum + pile.quantity, 0)).toBe(5);
    until(world,()=>builder.state==='sleeping','sleep after the current construction has ended');
    expect(world.jobs).not.toContain(site);expect(world.structures).toHaveLength(1);
    checkedTicks(world, 3200); expect(world.structures).toHaveLength(1); expect(world.stock.wood).toBe(7);
    const ground = fixture(1); ground.pawns[0]!.rest = 19; const bed = deserializeWorld(serializeWorld(ground));
    bed.structures.push({ id: bed.nextId++, kind: 'bed', x: 2, z: 3, orientation: 0, footprint: 'standard', quality: 'normal' });
    stepWorld(ground); stepWorld(bed);
    const travellingPawn=bed.pawns[0]!;
    expect(travellingPawn.rest).toBe(coreNeedPulseAt(travellingPawn.id,bed.tick)?depletedHumanRest(19,true,humanRestFall395(travellingPawn),15):19);
    expect(bed.pawns[0]).toMatchObject({ x: 2, z: 3, state: 'moving', need: { kind: 'sleep', phase: 'travel' } });
    const traveling = deserializeWorld(serializeWorld(bed)); checkedTicks(bed, 100); stepWorld(traveling, 100);
    expect(hashWorld(bed)).toBe(hashWorld(traveling));
    expect(bed.pawns[0]).toMatchObject({ x: 2, z: 3, state: 'sleeping' });
    stepWorld(ground, 100);
    // Measure the recovery coefficient over equal actual sleeping intervals.
    // Travel is timed separately above and in the independent spatial scenario.
    const restingDifference=bed.pawns[0]!.rest-ground.pawns[0]!.rest;
    stepWorld(bed,120);stepWorld(ground,120);
    expect(bed.pawns[0]!.rest-ground.pawns[0]!.rest-restingDifference).toBeCloseTo(120*(100-80)/2625,8);
    const sleeping = deserializeWorld(serializeWorld(bed)); stepWorld(bed, 120); stepWorld(sleeping, 120); expect(hashWorld(bed)).toBe(hashWorld(sleeping));

    const shared = fixture(2); shared.pawns.forEach(pawn => { pawn.rest = 19; });
    const bedId = shared.nextId++; shared.structures.push({ id: bedId, kind: 'bed', x: 11, z: 10, orientation: 1, footprint: 'standard', quality: 'normal' });
    stepWorld(shared);
    const owner = shared.pawns.find(pawn => pawn.bedId === bedId)!;
    expect(shared.pawns.filter(pawn => pawn.need?.kind === 'sleep' && pawn.need.bedId === bedId)).toHaveLength(1);
    expect(owner.rest).toBe(coreNeedPulseAt(owner.id,shared.tick)?depletedHumanRest(19,true,humanRestFall395(owner),15):19);expect(owner.state).toBe('moving');
    until(shared, () => owner.state === 'sleeping', 'reach actual bed'); expect(owner).toMatchObject({ x: 11, z: 10 });
    const other = shared.pawns.find(pawn => pawn !== owner)!;
    command(shared, { type: 'assign-bed', bedId, pawnId: other.id });
    expect(owner.need).toBeNull(); expect(owner.bedId).toBeNull(); expect(other.bedId).toBe(bedId); audit(shared, woodMass(shared));
    until(shared, () => other.state === 'sleeping' && other.need?.kind === 'sleep' && other.need.bedId === bedId, 'new owner reaches vacated bed');
    expect(owner.x === other.x && owner.z === other.z).toBe(false);
    const broken = JSON.parse(serializeWorld(shared)); broken.pawns[0].bedId = bedId; broken.pawns[1].bedId = bedId;
    expect(() => deserializeWorld(JSON.stringify(broken))).toThrow(/ownership/);

    const enclosed = fixture(1); enclosed.pawns[0]!.rest = 19;
    enclosed.structures.push({ id: enclosed.nextId++, kind: 'bed', x: 10, z: 10, orientation: 0, footprint: 'standard', quality: 'normal' });
    for (let z = 0; z < 16; z++) enclosed.tiles[z * 16 + 8] = { terrain: 'rock' };
    stepWorld(enclosed); expect(enclosed.pawns[0]!.need).toMatchObject({ kind: 'sleep', phase: 'sleep', bedId: null });
    expect(enclosed.pawns[0]).toMatchObject({ x: 2, z: 2 }); audit(enclosed, woodMass(enclosed));
  });

  test('hunger lets the current construction finish and then allows recovery through gathering', () => {
    const world = fixture(1); world.piles = world.piles.filter(pile => pile.kind !== 'food'); refreshStock(world);
    order(world, 'wall', 8, 8); until(world, () => world.jobs[0]!.progress >= 5, 'construction before hunger');
    const hungry=world.pawns[0]!,site=world.jobs[0]!,at=world.tick;
    hungry.hunger=10;resource(world,5,2,'berries',6);order(world,'harvest',5,2);stepWorld(world);
    expect(site).toMatchObject({status:'active',reservedBy:hungry.id});expect(hungry.need).toBeNull();expect(world.stock.wood).toBe(7);
    checkedTicks(world,400);expect(world.resources).toMatchObject([{kind:'berries',growth:.3}]);expect(hungry.hunger).toBeCloseTo(hungerBeforeNextMeal(world,hungry,at,10)+35,8);
    expect(world.stock.food).toBeGreaterThan(0); expect(world.structures).toHaveLength(1);

    // Contention, obstruction and interrupted ingestion must conserve the same one portion.
    const meal = fixture(2); meal.piles = []; refreshStock(meal);
    addGroundMaterial(meal, 'food', 1, { x: 12, z: 2 }); meal.pawns.forEach(pawn => { pawn.hunger = 10; });
    for (let z = 0; z < 16; z++) meal.tiles[z * 16 + 8] = { terrain: 'rock' };
    checkedTicks(meal, 50); expect(meal.stock.food).toBe(1); expect(meal.pawns.every(pawn => pawn.hunger < 10 && pawn.need === null)).toBe(true);
    meal.tiles[2 * 16 + 8] = { terrain: 'grass' };
    until(meal, () => meal.pawns.some(pawn => pawn.need?.kind === 'eat'), 'reachable food reservation');
    expect(meal.pawns.filter(pawn => pawn.need?.kind === 'eat')).toHaveLength(1);
    const reservation = deserializeWorld(serializeWorld(meal)); stepWorld(reservation, 180);
    const repeat = deserializeWorld(serializeWorld(meal)); stepWorld(repeat, 180); expect(hashWorld(repeat)).toBe(hashWorld(reservation));
    until(meal, () => meal.pawns.some(pawn => pawn.state === 'eating'), 'physical food pickup');
    const eater = meal.pawns.find(pawn => pawn.state === 'eating')!;
    expect(Math.abs(eater.x - 12) + Math.abs(eater.z - 2)).toBeLessThanOrEqual(1);
    const pickupHunger=eater.hunger,pickupTick=meal.tick;checkedTicks(meal,25);
    expect(eater.hunger).toBe(hungerBeforeNextMeal(meal,eater,pickupTick,pickupHunger));expect(meal.stock.food).toBe(1);
    const saved = serializeWorld(meal); const resumed = deserializeWorld(saved); checkedTicks(meal, 25); stepWorld(resumed, 25);
    expect(hashWorld(meal)).toBe(hashWorld(resumed)); expect(meal.stock.food).toBe(0);
    expect(eater.hunger).toBeCloseTo(hungerBeforeNextMeal(meal,eater,pickupTick,pickupHunger)+35,8);
    const interrupted = deserializeWorld(saved); const tired = interrupted.pawns.find(pawn => pawn.state === 'eating')!;
    tired.rest = 0; stepWorld(interrupted); expect(tired.state).toBe('sleeping');
    expect(interrupted.piles[0]!.owner).toEqual({ type: 'ground', x: tired.x, z: tired.z }); expect(interrupted.stock.food).toBe(1);
    expect(tired.hunger).toBeLessThan(pickupHunger); expect(validateWorld(interrupted)).toEqual([]);
    const bad = JSON.parse(saved); bad.pawns.find((pawn: any) => pawn.state === 'eating').need.carryPileId = 999999;
    expect(() => deserializeWorld(JSON.stringify(bad))).toThrow(/ingestion/);
    const logistics = fixture(2); logistics.piles = []; refreshStock(logistics);
    logistics.pawns[1]!.priorities.haul = 0;
    addGroundMaterial(logistics, 'food', 11, { x: 8, z: 8 }); zone(logistics, 13, 12, 10, false, true);
    const waitingEater=logistics.pawns[1]!;
    command(logistics,{type:'draft',pawnIds:[waitingEater.id],enabled:true});
    stepWorld(logistics); expect(logistics.pawns[0]!.haul).toMatchObject({ phase: 'pickup', quantity: 10 });
    waitingEater.hunger = 10;
    command(logistics,{type:'draft',pawnIds:[waitingEater.id],enabled:false});
    until(logistics,()=>waitingEater.need?.kind==='eat','the free eater reserves the unclaimed portion',20);
    expect(waitingEater.need).toMatchObject({ kind: 'eat', phase: 'pickup', sourcePileId:logistics.pawns[0]!.haul!.sourcePileId, quantity:1 });
    checkedTicks(logistics, 350); expect(logistics.stock.food).toBe(10); expect(groundAt(logistics, 13, 12)).toBe(10);
    // Exhausted ID allocator: whole-portion pickup and interrupted drop still work.
    const fullId = fixture(1); fullId.piles = []; refreshStock(fullId); addGroundMaterial(fullId, 'food', 1, fullId.pawns[0]!);
    fullId.nextId = Number.MAX_SAFE_INTEGER; fullId.pawns[0]!.hunger = 10; stepWorld(fullId);
    expect(fullId.pawns[0]!.need).toMatchObject({ kind: 'eat', phase: 'choose-spot' }); stepWorld(fullId); expect(fullId.pawns[0]!.state).toBe('eating'); fullId.pawns[0]!.rest = 0; stepWorld(fullId);
    expect(fullId.stock.food).toBe(1); expect(validateWorld(fullId)).toEqual([]);
  });

  test('plans allow transit until completion and rotated furniture keeps its full placement footprint', () => {
    const world = fixture(1); resource(world, 12, 2, 'tree'); order(world, 'chop', 12, 2); stepWorld(world);
    const next = world.pawns[0]!.path[0]!; order(world, 'wall', next.x, next.z);
    let crossedPlan = false; const initialWood = woodMass(world);
    for (let index = 0; index < 600; index++) {
      stepWorld(world); if(world.jobs.some(j=>j.x===next.x&&j.z===next.z)&&world.pawns[0]!.x===next.x&&world.pawns[0]!.z===next.z)crossedPlan=true; audit(world, initialWood);
      if(world.structures.some(s=>s.x===next.x&&s.z===next.z))expect(world.pawns.some(pawn => pawn.x === next.x && pawn.z === next.z)).toBe(false);
    }
    expect(crossedPlan).toBe(true); expect(world.resources).toHaveLength(0); expect(world.structures).toHaveLength(1); expect(world.jobs).toHaveLength(0);
    const bed = fixture(1); addGroundMaterial(bed,'wood',37,{x:1,z:5}); bed.pawns[0]!.x = 8; bed.pawns[0]!.z = 3;
    resource(bed, 8, 13, 'tree'); order(bed, 'chop', 8, 13); stepWorld(bed); order(bed, 'bed', 7, 8, 1);
    expect(applyCommand(bed, { type: 'designate', kind: 'wall', x: 8, z: 8 }).ok).toBe(false);
    const mass = woodMass(bed);
    // Beds remain traversable furniture in G0; placement must nevertheless occupy both cells.
    for (let tick = 0; tick < 800; tick++) { stepWorld(bed); audit(bed, mass); }
    expect(bed.jobs).toHaveLength(0); expect(bed.structures).toHaveLength(1); expect(bed.resources).toHaveLength(0);
  });

  test('schema-1 migration preserves stock, escrow, beds and identity; corrupt schema-2 saves are rejected', () => {
    const migrated = deserializeWorld(legacySave());
    expect(migrated.schemaVersion).toBe(SCHEMA_VERSION); expect(migrated.pawns[0]!.id).toBe(4); expect(migrated.structures[0]!.id).toBe(10);
    expect(migrated.structures[0]).toMatchObject({ x: 7, z: 7, footprint: 'legacy-single' });
    expect(migrated.pawns[0]!.priorities).toMatchObject({ gather: 2, build: 2 }); audit(migrated, 20); expect(foodMass(migrated)).toBe(18);
    expect(hashWorld(deserializeWorld(legacySave()))).toBe(hashWorld(migrated));
    const migrationResumed = deserializeWorld(serializeWorld(migrated)); checkedTicks(migrated, 500); stepWorld(migrationResumed, 500);
    expect(hashWorld(migrated)).toBe(hashWorld(migrationResumed)); expect(migrated.structures).toHaveLength(2);
    // V1 refunded escrow on interruption while retaining work already done. Migration must retain that valid state.
    const interruptedLegacy = JSON.parse(legacySave());
    interruptedLegacy.jobs[0].status = 'pending'; interruptedLegacy.jobs[0].reservedBy = null;
    interruptedLegacy.jobs[0].progress = 40; interruptedLegacy.jobs[0].escrow.wood = 0; interruptedLegacy.stock.wood = 12;
    interruptedLegacy.pawns[0].jobId = null; interruptedLegacy.pawns[0].state = 'idle'; interruptedLegacy.pawns[0].path = [];
    const interrupted = deserializeWorld(JSON.stringify(interruptedLegacy)); audit(interrupted, 20);
    expect(interrupted.jobs[0]).toMatchObject({ progress: 40, escrow: { wood: 0, food: 0 } });
    stepWorld(interrupted); expect(interrupted.jobs[0]!.progress).toBe(40);
    checkedTicks(interrupted, 500); expect(interrupted.structures).toHaveLength(2);
    const invalidLegacy = JSON.parse(legacySave()); invalidLegacy.jobs[0].escrow.wood = 100; expect(() => deserializeWorld(JSON.stringify(invalidLegacy))).toThrow();
    const world = fixture(1); resource(world, 6, 6, 'tree'); order(world, 'bed', 10, 10);
    until(world, () => world.pawns[0]!.haul?.phase === 'pickup', 'save during reservation'); const serialized = serializeWorld(world);
    const corruptions: ((data: any) => void)[] = [
      data => { data.schemaVersion = 99; }, data => { data.rng = 0; }, data => { data.tick = -1; }, data => { data.width = 251; },
      data => { data.logisticsCursor = -1; },
      data => { data.stock.wood = -1; }, data => { data.pawns[0] = null; }, data => { data.pawns[0].hunger = null; },
      data => { data.pawns[0].priorities = null; }, data => { data.pawns[0].path = [{ x: 15, z: 15 }]; },
      data => { data.pawns[0].jobId = 99999; }, data => { data.pawns[0].state = 'sleeping'; }, data => { data.pawns[0].planCooldown = 21; },
      data => { data.resources[0].id = data.pawns[0].id; }, data => { data.resources[0].amount = 0; },
      data => { data.resources.push({ ...data.resources[0], id: data.nextId++ }); }, data => { data.jobs[0].escrow.wood = 100; },
      data => { data.jobs[0].progress = 120; }, data => { data.jobs[0].orientation = 4; }, data => { data.jobs[0].kind = 'teleport'; },
      data => { data.piles[0].quantity = 0; }, data => { data.piles[0].owner = { type: 'pawn', pawnId: 99999 }; },
      data => { data.piles[0].owner = { type: 'job', jobId: 99999 }; }, data => { data.pawns[0].haul.quantity = 76; },
      data => { data.pawns[0].haul.sourcePileId = 99999; }, data => { data.pawns[0].haul.destination = { type: 'stockpile', stockpileId: 99999 }; },
      data => { data.nextId = 1; }, data => { data.tiles = []; }, data => { data.events = {}; },
      data => { const pawn = data.pawns[0]; data.tiles[pawn.z * data.width + pawn.x].terrain = 'water'; },
    ];
    for (const corrupt of corruptions) {
      const data = JSON.parse(serialized); corrupt(data); expect(() => deserializeWorld(JSON.stringify(data)), corrupt.toString()).toThrow();
      expect(() => validateWorld(data), corrupt.toString()).not.toThrow();
    }
    for (const text of ['', '{', 'null', '[]', '{}']) expect(() => deserializeWorld(text)).toThrow();
    expect(serializeWorld(world)).toBe(serialized);
    // Captured by running HEAD 489b98a's engine, including an active delivery and ground sleeper.
    const material = deserializeWorld(JSON.stringify(materialFixture));
    expect(material.schemaVersion).toBe(SCHEMA_VERSION);
    // V6 explicitly cancels obsolete hauling reservations and retains all units/IDs.
    expect(material.piles.map(({id,kind,quantity})=>({id,kind,quantity}))).toEqual(materialFixture.piles.map(({id,kind,quantity})=>({id,kind,quantity})));
    expect(material.jobs.map(({construction,...job})=>job)).toEqual(materialFixture.jobs);expect(material.jobs[0]!.construction).toBe('blueprint');
    expect(material.pawns.every(pawn=>pawn.haul===null)).toBe(true);
    expect(material.pawns.map(pawn => [pawn.id, pawn.x, pawn.z, pawn.hunger, pawn.rest])).toEqual(materialFixture.pawns.map(pawn => [pawn.id, pawn.x, pawn.z, pawn.hunger, pawn.rest]));
    expect(material.pawns[2]!.state).toBe('idle'); expect(material.pawns.every(pawn => pawn.need === null)).toBe(true);
    const materialCopy = deserializeWorld(serializeWorld(material)); checkedTicks(material, 350); stepWorld(materialCopy, 350); expect(hashWorld(material)).toBe(hashWorld(materialCopy));
    const corruptOld = structuredClone(materialFixture); corruptOld.piles[0]!.quantity = 0; expect(() => deserializeWorld(JSON.stringify(corruptOld))).toThrow();
  });

  test.each([1, 7, 42, 271, 65535])('two-day colony %i conserves matter each tick through command churn and real outcomes', (seed) => {
    const world = createWorld(seed, 24, 24); world.foodRules = 'legacy'; for (const pile of world.piles) if (pile.kind === 'food') pile.item = 'legacy-portion'; const initialResources = world.resources.length;
    const initialWood = woodMass(world); const initialFood = foodMass(world); const harvestLedger=new HarvestPotentialLedger(world.resources);let meals = 0,harvestsSeen = 0;
    for (const item of world.resources) if (item.kind !== 'rock') command(world, { type: 'designate', kind: item.kind === 'tree' ? 'chop' : 'harvest', x: item.x, z: item.z });
    for (const [x, z] of [[10, 14], [11, 14], [12, 14], [13, 14]]) order(world, 'bed', x!, z!);
    zone(world, 9, 11); zone(world, 14, 11, 75, false, true);
    for (let tick = 0; tick < 12000; tick++) {
      if (tick > 0 && tick % 550 === 0) {
        // Construction cancellation is exercised above; a new plan cannot occupy its dropped material.
        const gathering = world.jobs.filter(job => job.kind === 'chop' || job.kind === 'harvest');
        const job = gathering[(tick / 550 + seed) % Math.max(1, gathering.length)];
        if (job) { command(world, { type: 'cancel', x: job.x, z: job.z }); applyCommand(world, { type: 'designate', kind: job.kind, x: job.x, z: job.z, orientation: job.orientation }); }
      }
      const hunger = world.pawns.map(pawn => pawn.hunger);
      berryHarvestProbe.records.length=0;berryHarvestProbe.active=true;
      try{stepWorld(world);}finally{berryHarvestProbe.active=false;}
      // Since V407 the engine plays map 0 through its registered view (engine.ts stepLocalWorld),
      // never the campaign root: accept this campaign's map-0 view, and check below that
      // the ledger saw harvests (a missed harvest is Core: HarvestFailed, no product).
      for(const record of berryHarvestProbe.records){const view=record.world as World;if(registeredCampaign(view)===world&&registeredMapId(view)===registeredMapId(world)){harvestsSeen++;harvestLedger.record(record.id,record.quantity);}}
      audit(world, initialWood);
      // Observe completed ingestions independently of physical inventory and reservations.
      meals += world.pawns.filter((pawn, index) => pawn.hunger > hunger[index]!).length;
      expect(foodMass(world) + meals + harvestLedger.lost, `food seed=${seed} tick=${world.tick}`).toBe(initialFood);
      if (tick === 450 || tick === 6550) {
        const resumed = deserializeWorld(serializeWorld(world)); const copy = deserializeWorld(serializeWorld(world));
        stepWorld(resumed, 73); for (let step = 0; step < 73; step++) stepWorld(copy); expect(hashWorld(resumed)).toBe(hashWorld(copy));
      }
    }
    expect(world.resources.length, `seed=${seed}`).toBeLessThan(initialResources - 10); expect(world.structures.length, `seed=${seed}`).toBeGreaterThanOrEqual(4);
    expect(world.pawns.every(pawn => pawn.hunger > 20)).toBe(true); expect(world.pawns.every(pawn => pawn.rest > 20 || pawn.state === 'sleeping')).toBe(true);
    expect(meals).toBeGreaterThan(0); expect(harvestsSeen, `seed=${seed} berry harvests seen by the ledger`).toBeGreaterThan(0); expect(world.events.some(event => event.type === 'need')).toBe(true);
    expect(hashWorld(deserializeWorld(serializeWorld(world)))).toBe(hashWorld(world));
  }, 360_000);
});
