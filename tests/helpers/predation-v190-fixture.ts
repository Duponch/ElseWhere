import { expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stepWorld } from '../../src/sim/engine.ts';
import { deserializeWorld, serializeWorld, validateWorld } from '../../src/sim/serialization.ts';
import type { MaterialPile, World } from '../../src/sim/types.ts';

const originalPredation=()=>readFileSync(new URL('../../public/test-saves/v190/predation.json',import.meta.url),'utf8');
export const historicalPredationWorld=():World=>JSON.parse(originalPredation());

export function predationCamp(domesticPrey = false) {
  const w=deserializeWorld(originalPredation()),[fox,prey]=w.wildlife!.animals;
  expect(fox?.species).toBe('red-fox');expect(prey?.species).toBe('hare');expect(prey?.domestic).toBeDefined();
  // Same authored variant as the original preparer, before any chase begins.
  if(!domesticPrey)delete prey!.domestic;
  return {w,foxId:fox!.id,preyId:prey!.id};
}
export const animal = (w: World, id: number) => w.wildlife!.animals.find(a => a.id === id)!;
export const body = (w: World, id: number): MaterialPile | undefined => w.piles.find(p => p.id === id && !!p.corpse);

export function validPredation(w: World): void {
  expect(validateWorld(w), `tick ${w.tick}: ${JSON.stringify({ animals: w.wildlife?.animals, piles: w.piles })}`).toEqual([]);
}
export function untilPredation(w: World, done: () => boolean, max = 1600): void {
  validPredation(w);
  for (let i = 0; i < max && !done(); i++) { stepWorld(w); validPredation(w); }
  expect(done(), `condition not reached at tick ${w.tick}: ${JSON.stringify({ animals: w.wildlife?.animals, piles: w.piles })}`).toBe(true);
}
/** Run both sides, including independent reconstruction of all transient caches. */
export function replayPredation(w: World, ticks = 1): void {
  validPredation(w);
  const resumed = deserializeWorld(serializeWorld(w));
  for (let i = 0; i < ticks; i++) { stepWorld(w); stepWorld(resumed); }
  expect(resumed).toEqual(w); validPredation(w);
}
