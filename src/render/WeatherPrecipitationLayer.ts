import * as THREE from 'three/webgpu';
import {
  Fn, atan, cameraPosition, cross, float, hash, mix, positionLocal,
  sin, smoothstep, uint, uniform, uv, varyingProperty, vec2, vec3, attribute,
} from 'three/tsl';
import type { AnimationDetail } from './AnimationDetail';
import { fxSmoothstep } from './FxAnimationCache';
import { createRoomLayout } from './room-layout';

const CELL_SIZE = 2;
const FIELD_BOTTOM = 1.7;
const PLAYABLE_DETAIL_HEIGHT = 12;
const PHASE_PERIOD = 8;
const OVERVIEW_PARTICLES = 448;

export function precipitationFieldHeight(width: number, height: number): number {
  const { rig } = createRoomLayout(width, height);
  return Math.max(.8, rig.baseY + rig.rise - FIELD_BOTTOM);
}

function wrap(value: number, period: number): number {
  return ((value % period) + period) % period;
}
/** Same uint PCG as Three's native hash node. The CPU only needs fixed
 * particle roots to compact a mixed-depth perspective draw. */
export function precipitationHash(seed:number):number {
  const state=(Math.imul(seed>>>0,747796405)+2891336453)>>>0;
  const word=Math.imul((state>>>( (state>>>28)+4 ))^state,277803737)>>>0;
  return Math.fround((((word>>>22)^word)>>>0)* (1/4294967296));
}

/** Core rain includes snow for fire extinction; the picture replaces it. */
export function precipitationShares(rainRate: number, snowRate: number): { rain: number; snow: number } {
  const snow = THREE.MathUtils.clamp(snowRate / .8, 0, 1);
  return { rain: THREE.MathUtils.clamp(rainRate - snow, 0, 1), snow };
}

export interface PrecipitationPresentation {
  seed: number;
  tick: number;
  rainRate: number;
  snowRate: number;
  camera: THREE.OrthographicCamera | THREE.PerspectiveCamera;
  target: THREE.Vector3;
  strength: number;
  directionX: number;
  directionZ: number;
  daylight: number;
}

function gcd(a: number, b: number): number {
  while (b) [a, b] = [b, a % b];
  return a;
}

/** One stable slot in each 2 × 2 block. A coprime stride spreads every
 * intensity prefix across the whole map instead of filling its first rows. */
export function precipitationMapLayout(width: number, height: number): { columns: number; capacity: number; stride: number } {
  const columns = Math.ceil(width / CELL_SIZE);
  const capacity = columns * Math.ceil(height / CELL_SIZE);
  let stride = Math.max(1, Math.round(capacity * .61803398875));
  while (gcd(stride, capacity) !== 1) stride++;
  return { columns, capacity, stride };
}

/** The classification anchors lie in a fixed rectangle. Depth
 * is affine, so its corner extrema bound every particle without scanning.
 * A conservative arithmetic margin leaves boundary/mixed fields to the
 * exact per-anchor classifier; behind and distant corners cannot be mixed. */
export function precipitationGlobalDetail(detail:AnimationDetail,width:number,height:number,
  anchorY=PLAYABLE_DETAIL_HEIGHT):-1|0|1|2 {
  const settings=detail.settings;if(!settings.enabled)return 0;
  if(detail.perspective.value<.5)return detail.classify(0,anchorY,0);
  const v=detail.viewDepth.value,x0=-.5,x1=width-.5,z0=-.5,z1=height-.5,y=anchorY;
  const min=v.x*(v.x<0?x1:x0)+v.y*y+v.z*(v.z<0?z1:z0)+v.w;
  const max=v.x*(v.x<0?x0:x1)+v.y*y+v.z*(v.z<0?z0:z1)+v.w;
  const margin=8*Number.EPSILON*(Math.abs(v.x)*Math.max(Math.abs(x0),Math.abs(x1))+Math.abs(v.y*y)+Math.abs(v.z)*Math.max(Math.abs(z0),Math.abs(z1))+Math.abs(v.w));
  const lower=min-margin,upper=max+margin;
  if(upper<=0)return 2;
  if(lower<=0)return -1;
  const projection=detail.projectionScale.value;
  if(settings.farPixels>0&&projection/lower<settings.farPixels)return 2;
  if(projection/upper>=settings.nearPixels)return 0;
  return -1;
}

