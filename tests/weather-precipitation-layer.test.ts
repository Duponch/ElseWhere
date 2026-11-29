import { expect, test } from 'vitest';
import { BufferAttribute, OrthographicCamera, PerspectiveCamera, Vector2, Vector3 } from 'three/webgpu';
import { AnimationDetail } from '../src/render/AnimationDetail';
import { WeatherPrecipitationLayer, precipitationFieldHeight, precipitationMapLayout, precipitationShares } from '../src/render/WeatherPrecipitationLayer';
import { createRoomLayout } from '../src/render/room-layout';
import { WEATHER_KINDS, WEATHER } from '../src/sim/weather-definitions';

const target = new Vector3(15.5, 0, 15.5);
const camera = new PerspectiveCamera(45, 1.6, .1, 1000);
camera.position.set(15.5, 4, 35.5);
camera.lookAt(target);
const input = { seed: 441, tick: 100, rainRate: 1, snowRate: 0, camera, target,
  strength: 1, directionX: .8, directionZ: .6, daylight: 1 };

test('les huit météos Core choisissent la précipitation visible sans double pluie sur neige', () => {
  expect(WEATHER_KINDS).toHaveLength(8);
  for (const kind of WEATHER_KINDS) {
    const rates = precipitationShares(WEATHER[kind].rain, WEATHER[kind].snow);
    expect(rates.rain).toBeGreaterThanOrEqual(0);
    expect(rates.snow).toBeGreaterThanOrEqual(0);
    expect(rates.rain + rates.snow).toBeLessThanOrEqual(1);
  }
  expect(precipitationShares(0, 0)).toEqual({ rain: 0, snow: 0 });
  expect(precipitationShares(1, 0)).toEqual({ rain: 1, snow: 0 });
  expect(precipitationShares(1, .8)).toEqual({ rain: 0, snow: 1 });
  expect(precipitationShares(1, 1.2)).toEqual({ rain: 0, snow: 1 });
  expect(precipitationShares(.5, .4)).toEqual({ rain: 0, snow: .5 });
  expect(precipitationShares(1, .4)).toEqual({ rain: .5, snow: .5 });
});

test('le préfixe de densité couvre toute la carte sans répétition ni concentration dans ses premières lignes', () => {
  for (const [width, height] of [[8, 8], [32, 32], [250, 250], [31, 19]]) {
    const { columns, capacity, stride } = precipitationMapLayout(width!, height!);
    const rows = Math.ceil(height! / 2);
    const all = new Set<number>(), quadrants = [0, 0, 0, 0];
    const active = Math.round(capacity * .82);
    for (let i = 0; i < capacity; i++) {
      const slot = i * stride % capacity;
      expect(all.has(slot)).toBe(false);
      all.add(slot);
      const x = slot % columns, z = Math.floor(slot / columns);
      expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThan(columns);
      expect(z).toBeGreaterThanOrEqual(0); expect(z).toBeLessThan(rows);
      if (i < active) quadrants[Number(x >= columns / 2) + 2 * Number(z >= rows / 2)]!++;
    }
    expect(all.size).toBe(capacity);
    if (capacity >= 256) for (const count of quadrants)
      expect(count).toBeGreaterThan(active * .15);
  }
  expect(precipitationMapLayout(250, 250).capacity).toBe(15_625);
});

test('panoramique, orbite et zoom à tick gelé ne modifient pas le volume ni la phase des particules', () => {
  const layer = new WeatherPrecipitationLayer();
  try {
    layer.configureMap(32, 32);
    layer.present(input);
    const state = layer as unknown as {
      dimensions: { value: Vector2 }; columns: { value: number };
      capacity: { value: number }; stride: { value: number };
      rainPhase: { value: number }; snowPhase: { value: number };
    };
    const volume = [state.dimensions.value.x, state.dimensions.value.y,
      state.columns.value, state.capacity.value, state.stride.value];
    const phases = [state.rainPhase.value, state.snowPhase.value];
    const moving = camera.clone();
    moving.position.set(25.5, 5, 43.5);
    moving.lookAt(target.clone().add(new Vector3(10, 0, 8)));
    moving.zoom = 2;
    moving.updateProjectionMatrix();
    layer.present({ ...input, camera: moving, target: target.clone().add(new Vector3(10, 0, 8)) });
    expect([state.dimensions.value.x, state.dimensions.value.y,
      state.columns.value, state.capacity.value, state.stride.value]).toEqual(volume);
    expect([state.rainPhase.value, state.snowPhase.value]).toEqual(phases);
    const iso = new OrthographicCamera(-20, 20, 20, -20, .1, 1000);
    iso.position.set(100, 95, -20); iso.lookAt(target);
    layer.present({ ...input, camera: iso });
    expect([state.dimensions.value.x, state.dimensions.value.y,
      state.columns.value, state.capacity.value, state.stride.value]).toEqual(volume);
    expect([state.rainPhase.value, state.snowPhase.value]).toEqual(phases);
  } finally { layer.dispose(); }
});

