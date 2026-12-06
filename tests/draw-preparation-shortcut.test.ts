import { expect, test } from 'vitest';
import { BufferAttribute, BufferGeometry, DynamicDrawUsage, InstancedInterleavedBuffer, InterleavedBufferAttribute, Mesh, MeshBasicMaterial,
  RenderObjectRefreshType, Scene, PerspectiveCamera, type Renderer } from 'three/webgpu';
import { DrawPreparationShortcut } from '../src/render/DrawPreparationShortcut';

/** A renderer that follows `Renderer._renderObjectDirect` of Three r186 step by step and logs each native step. */
function fakeRenderer() {
  const log: string[] = [];
  const state = { refresh: RenderObjectRefreshType.FULL as unknown, ready: true, lightsKey: 7, bundle: null as unknown, deleted: 0 };
  const context = { name: 'main' }, shadowContext = { name: 'shadow' };
  const draws = new Map<string, any>();
  const texture = { version: 3, isStorageTexture: false }, textureNode = { value: texture as unknown };
  const describe = (geometry: BufferGeometry) => {
    const attributes = Object.values(geometry.attributes) as any[], ids: Record<string, unknown> = {};
    for (const [name, a] of Object.entries(geometry.attributes) as [string, any][]) ids[name] = a.isInterleavedBufferAttribute ? a.data.uuid : a.id;
    return { attributes, ids };
  };
  const makeBindings = () => {
    const uniform = { isUniformBuffer: true, changed: false, group: true, updateRanges: [] as unknown[], update() { log.push('uniform.update'); return this.changed; },
      clearUpdateRanges() { this.updateRanges.length = 0; log.push('uniform.clear'); } };
    const shared = { isUniformBuffer: true, changed: false, group: false, updateRanges: [] as unknown[], update() { log.push('shared.update'); return this.changed; }, clearUpdateRanges() {} };
    const sampled = { isSampler: true, isSampledTexture: true, texture: texture as any, textureNode, version: texture.version, update: () => false };
    const sampler = { isSampler: true, texture: texture as any, textureNode, version: texture.version, update: () => false };
    return { uniform, shared, sampled, sampler, groups: [{ bindings: [shared, uniform, sampled, sampler] as any[] }] };
  };
  const renderer: any = {
    backend: { isWebGPUBackend: true, draw: (draw: any) => { log.push('draw:' + draw.pass); }, updateBinding: () => { log.push('backend.updateBinding'); } },
    info: { calls: 1 }, contextNode: { id: 1, version: 0 }, _currentRenderContext: context, _currentRenderBundle: null,
    _objects: { get(object: any, material: any, scene: any, camera: any, lights: any, renderContext: any, clipping: any, pass: any) {
      log.push('objects.get');
      const key = [object.id, material.id, renderContext.name, pass ?? ''].join('|');
      let draw = draws.get(key);
      if (!draw || draw.geometry !== object.geometry || draw.version !== material.version || draw.disposed) {
        const { attributes, ids } = describe(object.geometry), bound = makeBindings();
        draw = { object, material, geometry: object.geometry, scene, camera, lightsNode: lights, version: material.version, drawRange: null, group: null, pass: pass ?? 'main',
          clippingContext: clipping, clippingContextCacheKey: clipping?.cacheKey, attributes, attributesId: ids, bound, _bindings: bound.groups, _nodeBuilderState: {}, disposed: false,
          getAttributes() { return this.attributes; }, getBindings() { return this._bindings; }, onDispose() { this.disposed = true; log.push('native.onDispose'); } };
        draws.set(key, draw);
      } else {
        // RenderObject.needsGeometryUpdate: a stream added, removed or replaced under its name lists them again.
        const now = describe(object.geometry);
        if (JSON.stringify(now.ids) !== JSON.stringify(draw.attributesId)) { draw.attributes = now.attributes; draw.attributesId = now.ids; }
      }
      draw.camera = camera; draw.clippingContext = clipping; if (clipping) draw.clippingContextCacheKey = clipping.cacheKey;
      return draw;
    } },
    _nodes: { needsRefresh: () => { log.push('needsRefresh'); return state.refresh; }, updateBefore: () => { log.push('updateBefore'); }, updateForRender: () => { log.push('nodes.update'); },
      updateAfter: () => { log.push('updateAfter'); }, updateGroup: (binding: any) => binding.group, getCacheKey: () => { log.push('nodes.key'); return state.lightsKey; } },
    _geometries: { updateForRender: () => { log.push('geometries.update'); } },
    _attributes: { delete: () => { state.deleted++; return null; } },
    _bindings: { updateForRender: () => { log.push('bindings.update'); }, updateSharedForRender: () => { log.push('bindings.shared'); } },
    _pipelines: { updateForRender: () => { log.push('pipelines.update'); }, isReady: () => state.ready },
    _renderObjectDirect(object: any, material: any, scene: any, camera: any, lights: any, group: any, clipping: any, pass: any) {
      log.push('native');
      const draw = this._objects.get(object, material, scene, camera, lights, this._currentRenderContext, clipping, pass);
      draw.drawRange = object.geometry.drawRange; draw.group = group;
      const refresh = this._nodes.needsRefresh(draw);
      if (refresh === RenderObjectRefreshType.FULL) { this._nodes.updateBefore(draw); this._geometries.updateForRender(draw); this._nodes.updateForRender(draw); this._bindings.updateForRender(draw); }
      else if (refresh === RenderObjectRefreshType.SHARED) { this._nodes.updateBefore(draw); this._nodes.updateForRender(draw); this._bindings.updateSharedForRender(draw); }
      this._pipelines.updateForRender(draw);
      if (this._pipelines.isReady(draw)) { this.backend.draw(draw, this.info); if (refresh !== RenderObjectRefreshType.NONE) this._nodes.updateAfter(draw); }
    },
  };
  renderer._handleObjectFunction = renderer._renderObjectDirect;
  const native = renderer._renderObjectDirect, nativeDelete = renderer._attributes.delete;
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(9), 3));
  const instances = new InstancedInterleavedBuffer(new Float32Array(16), 8);
  geometry.setAttribute('aFrom', new InterleavedBufferAttribute(instances, 4, 0)); geometry.setAttribute('aTo', new InterleavedBufferAttribute(instances, 4, 4));
  geometry.setIndex(new BufferAttribute(new Uint16Array(3), 1));
  const mesh = new Mesh(geometry, new MeshBasicMaterial()), scene = new Scene(), camera = new PerspectiveCamera(), lights = { name: 'lights' };
  const drawOnce = (pass: string | null = null, object: any = mesh, material: any = object.material, clipping: any = null) => {
    log.length = 0; renderer._handleObjectFunction(object, material, scene, camera, lights, null, clipping, pass); return log.slice();
  };
  const currentDraw = () => [...draws.values()].at(-1);
  return { renderer: renderer as Renderer & typeof renderer, state, log, mesh, geometry, instances, texture, textureNode, context, shadowContext, drawOnce, currentDraw, native, nativeDelete, draws };
}
const nativeSteps = ['native', 'objects.get', 'needsRefresh', 'updateBefore', 'geometries.update', 'nodes.update', 'bindings.update', 'pipelines.update', 'draw:main', 'updateAfter'];
const shortcutSteps = ['needsRefresh', 'updateBefore', 'nodes.update', 'shared.skip', 'uniform.update', 'pipelines.update', 'draw:main', 'updateAfter'].filter(step => step !== 'shared.skip');
const settled = (f: ReturnType<typeof fakeRenderer>) => { f.drawOnce(); f.drawOnce(); };