function precipitationGeometry(): THREE.InstancedBufferGeometry {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([
    -.5, -.5, 0, .5, -.5, 0, -.5, .5, 0, .5, .5, 0,
  ], 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2));
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  geometry.instanceCount = 0;
  return geometry;
}

/** One textureless draw. The GPU places particles inside the fixed map volume
 * and animates/recycles them independently of pan, orbit and zoom. */
export class WeatherPrecipitationLayer {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.MeshBasicNodeMaterial>;
  private readonly geometry = precipitationGeometry();
  private readonly material = new THREE.MeshBasicNodeMaterial({
    color: 0xffffff, transparent: true, depthWrite: false,
    side: THREE.DoubleSide, forceSinglePass: true, toneMapped: false,
  });
  private readonly dimensions = uniform(new THREE.Vector2(32, 32));
  private readonly inverseDimensions = uniform(new THREE.Vector2(1 / 32, 1 / 32));
  private readonly columns = uniform(16);
  private readonly capacity = uniform(256);
  private readonly stride = uniform(159);
  private readonly seed = uniform(0);
  private readonly rainPhase = uniform(0);
  private readonly snowPhase = uniform(0);
  private readonly snowFraction = uniform(0);
  private readonly wind = uniform(new THREE.Vector2());
  private readonly daylight = uniform(1);
  private readonly perspective = uniform(0);
  private readonly fieldHeight = uniform(24);
  private readonly fadeTop = uniform(23.2);
  private readonly particleScale = uniform(1);
  private anchorY = PLAYABLE_DETAIL_HEIGHT;
  private rainStep = 1.15 / 24;
  private snowStep = .12 / 24;
  private mapCapacity = 256;
  private overviewCapacity = 51;
  private roots=new Float32Array(0);
  private rootSeed=NaN;
  private identitySlots=true;
  private lastCompactCount = -1;
  private readonly lastCompactView = new THREE.Vector4();
  private lastCompactProjection = NaN;
  private lastCompactFar = NaN;

