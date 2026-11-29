import type { WeatherKind } from '../sim/weather-definitions';
import type { WeatherState } from '../sim/weather';

type CloudStyle = Readonly<{ coverage: number; freeCoverage: number; opacity: number; color: number; wash: number }>;

/** Artistic sky coverage for the eight V87 Core weather states. This table has
 * no effect on weather weights, light, temperature, wind power or saves. */
const CLOUD_STYLE: Readonly<Record<WeatherKind, CloudStyle>> = {
  clear: { coverage: .32, freeCoverage: .24, opacity: .98, color: 0xffebcc, wash: .10 },
  fog: { coverage: .76, freeCoverage: .70, opacity: .98, color: 0xd5d9d7, wash: .42 },
  rain: { coverage: .88, freeCoverage: .88, opacity: .99, color: 0xaebbc4, wash: .28 },
  'dry-thunderstorm': { coverage: .94, freeCoverage: .94, opacity: .99, color: 0xa5a0ab, wash: .31 },
  'rainy-thunderstorm': { coverage: 1, freeCoverage: 1, opacity: 1, color: 0x8996a8, wash: .38 },
  'foggy-rain': { coverage: .96, freeCoverage: .97, opacity: .99, color: 0xbdc8c8, wash: .40 },
  'snow-gentle': { coverage: .69, freeCoverage: .80, opacity: .99, color: 0xf0eeea, wash: .15 },
  'snow-hard': { coverage: .95, freeCoverage: .97, opacity: 1, color: 0xd9e0e7, wash: .26 },
};

const clamp01 = (value: number): number => Math.max(0, Math.min(1, value));
const blend = (a: number, b: number, t: number): number => a + (b - a) * t;

function blendColor(a: number, b: number, t: number): number {
  let result = 0;
  for (const shift of [16, 8, 0]) {
    const channel = Math.round(blend((a >>> shift) & 255, (b >>> shift) & 255, t));
    result |= channel << shift;
  }
  return result;
}

/** Uses the same 4,000 Core tick transition as V87 weather coefficients. */
export function visualCloudAppearance(weather?: Pick<WeatherState, 'current' | 'previous' | 'ageCore'>): CloudStyle {
  if (!weather) return CLOUD_STYLE.clear;
  const previous = CLOUD_STYLE[weather.previous], current = CLOUD_STYLE[weather.current];
  const transition = clamp01(weather.ageCore / 4000);
  if (previous === current || transition === 1) return current;
  if (transition === 0) return previous;
  return {
    coverage: blend(previous.coverage, current.coverage, transition),
    freeCoverage: blend(previous.freeCoverage, current.freeCoverage, transition),
    opacity: blend(previous.opacity, current.opacity, transition),
    color: blendColor(previous.color, current.color, transition),
    wash: blend(previous.wash, current.wash, transition),
  };
}

function hash01(value: number): number {
  let x = value | 0;
  x = Math.imul(x ^ x >>> 16, 0x7feb352d);
  x = Math.imul(x ^ x >>> 15, 0x846ca68b);
  return ((x ^ x >>> 16) >>> 0) / 4294967296;
}

/** Shared visual wind bearing in the XZ plane. Fractional confirmed ticks are
 * accepted; no wall clock or gameplay RNG is read. The slow sway is continuous
 * through pauses, speed changes and save reloads. */
export function visualWindDirection(seed: number, tick: number): { x: number; z: number } {
  const base = hash01(seed ^ 0x53b9a0d7) * Math.PI * 2;
  const phase = hash01(seed ^ 0x6ac17e39) * Math.PI * 2;
  const angle = base + Math.sin(tick / 7300 + phase) * .22 + Math.sin(tick / 19800 + phase * 1.7) * .09;
  return { x: Math.cos(angle), z: Math.sin(angle) };
}
