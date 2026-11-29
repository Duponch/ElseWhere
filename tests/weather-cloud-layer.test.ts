// cloudScreenMask/cloudViewOpacity checks below preserve historical pure math only.
// V350 live visibility uses a shared fragment mask, never whole-cloud camera opacity.
import { expect, test } from 'vitest';
import { InterleavedBufferAttribute, Matrix4, OrthographicCamera, PerspectiveCamera, Quaternion, Vector3 } from 'three/webgpu';
import { CLOUD_CLEAR_RADIUS, CLOUD_CLEAR_SOFT_EDGE, WeatherCloudLayer, cloudScreenMask, cloudViewOpacity } from '../src/render/WeatherCloudLayer';
import { visualCloudAppearance, visualWindDirection } from '../src/render/visual-weather';
import { dioramaLightning, DioramaAtmosphere, MAX_SUSPENSION_LEAN } from '../src/render/diorama-atmosphere';
import { sampleDaylight } from '../src/render/daylight';
import { newWeatherState } from '../src/sim/weather';
import { WEATHER_KINDS } from '../src/sim/weather-definitions';

const target = new Vector3(15.5, 0, 15.5);
const lowCamera = () => {
  const camera = new PerspectiveCamera(45, 1.6, .1, 2000);
  camera.position.set(15.5, 4, 35.5);
  camera.lookAt(target);
  return camera;
};

test('one confirmed clock drives the paper wash, drift and bridles without wall time', () => {
  const air = new DioramaAtmosphere(), weather = newWeatherState(17);
  const daylight = sampleDaylight(0, { x: 0, y: 0, z: 0, daylight: 1, warmth: 0, sunlight: 0, moonlight: 0 });
  const sample = (tick: number, x = 1, z = 0) => air.sample(tick, weather, daylight, 2, x, z);
  sample(0);
  const clear = air.cloudPigment.value.clone();
  weather.current = 'rainy-thunderstorm';
  weather.ageCore = 2000;
  sample(60);
  expect(air.air.value.x).toBeGreaterThan(0);
  expect(air.air.value.y).toBe(0);
  expect(air.air.value.z).toBeCloseTo(.66);
  expect(air.cloudPigment.value.r).toBeLessThan(clear.r);
  const held = air.air.value.toArray();
  sample(60, 0, -1);
  expect(air.air.value.toArray()).toEqual(held);
  sample(120, 0, -1);
  expect(air.air.value.y).toBeLessThan(0);
  for (let tick = 121; tick < 300; tick++) {
    sample(tick, Math.SQRT1_2, -Math.SQRT1_2);
    const { x, y, z, w } = air.lean.value;
    expect(Math.max(Math.abs(x - z * .5), Math.abs(x + z * .5),
      Math.abs(y - w * .5), Math.abs(y + w * .5))).toBeLessThan(MAX_SUSPENSION_LEAN);
  }
  weather.lastLightning = { x: 0, z: 0, coreTick: 3000 };
  sample(299); const before = air.cardboard.r;
  sample(300); expect(air.cardboard.r).toBeGreaterThan(before);
  sample(305); expect(air.cardboard.r).toBe(before);
  expect(dioramaLightning(299, 3000)).toBe(0);
  expect(dioramaLightning(302, 3000)).toBeGreaterThan(0);
  expect(dioramaLightning(310, 3000)).toBe(0);
  air.reset(); sample(1);
  expect(air.air.value.x).toBe(0);
  expect(air.air.value.y).toBe(0);
});

// Independent uint reference for the coefficients baked at seed adoption.
function shapeHash(seed: number): number {
  let state = seed | 0;
  state = Math.imul(state ^ (state >>> 16), 0x7feb352d);
  state = Math.imul(state ^ (state >>> 15), 0x846ca68b);
  return ((state ^ (state >>> 16)) >>> 0) / 4294967296;
}