  constructor(private readonly detail?:AnimationDetail) {
    const kind = varyingProperty('float', 'weatherParticleKind');
    const ink = varyingProperty('float', 'weatherParticleInk');
    const visible = varyingProperty('float', 'weatherParticleVisible');
    const worldXZ = varyingProperty('vec2', 'weatherParticleWorldXZ');
    const sampledDaylight=varyingProperty('float','weatherParticleDaylight');
    this.material.positionNode = Fn(() => {
      sampledDaylight.assign(this.daylight);
      const slot = uint(attribute('fxSlot','float')).mul(uint(this.stride)).mod(uint(this.capacity));
      const cellX = float(slot.mod(uint(this.columns)));
      const cellZ = float(slot.div(uint(this.columns)));
      const key = uint(cellX).mul(uint(73856093))
        .bitXor(uint(cellZ).mul(uint(19349663)))
        .bitXor(uint(this.seed).mul(uint(83492791)));
      const rootX = cellX.mul(CELL_SIZE).add(hash(key.add(uint(11)))
        .mul(this.dimensions.x.sub(cellX.mul(CELL_SIZE)).min(CELL_SIZE)));
      const rootZ = cellZ.mul(CELL_SIZE).add(hash(key.add(uint(23)))
        .mul(this.dimensions.y.sub(cellZ.mul(CELL_SIZE)).min(CELL_SIZE)));
      const snow = hash(key.add(uint(37))).lessThan(this.snowFraction);
      kind.assign(snow.select(1, 0));
      ink.assign(hash(key.add(uint(53))));
      // Each speed is a multiple of 1/8, so the normalized phase wraps
      // seamlessly every eight falls, regardless of the height of the rig.
      const speed = hash(key.add(uint(89))).mul(4).floor().mul(.125).add(.875);
      const phase = snow.select(this.snowPhase, this.rainPhase);
      // fract(x) = x - floor(x), so one normalized wrap also handles negative
      // phase and wind offsets on both WebGPU and WebGL without a second mod.
      const height = hash(key.add(uint(97)))
        .sub(phase.mul(speed)).fract().mul(this.fieldHeight);
      const y = height.add(FIELD_BOTTOM);
      const drift = this.wind.mul(this.fieldHeight.sub(height)).mul(snow.select(.27, .13));
      const wrappedX = rootX.add(drift.x).mul(this.inverseDimensions.x)
        .fract().mul(this.dimensions.x);
      const wrappedZ = rootZ.add(drift.y).mul(this.inverseDimensions.y)
        .fract().mul(this.dimensions.y);
      const center = vec3(wrappedX.sub(.5), y, wrappedZ.sub(.5));
      const edge = wrappedX.min(this.dimensions.x.sub(wrappedX))
        .min(wrappedZ).min(this.dimensions.y.sub(wrappedZ));
      visible.assign(smoothstep(0, .8, height)
        .mul(float(1).sub(smoothstep(this.fadeTop, this.fieldHeight, height)))
        .mul(smoothstep(0, .6, edge)));
      const toward = cameraPosition.sub(center);
      const horizontalDistance = toward.xz.length();
      const distance = horizontalDistance.max(.001);
      const cameraRight = horizontalDistance.greaterThan(.001).select(
        vec3(toward.z.negate().div(distance), 0, toward.x.div(distance)), vec3(1, 0, 0));
      const facing = toward.length().greaterThan(.001).select(
        toward.div(toward.length().max(.001)), vec3(0, 1, 0));
      const snowUp = cross(cameraRight, facing).normalize();
      // The world-space particle drifts .13 wind units for every unit it
      // falls. Give its ink stroke exactly that trajectory in both cameras.
      const rainUp = vec3(this.wind.x.mul(-.13), 1, this.wind.y.mul(-.13)).normalize();
      const rainAcross = cross(facing, rainUp),acrossLength=rainAcross.length();
      const rainRight = acrossLength.greaterThan(.001).select(
        rainAcross.div(acrossLength.max(.001)),cameraRight);
      const right = snow.select(cameraRight,rainRight);
      const up = snow.select(snowUp,rainUp);
      const nearScale = mix(float(1), smoothstep(2, 8, distance).max(.001), this.perspective);
      const projectionScale = snow.select(mix(float(1), float(.58), this.perspective), float(1));
      const widthScale = snow.select(this.particleScale, this.particleScale.mul(2).sub(1));
      const width = snow.select(float(.30).add(ink.mul(.12)),
        float(.11).add(ink.mul(.045))).mul(nearScale).mul(projectionScale).mul(widthScale);
      const length = snow.select(float(.30).add(ink.mul(.12)),
        float(.68).add(ink.mul(.32))).mul(nearScale).mul(projectionScale).mul(this.particleScale);
      const point = center.add(right.mul(positionLocal.x.mul(width)))
        .add(up.mul(positionLocal.y.mul(length)));
      worldXZ.assign(point.xz);
      return point;
    })();
    const pigmentPixel = uv().sub(vec2(.5));
    const paperGrain = sin(pigmentPixel.x.mul(93).add(ink.mul(29)))
      .mul(sin(pigmentPixel.y.mul(117).sub(ink.mul(17))));
    this.material.colorNode = mix(vec3(.64, .75, .84), vec3(.965, .947, .907), kind)
      .mul(float(.80).add(sampledDaylight.mul(.20)))
      .mul(paperGrain.mul(.11).add(.89));
    this.material.opacityNode = Fn(() => {
      const pixel = uv().sub(vec2(.5));
      // Uneven, tapered ink stroke rather than a rectangular rain quad.
      const wobble = sin(pixel.y.mul(17).add(ink.mul(11))).mul(.055);
      const strokeDistance = pixel.x.sub(wobble).abs();
      const strokeWidth = float(.16).add(sin(pixel.y.mul(13).add(ink.mul(7))).mul(.035))
        .add(sin(pixel.y.mul(59).sub(ink.mul(31))).mul(.025));
      const rain = float(1).sub(smoothstep(strokeWidth, strokeWidth.add(.10), strokeDistance))
        .mul(smoothstep(-.49, -.34, pixel.y))
        .mul(float(1).sub(smoothstep(.32, .50, pixel.y))).mul(.78);
      // Ragged paper/pastel disc with a translucent edge and pale centre.
      const angle = atan(pixel.y, pixel.x);
      const radius = pixel.length();
      const edge = float(.43).add(sin(angle.mul(7).add(ink.mul(13))).mul(.027))
        .add(sin(angle.mul(11).sub(ink.mul(9))).mul(.016));
      const snow = float(1).sub(smoothstep(edge.sub(.07), edge.add(.025), radius))
        .mul(float(.70).add(float(1).sub(smoothstep(.16, .38, radius)).mul(.23)));
      const chalk = paperGrain.mul(.16).add(.84);
      const inside = worldXZ.x.greaterThanEqual(-.5).and(worldXZ.x.lessThan(this.dimensions.x.sub(.5)))
        .and(worldXZ.y.greaterThanEqual(-.5)).and(worldXZ.y.lessThan(this.dimensions.y.sub(.5)));
      return mix(rain, snow, kind).mul(chalk).mul(visible).mul(inside.select(1, 0))
        .mul(float(.52).add(sampledDaylight.mul(.32)));
    })();
    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.mesh.name = 'weather-precipitation';
    this.mesh.castShadow = this.mesh.receiveShadow = false;
    // Shader-driven vertices lie outside the static quad's CPU bounds.
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
    this.mesh.visible = false;
    this.configureMap(32, 32);
  }

