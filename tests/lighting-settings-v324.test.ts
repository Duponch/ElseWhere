import { describe, expect, it } from 'vitest';
import {
  DEFAULT_LIGHTING_SETTINGS, LIGHTING_AMBIENT_TOGGLE, LIGHTING_CONTROLS, LIGHTING_PREFERENCE_KEY, ambientLevel, lightingPercentLabel,
  parseLightingSettings, sameLightingSettings,
} from '../src/render/lighting-settings';

const DEFAULTS = { sun: 1, moon: 1, ambientEnabled: true, ambient: 1, ambientNight: .5, ambientTint: 0 };

describe('independent browser lighting preferences', () => {
  it('uses fresh defaults for absent, invalid or non-object JSON, with the ambiance switched on', () => {
    expect(LIGHTING_PREFERENCE_KEY).toBe('lisiere.presentation.lighting.v1');
    expect(DEFAULT_LIGHTING_SETTINGS).toEqual(DEFAULTS);
    for (const value of [undefined, null, '', '{bad', 'null', '[]', '3', 'true', [], 0, true]) {
      expect(parseLightingSettings(value)).toEqual(DEFAULTS);
    }
    const parsed = parseLightingSettings(null); parsed.sun = 0; parsed.ambientEnabled = false;
    expect(DEFAULT_LIGHTING_SETTINGS.sun).toBe(1); expect(parseLightingSettings(null).sun).toBe(1);
    expect(DEFAULT_LIGHTING_SETTINGS.ambientEnabled).toBe(true);
  });

  it('reads a preference stored before the switch existed with the ambiance on, keeping its intensities', () => {
    expect(parseLightingSettings('{"sun":0.5,"moon":2,"ambient":1.5}')).toEqual({ ...DEFAULTS, sun: .5, moon: 2, ambient: 1.5 });
  });

  it('keeps explicit zeroes and independent finite factors through JSON persistence', () => {
    const settings = { sun: 0, moon: 2.5, ambientEnabled: true, ambient: .75, ambientNight: 0, ambientTint: -.35 };
    expect(parseLightingSettings(JSON.stringify(settings))).toEqual(settings);
    expect(parseLightingSettings(settings)).toEqual(settings);
  });

  it('clamps finite out-of-range values and defaults only invalid fields', () => {
    expect(parseLightingSettings({ sun: -7, moon: 8, ambient: .25, ambientNight: 4, ambientTint: -9 }))
      .toEqual({ ...DEFAULTS, sun: 0, moon: 3, ambient: .25, ambientNight: 1, ambientTint: -1 });
    expect(parseLightingSettings({ ambientNight: -1, ambientTint: 2 })).toEqual({ ...DEFAULTS, ambientNight: 0, ambientTint: 1 });
    expect(parseLightingSettings({ sun: NaN, moon: Infinity, ambient: -Infinity, ambientNight: NaN })).toEqual(DEFAULTS);
    expect(parseLightingSettings({ sun: '0', moon: false, ambient: null, ambientEnabled: 'true', ambientTint: '1' })).toEqual(DEFAULTS);
    expect(parseLightingSettings({ ambientEnabled: 1 })).toEqual(DEFAULTS);
    expect(parseLightingSettings({ ambientEnabled: false })).toEqual({ ...DEFAULTS, ambientEnabled: false });
    expect(parseLightingSettings('{"moon":0,"ambient":2,"ambientEnabled":true}')).toEqual({ ...DEFAULTS, moon: 0, ambient: 2, ambientEnabled: true });
  });

  it('does not mutate supplied settings and formats the full UI range in percent', () => {
    const input = Object.freeze({ sun: .75, moon: 1.15, ambientEnabled: true, ambient: 3, ambientNight: .4, ambientTint: .2 });
    const parsed = parseLightingSettings(input); expect(parsed).not.toBe(input); expect(parsed).toEqual(input);
    expect([0, .05, 1, 1.15, 3, -.4].map(lightingPercentLabel)).toEqual(['0 %', '5 %', '100 %', '115 %', '300 %', '-40 %']);
  });

  it('compares every field', () => {
    for (const patch of [{ sun: 0 }, { moon: 0 }, { ambientEnabled: false }, { ambient: 2 }, { ambientNight: .1 }, { ambientTint: .1 }])
      expect(sameLightingSettings(DEFAULTS, { ...DEFAULTS, ...patch })).toBe(false);
    expect(sameLightingSettings(DEFAULTS, { ...DEFAULTS })).toBe(true);
  });

  it('derives the ambiance level from the switch, the daytime intensity and the night share', () => {
    const off = { ...DEFAULTS, ambientEnabled: false };
    expect(ambientLevel(off, 1)).toBe(0); expect(ambientLevel({ ...off, ambient: 3 }, 0)).toBe(0);
    const on = { ...DEFAULTS, ambientEnabled: true };
    expect(ambientLevel(on, 1)).toBe(1); expect(ambientLevel(on, 0)).toBe(.5); expect(ambientLevel(on, .5)).toBe(.75);
    expect(ambientLevel({ ...on, ambient: 2, ambientNight: 0 }, 0)).toBe(0);
    expect(ambientLevel({ ...on, ambient: 2, ambientNight: 1 }, 0)).toBe(2);
    expect(ambientLevel(on, 7)).toBe(1); expect(ambientLevel(on, -3)).toBe(.5);
  });

  it('describes one switch and sliders whose bounds match the stored ranges, the ambiance ones flagged', () => {
    expect(LIGHTING_AMBIENT_TOGGLE.key).toBe('ambientEnabled');
    expect(LIGHTING_CONTROLS.map(control => [control.key, control.min, control.max, control.ambient])).toEqual([
      ['sun', 0, 300, false], ['moon', 0, 300, false], ['ambient', 0, 300, true], ['ambientNight', 0, 100, true], ['ambientTint', -100, 100, true],
    ]);
    for (const control of LIGHTING_CONTROLS) {
      const low = parseLightingSettings({ [control.key]: control.min / 100 - 1 })[control.key];
      const high = parseLightingSettings({ [control.key]: control.max / 100 + 1 })[control.key];
      expect([low * 100, high * 100]).toEqual([control.min, control.max]);
      expect(control.description.length).toBeGreaterThan(10);
    }
  });
});