function cloudCoefficients(seed: number, instance: number) {
  const key = seed ^ Math.imul(instance + 1, 0x9e3779b1);
  const draw = (salt: number) => shapeHash(key ^ Math.imul(salt, 0x6d2b79f5));
  const profile = [1, 2, 3, 4].map(salt => Math.fround(draw(salt) * 2 - 1));
  const assembly = [1, Math.fround(.76 + draw(5) * .48),
    draw(9) < .30 ? 0 : Math.fround(.76 + draw(6) * .48),
    draw(7) < .30 ? 0 : Math.fround(.72 + draw(8) * .42)];
  const offset = [Math.fround((draw(11) - .5) * .40), Math.fround((draw(12) - .5) * .24), Math.fround((draw(13) - .5) * .44)];
  return { profile, assembly, offset };
}

function cloudVertex(layer: WeatherCloudLayer, coefficients: ReturnType<typeof cloudCoefficients>, vertex: number, matrix: Matrix4, point: Vector3): Vector3 {
  const geometry = layer.mesh.geometry, positions = geometry.getAttribute('position'), lobes = geometry.getAttribute('aCloudLobe');
  const { profile, assembly, offset } = coefficients;
  const lobe = lobes.getW(vertex), scale = assembly[lobe]!;
  const x = positions.getX(vertex), y = positions.getY(vertex), z = positions.getZ(vertex);
  const px = lobes.getX(vertex), py = lobes.getY(vertex), pz = lobes.getZ(vertex);
  // Rebuild contour basis from the undeformed vertex, rather than borrowing
  // the GPU attribute that this oracle must check (including wash vertices).
  const angle = Math.atan2(z - pz, x - px), ring = Math.max(.55, Math.min(1, .78 + (y - py) * .20));
  const contour = [Math.cos(angle) * .60 * ring, Math.sin(angle) * .60 * ring,
    Math.cos(angle * 2 + y - py) * .40 * ring, Math.sin(angle * 3 - y + py) * .35 * ring].map(Math.fround);
  const radial = 1 + contour.reduce((sum, value, i) => sum + value * profile[i]!, 0) * .14;
  point.set((x - px) * scale * radial + px * scale + offset[0]! * (lobe - 2) * .35 * scale,
    (y - py) * scale * (1 + profile[1]! * .14) + py + offset[1]! * lobe * .4,
    (z - pz) * scale * radial + pz * scale + offset[2]! * lobe * .3 * scale);
  return point.applyMatrix4(matrix);
}

test('nuages V87 : huit états, transition Core et direction de vent visuelle pure', () => {
  expect(WEATHER_KINDS).toHaveLength(8);
  expect(WEATHER_KINDS).not.toContain('overcast');
  const clearSky = visualCloudAppearance({ current: 'clear', previous: 'clear', ageCore: 4000 });
  const stormSky = visualCloudAppearance({ current: 'rainy-thunderstorm', previous: 'rainy-thunderstorm', ageCore: 4000 });
  expect((clearSky.color >>> 16) & 255).toBeGreaterThan(clearSky.color & 255);
  expect((stormSky.color >>> 16) & 255).toBeLessThan(stormSky.color & 255);
  expect(stormSky.color).toBeLessThan(clearSky.color);
  expect(WEATHER_KINDS.map(kind => visualCloudAppearance({ current: kind, previous: kind, ageCore: 4000 }).freeCoverage))
    .toEqual([.24, .70, .88, .94, 1, .97, .80, .97]);
  for (const kind of ['rain', 'foggy-rain', 'rainy-thunderstorm', 'snow-hard'] as const)
    expect(visualCloudAppearance({ current: kind, previous: kind, ageCore: 4000 }).coverage).toBeGreaterThan(clearSky.coverage * 2.5);
  for (const kind of WEATHER_KINDS) {
    const appearance = visualCloudAppearance({ current: kind, previous: kind, ageCore: 4000 });
    expect(appearance.coverage).toBeGreaterThan(0);
    expect(appearance.coverage).toBeLessThanOrEqual(1);
    expect(appearance.opacity).toBeGreaterThan(0);
  }
  const start = visualCloudAppearance({ current: 'rain', previous: 'clear', ageCore: 0 });
  const middle = visualCloudAppearance({ current: 'rain', previous: 'clear', ageCore: 2000 });
  const end = visualCloudAppearance({ current: 'rain', previous: 'clear', ageCore: 4000 });
  expect(middle.coverage).toBeCloseTo((start.coverage + end.coverage) / 2);
  expect(middle.freeCoverage).toBeCloseTo((start.freeCoverage + end.freeCoverage) / 2);
  expect(middle.opacity).toBeCloseTo((start.opacity + end.opacity) / 2);

  const direction = visualWindDirection(12345, 901.25);
  expect(visualWindDirection(12345, 901.25)).toEqual(direction);
  expect(Math.hypot(direction.x, direction.z)).toBeCloseTo(1, 12);
  const next = visualWindDirection(12345, 901.5);
  expect(Math.hypot(next.x - direction.x, next.z - direction.z)).toBeLessThan(.001);
  expect(visualWindDirection(54321, 901.25)).not.toEqual(direction);
});