  configureMap(width: number, height: number): void {
    const layout = precipitationMapLayout(width, height);
    const heightAboveGround = precipitationFieldHeight(width, height);
    this.fieldHeight.value = heightAboveGround;
    this.fadeTop.value = heightAboveGround - .8;
    // At a low camera angle the upper half of the rig can be behind the eye
    // while precipitation at ground level is still visible in the play area.
    this.anchorY = Math.min(PLAYABLE_DETAIL_HEIGHT, FIELD_BOTTOM + heightAboveGround * .5);
    this.rainStep = 1.15 / heightAboveGround;
    this.snowStep = .12 / heightAboveGround;
    this.dimensions.value.set(width, height);
    this.inverseDimensions.value.set(1 / width, 1 / height);
    this.columns.value = layout.columns;
    this.capacity.value = layout.capacity;
    this.stride.value = layout.stride;
    this.mapCapacity = layout.capacity;
    this.overviewCapacity = Math.min(OVERVIEW_PARTICLES, Math.max(12, Math.round(layout.capacity * .20)));
    this.roots=new Float32Array(layout.capacity*2);this.rootSeed=NaN;
    this.geometry.setAttribute('fxSlot',new THREE.InstancedBufferAttribute(new Float32Array(layout.capacity),1).setUsage(THREE.StaticDrawUsage));
    const slots=this.geometry.getAttribute('fxSlot') as THREE.InstancedBufferAttribute;for(let i=0;i<layout.capacity;i++)slots.setX(i,i);slots.needsUpdate=true;
    this.identitySlots=true;
    this.reset();
  }

  reset(): void {
    this.geometry.instanceCount = 0;
    this.mesh.visible = false;
    this.lastCompactCount=-1;
  }

  present({ seed, tick, rainRate, snowRate, camera, strength, directionX, directionZ, daylight }: PrecipitationPresentation): void {
    const shares = precipitationShares(rainRate, snowRate);
    const amount = Math.min(1, shares.rain + shares.snow);
    if (amount <= 0) { if(this.mesh.visible)this.reset();this.geometry.instanceCount = 0; this.mesh.visible = false; return; }
    this.seed.value = seed;
    this.rainPhase.value = wrap(tick * this.rainStep, PHASE_PERIOD);
    this.snowPhase.value = wrap(tick * this.snowStep, PHASE_PERIOD);
    this.snowFraction.value = shares.snow / amount;
    this.wind.value.set(directionX, directionZ).multiplyScalar(THREE.MathUtils.clamp(strength, 0, 2));
    this.daylight.value = THREE.MathUtils.clamp(daylight, 0, 1);
    this.perspective.value = camera instanceof THREE.PerspectiveCamera ? 1 : 0;
    const count=Math.max(1,Math.round(this.mapCapacity*amount*.82));
    // Full detail is the native uniform graph. Only returning from a compact
    // stream needs an identity-slot rewrite; steady OFF has no particle work.
    this.particleScale.value=1;
    if(!this.detail||!this.detail.settings.enabled){this.presentPrefix(count);return;}
    if (this.detail.perspective.value === 0) {
      const pixels = this.detail.projectionScale.value;
      const far = this.detail.settings.farPixels;
      // A coarse, sparse prefix keeps precipitation legible from the table.
      // Fade the prefix into the native density as a view enters the map.
      const blend = far > 0 ? fxSmoothstep(far * .8, far * 1.5, pixels) : 1;
      const overview = Math.min(count, Math.ceil(this.overviewCapacity * amount));
      const visibleCount = far > 0 && pixels < 1 ? 0 : Math.round(overview + (count - overview) * blend);
      this.particleScale.value = 1 + (1 - blend) * (THREE.MathUtils.clamp(5 / pixels, 1, 3.5) - 1);
      this.presentPrefix(visibleCount);
      return;
    }
    const global=precipitationGlobalDetail(this.detail,this.dimensions.value.x,this.dimensions.value.y,this.anchorY);
    if(global===2){
      const view = this.detail.viewDepth.value;
      const depth = view.x * (this.dimensions.value.x * .5 - .5) + view.y * this.anchorY
        + view.z * (this.dimensions.value.y * .5 - .5) + view.w;
      const pixels = depth > 0 ? this.detail.projectionScale.value / depth : 0;
      const overview = pixels >= 1 ? Math.min(count, Math.ceil(this.overviewCapacity * amount)) : 0;
      if (overview) this.particleScale.value = THREE.MathUtils.clamp(5 / pixels, 1, 3.5);
      this.presentPrefix(overview);
      return;
    }
    if(global===0){this.presentPrefix(count);return;}
    this.presentCompact(seed,count,this.detail);
  }