test('a draw seen again keeps the native updates and the native draw, without the lookup, the stream walk or the bind-group description', () => {
  const f = fakeRenderer(), shortcut = DrawPreparationShortcut.install(f.renderer)!;
  expect(shortcut).not.toBeNull();
  // First sight: native, then one more lookup to remember the render object it used.
  expect(f.drawOnce()).toEqual([...nativeSteps, 'objects.get', 'nodes.key']);
  // First shortcut: the versions of the streams are not known yet, the native stream update runs once.
  expect(f.drawOnce()).toEqual(['needsRefresh', 'updateBefore', 'geometries.update', 'nodes.update', 'uniform.update', 'pipelines.update', 'draw:main', 'updateAfter']);
  expect(f.drawOnce()).toEqual(shortcutSteps); expect(f.drawOnce()).toEqual(shortcutSteps);
  expect(shortcut.metrics()).toMatchObject({ shortcuts: 3, natives: 1, remembered: 1, streamSkips: 2, streamUpdates: 1, bindingSkips: 3 });
  const draw = f.currentDraw();
  expect(draw.drawRange).toBe(f.geometry.drawRange);
});

test('the uniform buffers are updated by the native calls: group gate, comparison, upload, cleared ranges', () => {
  const f = fakeRenderer(); DrawPreparationShortcut.install(f.renderer); settled(f);
  const { uniform, shared } = f.currentDraw().bound;
  uniform.changed = true; uniform.updateRanges.push({});
  expect(f.drawOnce()).toEqual(['needsRefresh', 'updateBefore', 'nodes.update', 'uniform.update', 'backend.updateBinding', 'uniform.clear', 'pipelines.update', 'draw:main', 'updateAfter']);
  // A shared group already updated in this render is left alone, one that moved is updated in its place.
  uniform.changed = false; shared.group = true; shared.changed = true;
  expect(f.drawOnce()).toEqual(['needsRefresh', 'updateBefore', 'nodes.update', 'shared.update', 'backend.updateBinding', 'uniform.update', 'pipelines.update', 'draw:main', 'updateAfter']);
});