test('historique : ancien trou central circulaire en pixels', () => {
  expect(CLOUD_CLEAR_RADIUS).toBe(.31);
  expect(CLOUD_CLEAR_RADIUS + CLOUD_CLEAR_SOFT_EDGE).toBeCloseTo(.39);
  for (const [width, height] of [[1600, 900], [900, 1600], [900, 900]]) {
    const short = Math.min(width, height), cx = width / 2, cy = height / 2;
    expect(cloudScreenMask(cx, cy, width, height)).toBe(0);
    expect(cloudScreenMask(cx + short * CLOUD_CLEAR_RADIUS * .99, cy, width, height)).toBe(0);
    expect(cloudScreenMask(cx, cy + short * CLOUD_CLEAR_RADIUS * .99, width, height)).toBe(0);
    expect(cloudScreenMask(cx + short * (CLOUD_CLEAR_RADIUS + CLOUD_CLEAR_SOFT_EDGE / 2), cy, width, height)).toBeCloseTo(.5);
    expect(cloudScreenMask(cx, cy + short * (CLOUD_CLEAR_RADIUS + CLOUD_CLEAR_SOFT_EDGE / 2), width, height)).toBeCloseTo(.5);
    expect(cloudScreenMask(cx + short * (CLOUD_CLEAR_RADIUS + CLOUD_CLEAR_SOFT_EDGE), cy, width, height)).toBe(1);
  }
});

