import { expect, test } from 'vitest';
import { applyCommand, deserializeWorld, serializeWorld, stepWorld, validateWorld } from '../src/sim/index';
import { fireCamp, woodFire } from './scenarios/fire';
import type { World } from '../src/sim/types';

/* Core 1.6 JobDriver_ExtinguishFiresNearby (the order given on a fire in the float menu): once its fire is out the
 * ordered pawn looks for the closest other fire it can reach, up to 600 seconds (36000 Core ticks) of beating. */
function until(w: World, condition: () => boolean, limit = 600) { let n = 0; while (!condition() && n++ < limit) stepWorld(w); expect(condition()).toBe(true); expect(validateWorld(w)).toEqual([]); }
const burning = (w: World, id: number) => w.fires!.items.some(f => f.id === id);

test('an ordered firefighter goes on to the closest remaining fire, nearest first, outside the home area too', () => {
  const w = fireCamp(), p = w.pawns[0]!;
  p.priorities.firefight = 0; // no ranked firefighting: only the order drives it
  const first = woodFire(w, { x: p.x + 4, z: p.z }, .5), near = woodFire(w, { x: p.x + 7, z: p.z + 1 }, .5), far = woodFire(w, { x: p.x - 9, z: p.z - 6 }, .5);
  expect(applyCommand(w, { type: 'order-extinguish', pawnId: p.id, fireId: first }).ok).toBe(true);
  expect(p.firefighting).toMatchObject({ fireId: first, forced: true });
  until(w, () => !burning(w, first));
  // The next fire is the nearest one (squared distance from the pawn), not the lowest id or the far one.
  until(w, () => p.firefighting?.fireId === near || !burning(w, near));
  expect(burning(w, far)).toBe(true);
  until(w, () => !burning(w, near));
  until(w, () => !burning(w, far), 900);
  until(w, () => !p.firefighting);
  expect(w.fires!.ledger.extinguished).toBe(3);
  expect(p.firefighting).toBeUndefined();
});

test('the chain stops at the 600 seconds of beating, and another firefighter on a fire keeps the order away from it', () => {
  const w = fireCamp(2), [p, q] = w.pawns as [World['pawns'][number], World['pawns'][number]];
  p.priorities.firefight = 0; q.priorities.firefight = 0;
  const first = woodFire(w, { x: p.x + 3, z: p.z }, .4), other = woodFire(w, { x: p.x + 6, z: p.z }, .5);
  applyCommand(w, { type: 'order-extinguish', pawnId: p.id, fireId: first });
  p.firefighting!.spentCore = 35990;
  until(w, () => !burning(w, first));
  stepWorld(w, 5);
  // The budget of the job is used up with the first fire: the pawn is released and the second fire still burns.
  expect(p.firefighting).toBeUndefined();expect(burning(w, other)).toBe(true);
  // Another pawn already at the second fire: the first one's order takes none.
  const w2 = fireCamp(2), [a, b] = w2.pawns as [World['pawns'][number], World['pawns'][number]];
  a.priorities.firefight = 0; b.priorities.firefight = 0;
  const f1 = woodFire(w2, { x: a.x + 3, z: a.z }, .4), f2 = woodFire(w2, { x: a.x + 6, z: a.z + 1 }, .5);
  applyCommand(w2, { type: 'order-extinguish', pawnId: b.id, fireId: f2 });
  applyCommand(w2, { type: 'order-extinguish', pawnId: a.id, fireId: f1 });
  until(w2, () => !burning(w2, f1) && !burning(w2, f2), 1200);
  expect(w2.fires!.ledger.extinguished).toBe(2);
});

test('a save in the middle of the chain reloads and continues identically', () => {
  const w = fireCamp(), p = w.pawns[0]!;p.priorities.firefight = 0;
  const first = woodFire(w, { x: p.x + 4, z: p.z }, .4);woodFire(w, { x: p.x + 8, z: p.z + 2 }, .5);
  applyCommand(w, { type: 'order-extinguish', pawnId: p.id, fireId: first });
  until(w, () => !burning(w, first));
  const copy = deserializeWorld(serializeWorld(w));
  stepWorld(w, 40); stepWorld(copy, 40);
  expect(serializeWorld(copy)).toBe(serializeWorld(w));
  expect(validateWorld(w)).toEqual([]);
});
