import { REVISION, WebGPURenderer, type Camera, type Material, type Node, type Object3D } from 'three/webgpu';
import { Fn, float, vec3, vec4 } from 'three/tsl';

// Three 0.186 does not scope this field across nested render() calls. A shadow
// bundle resets it while the landscape bundle is still being recorded. Its
// remaining draws then disappear from the uniform-update list on replay.
type BundleContext = { _currentRenderBundle: unknown };
type PipelineRouting = { getForRender(renderObject: unknown, promises?: { push(promise: Promise<void>): unknown } | null): unknown };
type CompileContext = { _initialized: boolean; _pipelines?: PipelineRouting };
type WarmupBackend = {isWebGPUBackend?:boolean;draw?: (...args:unknown[])=>void};
type ShadowNodes = { colorNode: Node | null; depthNode: Node | null; positionNode: Node | null };
type ShadowSource = Material & { colorNode?: Node | null; castShadowNode?: Node | null; maskNode?: Node | null; maskShadowNode?: Node | null; depthNode?: Node | null; castShadowPositionNode?: Node | null; positionNode?: Node | null };
type ShadowNodeContext = { _getShadowNodes?: (material: ShadowSource) => ShadowNodes };
type UniformBinding = {isUniformsGroup?:boolean;buffer:Float32Array;updateRanges:readonly {start:number;count:number}[]};
type UniformBackend = {
  device: GPUDevice;
  get(binding: UniformBinding): {buffer:GPUBuffer};
  bindingUtils?: {updateBinding(binding: UniformBinding):void};
};
const isNode = (value: unknown): value is Node => !!value && (value as { isNode?: unknown }).isNode === true;

/** Keep shadow recording separate from the suspended main-pass recording.
 * Local compatibility adapter for pinned Three 0.186.0; no vendor files patched.
 * Re-audit this private field and the native motion oracle when upgrading Three.
 */
export class ReentrantRenderer extends WebGPURenderer {
  constructor(parameters?: ConstructorParameters<typeof WebGPURenderer>[0]) {
    super(parameters);
    if (REVISION !== '186' || !('_currentRenderBundle' in this)) {
      throw new Error('Render-bundle context adapter requires an audit for this Three version.');
    }
    this.installDepthOnlyShadowColor();
    this.installSmallUniformUploads();
  }

  /** Three uploads each disjoint range separately. A uniform group owns a
   * single mirror of its GPU buffer, so lanes between nearby edits already
   * contain the same bytes. Submit the small enclosing span once. */
  private installSmallUniformUploads():void {
    const backend=this.backend as unknown as UniformBackend;
    const utils=backend.bindingUtils;
    if(!utils)return;
    const native=utils.updateBinding;
    utils.updateBinding=function(binding){
      const ranges=binding.updateRanges;
      if(binding.isUniformsGroup&&ranges.length>1){
        let start=Infinity,end=0;
        for(const range of ranges){start=Math.min(start,range.start);end=Math.max(end,range.start+range.count);}
        if(end-start<=64){
          backend.device.queue.writeBuffer(backend.get(binding).buffer,start*4,binding.buffer,start,end-start);
          return;
        }
      }
      native.call(this,binding);
    };
  }

  /** Three 0.186 casts a shadow with `vec4(0, 0, 0, alpha)`, where alpha
   * multiplies `material.colorNode.a` (and `map.a`) whenever the material has
   * one: every shadow program then rebuilds the material's whole color graph
   * (pigments, strokes, blood...) only to read that alpha. The shadow pass
   * material blends nothing and writes depth; its alpha reaches the shadow map
   * only through an alpha test copied from the material, or as colored
   * transmitted shadows. Without either, the alpha cannot change the shadow:
   * the program keeps the same position, depth and mask discard, without the
   * dead color graph. Color graphs here have no other side effect (no discard
   * or storage write; the atlas ink, the only colorNode discard, casts no
   * shadow and is not in a shadowed scene). Any other case is Three's own. */
  private installDepthOnlyShadowColor(): void {
    const context = this as unknown as ShadowNodeContext, original = context._getShadowNodes;
    if (typeof original !== 'function') throw new Error('Shadow-node adapter requires an audit for this Three version.');
    const cache = new WeakMap<object, { version: number; nodes: ShadowNodes }>();
    // One shadow color per mask node: materials sharing pose and mask then
    // share the shadow program instead of rebuilding identical code.
    const maskColors = new WeakMap<Node, Node>();
    context._getShadowNodes = (material: ShadowSource): ShadowNodes => {
      if (this.shadowMap.transmitted === true || material.alphaTest > 0 || isNode(material.castShadowNode)) return original.call(this, material);
      const cached = cache.get(material);
      if (cached && cached.version === material.version) return cached.nodes;
      let colorNode: Node | null = null;
      if (isNode(material.maskShadowNode) || isNode(material.maskNode)) {
        const mask = (material.maskShadowNode || material.maskNode) as Node;
        colorNode = maskColors.get(mask) ?? null;
        if (!colorNode) {
          colorNode = Fn(([color]: [Node]) => { (mask as unknown as { not(): { discard(): void } }).not().discard(); return color; })(vec4(vec3(0), float(1))) as unknown as Node;
          maskColors.set(mask, colorNode);
        }
      }
      const depthNode = isNode(material.depthNode) ? material.depthNode : null;
      const positionNode = isNode(material.castShadowPositionNode) ? material.castShadowPositionNode : isNode(material.positionNode) ? material.positionNode : null;
      const nodes = { colorNode, depthNode, positionNode };
      cache.set(material, { version: material.version, nodes });
      return nodes;
    };
  }