test('nuages : lot monde résident, discret en vue haute et iso sans suivre la caméra', () => {
  const layer = new WeatherCloudLayer(), camera = lowCamera();
  layer.configureMap(32, 32);
  const initial = { seed: 7123, tick: 100.5, weather: { previous: 'clear' as const, current: 'rain' as const, ageCore: 2000 },
    camera, target, strength: 1, directionX: .8, directionZ: .6 };
  const mesh = layer.mesh, geometry = mesh.geometry, material = mesh.material;
  try {
    expect(mesh.isInstancedMesh).toBe(true);
    expect(mesh.count).toBe(8);
    expect(mesh.castShadow).toBe(false);
    expect(mesh.receiveShadow).toBe(false);
    expect(mesh.frustumCulled).toBe(true);
    expect(mesh.boundingSphere!.center.x).toBe(15.5);
    expect(mesh.boundingSphere!.center.z).toBe(15.5);
    expect(material.depthWrite).toBe(false);
    expect(material.alphaTest).toBeGreaterThan(0); // alpha-zero fragments must not occlude the map's depth
    expect(material.vertexColors).toBe(true);
    expect(material.positionNode).not.toBeNull();
    expect(material.opacityNode).not.toBeNull();
    const matrixBasis = geometry.getAttribute('aCloudMatrix0');
    expect(matrixBasis).toBeInstanceOf(InterleavedBufferAttribute);
    if (!(matrixBasis instanceof InterleavedBufferAttribute)) throw new Error('Cloud matrix basis must alias its existing interleaved array.');
    expect(matrixBasis.data.array).toBe(mesh.instanceMatrix.array);
    expect(matrixBasis.data.array.byteLength).toBe(4096);
    expect(matrixBasis.data.stride).toBe(16);
    for (let column = 0; column < 3; column++) {
      const alias = geometry.getAttribute(`aCloudMatrix${column}`);
      expect(alias instanceof InterleavedBufferAttribute && alias.data === matrixBasis.data).toBe(true);
      expect(alias.count).toBe(64);
    }
    const lobeAttribute = geometry.getAttribute('aCloudLobe');
    const contourAttribute = geometry.getAttribute('aCloudContour'), paintAttribute = geometry.getAttribute('aCloudPaintUv');
    expect(lobeAttribute).toBeInstanceOf(InterleavedBufferAttribute);
    expect(contourAttribute).toBeInstanceOf(InterleavedBufferAttribute);
    expect(paintAttribute).toBeInstanceOf(InterleavedBufferAttribute);
    expect((contourAttribute as InterleavedBufferAttribute).data).toBe((lobeAttribute as InterleavedBufferAttribute).data);
    expect((paintAttribute as InterleavedBufferAttribute).data).toBe((lobeAttribute as InterleavedBufferAttribute).data);
    const positions=geometry.getAttribute('position');
    for(let vertex=0;vertex<positions.count;vertex++){
      const x=positions.getX(vertex)-lobeAttribute.getX(vertex),y=positions.getY(vertex)-lobeAttribute.getY(vertex),z=positions.getZ(vertex)-lobeAttribute.getZ(vertex);
      const angle=Math.atan2(z,x),ring=Math.max(.55,Math.min(1,.78+y*.20));
      const expected=[Math.cos(angle)*.60*ring,Math.sin(angle)*.60*ring,
        Math.cos(angle*2+y)*.40*ring,Math.sin(angle*3-y)*.35*ring];
      for(let component=0;component<4;component++)expect(contourAttribute.getComponent(vertex,component)).toBeCloseTo(expected[component]!,6);
    }
    const assemblyAttribute = geometry.getAttribute('aCloudAssembly') as InterleavedBufferAttribute;
    expect((geometry.getAttribute('aCloudProfile') as InterleavedBufferAttribute).data).toBe(assemblyAttribute.data);
    expect((geometry.getAttribute('aCloudOffset') as InterleavedBufferAttribute).data).toBe(assemblyAttribute.data);
    expect(lobeAttribute.count).toBe(geometry.getAttribute('position').count);
    expect(new Set(Array.from({ length: lobeAttribute.count }, (_, index) => lobeAttribute.getW(index)))).toEqual(new Set([0, 1, 2, 3]));
    expect(new Set(Array.from(mesh.instanceColor!.array)).size).toBeGreaterThan(20);
    expect(geometry.getAttribute('color').count).toBe(geometry.getAttribute('position').count);
    expect(geometry.getAttribute('position').count / 3).toBe(295);
    expect(new Set(Array.from(geometry.getAttribute('color').array)).size).toBeGreaterThan(12);
    expect(geometry.getAttribute('position').count * mesh.count / 3).toBeLessThan(8000);
    expect(cloudViewOpacity(camera, target)).toBeGreaterThan(.9);
    const elevationSamples = [8, 20, 32, 44, 60, 65, 80].map(degrees => {
      const radians = degrees * Math.PI / 180;
      const sample = lowCamera();
      sample.position.set(target.x, Math.sin(radians) * 40, target.z + Math.cos(radians) * 40);
      return cloudViewOpacity(sample, target);
    });
    expect(elevationSamples.slice(0, 3)).toEqual([1, 1, 1]);
    expect(elevationSamples[3]).toBeLessThan(1);
    expect(elevationSamples[3]).toBeGreaterThan(elevationSamples[4]!);
    expect(elevationSamples[4]).toBeGreaterThan(0);
    expect(elevationSamples.slice(5)).toEqual([0, 0]);
    expect(cloudViewOpacity(new PerspectiveCamera(), target)).toBe(1);
    layer.present(initial);
    expect(mesh.visible).toBe(true);
    expect(material.opacity).toBe(1);
    expect(material.maskNode).not.toBeNull();
    const maskNode=material.maskNode;
    const lowOpacity = material.opacity;
    let activeCentres = 0;
    const altitudeBands = new Set<number>();
    const matrix = new Matrix4(), position = new Vector3(), rotation = new Quaternion(), scale = new Vector3();
    const fadeAttribute = geometry.getAttribute('aCloudFade');
    for (let index = 0; index < mesh.count; index++) {
      mesh.getMatrixAt(index, matrix);
      matrix.decompose(position, rotation, scale);
      expect(position.x).toBeGreaterThanOrEqual(-.5);
      expect(position.x).toBeLessThan(31.5);
      expect(position.z).toBeGreaterThanOrEqual(-.5);
      expect(position.z).toBeLessThan(31.5);
      expect(position.y).toBeGreaterThanOrEqual(34);
      expect(position.y).toBeLessThan(54);
      altitudeBands.add(Math.floor((position.y - 34) / 7.5));
      if (scale.x > .5) activeCentres++;
    }
    expect(activeCentres).toBeGreaterThan(0);
    expect(altitudeBands.size).toBeGreaterThanOrEqual(3);
    const skyCamera = new PerspectiveCamera(45, 1.44, .1, 2000);
    skyCamera.position.set(15.5, 25, 100);
    skyCamera.lookAt(new Vector3(15.5, 22, 15.5));
    skyCamera.updateMatrixWorld();
    const isoSkyCamera = new OrthographicCamera(-24.4224, 24.4224, 16.96, -16.96, .1, 1000);
    isoSkyCamera.position.set(37.5, 50, 38.5);
    isoSkyCamera.lookAt(target);
    isoSkyCamera.updateMatrixWorld();
    const inView = (view: PerspectiveCamera | OrthographicCamera) => {
      let count = 0;
      for (let index = 0; index < mesh.count; index++) {
        if (fadeAttribute.getX(index) < .5) continue;
        mesh.getMatrixAt(index, matrix);
        projected.setFromMatrixPosition(matrix).project(view);
        if (Math.abs(projected.x) <= 1 && Math.abs(projected.y) <= 1 && Math.abs(projected.z) <= 1) count++;
      }
      return count;
    };
    const projected = new Vector3();
    expect(inView(skyCamera)).toBeGreaterThan(0);
    expect(inView(isoSkyCamera)).toBeGreaterThan(0);
    const dayColor = material.color.clone();
    layer.present({ ...initial, daylight: 0 });
    expect(material.color.equals(dayColor)).toBe(false);
    expect(material.opacity).toBe(1);
    expect(material.color.r + material.color.g + material.color.b).toBeLessThan(dayColor.r + dayColor.g + dayColor.b);
    const version = mesh.instanceMatrix.version;
    const basisVersion = matrixBasis.data.version;
    layer.present(initial);
    expect(mesh.instanceMatrix.version).toBe(version);
    expect(matrixBasis.data.version).toBe(basisVersion);
    layer.present({ ...initial, tick: 104.5 });
    expect(mesh.instanceMatrix.version).toBeGreaterThan(version);
    expect(matrixBasis.data.version).toBeGreaterThan(basisVersion);
    expect(mesh.geometry).toBe(geometry);
    expect(mesh.material).toBe(material);

    const overhead = lowCamera();
    overhead.position.set(15.5, 65, 35.5);
    overhead.lookAt(target);
    const cameraVersion = mesh.instanceMatrix.version;
    layer.present({ ...initial, camera: overhead });
    expect(mesh.visible).toBe(true);
    expect(material.opacity).toBe(lowOpacity); // opacity lives in its resident uniform, not a second multiplier
    expect(mesh.instanceMatrix.version).toBe(cameraVersion);
    const ortho = new OrthographicCamera(-20, 20, 20, -20, .1, 1000);
    ortho.position.copy(overhead.position);
    layer.present({ ...initial, camera: ortho });
    expect(mesh.visible).toBe(true);
    expect(material.opacity).toBe(1);
    expect(cloudViewOpacity(ortho, target)).toBeCloseTo(cloudViewOpacity(overhead, target), 5);
    expect(mesh.instanceMatrix.version).toBe(cameraVersion);
    ortho.zoom = 6;
    ortho.updateProjectionMatrix();
    expect(cloudViewOpacity(ortho, target)).toBe(0);
    layer.present({ ...initial, camera: ortho });
    expect(mesh.visible).toBe(true);
    expect(mesh.instanceMatrix.version).toBe(cameraVersion);
    expect(material.maskNode).toBe(maskNode);
    layer.configureMap(250, 175);
    expect(mesh.count).toBe(54);
    expect(mesh.boundingSphere!.center.x).toBe(124.5);
    expect(mesh.boundingSphere!.center.z).toBe(87);
    expect(mesh.boundingSphere!.radius).toBeGreaterThan(Math.hypot(125, 87.5));
  } finally { layer.dispose(); }
  expect(mesh.parent).toBeNull();
});