  private presentCompact(seed:number,count:number,detail:AnimationDetail):void {
    const view = detail.viewDepth.value, projection = detail.projectionScale.value, far = detail.settings.farPixels;
    if (seed === this.rootSeed && count === this.lastCompactCount && this.lastCompactView.equals(view)
      && projection === this.lastCompactProjection && far === this.lastCompactFar) return;
    this.lastCompactCount = count;
    this.lastCompactView.copy(view);
    this.lastCompactProjection = projection;
    this.lastCompactFar = far;
    if (seed !== this.rootSeed) {
      this.rootSeed = seed;
      for (let row = 0; row < this.mapCapacity; row++) {
        const slot = (row * this.stride.value) % this.mapCapacity;
        const cx = slot % this.columns.value, cz = Math.floor(slot / this.columns.value);
        const key = (Math.imul(cx, 73856093) ^ Math.imul(cz, 19349663) ^ Math.imul(seed, 83492791)) >>> 0;
        this.roots[row * 2] = cx * CELL_SIZE + precipitationHash(key + 11) * Math.min(CELL_SIZE, this.dimensions.value.x - cx * CELL_SIZE);
        this.roots[row * 2 + 1] = cz * CELL_SIZE + precipitationHash(key + 23) * Math.min(CELL_SIZE, this.dimensions.value.y - cz * CELL_SIZE);
      }
    }
    const slots = this.geometry.getAttribute('fxSlot') as THREE.InstancedBufferAttribute;
    let visibleCount = 0, dirty = false;
    for (let row = 0; row < count; row++) {
      if (detail.classify(this.roots[row * 2]! - .5, this.anchorY, this.roots[row * 2 + 1]! - .5) === 2) continue;
      if (slots.getX(visibleCount) !== row) {
        slots.setX(visibleCount, row);
        dirty = true;
      }
      visibleCount++;
    }
    if (dirty) { slots.needsUpdate = true; this.identitySlots = false; }
    this.geometry.instanceCount = visibleCount;
    this.mesh.visible = visibleCount > 0;
  }

  private presentPrefix(count: number): void {
    // Zero draws leave the previous stream alone until there are slots to draw.
    if (count > 0 && !this.identitySlots) {
      const slots = this.geometry.getAttribute('fxSlot') as THREE.InstancedBufferAttribute;
      for (let i = 0; i < this.mapCapacity; i++) slots.setX(i, i);
      slots.needsUpdate = true;
      this.identitySlots = true;
    }
    this.lastCompactCount = -1;
    this.geometry.instanceCount = count;
    this.mesh.visible = count > 0;
  }

  prepareForCompile(): () => void {
    const visible = this.mesh.visible, count = this.geometry.instanceCount;
    this.mesh.visible = true;
    this.geometry.instanceCount = 1;
    return () => { this.mesh.visible = visible; this.geometry.instanceCount = count; };
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.geometry.dispose();
    this.material.dispose();
    this.roots=new Float32Array(0);
  }
}
