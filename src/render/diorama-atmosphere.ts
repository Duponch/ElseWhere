import { Color, Vector4 } from 'three/webgpu';
import { attribute, positionLocal, renderGroup, smoothstep, uniform, vec3 } from 'three/tsl';
import type { WeatherState } from '../sim/weather';
import type { World } from '../sim/types';
import { calendarTick } from '../sim/calendar';
import { eclipseLightFactor } from '../sim/eclipse';
import { sampleDaylight, sampleSeasonalDaylight, type DaylightSample } from './daylight';
import { visualCloudAppearance } from './visual-weather';

const LIGHTNING_CORE_DURATION = 42;
const NIGHT = new Color(0xaebcd8);
const DUSK = new Color(0xffdfb8);
const WHITE = new Color(0xffffff);
const WIND_TRAVEL = .045;
export const MAX_SUSPENSION_LEAN = .17;

export function dioramaLightning(tick: number, strikeCore: number | undefined): number {
  if (strikeCore === undefined) return 0;
  const age = tick * 10 - strikeCore;
  if (age < 0 || age >= LIGHTNING_CORE_DURATION) return 0;
  return (1 - age / LIGHTNING_CORE_DURATION) ** 2;
}

/** One sample for paper and cotton. Geometry consumes it on the GPU. */
export class DioramaAtmosphere {
  readonly air = uniform(new Vector4(0, 0, .32, 0)).setGroup(renderGroup);
  readonly lean = uniform(new Vector4()).setGroup(renderGroup);
  readonly cloudPigment = uniform(new Color(0xffebcc)).setGroup(renderGroup);
  readonly cottonPigment = new Color(0xffebcc);
  readonly cardboard = new Color(0xffffff);
  readonly paperPigment = uniform(this.cardboard).setGroup(renderGroup);
  private readonly wash = new Color();
  private age = NaN;
  private previous?: WeatherState['previous'];
  private current?: WeatherState['current'];
  private appearance = visualCloudAppearance();
  private tick = NaN;
  private lastX = 0;
  private lastZ = 0;
  private lastDaylight = NaN;
  private lastWarmth = NaN;
  private lastFlash = NaN;
  private washTick = NaN;
  private readonly distantLight: DaylightSample = { x: 0, y: 0, z: 0, daylight: 0, warmth: 0, sunlight: 0, moonlight: 0 };

  // One pivot covers the puffs, thread and bridle. It stays exactly on the
  // fixed rail while their shared affine lean follows the wind.
  readonly suspensionPosition = (() => {
    const slot = attribute('cloudSuspension', 'vec4');
    const growth = smoothstep(slot.w.sub(.10), slot.w.add(.10), this.air.z);
    const arm = positionLocal.sub(slot.xyz).mul(growth);
    const sway = this.lean.xy.add(this.lean.zw.mul(slot.w.sub(.5)));
    return vec3(slot.x.add(arm.x).sub(arm.y.mul(sway.x)), slot.y.add(arm.y),
      slot.z.add(arm.z).sub(arm.y.mul(sway.y)));
  })();

  reset(): void {
    this.tick = this.washTick = NaN;
    this.air.value.x = this.air.value.y = 0;
  }

  /** At the table view the normal lighting LOD may hold the two emitters.
   * Keep their expensive pass cached while the paper follows civil time. */
  distantDaylight(world: World, tick: number): DaylightSample {
    const current = Math.floor(tick / 6) * 6;
    if (current !== this.washTick) {
      this.washTick = current;
      const civil = calendarTick(world, current);
      const sample = world.climate ? sampleSeasonalDaylight(civil, this.distantLight)
        : sampleDaylight(civil, this.distantLight);
      const eclipse = eclipseLightFactor(world, current);
      sample.daylight *= eclipse;
      sample.warmth *= eclipse;
    }
    return this.distantLight;
  }

  sample(tick: number, weather: WeatherState | undefined, daylight: DaylightSample,
    strength: number, directionX: number, directionZ: number): void {
    if (tick !== this.tick) {
      const elapsed = tick - this.tick;
      const x = directionX * Math.min(2, Math.max(0, strength));
      const z = directionZ * Math.min(2, Math.max(0, strength));
      if (elapsed > 0 && elapsed < 600) {
        this.air.value.x += (x + this.lastX) * elapsed * WIND_TRAVEL * .5;
        this.air.value.y += (z + this.lastZ) * elapsed * WIND_TRAVEL * .5;
      }
      const swing = Math.sin(tick * .091);
      this.lean.value.set(x * (.034 + swing * .018), z * (.034 + swing * .018),
        -z * swing * .037, x * swing * .037);
      this.tick = tick;
      this.lastX = x;
      this.lastZ = z;
    }

    const age = Math.min(4000, weather?.ageCore ?? 4000);
    const changed = this.current !== weather?.current || this.previous !== weather?.previous || this.age !== age;
    if (changed) {
      this.current = weather?.current;
      this.previous = weather?.previous;
      this.age = age;
      this.appearance = visualCloudAppearance(weather);
      this.air.value.z = this.appearance.coverage;
    }
    const flash = dioramaLightning(tick, weather?.lastLightning?.coreTick);
    if (!changed && this.lastDaylight === daylight.daylight && this.lastWarmth === daylight.warmth
      && this.lastFlash === flash) return;
    this.lastDaylight = daylight.daylight;
    this.lastWarmth = daylight.warmth;
    this.lastFlash = flash;
    const cloud = this.cloudPigment.value.setHex(this.appearance.color);
    this.wash.copy(WHITE).lerp(NIGHT, (1 - daylight.daylight) * .28).lerp(DUSK, daylight.warmth * .19);
    cloud.multiply(this.wash).lerp(WHITE, flash * .20);
    this.cottonPigment.copy(cloud);
    this.cardboard.copy(this.wash).lerp(cloud, this.appearance.wash).multiplyScalar(1 + flash * .23);
  }
}