test('a written stream goes through the native upload once; a dynamic stream at every draw', () => {
  const f = fakeRenderer(), shortcut = DrawPreparationShortcut.install(f.renderer)!; settled(f);
  expect(f.drawOnce()).not.toContain('geometries.update');
  f.instances.needsUpdate = true;
  expect(f.drawOnce()).toContain('geometries.update'); expect(f.drawOnce()).not.toContain('geometries.update');
  (f.geometry.getAttribute('position') as BufferAttribute).needsUpdate = true;
  expect(f.drawOnce()).toContain('geometries.update'); expect(f.drawOnce()).not.toContain('geometries.update');
  f.geometry.index!.needsUpdate = true;
  expect(f.drawOnce()).toContain('geometries.update'); expect(f.drawOnce()).not.toContain('geometries.update');
  // No lookup in any of those draws: only the stream update was native.
  expect(shortcut.metrics().natives).toBe(1);
  f.instances.setUsage(DynamicDrawUsage);
  expect(f.drawOnce()).toContain('geometries.update'); expect(f.drawOnce()).toContain('geometries.update');
});

test('a texture that changed, was exchanged or was destroyed goes through the native bind-group update', () => {
  const f = fakeRenderer(), shortcut = DrawPreparationShortcut.install(f.renderer)!; settled(f);
  const { sampled, sampler } = f.currentDraw().bound;
  const bound = (steps: string[]) => steps.includes('bindings.update') && !steps.includes('uniform.update') && !steps.includes('native');
  f.texture.version++;                       // new pixels
  expect(bound(f.drawOnce())).toBe(true); expect(bound(f.drawOnce())).toBe(true);
  sampled.version = sampler.version = f.texture.version;   // what the native update records
  expect(f.drawOnce()).toEqual(shortcutSteps);
  const other = { version: 1 }; f.textureNode.value = other;   // another texture in the same node
  expect(bound(f.drawOnce())).toBe(true);
  sampled.texture = sampler.texture = other; sampled.version = sampler.version = 1;
  expect(f.drawOnce()).toEqual(shortcutSteps);
  sampled.version = -1;                      // Sampler.reset(): the texture was destroyed
  expect(bound(f.drawOnce())).toBe(true);
  sampled.version = 1; sampled.texture = null;   // Sampler.release()
  expect(bound(f.drawOnce())).toBe(true);
  expect(shortcut.metrics().natives).toBe(1);
});

test('a storage buffer is uploaded and bound by the native update when it is written or exchanged', () => {
  const f = fakeRenderer(); DrawPreparationShortcut.install(f.renderer); f.drawOnce();
  // The compiled program of this object reads one storage buffer.
  const storage = new BufferAttribute(new Float32Array(8), 4), draw = f.currentDraw();
  const binding = { isStorageBuffer: true, attribute: storage as BufferAttribute, updateRanges: [] as unknown[], update: () => false };
  draw._bindings = [{ bindings: [...draw._bindings[0].bindings, binding] }];
  expect(f.drawOnce()).toContain('native');   // other bind groups: remembered again
  expect(f.drawOnce()).toContain('bindings.update');   // first sight of the storage version
  expect(f.drawOnce()).toEqual(shortcutSteps);
  storage.needsUpdate = true;
  expect(f.drawOnce()).toContain('bindings.update'); expect(f.drawOnce()).toEqual(shortcutSteps);
  binding.attribute = new BufferAttribute(new Float32Array(8), 4);
  expect(f.drawOnce()).toContain('bindings.update'); expect(f.drawOnce()).toEqual(shortcutSteps);
  binding.updateRanges.push({});
  expect(f.drawOnce()).toContain('bindings.update');
});

