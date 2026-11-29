import { expect, test } from 'vitest';
import { Layers, Object3D } from 'three/webgpu';
import { castsFamily, DEFAULT_SHADOW_SETTINGS, parseShadowSettings, SHADOW_FAMILIES, SHADOW_FREQUENCY_OPTIONS, SHADOW_RESOLUTION_OPTIONS } from '../src/render/shadow-settings';
import { markShadowFamily, shadowCasterMask } from '../src/render/shadow-casters';

test('shadow preferences preserve independent frequency and resolution choices, including per-frame maximum', () => {
  for (const { value: frequency } of SHADOW_FREQUENCY_OPTIONS) for (const { value: resolution } of SHADOW_RESOLUTION_OPTIONS) {
    expect(parseShadowSettings(JSON.stringify({ frequency, resolution }))).toEqual({ frequency, resolution });
  }
});

test('corrupt shadow preferences default each field independently and never retain caller ownership', () => {
  for (const value of [undefined, null, '', '{', [], 60, '60', false]) expect(parseShadowSettings(value)).toEqual(DEFAULT_SHADOW_SETTINGS);
  expect(parseShadowSettings({ frequency: 120, resolution: '4096' })).toEqual({ frequency: 120, resolution: 2048 });
  expect(parseShadowSettings({ frequency: NaN, resolution: 512 })).toEqual({ frequency: 60, resolution: 512 });
  expect(parseShadowSettings({ frequency: Infinity, resolution: 2049 })).toEqual(DEFAULT_SHADOW_SETTINGS);
  const source = { frequency: 30 as const, resolution: 1024 as const }, parsed = parseShadowSettings(source);
  expect(parsed).not.toBe(source); parsed.frequency = 0;
  expect(source.frequency).toBe(30); expect(parseShadowSettings(null)).not.toBe(DEFAULT_SHADOW_SETTINGS);
});

test('family choices round-trip independently and native filtering leaves the visible drawing layer intact', () => {
  const input = { trees: false, crops: true, plants: 'off', furniture: true, invented: false };
  const settings = parseShadowSettings({ ...DEFAULT_SHADOW_SETTINGS, casters: input });
  expect(parseShadowSettings(JSON.stringify(settings))).toEqual({ ...DEFAULT_SHADOW_SETTINGS, casters: { trees: false, crops: true } });
  expect(castsFamily(settings, 'plants')).toBe(true);
  expect(settings.casters).not.toBe(input);

  const visible = new Layers(), shadow = new Layers();
  const none = { ...settings, casters: Object.fromEntries(SHADOW_FAMILIES.map(({ id }) => [id, false])) };
  expect(shadowCasterMask(none)).not.toBe(0); // Three treats zero as the view's mask.
  for (const { id } of SHADOW_FAMILIES) {
    const caster = new Object3D();
    markShadowFamily(caster, id);
    expect(visible.test(caster.layers)).toBe(true);
    shadow.mask = shadowCasterMask(settings);
    expect(shadow.test(caster.layers)).toBe(id !== 'trees');
    shadow.mask = shadowCasterMask(DEFAULT_SHADOW_SETTINGS);
    expect(shadow.test(caster.layers)).toBe(id !== 'crops');
    shadow.mask = shadowCasterMask(none);
    expect(shadow.test(caster.layers)).toBe(false);
    shadow.mask = shadowCasterMask(none, true);
    expect(shadow.test(caster.layers)).toBe(true);
  }
});