test('seeded GPU lobe vertices stay inside the map and actual frustum sphere, including recycling slots', () => {
  const layer = new WeatherCloudLayer(), camera = lowCamera(), matrix = new Matrix4(), point = new Vector3(), center = new Vector3();
  let minimumScaleSlots = 0;
  try {
    for (const [width, height] of [[32, 32], [250, 250], [250, 175]]) for (const seed of [1, 441, 0x12345679, 0xffffffff]) {
      layer.configureMap(width!, height!);
      for (const tick of [0, 599, 1198]) {
        layer.present({ seed, tick, weather: { previous: 'rainy-thunderstorm', current: 'clear', ageCore: tick ? 4000 : 0 },
          camera, target, strength: 2, directionX: 1, directionZ: -.6 });
        for (let instance = 0; instance < layer.mesh.count; instance++) {
          const coefficients = cloudCoefficients(seed, instance), geometry = layer.mesh.geometry;
          for (let component = 0; component < 4; component++) {
            expect(geometry.getAttribute('aCloudProfile').getComponent(instance, component)).toBe(coefficients.profile[component]);
            expect(geometry.getAttribute('aCloudAssembly').getComponent(instance, component)).toBe(component < 3 ? coefficients.assembly[component + 1] : 0);
            expect(geometry.getAttribute('aCloudOffset').getComponent(instance, component)).toBe(component < 3 ? coefficients.offset[component] : 0);
          }
          layer.mesh.getMatrixAt(instance, matrix);
          center.setFromMatrixPosition(matrix);
          const scale = Math.hypot(matrix.elements[0]!, matrix.elements[1]!, matrix.elements[2]!);
          if (scale < .00101) minimumScaleSlots++;
          let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, furthest = 0, reach = 0;
          for (let vertex = 0; vertex < layer.mesh.geometry.getAttribute('position').count; vertex++) {
            cloudVertex(layer, coefficients, vertex, matrix, point);
            minX = Math.min(minX, point.x); maxX = Math.max(maxX, point.x);
            minZ = Math.min(minZ, point.z); maxZ = Math.max(maxZ, point.z);
            furthest = Math.max(furthest, point.distanceTo(layer.mesh.boundingSphere!.center));
            reach = Math.max(reach, point.distanceTo(center));
          }
          expect(minX).toBeGreaterThanOrEqual(-.50001);
          expect(maxX).toBeLessThanOrEqual(width! - .49999);
          expect(minZ).toBeGreaterThanOrEqual(-.50001);
          expect(maxZ).toBeLessThanOrEqual(height! - .49999);
          expect(furthest).toBeLessThanOrEqual(layer.mesh.boundingSphere!.radius);
          // The complete seeded geometry collapses with its instance. The
          // previous world-space offset left a full-size lobe at scale .001.
          if (scale < .00101) expect(reach).toBeLessThan(.005);
        }
      }
    }
    expect(minimumScaleSlots).toBeGreaterThan(0);
  } finally { layer.dispose(); }
});

