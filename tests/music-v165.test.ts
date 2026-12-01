import { afterEach, describe, expect, it, vi } from 'vitest';
import { chooseMusicTrack, MusicDirector, MUSIC_TRACKS } from '../src/audio/MusicDirector';

class FakeAudio {
  src = '';
  preload = '';
  loop = false;
  volume = 1;
  paused = true;
  onended: (() => void) | null = null;
  play = vi.fn(() => { this.paused = false; return Promise.resolve(); });
  pause = vi.fn(() => { this.paused = true; });
  removeAttribute = vi.fn((name: string) => { if (name === 'src') this.src = ''; });
  load = vi.fn();
}

afterEach(() => { vi.useRealTimers(); });

describe('musique V165', () => {
  it('réserve chaque famille au bon contexte', () => {
    expect(chooseMusicTrack('menu', [])?.id).toBe('aube');
    expect(chooseMusicTrack('day', [], MUSIC_TRACKS, false, () => 0)?.id).toBe('clairiere');
    expect(chooseMusicTrack('night', [], MUSIC_TRACKS, false, () => 0)?.id).toBe('atelier');
    expect(chooseMusicTrack('tension', ['alerte'], MUSIC_TRACKS, false, () => 0)?.id).toBe('veilleurs');
    expect(MUSIC_TRACKS).toHaveLength(19);
    expect(new Set(MUSIC_TRACKS.map(track=>track.id)).size).toBe(19);
    expect(new Set(MUSIC_TRACKS.map(track=>track.src)).size).toBe(19);
    expect(MUSIC_TRACKS.filter(track=>track.winterOnly).map(track=>track.id)).toEqual(['hiver-des-vergers']);
    expect(MUSIC_TRACKS.every(track => track.src.startsWith('/assets/audio/music/'))).toBe(true);
  });

  it('démarre sur geste, change sur menace et suspend la lecture sans boucle courte', async () => {
    vi.useFakeTimers();
    const players: FakeAudio[] = [];
    const music = new MusicDirector(MUSIC_TRACKS, () => {
      const player = new FakeAudio();
      players.push(player);
      return player as unknown as HTMLAudioElement;
    }, () => 0);
    music.setMood('night');
    expect(players).toHaveLength(0);
    music.unlock();
    await Promise.resolve();
    expect(players[0]?.src).toContain('atelier');
    expect(players[0]?.loop).toBe(false);
    music.setMood('tension');
    await Promise.resolve();
    expect(players[1]?.src).toContain('alerte');
    music.setEnabled(false);
    expect(players[1]?.paused).toBe(true);
    music.setVolume(0.25);
    music.setEnabled(true);
    expect(players[1]?.play).toHaveBeenCalledTimes(2);
    music.dispose();
    expect(players[1]?.paused).toBe(true);
  });

  it('attend entre deux pistes terminées et ne relit pas immédiatement la même piste calme', async () => {
    vi.useFakeTimers();
    const players: FakeAudio[] = [];
    const music = new MusicDirector(MUSIC_TRACKS, () => {
      const player = new FakeAudio();
      players.push(player);
      return player as unknown as HTMLAudioElement;
    }, () => 0);
    music.unlock();
    await Promise.resolve();
    expect(players[0]?.src).toContain('clairiere');
    players[0]?.onended?.();
    expect(players).toHaveLength(1);
    vi.advanceTimersByTime(85000);
    await Promise.resolve();
    expect(players[1]?.src).toContain('atelier');
    music.dispose();
  });

  it('reprend avec la musique de menace si le monde change pendant une suspension', async () => {
    vi.useFakeTimers();
    const players: FakeAudio[] = [];
    const music = new MusicDirector(MUSIC_TRACKS, () => {
      const player = new FakeAudio();
      players.push(player);
      return player as unknown as HTMLAudioElement;
    }, () => 0);
    music.unlock();
    await Promise.resolve();
    expect(players[0]?.src).toContain('clairiere');
    music.setHidden(true);
    music.setMood('tension');
    expect(players[0]?.paused).toBe(true);
    music.setHidden(false);
    await Promise.resolve();
    expect(players[0]?.src).toBe('');
    expect(players[1]?.src).toContain('alerte');
    expect(players[1]?.paused).toBe(false);
    music.dispose();
  });
});