test('a binding of an unknown kind keeps the native bind-group update at every draw', () => {
  const f = fakeRenderer(), shortcut = DrawPreparationShortcut.install(f.renderer)!; f.drawOnce();
  const draw = f.currentDraw();
  draw._bindings = [{ bindings: [...draw._bindings[0].bindings, { update: () => false }] }];
  f.drawOnce(); f.drawOnce();
  const steps = f.drawOnce();
  expect(steps).toContain('bindings.update'); expect(steps).not.toContain('objects.get'); expect(steps).not.toContain('uniform.update');
  expect(shortcut.metrics().nativeBindings).toBeGreaterThan(0);
});

test('whatever the native lookup compares sends the draw back to the whole native path, which is remembered again', () => {
  const cases: [string, (f: ReturnType<typeof fakeRenderer>) => void][] = [
    ['material version', f => { (f.mesh.material as MeshBasicMaterial).needsUpdate = true; }],
    ['another geometry', f => { f.mesh.geometry = f.geometry.clone(); }],
    ['a stream replaced under its name', f => { f.geometry.setAttribute('position', new BufferAttribute(new Float32Array(9), 3)); }],
    ['an interleaved buffer replaced', f => { const next = new InstancedInterleavedBuffer(new Float32Array(16), 8); f.geometry.setAttribute('aFrom', new InterleavedBufferAttribute(next, 4, 0)); }],
    ['a stream removed', f => { f.geometry.deleteAttribute('aTo'); }],
    ['another index', f => { f.geometry.setIndex(new BufferAttribute(new Uint16Array(3), 1)); }],
    ['shadow reception', f => { f.mesh.receiveShadow = !f.mesh.receiveShadow; }],
    ['lights and environment key', f => { f.state.lightsKey++; f.renderer.info.calls++; }],
    ['renderer context version', f => { f.renderer.contextNode.version++; }],
    ['renderer context', f => { f.renderer.contextNode = { id: 2, version: 0 }; }],
    ['render object disposed', f => { f.currentDraw().onDispose(); }],
    ['a buffer destroyed anywhere', f => { f.renderer._attributes.delete({}); }],
    ['program rebuilt', f => { f.currentDraw()._nodeBuilderState = {}; }],
    ['bind groups rebuilt', f => { const draw = f.currentDraw(); draw._bindings = [...draw._bindings]; }],
    ['streams listed again', f => { const draw = f.currentDraw(); draw.attributes = [...draw.attributes]; }],
  ];
  for (const [name, change] of cases) {
    const f = fakeRenderer(); DrawPreparationShortcut.install(f.renderer); settled(f);
    expect(f.drawOnce(), name).toEqual(shortcutSteps);
    change(f);
    // The key of the lights is read once per render, before the decision.
    const steps = f.drawOnce().filter(step => step !== 'nodes.key');
    expect(steps.slice(0, 2), name).toEqual(['native', 'objects.get']); expect(steps, name).toContain('draw:main');
    f.drawOnce();
    expect(f.drawOnce(), name + ' (settled again)').toEqual(shortcutSteps);
  }
});

test('clipping planes are compiled by the native path before the shortcut is taken with them', () => {
  const f = fakeRenderer(); DrawPreparationShortcut.install(f.renderer); settled(f);
  const clipping = { cacheKey: 'one plane' };
  expect(f.drawOnce(null, f.mesh, f.mesh.material, clipping).slice(0, 2)).toEqual(['native', 'objects.get']);
  f.drawOnce(null, f.mesh, f.mesh.material, clipping);
  expect(f.drawOnce(null, f.mesh, f.mesh.material, clipping)).toEqual(shortcutSteps);
  expect(f.currentDraw().clippingContext).toBe(clipping);
  clipping.cacheKey = 'two planes';
  expect(f.drawOnce(null, f.mesh, f.mesh.material, clipping).slice(0, 2)).toEqual(['native', 'objects.get']);
});