test('nuages : le vent advecte vers sa direction, la pause et le calme figent le lot', () => {
  const calm = new WeatherCloudLayer(), windy = new WeatherCloudLayer(), reloaded = new WeatherCloudLayer(), camera = lowCamera();
  const input = { seed: 441, tick: 100, weather: { previous: 'clear' as const, current: 'clear' as const, ageCore: 4000 },
    camera, target, directionX: 1, directionZ: 0 };
  try {
    calm.present({ ...input, strength: 0 });
    windy.present({ ...input, strength: 2 });
    const initial = Array.from(windy.mesh.instanceMatrix.array);
    const calmVersion = calm.mesh.instanceMatrix.version;
    calm.present({ ...input, tick: 200, strength: 0 });
    windy.present({ ...input, tick: 200, strength: 2 });
    reloaded.present({ ...input, tick: 200, strength: 2 });
    expect(calm.mesh.instanceMatrix.version).toBe(calmVersion);
    expect(Array.from(calm.mesh.instanceMatrix.array)).toEqual(initial);
    expect(Array.from(windy.mesh.instanceMatrix.array)).not.toEqual(initial);
    // Presentation drift is intentionally not in the save; a fresh layer
    // anchors at its first confirmed tick without integrating prior history.
    expect(Array.from(reloaded.mesh.instanceMatrix.array)).toEqual(initial);
    const moved = windy.mesh.instanceMatrix.array;
    let forward = 0;
    for (let index = 0; index < windy.mesh.count; index++) {
      const x = index * 16 + 12;
      if (moved[x]! - initial[x]! > .5) forward++;
    }
    expect(forward).toBeGreaterThanOrEqual(6);
    const version = windy.mesh.instanceMatrix.version;
    windy.present({ ...input, tick: 200, strength: 2 });
    expect(windy.mesh.instanceMatrix.version).toBe(version);
    windy.present({ ...input, tick: 50, strength: 2 }); // rewind: keep phase, do not integrate backward
    expect(windy.mesh.instanceMatrix.version).toBe(version);
    windy.reset();
    windy.present({ ...input, tick: 200, strength: 2 });
    expect(Array.from(windy.mesh.instanceMatrix.array)).toEqual(Array.from(reloaded.mesh.instanceMatrix.array));
  } finally { calm.dispose(); windy.dispose(); reloaded.dispose(); }
});

