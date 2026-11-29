import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { parseAudioManifest } from '../src/audio/AudioDirector';
import { animalVoiceCue, fallbackCue, presentationHash, RECREATION_CUES } from '../src/audio/game-sounds';
import { commandCue, interfaceBurstRule, nativeActivationCue } from '../src/audio/interface-cues';
import { chooseMusicTrack, MUSIC_TRACKS } from '../src/audio/MusicDirector';
import { buildSoundCatalogue, calibrationIndex } from '../src/audio/sound-catalogue';
import { AudioCueRecorder } from '../src/bridge/audio-cues';
import { validCoreAudioCues297 } from '../src/bridge/core-phase-data-297';
import { createWorld } from '../src/sim/index';
import type { OrdinaryRecreationTask } from '../src/sim/recreation-rules';

test('uses dedicated adult calls and keeps ducklings and other species on the appropriate voices', () => {
  for (const species of ['duck', 'bison', 'horse', 'donkey'] as const) {
    const kind = `animal.call.${species}`;
    expect(animalVoiceCue(species, 2, 'call')?.kind).toBe(kind);
    expect(animalVoiceCue(species, 1, 'call')).toMatchObject({ kind, pitch: 1.2 });
    expect(fallbackCue(kind)).not.toBe(kind);
  }
  expect(animalVoiceCue('duck', 0, 'death')?.kind).toBe('animal.call.chick');
  expect(animalVoiceCue('duck', 2, 'hurt')?.kind).toBe('animal.hurt.duck');
  expect(animalVoiceCue('bison', 2, 'death')?.kind).toBe('animal.death.bison');
  expect(animalVoiceCue('muffalo', 2, 'call')?.kind).toBe('animal.call.bovine');
});

test('plays feedback only for an accepted research start and gives it one voice', () => {
  expect(commandCue({ type: 'research-project', project: 'batteries' })).toBe('ui.research-start');
  expect(commandCue({ type: 'research-project', project: null })).toBeUndefined();
  expect(nativeActivationCue('research-start', {})).toBeUndefined();
  expect(interfaceBurstRule('ui.research-start')).toEqual({ spacing: 0, voices: 1 });
});

test('uses confirmed recreation progress and publishes each contact once', () => {
  const world = createWorld(846, 32, 32);
  const pawn = world.pawns[0]!;
  const pin = { id: world.nextId++, kind: 'horseshoes' as const, x: 8, z: 8, orientation: 0 as const, footprint: 'standard' as const };
  world.structures.push(pin);
  const recorder = new AudioCueRecorder();
  pawn.state = 'recreating';
  const task: OrdinaryRecreationTask = {
    activity: 'horseshoes', target: { x: 8, z: 13 }, buildingId: pin.id, phase: 'active', elapsed: 44,
  };
  pawn.recreation.task = task;
  world.tick = 44;
  const capture = (tick: number, elapsed: number) => {
    world.tick = tick;
    task.elapsed = elapsed;
    recorder.capture(world);
    return recorder.drain().filter(cue => cue.kind.startsWith('recreation.'));
  };
  expect(capture(44, 44)).toEqual([]);
  expect(capture(45, 45)).toEqual([]);
  const landing = capture(46, 46);
  expect(landing).toMatchObject([{ kind: 'recreation.horseshoes', x: pin.x, z: pin.z }]);
  expect(validCoreAudioCues297(landing, 450, 460)).toBe(true);
  expect(capture(46, 46)).toEqual([]);
  task.activity = 'hoopstone';
  expect(capture(92, 45)).toEqual([]);
  expect(capture(93, 46)).toMatchObject([{ kind: 'recreation.hoopstone' }]);
  task.activity = 'billiards';
  task.shot354 = 29;
  expect(capture(123, 29)).toEqual([]);
  task.shot354 = 30;
  expect(capture(124, 30)).toMatchObject([{ kind: 'recreation.billiards', x: pawn.x, z: pawn.z }]);
  task.activity = 'poker';
  const start = 125;
  const wait = 75 + presentationHash(pawn.id, start, 0) % 356;
  expect(capture(start, 0)).toEqual([]);
  expect(capture(start + wait - 1, wait - 1)).toEqual([]);
  expect(capture(start + wait, wait)).toMatchObject([{ kind: 'recreation.poker' }]);
  recorder.reset();
  expect(capture(start + wait, wait)).toEqual([]);
});

test('lists the published, measured takes and adds music to the colony selection', () => {
  const json = (name: string) => JSON.parse(readFileSync(name, 'utf8'));
  const pcm = json('scripts/audio/pcm-balance-yes1129.json');
  const manifest = parseAudioManifest(json('public/assets/audio/manifest.json'));
  const review = buildSoundCatalogue(manifest, MUSIC_TRACKS, calibrationIndex({ pcmYes1129: pcm }));
  const added = review.families.flatMap(family => family.entries)
    .filter(entry => entry.takes[0]?.file.includes('-yes1129-'));
  expect(added).toHaveLength(13);
  for (const entry of added) {
    expect(entry.novemberDay).toBe(29);
    expect(entry.takes).toHaveLength(1);
    expect(entry.takes[0]?.measure).toBeDefined();
    expect(readFileSync(`public${entry.takes[0]!.src}`).length).toBeGreaterThan(1000);
  }
  expect(added.map(entry => entry.kind)).toEqual(expect.arrayContaining(Object.values(RECREATION_CUES)));
  const tracks = MUSIC_TRACKS.filter(track => track.src.endsWith('-yes1129.mp3'));
  expect(tracks).toHaveLength(pcm.music.length);
  expect(tracks.length).toBeGreaterThan(0);
  for (const track of tracks) {
    const context = track.mood === 'night' ? 'night' : 'day';
    expect(chooseMusicTrack(context, [], [track])).toBe(track);
    expect(review.music.find(entry => entry.id === track.id)?.measure).toBeDefined();
    expect(readFileSync(`public${track.src}`).length).toBeGreaterThan(1_000_000);
  }
  expect(chooseMusicTrack('menu', [])?.id).toBe('aube');
});