  /** Pipelines requested by compileAsync, settled or not. */
  private readonly pendingPipelines = new Set<Promise<void>>();
  private pipelineRoutingInstalled = false;
  /** Set only inside renderWarmingPipelines. */
  private warmingRender = false;
  private gatheringInitialPipelines = false;

  /** Three 0.186 builds one object's program, then awaits that object's GPU
   * pipeline before building the next program: CPU program building and GPU
   * compilation never overlap. Same traversal, order, programs and pipelines;
   * the pipeline promises are only gathered and awaited once, at the end. */
  override async compileAsync(scene: Object3D, camera: Camera, targetScene: Object3D | null = null, onProgress: ((event: ProgressEvent) => void) | null = null): Promise<void> {
    const context = this as unknown as CompileContext;
    if (!context._initialized) await this.init();
    this.installPipelineGathering(context._pipelines);
    try {
      await (super.compileAsync as (scene: Object3D, camera: Camera, targetScene: Object3D | null, onProgress: ((event: ProgressEvent) => void) | null) => Promise<void>)(scene, camera, targetScene, onProgress);
    } finally {
      if (!this.gatheringInitialPipelines) await Promise.all([...this.pendingPipelines]);
    }
  }

  /** Initial preparation runs with the visible render suspended. The color
   * traversals still run in order, and the asynchronous shadow warm-up may
   * submit its pipelines while the color pipelines are finishing. */
  async gatherInitialPipelines(prepare: () => Promise<void>): Promise<void> {
    const alreadyGathering = this.gatheringInitialPipelines;
    this.gatheringInitialPipelines = true;
    try { await prepare(); }
    finally {
      this.gatheringInitialPipelines = alreadyGathering;
      if (!alreadyGathering) await Promise.all([...this.pendingPipelines]);
    }
  }

  /** Use Three's native nested passes and their actual render contexts while
   * preparing pipelines. Rasterization and bundle recording are completed
   * by the caller's ordinary render after the pipelines are ready. */
  async renderWarmingPipelines(scene: Object3D, camera: Camera): Promise<void> {
    const context = this as unknown as CompileContext;
    if (!context._initialized) await this.init();
    this.installPipelineGathering(context._pipelines);
    const backend=this.backend as unknown as WarmupBackend|undefined;
    const skipDraw=backend?.isWebGPUBackend===true&&typeof backend.draw==='function';
    const ownDraw=skipDraw?Object.getOwnPropertyDescriptor(backend,'draw'):undefined;
    if(skipDraw)backend.draw=()=>{};
    this.warmingRender = true;
    try { this.render(scene, camera); }
    finally {
      this.warmingRender = false;
      if(skipDraw){if(ownDraw)Object.defineProperty(backend,'draw',ownDraw);else delete backend.draw;}
    }
    await Promise.all([...this.pendingPipelines]);
  }

  /** Only compileAsync passes a promise list; ordinary renders pass null and
   * keep their synchronous creation unchanged. */
  private installPipelineGathering(pipelines: PipelineRouting | undefined): void {
    if (this.pipelineRoutingInstalled || !pipelines || typeof pipelines.getForRender !== 'function') return;
    this.pipelineRoutingInstalled = true;
    const original = pipelines.getForRender, pending = this.pendingPipelines, owner = this;
    const sink = { push(promise: Promise<void>) { pending.add(promise); void promise.finally(() => pending.delete(promise)); return pending.size; } };
    pipelines.getForRender = function (this: PipelineRouting, renderObject: unknown, promises: { push(promise: Promise<void>): unknown } | null = null) {
      return original.call(this, renderObject, promises === null && !owner.warmingRender ? null : sink);
    };
  }

  override render(scene: Object3D, camera: Camera): void {
    const context = this as this & BundleContext;
    const outerBundle = context._currentRenderBundle;
    context._currentRenderBundle = null;
    try {
      super.render(scene, camera);
    } finally {
      context._currentRenderBundle = outerBundle;
    }
  }
}