test('nuages : franchir zéro en X ne décale pas tout le champ céleste', () => {
  const seed = 441, camera = lowCamera(), layer = new WeatherCloudLayer();
  const input = { seed, weather: { previous: 'rainy-thunderstorm' as const, current: 'rainy-thunderstorm' as const, ageCore: 4000 },
    camera, target, strength: 2, directionX: 1, directionZ: 0 };
  try {
    layer.present({ ...input, tick: 0, directionX: -1 });
    layer.present({ ...input, tick: 100, directionX: -1 });
    layer.present({ ...input, tick: 100 }); // confirmed direction changes without a position jump
    layer.present({ ...input, tick: 199 });
    const before = Array.from(layer.mesh.instanceMatrix.array);
    layer.present({ ...input, tick: 201 });
    const after = layer.mesh.instanceMatrix.array;
    let continuous = 0;
    for (let index = 0; index < layer.mesh.count; index++) {
      const offset = index * 16;
      const distance = Math.hypot(after[offset + 12]! - before[offset + 12]!,
        after[offset + 13]! - before[offset + 13]!, after[offset + 14]! - before[offset + 14]!);
      if (distance < 1) continuous++;
    }
    expect(continuous).toBeGreaterThanOrEqual(6);
  } finally { layer.dispose(); }
});

