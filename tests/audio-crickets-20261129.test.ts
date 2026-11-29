import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { CRICKET_BED, CRICKET_CHIRPS, CricketScatter } from '../src/audio/night-crickets';
import { cleaningCue, shotTailCue, weaponEquipCue, workEdgeCues } from '../src/audio/game-sounds';
import { gameAmbienceSources } from '../src/audio/ambience';
import { parseAudioManifest } from '../src/audio/AudioDirector';
import { AudioCueRecorder } from '../src/bridge/audio-cues';
import { validCoreAudioCues297 } from '../src/bridge/core-phase-data-297';
import { createWorld } from '../src/sim/index';

afterEach(() => vi.useRealTimers());

function fakeAudio() {
  class Node {
    gain = { value: 1, setTargetAtTime: vi.fn() };
    pan = { value: 0 };
    playbackRate = { value: 1 };
    buffer: AudioBuffer | null = null;
    onended: (() => void) | null = null;
    start = vi.fn(); stop = vi.fn(); disconnect = vi.fn();
    connect(node: Node): Node { return node; }
  }
  const sources: Node[] = [];
  const context = { state: 'running', currentTime: 0,
    createBufferSource() { const node = new Node(); sources.push(node); return node; },
    createGain: () => new Node(), createStereoPanner: () => new Node() } as unknown as AudioContext;
  const bed = new Node();
  return { context, bed, sources, gate: bed as unknown as GainNode, output: new Node() as unknown as GainNode };
}

test('scatters distinct chirps with a single overlapping voice and cancels the timer', () => {
  vi.useFakeTimers();
  const { context, gate, output, sources } = fakeAudio();
  const take = { buffer: { duration: 1 } as AudioBuffer, gain: .3 };
  const pick = vi.fn(() => take);
  const scatter = new CricketScatter(context, output, gate, pick, () => .4);
  vi.advanceTimersByTime(2000);
  expect(sources).toHaveLength(1);
  vi.advanceTimersByTime(3300);
  expect(sources).toHaveLength(1);
  sources[0]!.onended!();
  vi.advanceTimersByTime(3300);
  expect(sources).toHaveLength(2);
  expect(pick.mock.calls[0]).not.toEqual(pick.mock.calls[1]);
  scatter.dispose();
  expect(sources[1]!.stop).toHaveBeenCalledTimes(1);
  expect(vi.getTimerCount()).toBe(0);
  vi.advanceTimersByTime(60000);
  expect(sources).toHaveLength(2);
});

test('lets the bed recede during a silence and restores it on the next chirp', () => {
  vi.useFakeTimers();
  const { context, bed, gate, output } = fakeAudio();
  const values = [.2, .1, 0];
  const pick = vi.fn(() => undefined);
  const scatter = new CricketScatter(context, output, gate, pick, () => values.shift() ?? .5);
  vi.advanceTimersByTime(1500);
  expect(bed.gain.setTargetAtTime).toHaveBeenLastCalledWith(.18, 0, .9);
  expect(pick).not.toHaveBeenCalled();
  vi.advanceTimersByTime(7500);
  expect(bed.gain.setTargetAtTime).toHaveBeenLastCalledWith(1, 0, .9);
  expect(pick).toHaveBeenCalledTimes(1);
  scatter.dispose();
});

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
  expect(pcm.files).toHaveLength(42);
  expect(pcm.sourceTakes).toBe(84);
  for (const row of pcm.files) {
    const event = manifest.events[row.id]!;
    expect(event.variants).toHaveLength(1);
    const filename = event.variants[0]!.src;
    expect(filename).toContain('-cr1129-');
    expect(createHash('sha256').update(readFileSync(`public${filename}`)).digest('hex')).toBe(row.sha256);
    expect(row.clippedPercent).toBe(0);
  }
  const bed = pcm.files.find((row: { id: string }) => row.id === CRICKET_BED);
  expect(bed.durationSeconds).toBeGreaterThan(24);
  expect(bed.seamJumpDbfs).toBeLessThan(-34);
  expect(bed.processing.channels).toBe(1);
  for (const kind of CRICKET_CHIRPS) expect(manifest.events[kind]).toMatchObject({ loop: false, spatial: false });
});
