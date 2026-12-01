import {expect,test} from 'vitest';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {stepWorld} from '../src/sim/engine.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {startFoodBinge} from '../src/sim/mental-break.ts';
import type {World} from '../src/sim/types.ts';

function declared148(withWander=false):World {
  // Seed 42, 32 × 32, saved at 1d6980f4 before and just after a real sad wander starts.
  const archive=gunzipSync(readFileSync(new URL('./fixtures/legacy-food-binge-148.json.gz',import.meta.url)));
  const [ordinary,wander]=JSON.parse(archive.toString('utf8')) as [World,World];
  const world=withWander?wander:ordinary;
  expect(world.schemaVersion).toBe(148);
  expect(world.pawns[0]!.mental?.crisis?.kind).toBe(withWander?'sad-wander':undefined);
  return world;
}

test('V148 migration is neutral for an ordinary pawn and an existing sad wander',()=>{
  for(const old of [declared148(),declared148(true)]) {
    const original=structuredClone(old);
    const resumed=deserializeWorld(JSON.stringify(old));
    const successor=deserializeWorld(JSON.stringify({...original,schemaVersion:150}));
    expect(resumed).toEqual(successor);
    expect(resumed.rng).toBe(original.rng);
    expect(resumed.pawns[0]!.mental).toEqual(original.pawns[0]!.mental);
    expect(old).toEqual(original);
    expect(validateWorld(resumed)).toEqual([]);
    stepWorld(resumed,60);stepWorld(successor,60);
    expect(resumed).toEqual(successor);
  }
});

test('a declared V148 save rejects a food binge and future mental fields before migration',()=>{
  const futureCrisis=declared148(true);
  futureCrisis.pawns[0]!.mental!.crisis!.kind='food-binge';
  expect(()=>deserializeWorld(JSON.stringify(futureCrisis))).toThrow(/Invalid version 148 save/);

  const futureField=declared148(true);
  Object.assign(futureField.pawns[0]!.mental!.crisis!,{foodPileId:42});
  expect(()=>deserializeWorld(JSON.stringify(futureField))).toThrow(/Invalid version 148 save/);

  const futureRoot=declared148();
  futureRoot.pawns[0]!.mental={below:[0,0,0],cooldown:0,catharsis:[]};
  Object.assign(futureRoot.pawns[0]!.mental!,{foodBinge:{foodPileId:42}});
  expect(()=>deserializeWorld(JSON.stringify(futureRoot))).toThrow(/Invalid version 148 save/);
});

test('V150 validates the complete persisted food-binge crisis and rejects corrupt state',()=>{
  const world=deserializeWorld(JSON.stringify(declared148()));
  expect(startFoodBinge(world,world.pawns[0]!)).toBe(true);
  expect(world.pawns[0]!.mental?.crisis?.kind).toBe('food-binge');
  expect(validateWorld(world)).toEqual([]);
  expect(deserializeWorld(serializeWorld(world))).toEqual(world);

  for(const change of [
    (w:World)=>{w.pawns[0]!.mental!.crisis!.age=45000;},
    (w:World)=>{w.pawns[0]!.mental!.crisis!.target={x:-1,z:0};},
    (w:World)=>{w.pawns[0]!.mental!.crisis!.waitUntil=w.tick+21;},
    (w:World)=>{Object.assign(w.pawns[0]!.mental!.crisis!,{foodPileId:42});},
  ]) {
    const corrupt=structuredClone(world);change(corrupt);
    expect(validateWorld(corrupt).length).toBeGreaterThan(0);
    expect(()=>deserializeWorld(JSON.stringify(corrupt))).toThrow();
  }
});