test('nuages : une instance s’efface avant de revenir par le bord latéral', () => {
  const camera = lowCamera(), layer = new WeatherCloudLayer();
  layer.configureMap(32, 32);
  const input = { seed: 441, weather: { previous: 'rainy-thunderstorm' as const, current: 'rainy-thunderstorm' as const, ageCore: 4000 },
    camera, target, strength: 2, directionX: 1, directionZ: 0 };
  try {
    const scale = (matrix: Matrix4) => Math.hypot(matrix.elements[0]!, matrix.elements[1]!, matrix.elements[2]!);
    const before = new Matrix4(), after = new Matrix4();
    layer.present({ ...input, tick: 0 });
    const fade = layer.mesh.geometry.getAttribute('aCloudFade');
    expect(fade.count).toBe(64); // resident capacity, even on a small map
    expect(Array.from(fade.array).some(value => value > .5)).toBe(true);
    let faded = false;
    for (let tick = 20; tick <= 10_000 && !faded; tick += 20) {
      const previous = Array.from(layer.mesh.instanceMatrix.array);
      const previousFade = Array.from(fade.array);
      layer.present({ ...input, tick });
      for (let index = 0; index < layer.mesh.count; index++) {
        before.fromArray(previous, index * 16);
        layer.mesh.getMatrixAt(index, after);
        const dx = after.elements[12]! - before.elements[12]!, dz = after.elements[14]! - before.elements[14]!;
        if (Math.abs(dx) > 25 && Math.abs(dz) < 1 && scale(before) < .5 && scale(after) < .5 &&
            previousFade[index]! < .1 && fade.getX(index) < .1) { faded = true; break; }
      }
    }
    expect(faded).toBe(true);
  } finally { layer.dispose(); }
});

test('nuages : carte 250², centres bornés et amas projetés dans les deux caméras', () => {
  const layer = new WeatherCloudLayer(), focus = new Vector3(124.5, 0, 124.5);
  const perspective = new PerspectiveCamera(45, 1.6, .1, 2000);
  perspective.position.set(124.5, 5, 300);
  perspective.lookAt(focus);
  perspective.updateMatrixWorld();
  const iso = new OrthographicCamera(-125, 125, 125, -125, .1, 1000);
  iso.position.set(200, 200, 200);
  iso.lookAt(focus);
  iso.updateMatrixWorld();
  try {
    layer.configureMap(250, 250);
    layer.present({ seed: 10, tick: 3000, weather: {
      previous: 'rainy-thunderstorm', current: 'rainy-thunderstorm', ageCore: 4000,
    }, camera: perspective, target: focus, strength: 1, directionX: 1, directionZ: 0 });
    expect(layer.mesh.count).toBe(64);
    const fade = layer.mesh.geometry.getAttribute('aCloudFade');
    const matrix = new Matrix4(), center = new Vector3(), projected = new Vector3();
    let inPerspective = 0, inIso = 0;
    for (let index = 0; index < layer.mesh.count; index++) {
      layer.mesh.getMatrixAt(index, matrix);
      center.setFromMatrixPosition(matrix);
      expect(center.x).toBeGreaterThanOrEqual(-.5);
      expect(center.x).toBeLessThan(249.5);
      expect(center.z).toBeGreaterThanOrEqual(-.5);
      expect(center.z).toBeLessThan(249.5);
      if (fade.getX(index) < .5) continue;
      projected.copy(center).project(perspective);
      if (Math.abs(projected.x) <= 1 && Math.abs(projected.y) <= 1 && Math.abs(projected.z) <= 1) inPerspective++;
      projected.copy(center).project(iso);
      if (Math.abs(projected.x) <= 1 && Math.abs(projected.y) <= 1 && Math.abs(projected.z) <= 1) inIso++;
    }
    expect(inPerspective).toBeGreaterThan(0);
    expect(inIso).toBeGreaterThan(0);
  } finally { layer.dispose(); }
});
