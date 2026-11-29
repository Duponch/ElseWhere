import { Vector4 } from 'three/webgpu';
import { Fn, If, attribute, positionLocal, renderGroup, smoothstep, uniform, vec2, vec3, varying } from 'three/tsl';
import { DioramaAtmosphere } from './diorama-atmosphere';

/** The two slides stay inside the box and behind its permanent lower rim.
 * Coordinates are authored at their highest position; motion only lowers them. */
export const DIORAMA_SKY = {
  center: .163, sunRadius: .018, moonRadius: .021,
  sunTravel: .247, moonTravel: .235, floor: -.043,
} as const;

/** Paper clouds and the two slides move in the existing upper wall batches. */
export class DioramaSkyMotion {
  readonly offsets = uniform(new Vector4(0, 0, 0, 1)).setGroup(renderGroup);
  readonly positionNode;
  readonly pigmentNode;
  private lastElevation = NaN;
  private lastSpan = NaN;

  constructor(atmosphere = new DioramaAtmosphere()) {
    const kind = attribute('dioramaCelestial', 'float');
    this.pigmentNode = varying(kind.greaterThan(1).select(atmosphere.cloudPigment.rgb, atmosphere.paperPigment.rgb));
    this.positionNode = Fn(() => {
      const result = positionLocal.toVar();
      If(kind.greaterThan(1), () => {
        const track = attribute('dioramaCloudTrack', 'vec4');
        const normal = attribute('normal', 'vec3');
        const direction = vec2(normal.z, normal.x.negate());
        const phase = track.x.sub(track.z).add(atmosphere.air.xy.dot(direction)).mul(track.w).fract().toConst();
        const center = track.z.add(phase.div(track.w));
        const threshold = kind.sub(2);
        // The cutout closes on both sides before its centre wraps. The
        // .21 fringe also contains the widest silhouette (.165 half-width).
        const edge = smoothstep(0, .21, phase.min(phase.oneMinus()));
        const scale = smoothstep(threshold.sub(.085), threshold.add(.085), atmosphere.air.z)
          .mul(atmosphere.air.z.mul(.17).add(.83)).mul(edge);
        const u = positionLocal.xz.dot(direction);
        const shift = u.sub(track.x).mul(scale).add(center).sub(u);
        result.assign(vec3(positionLocal.x.add(direction.x.mul(shift)),
          positionLocal.y.sub(track.y).mul(scale).add(track.y), positionLocal.z.add(direction.y.mul(shift))));
      }).ElseIf(kind.notEqual(0), () => {
        const offset = kind.greaterThan(0).select(this.offsets.x, this.offsets.y);
        const y = this.offsets.w.greaterThan(0).select(positionLocal.y.add(offset).max(this.offsets.z), this.offsets.z);
        result.y.assign(y);
      });
      return result;
    })();
  }

  present(elevation: number, span: number): void {
    if (elevation === this.lastElevation && span === this.lastSpan) return;
    this.lastElevation = elevation; this.lastSpan = span;
    const sun = Math.max(0, Math.min(1, elevation * Math.SQRT2));
    const moon = Math.max(0, Math.min(1, -elevation * Math.SQRT2));
    this.offsets.value.set((sun - 1) * DIORAMA_SKY.sunTravel * span,
      (moon - 1) * DIORAMA_SKY.moonTravel * span, DIORAMA_SKY.floor * span, this.offsets.value.w);
  }
}
