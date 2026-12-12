import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { cleaningCue, NIGHT_INSECTS_BED, shotTailCue, weaponEquipCue, workEdgeCues } from '../src/audio/game-sounds';
import { gameAmbienceSources } from '../src/audio/ambience';
import { parseAudioManifest } from '../src/audio/AudioDirector';
import { AudioCueRecorder } from '../src/bridge/audio-cues';
import { validCoreAudioCues297 } from '../src/bridge/core-phase-data-297';
import { createWorld } from '../src/sim/index';

test('observes real cleaning progress in the recorder and keeps Core substitutions explicit', () => {
  const world = createWorld(846, 32, 32);
  const pawn = world.pawns[0]!;
  const id = world.nextId++;
  world.filth = { rng: 1, cleaned: 0, items: [{ id, kind: 'blood', thickness: 1, grownCore: 0,
    expiresAfterCore: 6000, nextCheckCore: 100, x: pawn.x, z: pawn.z }] };
  pawn.cleaning = { targets: [id], forced: true, phase: 'approach', progress: 0 };
  pawn.state = 'moving';
  const recorder = new AudioCueRecorder();
  recorder.capture(world);
  world.tick++;
  pawn.state = 'working';
  pawn.cleaning.phase = 'clean';
  pawn.cleaning.progress = 1;
  recorder.capture(world);
  const cues = recorder.drain();
  expect(cues).toContainEqual(expect.objectContaining({ kind: 'cleaning.fluid', tick: world.tick }));
  expect(validCoreAudioCues297(cues, 0, world.tick * 10)).toBe(true);
  recorder.reset(); recorder.capture(world);
  expect(recorder.drain()).toEqual([]);
  expect(cleaningCue('animal-filth')).toBe('cleaning.work');
  expect(cleaningCue('dirt')).toBe('cleaning.dirt');
  expect(cleaningCue('trash')).toBe('cleaning.scattered');
  expect(workEdgeCues('tailoring.work')).toEqual({ start: 'work.tailor-edge', stop: 'work.tailor-edge' });
  expect(shotTailCue('bolt-action-rifle')).toBe('weapon.tail-heavy');
  expect(shotTailCue('short-bow')).toBeUndefined();
  expect(weaponEquipCue('assault-rifle')).toBe('weapon.equip-rifle');
  expect(gameAmbienceSources(world, { x: 0, z: 0 }, 'foggy-rain', 1).map(s => s.kind)).toContain('weather.wind-fog');
});

test('publishes the mix assets and all confirmed cues under the same calibration ledger', () => {
  const manifest = parseAudioManifest(JSON.parse(readFileSync('public/assets/audio/manifest.json', 'utf8')));
  const pcm = JSON.parse(readFileSync('scripts/audio/pcm-balance-cr1129.json', 'utf8'));
  expect(pcm.files).toHaveLength(33);
  expect(pcm.sourceTakes).toBe(84);
  for (const row of pcm.files) {
    const event = manifest.events[row.id]!;
    expect(event.variants).toHaveLength(1);
    const filename = event.variants[0]!.src;
    expect(filename).toContain('-cr1129-');
    expect(createHash('sha256').update(readFileSync(`public${filename}`)).digest('hex')).toBe(row.sha256);
    expect(row.clippedPercent).toBe(0);
  }
});

test('keeps crickets.wav as the only night-insect sound, published as one calibrated loop', () => {
  const manifest = parseAudioManifest(JSON.parse(readFileSync('public/assets/audio/manifest.json', 'utf8')));
  const [row] = JSON.parse(readFileSync('scripts/audio/pcm-balance-1212.json', 'utf8')).files;
  expect(row).toMatchObject({ id: NIGHT_INSECTS_BED, sourceFile: 'crickets.wav', clippedPercent: 0 });
  expect(manifest.events[NIGHT_INSECTS_BED]).toMatchObject({ loop: true, spatial: false, gain: 1,
    variants: [{ src: `/assets/audio/sfx/${row.file}`, gain: row.variantGain }] });
  expect(createHash('sha256').update(readFileSync(`public/assets/audio/sfx/${row.file}`)).digest('hex')).toBe(row.sha256);
  expect(readdirSync('public/assets/audio/sfx').filter(file => /night-insects|cricket/.test(file))).toEqual([row.file]);
  expect(Object.keys(manifest.events).filter(kind => /night-insects|cricket/.test(kind))).toEqual([NIGHT_INSECTS_BED]);
});
