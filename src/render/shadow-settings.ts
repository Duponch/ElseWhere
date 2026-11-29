export type ShadowFrequency = 0 | 30 | 60 | 120;
export type ShadowResolution = 512 | 1024 | 2048 | 4096;
export const SHADOW_FAMILIES = [
  { id: 'trees', label: 'Arbres' }, { id: 'crops', label: 'Cultures' },
  { id: 'plants', label: 'Plantes sauvages' }, { id: 'buildings', label: 'Murs et toits' },
  { id: 'furniture', label: 'Mobilier et appareils' }, { id: 'items', label: 'Objets et piles' },
  { id: 'pawns', label: 'Personnes' }, { id: 'animals', label: 'Animaux et mécanoïdes' },
  { id: 'chunks', label: 'Fragments de roche' }, { id: 'rock', label: 'Roche naturelle' },
] as const;
export type ShadowFamily = typeof SHADOW_FAMILIES[number]['id'];
export interface ShadowSettings {
  frequency: ShadowFrequency;
  resolution: ShadowResolution;
  casters?: Readonly<Partial<Record<ShadowFamily, boolean>>>;
}

export function castsFamily(settings: ShadowSettings, family: ShadowFamily): boolean {
  return settings.casters?.[family] ?? (family !== 'crops');
}

export const SHADOW_PREFERENCE_KEY = 'lisiere.presentation.shadows.v1';
export const DEFAULT_SHADOW_SETTINGS: Readonly<ShadowSettings> = Object.freeze({ frequency: 60, resolution: 2048 });
export const SHADOW_FREQUENCY_OPTIONS = [
  { value: 30, label: '30 Hz' }, { value: 60, label: '60 Hz' },
  { value: 120, label: '120 Hz' }, { value: 0, label: 'À chaque image' },
] as const;
export const SHADOW_RESOLUTION_OPTIONS = [
  { value: 512, label: '512' }, { value: 1024, label: '1024' },
  { value: 2048, label: '2048' }, { value: 4096, label: '4096' },
] as const;

/** Presentation preference only. Each malformed field uses its own default. */
export function parseShadowSettings(value: unknown): ShadowSettings {
  if (typeof value === 'string') {
    try { value = JSON.parse(value); } catch { return { ...DEFAULT_SHADOW_SETTINGS }; }
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { ...DEFAULT_SHADOW_SETTINGS };
  const record = value as Record<string, unknown>;
  const input = record.casters;
  const casters: Partial<Record<ShadowFamily, boolean>> = {};
  if (input && typeof input === 'object' && !Array.isArray(input)) {
    const fields = input as Record<string, unknown>;
    for (const { id } of SHADOW_FAMILIES) {
      const choice = fields[id];
      if (typeof choice === 'boolean' && choice !== castsFamily(DEFAULT_SHADOW_SETTINGS, id)) casters[id] = choice;
    }
  }
  return {
    frequency: SHADOW_FREQUENCY_OPTIONS.some(option => option.value === record.frequency)
      ? record.frequency as ShadowFrequency : DEFAULT_SHADOW_SETTINGS.frequency,
    resolution: SHADOW_RESOLUTION_OPTIONS.some(option => option.value === record.resolution)
      ? record.resolution as ShadowResolution : DEFAULT_SHADOW_SETTINGS.resolution,
    ...(Object.keys(casters).length ? { casters } : {}),
  };
}