test('la pluie accélérée suit le tick confirmé et boucle sur sa période GPU', () => {
  const layer=new WeatherPrecipitationLayer();
  try {
    const state=layer as unknown as {rainPhase:{value:number};snowPhase:{value:number};wind:{value:Vector2}};
    const height = precipitationFieldHeight(32, 32), period = 8 * height / 1.15;
    layer.present({...input,tick:100,strength:1.5});
    expect(state.rainPhase.value).toBeCloseTo(115 / height);
    const snowPhase = state.snowPhase.value;
    expect(state.wind.value.x).toBeCloseTo(1.2);
    expect(state.wind.value.y).toBeCloseTo(.9);
    layer.present({...input,tick:101,strength:1.5});
    expect(state.rainPhase.value).toBeCloseTo(116.15 / height);
    layer.present({...input,tick:100+period,strength:1.5});
    expect(state.rainPhase.value).toBeCloseTo(115 / height);
    layer.present({...input,tick:100,strength:1.5});
    expect(state.snowPhase.value).toBe(snowPhase);
    layer.present({...input,tick:period,strength:1.5});
    expect(state.rainPhase.value).toBeCloseTo(0);
  } finally {layer.dispose();}
});

test('le sommet suit les arches et le grand angle conserve un petit préfixe GPU', () => {
  for (const [width, depth] of [[32, 32], [250, 250], [350, 175]] as const) {
    const room = createRoomLayout(width, depth), top = precipitationFieldHeight(width, depth) + 1.7;
    expect(top).toBeCloseTo(room.rig.baseY + room.rig.rise);
    expect(top + 1).toBeLessThan(room.walls.ceilingY);
  }
  const detail = new AnimationDetail(), layer = new WeatherPrecipitationLayer(detail);
  const wide = new OrthographicCamera(-300, 300, 270, -270, .1, 1000);
  wide.position.set(150, 240, 460); wide.lookAt(125, 0, 125);
  try {
    detail.beginFrame(0, wide, 1000, 100);
    layer.configureMap(250, 250);
    layer.present({ ...input, camera: wide });
    expect(layer.mesh.geometry.instanceCount).toBe(448);
    expect((layer.mesh.geometry.getAttribute('fxSlot') as BufferAttribute).version).toBe(1);
    detail.beginFrame(100, wide, 1000, 101);
    layer.present({ ...input, camera: wide, tick: 101 });
    expect((layer.mesh.geometry.getAttribute('fxSlot') as BufferAttribute).version).toBe(1);
  } finally { layer.dispose(); }
});

test('un seul lot résident couvre les cartes 32² et 250², sans upload de sommets par tick', () => {
  const layer = new WeatherPrecipitationLayer();
  const mesh = layer.mesh, geometry = mesh.geometry, material = mesh.material;
  try {
    layer.configureMap(32, 32);
    layer.present(input);
    expect(mesh.visible).toBe(true);
    expect(geometry.instanceCount).toBe(210);
    expect(mesh.castShadow || mesh.receiveShadow).toBe(false);
    expect(material.depthWrite).toBe(false);
    expect(mesh.frustumCulled).toBe(false);
    expect(geometry.getAttribute('position').count).toBe(4);
    const vertexVersion = (geometry.getAttribute('position') as BufferAttribute).version;
    layer.present({ ...input, tick: 101 });
    expect((geometry.getAttribute('position') as BufferAttribute).version).toBe(vertexVersion);
    layer.configureMap(250, 250);
    layer.present(input);
    expect(geometry.instanceCount).toBe(12_813);
    expect(geometry.index!.count * geometry.instanceCount / 3).toBe(25_626);
    expect(mesh.geometry).toBe(geometry);
    expect(mesh.material).toBe(material);
    expect((geometry.getAttribute('position') as BufferAttribute).version).toBe(vertexVersion);
    layer.present({ ...input, rainRate: 0, snowRate: 0 });
    expect(mesh.visible).toBe(false);
    expect(geometry.instanceCount).toBe(0);
  } finally { layer.dispose(); }
  expect(mesh.parent).toBeNull();
});

test('la reprise au même tick reconstitue les paramètres fixes du volume', () => {
  const a = new WeatherPrecipitationLayer(), b = new WeatherPrecipitationLayer();
  try {
    const weather = { ...input, tick: 712.5, rainRate: 1, snowRate: .4 };
    a.configureMap(31, 19); b.configureMap(31, 19);
    a.present(weather); b.present(weather);
    const snapshot = (layer: WeatherPrecipitationLayer) => {
      const state = layer as unknown as {
        dimensions: { value: Vector2 }; stride: { value: number };
        seed: { value: number }; rainPhase: { value: number };
        snowPhase: { value: number }; snowFraction: { value: number };
      };
      return [layer.mesh.geometry.instanceCount, state.dimensions.value.x, state.dimensions.value.y,
        state.stride.value, state.seed.value, state.rainPhase.value,
        state.snowPhase.value, state.snowFraction.value];
    };
    expect(snapshot(a)).toEqual(snapshot(b));
    a.reset(); a.present(weather);
    expect(snapshot(a)).toEqual(snapshot(b));
  } finally { a.dispose(); b.dispose(); }
});
