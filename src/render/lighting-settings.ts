/** Browser presentation preferences of the scene lights (never saved in a colony).
 * The two globes, sun and moon, are the physical emitters. The ambiance is the soft
 * hemisphere fill added everywhere on top of them; Saf (12 December) wants it off by
 * default and left to the player: switch, intensity, share kept at night and tint. */
export interface LightingSettings {
  sun: number;
  moon: number;
  /** The ambiance is lit at all only when this is true. */
  ambientEnabled: boolean;
  /** Daytime intensity factor of the ambiance, 0..3. */
  ambient: number;
  /** Share of the daytime ambiance kept at full night, 0..1. */
  ambientNight: number;
  /** Colour of the ambiance, -1 cold (blue) .. 0 unchanged .. 1 warm (amber). */
  ambientTint: number;
}

export type LightingRangeKey = 'sun' | 'moon' | 'ambient' | 'ambientNight' | 'ambientTint';
export interface LightingRangeControl {
  readonly key: LightingRangeKey;
  readonly label: string;
  readonly description: string;
  /** Slider bounds in percent; the stored value is the percentage divided by 100. */
  readonly min: number;
  readonly max: number;
  readonly step: number;
  /** Greyed out while the ambiance is switched off. */
  readonly ambient: boolean;
}

export const LIGHTING_PREFERENCE_KEY = 'lisiere.presentation.lighting.v1';
export const DEFAULT_LIGHTING_SETTINGS: Readonly<LightingSettings> = Object.freeze({
  sun: 1, moon: 1, ambientEnabled: false, ambient: 1, ambientNight: .5, ambientTint: 0,
});
export const LIGHTING_AMBIENT_TOGGLE = Object.freeze({
  key: 'ambientEnabled' as const, label: 'Ambiance',
  description: 'Lumière douce répandue partout, en plus des deux globes. Désactivée : seuls le soleil et la lune éclairent la carte et la chambre.',
});
export const LIGHTING_CONTROLS: readonly LightingRangeControl[] = Object.freeze([
  { key: 'sun', label: 'Soleil', description: 'Intensité de la lumière du soleil.', min: 0, max: 300, step: 5, ambient: false },
  { key: 'moon', label: 'Lune', description: 'Intensité de la lumière de la lune.', min: 0, max: 300, step: 5, ambient: false },
  { key: 'ambient', label: 'Intensité de l’ambiance', description: 'Force de l’ambiance en plein jour.', min: 0, max: 300, step: 5, ambient: true },
  { key: 'ambientNight', label: 'Ambiance la nuit', description: 'Part de l’ambiance du jour gardée en pleine nuit. 0 % : la nuit, seuls les globes éclairent.', min: 0, max: 100, step: 5, ambient: true },
  { key: 'ambientTint', label: 'Teinte de l’ambiance', description: 'En dessous de 0 : plus froide, bleutée. Au-dessus : plus chaude, ambrée.', min: -100, max: 100, step: 5, ambient: true },
] as const);

const RANGE_LIMITS: Readonly<Record<LightingRangeKey, readonly [number, number]>> = Object.freeze({
  sun: [0, 3], moon: [0, 3], ambient: [0, 3], ambientNight: [0, 1], ambientTint: [-1, 1],
});

/** Browser presentation only. Missing or invalid fields use their own default, so a
 * preference stored before the switch existed reads as "ambiance off". */
export function parseLightingSettings(value: unknown): LightingSettings {
  if (typeof value === 'string') {
    try { value = JSON.parse(value); } catch { return { ...DEFAULT_LIGHTING_SETTINGS }; }
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { ...DEFAULT_LIGHTING_SETTINGS };
  const record = value as Record<string, unknown>;
  const range = (key: LightingRangeKey) => {
    const [min, max] = RANGE_LIMITS[key], raw = record[key];
    return typeof raw === 'number' && Number.isFinite(raw) ? Math.max(min, Math.min(max, raw)) : DEFAULT_LIGHTING_SETTINGS[key];
  };
  return {
    sun: range('sun'), moon: range('moon'),
    ambientEnabled: typeof record.ambientEnabled === 'boolean' ? record.ambientEnabled : DEFAULT_LIGHTING_SETTINGS.ambientEnabled,
    ambient: range('ambient'), ambientNight: range('ambientNight'), ambientTint: range('ambientTint'),
  };
}

export function sameLightingSettings(a: Readonly<LightingSettings>, b: Readonly<LightingSettings>): boolean {
  return a.sun === b.sun && a.moon === b.moon && a.ambientEnabled === b.ambientEnabled && a.ambient === b.ambient
    && a.ambientNight === b.ambientNight && a.ambientTint === b.ambientTint;
}

/** Ambiance multiplier for a daylight in 0..1: the daytime intensity at full day, its
 * night share at full night, nothing when switched off. Each light path scales it by its
 * own full-day power (the night share of 50 % is the former fixed day/night ratio). */
export function ambientLevel(settings: Readonly<LightingSettings>, daylight: number): number {
  if (!settings.ambientEnabled) return 0;
  const day = Math.max(0, Math.min(1, daylight));
  return settings.ambient * (settings.ambientNight + (1 - settings.ambientNight) * day);
}

/** Tint targets of the ambiance (sRGB hex; the render converts them with three's colour
 * management) and the share of the way reached at -100 % or +100 %. */
export const AMBIENT_TINT = Object.freeze({ warm: 0xffc58f, cold: 0x9dbcff, reach: .55 });

export function lightingPercentLabel(value: number): string { return `${Math.round(value * 100)} %`; }
