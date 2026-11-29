import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { parseAudioManifest } from '../src/audio/AudioDirector';
import { animalVoiceCue, ADDITIONAL_WORLD_CUES } from '../src/audio/game-sounds';
import { questOutcomeCues } from '../src/audio/interface-cues';
import { chooseMusicTrack, MUSIC_TRACKS } from '../src/audio/MusicDirector';
import { buildSoundCatalogue, calibrationIndex } from '../src/audio/sound-catalogue';
import { AudioCueRecorder } from '../src/bridge/audio-cues';
import { AdditionalAudioEvents } from '../src/bridge/audio-events-20261129';
import { validCoreAudioCues297 } from '../src/bridge/core-phase-data-297';
import { createWorld } from '../src/sim/index';
import type { Structure, World } from '../src/sim/types';

test('publishes one calibrated, reachable take for every planned cue and all three masters', () => {
  const manifest = parseAudioManifest(JSON.parse(readFileSync('public/assets/audio/manifest.json', 'utf8')));
  const plan = JSON.parse(readFileSync('scripts/audio/generation-plan-20261129.json', 'utf8'));
  const pcm = JSON.parse(readFileSync('scripts/audio/pcm-balance-20261129.json', 'utf8'));
  const review = buildSoundCatalogue(manifest, MUSIC_TRACKS, calibrationIndex({ pcm20261129: pcm }));
  for (const { id } of plan.sfx) {
    const event = review.families.flatMap(family => family.entries).find(entry => entry.kind === id);
    expect(event?.takes, id).toHaveLength(1);
    const take = event!.takes[0]!;
    expect(take.measure?.source).toBe('calibrage du 29 novembre');
    expect(readFileSync(`public${take.src}`).length).toBeGreaterThan(1000);
  }
  for (const { id } of plan.music) {
    const track = review.music.find(track => track.id === id)!;
    expect(track?.measure?.source).toBe('calibrage du 29 novembre');
    expect(readFileSync(`public${track.src}`).length).toBeGreaterThan(1_000_000);
  }
  expect(pcm.files).toHaveLength(24);
  expect(pcm.music).toHaveLength(3);
  expect(validCoreAudioCues297(ADDITIONAL_WORLD_CUES.map(kind =>
    ({ kind, id: kind, x: 0, z: 0, tick: 1 })), 10, 10)).toBe(true);
});

test('keeps animal families except for the three dedicated calls and selects the winter master in season', () => {
  for (const species of ['warg', 'thrumbo', 'goat'] as const) {
    expect(animalVoiceCue(species, 2, 'call')?.kind).toBe(`animal.call.${species}`);
    expect(animalVoiceCue(species, 2, 'angry')?.kind).not.toBe(`animal.angry.${species}`);
  }
  const winter = MUSIC_TRACKS.find(track => track.id === 'hiver-des-vergers')!;
  expect(winter.weight).toBe(2);
  expect(chooseMusicTrack('day', [], [winter], true)?.id).toBe(winter.id);
  expect(chooseMusicTrack('day', [], [winter])).toBeNull();
  expect(chooseMusicTrack('menu', [])?.id).toBe('aube');
});

test('sounds an actual loss and a roof receipt once and suppresses historical events on reset', () => {
  const world = createWorld(846, 32, 32);
  const wall: Structure = { id: world.nextId++, kind: 'wall', material: 'wood', x: 4, z: 7,
    orientation: 0, footprint: 'standard' };
  world.structures = [wall];
  const recorder = new AudioCueRecorder();
  recorder.capture(world);
  expect(recorder.drain()).toHaveLength(0);
  world.tick++;
  world.structures = [];
  world.destroyed = { count: 1, lost: { wood: 5 } };
  world.events.push({ tick: world.tick, type: 'job', message: 'Effondrement : 1 case(s) de toit sans support.' });
  recorder.capture(world);
  const cues = recorder.drain();
  expect(cues).toContainEqual(expect.objectContaining({ kind: 'building.collapse-wood', x: 4, z: 7 }));
  expect(cues).toContainEqual(expect.objectContaining({ kind: 'building.roof-collapse' }));
  recorder.capture(world);
  expect(recorder.drain()).toHaveLength(0);
  recorder.reset();
  recorder.capture(world);
  expect(recorder.drain()).toHaveLength(0);
});

test('uses the actual projectile target material, not the weapon or the coordinates', () => {
  const world = createWorld(846, 32, 32);
  const wooden: Structure = { id: world.nextId++, kind: 'wall', material: 'wood', x: 2, z: 5,
    orientation: 0, footprint: 'standard' };
  const steel: Structure = { ...wooden, id: world.nextId++, material: 'steel' };
  world.structures = [wooden, steel];
  const audio = new AdditionalAudioEvents();
  audio.capture(world, false, () => {});
  expect(audio.projectileSurface(world, `structure:${wooden.id}`)).toBe('combat.impact-wood');
  expect(audio.projectileSurface(world, `structure:${steel.id}`)).toBe('combat.impact-metal');
  expect(audio.projectileSurface(world, 'rock:200')).toBe('weapon.impact-barrier');
});

test('uses confirmed terminal quest statuses and never reports an expired offer as a failure', () => {
  const former = { tick: 10, quests: { entries: [{ id: 1, status: 'accepted' }] },
    tradeRequests284: { entries: [{ id: 2, status: 'accepted' }, { id: 3, status: 'offered' },
      { id: 4, status: 'accepted' }] } } as unknown as World;
  const current = { tick: 11, quests: { entries: [{ id: 1, status: 'concluded' }] },
    tradeRequests284: { entries: [
      { id: 2, status: 'succeeded', acceptedAtCore: 25, closed: { atCore: 108, reason: 'fulfilled' } },
      { id: 3, status: 'expired', closed: { atCore: 108, reason: 'offer-expired' } },
      { id: 4, status: 'failed', acceptedAtCore: 40, closed: { atCore: 108, reason: 'hostile' } },
    ] } } as unknown as World;
  expect(questOutcomeCues(current, former)).toEqual(['quest.concluded', 'quest.succeeded', 'quest.failed']);
  expect(questOutcomeCues(current, current)).toEqual([]);
  expect(questOutcomeCues(current, undefined)).toEqual([]);
});

test('emits cargo and geyser sounds once at their observed transitions', () => {
  const world = createWorld(846, 32, 32);
  const recorder = new AudioCueRecorder();
  const audit = () => {
    recorder.capture(world);
    return recorder.drain().map(cue => cue.kind);
  };
  const geyser = { id: world.nextId++, x: 4, z: 6, ticksUntilSpray: 1, sprayTicksLeft: 0 };
  world.geysers = { revision: 1, atTick: world.tick, items: [geyser] };
  world.miscIncidents = {} as NonNullable<World['miscIncidents']>;
  expect(audit()).toHaveLength(0);
  world.tick++;
  const pod = { start: world.tick, landAt: world.tick + 1, openAt: world.tick + 2, seed: 4, cell: { x: 7, z: 8 } };
  world.miscIncidents.resourcePod305 = pod;
  world.geysers.atTick = world.tick;
  geyser.sprayTicksLeft = 200;
  expect(audit()).toEqual(expect.arrayContaining(['pod.fall', 'ambience.geyser']));
  expect(audit()).toHaveLength(0);
  world.tick = pod.landAt;
  expect(audit()).toContain('pod.impact');
  world.tick = pod.openAt;
  delete world.miscIncidents.resourcePod305;
  expect(audit()).toContain('pod.open');
  expect(audit()).toHaveLength(0);
});
