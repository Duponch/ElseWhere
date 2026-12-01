import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { SnapshotDecoder, SnapshotEncoder, type SnapshotMessage } from '../src/bridge/snapshots.ts';
import { applyCommand, stepWorld } from '../src/sim/engine.ts';
import { deserializeWorld, validateWorld } from '../src/sim/serialization.ts';
import type { World } from '../src/sim/types.ts';

const offeredSave = readFileSync(new URL('../public/test-saves/v183/asile-et-poursuite.json', import.meta.url), 'utf8');

function offered(): World {
  const world = deserializeWorld(offeredSave);
  expect(world.quests!.entries[0]?.status).toBe('offered');
  expect(world.raids!.active).toBeUndefined();
  expect(validateWorld(world)).toEqual([]);
  return world;
}

function accept(world: World): void {
  const quest = world.quests!.entries[0]!;
  expect(applyCommand(world, { type: 'answer-quest', questId: quest.id, accept: true })).toMatchObject({ ok: true });
}

function pursue(world: World): void {
  const quest = world.quests!.entries[0]!;
  const deadline = world.tick + quest.raidDelay + 60;
  while (quest.raidAt === undefined && world.tick < deadline) stepWorld(world);
  expect(quest.arrivedAt).toBeDefined();
  expect(quest.raidAt).toBe(world.tick);
  expect(world.raids?.active?.originQuestId).toBe(quest.id);
  expect(validateWorld(world)).toEqual([]);
}

test('V183 same-tick accepted quest reaches bridge as a delta and leaves the prior owned checkpoint unchanged', () => {
  const world = offered(), encoder = new SnapshotEncoder(), decoder = new SnapshotDecoder();
  const first = structuredClone(encoder.encode(world, 0, 1));
  expect(first.kind).toBe('checkpoint');
  const before = decoder.adopt(first);
  if (before.status !== 'applied') throw Error(before.status);
  const retained = JSON.stringify(before.world);
  const tick = world.tick;
  accept(world);
  const packet = structuredClone(encoder.encode(world, 0, 1));
  expect(packet.kind).toBe('delta');
  const after = decoder.adopt(packet);
  if (after.status !== 'applied') throw Error(after.status);
  expect(after.world.tick).toBe(tick);
  expect(after.world.quests?.entries[0]?.status).toBe('accepted');
  expect(after.world.quests?.entries[0]?.acceptedAt).toBe(tick);
  expect(JSON.stringify(before.world)).toBe(retained);
  expect(world.pawns.length).toBe(before.world.pawns.length);
}, 180_000);

test('V183 malformed future phase or quest/raid links refuse a delta without advancing bridge revision', () => {
  const world = offered(), encoder = new SnapshotEncoder(), decoder = new SnapshotDecoder();
  const first = structuredClone(encoder.encode(world, 0, 1));
  expect(decoder.adopt(first).status).toBe('applied');
  accept(world);
  pursue(world);
  const good = structuredClone(encoder.encode(world, 0, 1));
  expect(good.kind).toBe('delta');
  const record = (packet: typeof good): Record<string, unknown> =>
    packet.world.quests!.entries[0] as unknown as Record<string, unknown>;
  const corruptions: ((packet: typeof good) => void)[] = [
    packet => { record(packet).future = true; },
    packet => { record(packet).pawnId = world.nextId + 1; },
    packet => { record(packet).raidAt = world.tick + 1; },
    packet => { record(packet).raidDelay = '200'; },
    packet => { record(packet).status = {valueOf:0,toString:0}; },
    packet => { packet.world.raids!.active!.originQuestId = world.quests!.entries[0]!.id + 1; },
    packet => { (packet.world as unknown as Record<string, unknown>).schemaVersion = 171; },
  ];
  for (const corrupt of corruptions) {
    const bad = structuredClone(good);
    corrupt(bad);
    expect(decoder.adopt(bad as SnapshotMessage).status).toBe('resync');
  }
  const adopted = decoder.adopt(good);
  if (adopted.status !== 'applied') throw Error(adopted.status);
  expect(adopted.world.quests?.entries[0]?.raidGroupId).toBe(adopted.world.raids?.active?.id);
  expect(adopted.world.raids?.active?.originQuestId).toBe(adopted.world.quests?.entries[0]?.id);
}, 180_000);
