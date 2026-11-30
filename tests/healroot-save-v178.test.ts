import { expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { asNumberOnly } from './scenarios/old-schema';
import { createScenarioWorld } from '../src/sim/new-game';
import { deserializeWorld, serializeWorld, validateWorld } from '../src/sim/serialization';
import { SnapshotDecoder, SnapshotEncoder } from '../src/bridge/snapshots';
import { jobDuration } from '../src/sim/farming';
import { SCHEMA_VERSION, type Job, type World } from '../src/sim/types';

// Original V166 ecosystem, generated with the engine at cf2f44d0.
const historicalText=()=>gunzipSync(readFileSync(new URL('./fixtures/legacy-arid-healroot-166.json.gz',import.meta.url))).toString('utf8');
const historicalAridWorld=():World=>JSON.parse(historicalText());

test('V166 is validated before a neutral V167 migration with no retrospective acquisition', () => {
  // Arid generation contains no new species: this is a valid V166 shape,
  // including the existing climate/flora state, not an old fixture rewritten.
  const legacy = historicalAridWorld();
  const before=historicalText();expect(legacy.schemaVersion).toBe(166);
  const migrated = deserializeWorld(before);
  expect(migrated.schemaVersion).toBe(SCHEMA_VERSION);
  expect(serializeWorld(migrated)).toBe(asNumberOnly(before,166));
  expect(validateWorld(migrated)).toEqual([]);
  expect(JSON.stringify(legacy)).toBe(before);
  const invalid = { ...legacy, rng: 0 };
  expect(() => deserializeWorld(JSON.stringify(invalid))).toThrow(/Invalid version 166 save/);
  const future=historicalAridWorld();
  Object.assign(future.resources.find(resource=>resource.kind==='wild-plant')!,{species:'healroot-wild',amount:1});
  expect(() => deserializeWorld(JSON.stringify(future))).toThrow(/Invalid version 166 save/);
});

test('future wild species in an old resource delta is rejected without adopting candidate changes', () => {
  const oldStream = historicalAridWorld();
  const encoder = new SnapshotEncoder(), decoder = new SnapshotDecoder();
  // Model an existing V166 stream. A later corrupted upsert must not upgrade it.
  // Mirror postMessage cloning: the decoder must never share mutable worker
  // objects with later test edits, including its initial checkpoint.
  const checkpoint = structuredClone(encoder.encode(oldStream, 0, 0));
  const initial=decoder.adopt(checkpoint);
  expect(initial.status,initial.status==='resync'?initial.reason:'Historical checkpoint').toBe('applied');
  if(initial.status!=='applied')throw new Error('Historical checkpoint refused.');
  const retained=structuredClone(initial.world);
  const root = oldStream.resources.find(resource => resource.kind === 'wild-plant')!;
  const original=structuredClone(root);
  Object.assign(root, { species: 'healroot-wild', amount: 1 });
  const delta = structuredClone(encoder.encode(oldStream, 0, 0));
  expect(delta.kind).toBe('delta');
  const rejected = decoder.adopt(delta);
  expect(rejected.status).toBe('resync');
  expect(initial.world).toEqual(retained);
  // Rejection leaves the accepted revision available for a corrected packet.
  const corrected = structuredClone(delta);
  if(corrected.kind !== 'delta')throw new Error('Expected resource delta.');
  const index=corrected.resources!.upserted.findIndex(resource=>resource.id===root.id);
  expect(index).toBeGreaterThanOrEqual(0);
  corrected.resources!.upserted[index]=original;
  const repaired=decoder.adopt(corrected);
  expect(repaired.status).toBe('applied');
  if(repaired.status==='applied'){
    expect(repaired.world.schemaVersion).toBe(166);
    expect(repaired.world.resources.find(resource=>resource.id===root.id)).toEqual(original);
  }
  expect(initial.world).toEqual(retained);
});

test('only harvesting wild healroot receives the Core-scaled forty-tick duration', () => {
  const world = createScenarioWorld(42, 64, 'crashlanded', { biome: 'boreal-forest', hilliness: 'small-hills' });
  const root = world.resources.find(resource => resource.species === 'healroot-wild')!;
  const job: Job = { id: world.nextId++, kind: 'harvest', x: root.x, z: root.z, progress: 0, reservedBy: null, orientation: 0, footprint: 'standard', status: 'pending', escrow: { wood: 0, food: 0 } };
  expect(jobDuration(world, job)).toBe(40);
  expect(jobDuration(world, job, root)).toBe(40);
  expect(jobDuration(world, { ...job, kind: 'cut' }, root)).toBe(60);
  expect(jobDuration(world, job, { ...root, species: 'berry-bush', kind: 'berries', amount: 10 })).toBe(60);
  expect(jobDuration(world, job, { ...root, species: undefined, kind: 'rice', amount: 6 })).toBe(20);
});