test('each pass keeps its own render object: the view, then the shadow map with its own material and target', () => {
  const f = fakeRenderer(), shortcut = DrawPreparationShortcut.install(f.renderer)!, depth = new MeshBasicMaterial();
  const shadow = () => { f.renderer._currentRenderContext = f.shadowContext; const steps = f.drawOnce('shadow', f.mesh, depth); f.renderer._currentRenderContext = f.context; return steps; };
  f.drawOnce(); expect(shadow()).toContain('native'); f.drawOnce(); shadow();
  expect(f.drawOnce()).toEqual(shortcutSteps);
  expect(shadow()).toEqual(shortcutSteps.map(step => step === 'draw:main' ? 'draw:shadow' : step));
  expect(shortcut.metrics()).toMatchObject({ natives: 2, remembered: 2 });
  // The same object and material in another target is another render object.
  f.renderer._currentRenderContext = { name: 'other target' };
  expect(f.drawOnce()).toContain('native');
});

test('the refresh decided by the material monitor is followed: shared updates only, or none', () => {
  const f = fakeRenderer(); DrawPreparationShortcut.install(f.renderer); settled(f);
  f.state.refresh = RenderObjectRefreshType.SHARED;
  expect(f.drawOnce()).toEqual(['needsRefresh', 'updateBefore', 'nodes.update', 'bindings.shared', 'pipelines.update', 'draw:main', 'updateAfter']);
  f.state.refresh = RenderObjectRefreshType.NONE;
  expect(f.drawOnce()).toEqual(['needsRefresh', 'pipelines.update', 'draw:main']);
  f.state.refresh = RenderObjectRefreshType.FULL; f.state.ready = false;
  expect(f.drawOnce()).toEqual(['needsRefresh', 'updateBefore', 'nodes.update', 'uniform.update', 'pipelines.update']);
});

test('a pipeline still compiling, a render bundle, a wireframe and the switch keep the native path', () => {
  const f = fakeRenderer(), shortcut = DrawPreparationShortcut.install(f.renderer)!;
  f.state.ready = false; f.drawOnce(); expect(f.drawOnce()).toContain('native');
  f.state.ready = true; settled(f); expect(f.drawOnce()).toEqual(shortcutSteps);
  f.renderer._currentRenderBundle = {}; expect(f.drawOnce()).toEqual(nativeSteps);
  f.renderer._currentRenderBundle = null; expect(f.drawOnce()).toEqual(shortcutSteps);
  shortcut.setEnabled(false); expect(f.drawOnce()).toEqual(nativeSteps); expect(shortcut.metrics().enabled).toBe(false);
  shortcut.setEnabled(true); expect(f.drawOnce()).toEqual(shortcutSteps);
  (f.mesh.material as MeshBasicMaterial).wireframe = true; expect(f.drawOnce()).toContain('native'); expect(f.drawOnce()).toContain('native');
});

test('installation is refused on a renderer that is not the audited one, and dispose returns the native functions', () => {
  const f = fakeRenderer();
  const missing = { ...f.renderer, _geometries: {} } as unknown as Renderer; expect(DrawPreparationShortcut.install(missing)).toBeNull();
  const other = { ...f.renderer, backend: { ...f.renderer.backend, isWebGPUBackend: false } } as unknown as Renderer; expect(DrawPreparationShortcut.install(other)).toBeNull();
  const routed = { ...f.renderer, _handleObjectFunction: () => {} } as unknown as Renderer; expect(DrawPreparationShortcut.install(routed)).toBeNull();
  const shortcut = DrawPreparationShortcut.install(f.renderer)!;
  expect(f.renderer._renderObjectDirect).not.toBe(f.native); expect(f.renderer._handleObjectFunction).toBe(f.renderer._renderObjectDirect);
  expect(f.renderer._attributes.delete).not.toBe(f.nativeDelete);
  shortcut.dispose(); shortcut.dispose();
  expect(f.renderer._renderObjectDirect).toBe(f.native); expect(f.renderer._handleObjectFunction).toBe(f.native); expect(f.renderer._attributes.delete).toBe(f.nativeDelete);
  expect(f.drawOnce()).toEqual(nativeSteps);
});
