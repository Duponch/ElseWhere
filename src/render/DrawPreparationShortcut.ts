import {DynamicDrawUsage,REVISION,RenderObjectRefreshType,type BufferGeometry,type Camera,type Material,type Object3D,type Renderer,type Scene} from 'three/webgpu';

/** Three r186 prepares every drawn object from nothing at each image: it
 * looks its render object up again, recomputes the keys that would make it
 * stale, walks each vertex stream through its upload table and rebuilds the
 * description of each bind group, then updates and draws. For an object drawn
 * image after image those checks give the same answer every time, and they
 * were about a third of the cost of a draw.
 *
 * After a native draw this shortcut remembers the render object and what the
 * native checks compared. While the same identities and versions are read
 * again, it runs the native node updates, the native uniform updates, the
 * native pipeline check and the native draw directly. A vertex stream or a
 * bound resource whose version moved goes through the native update of that
 * part; anything else (another geometry or stream, material version, lights,
 * renderer context, clipping, render bundle, a buffer destroyed anywhere)
 * goes through the whole native path, which is then remembered again.
 *
 * Nothing is frozen and no GPU handle is kept: every node is updated, every
 * uniform is computed and compared, and the backend resolves its buffers,
 * bind groups and pipeline at each draw exactly as before. */
type Stream={version:number;usage?:number};
type Attribute=Stream&{isInterleavedBufferAttribute?:boolean;data?:Stream&{uuid:string};id?:number};
type Binding={isUniformBuffer?:boolean;isSampler?:boolean;isSampledTexture?:boolean;isStorageBuffer?:boolean;update():boolean;updateRanges?:unknown[];clearUpdateRanges?():void;
  texture?:{version:number;isStorageTexture?:boolean}|null;textureNode?:{value:unknown};version?:number;attribute?:Stream};
type BindGroup={bindings:Binding[]};
type Clipping={cacheKey:unknown}|null;
type Drawn=Object3D&{geometry:BufferGeometry;receiveShadow:boolean};
type Flags={isArrayCamera?:boolean;wireframe?:boolean;isShadowPassMaterial?:boolean};
type Draw={object:Drawn;material:Material;geometry:BufferGeometry;scene:Scene;camera:Camera;lightsNode:unknown;version:number;drawRange:unknown;group:unknown;
  clippingContext:Clipping;clippingContextCacheKey:unknown;attributes:Attribute[]|null;attributesId:Record<string,number|string>|null;_bindings:BindGroup[]|null;_nodeBuilderState:object|null;
  getAttributes():Attribute[];getBindings():BindGroup[];onDispose():void};
type Direct=(object:Drawn,material:Material,scene:Scene,camera:Camera,lights:unknown,group:unknown,clipping:Clipping,pass?:string|null)=>void;
type Routing={_renderObjectDirect:Direct;_handleObjectFunction:unknown;_currentRenderContext:object;_currentRenderBundle:unknown;contextNode:{id:number;version:number};info:{calls:number};
  backend:{isWebGPUBackend?:boolean;draw(draw:Draw,info:unknown):void;updateBinding(binding:Binding):void};
  _objects:{get(object:Drawn,material:Material,scene:Scene,camera:Camera,lights:unknown,context:object,clipping:Clipping,pass?:string|null):Draw};
  _nodes:{needsRefresh(draw:Draw):unknown;updateBefore(draw:Draw):void;updateForRender(draw:Draw):void;updateAfter(draw:Draw):void;updateGroup(binding:Binding):boolean;getCacheKey(scene:Scene,lights:unknown):unknown};
  _geometries:{updateForRender(draw:Draw):void};_attributes:{delete(attribute:unknown):unknown};
  _bindings:{updateForRender(draw:Draw):void;updateSharedForRender(draw:Draw):void};_pipelines:{updateForRender(draw:Draw):void;isReady(draw:Draw):boolean}};
interface Entry {
  material:Material;context:object;lights:unknown;pass:string|null;draw:Draw;dead:boolean;destroyed:number;
  geometry:BufferGeometry;index:unknown;indirect:unknown;materialVersion:number;nodesKey:unknown;contextId:number;contextVersion:number;receiveShadow:boolean;
  attributes:Attribute[];names:string[];ids:(number|string)[];streams:Stream[];versions:number[];
  state:object;bindings:BindGroup[];plain:boolean;uniforms:Binding[];textures:Binding[];storage:Binding[];storageAttributes:(Stream|undefined)[];storageVersions:number[];
}
const functions=(value:unknown,names:readonly string[])=>typeof value==='object'&&value!==null&&names.every(name=>typeof Reflect.get(value,name)==='function');

export class DrawPreparationShortcut {
  private readonly routing:Routing;
  private readonly native:Direct;private readonly wrapped:Direct;
  private readonly nativeDelete:(attribute:unknown)=>unknown;private readonly wrappedDelete:(attribute:unknown)=>unknown;
  private readonly entries=new WeakMap<Drawn,Entry[]>();
  private readonly owned=new WeakMap<Draw,Entry>();
  /** Buffers destroyed by the renderer since it was installed: a stream that keeps its version may have lost its buffer. */
  private destroyed=0;
  private enabled=true;private disposed=false;
  private memoCall=-1;private memoScene:Scene|undefined;private memoLights:unknown;private memoKey:unknown;
  private readonly counts={shortcuts:0,natives:0,remembered:0,refused:0,retired:0,streamSkips:0,streamUpdates:0,bindingSkips:0,bindingUpdates:0,nativeBindings:0};

  /** Null when this renderer is not the audited Three r186 WebGPU renderer: everything then stays native. */
  static install(renderer:Renderer):DrawPreparationShortcut|null {
    const r=renderer as unknown as Routing;
    if(REVISION!=='186'||r.backend?.isWebGPUBackend!==true||typeof r._renderObjectDirect!=='function'||r._handleObjectFunction!==r._renderObjectDirect
      ||!functions(r._objects,['get'])||!functions(r._nodes,['needsRefresh','updateBefore','updateForRender','updateAfter','updateGroup','getCacheKey'])
      ||!functions(r._geometries,['updateForRender'])||!functions(r._attributes,['delete'])||!functions(r._bindings,['updateForRender','updateSharedForRender'])
      ||!functions(r._pipelines,['updateForRender','isReady'])||!functions(r.backend,['draw','updateBinding']))return null;
    return new DrawPreparationShortcut(r);
  }
  private constructor(routing:Routing){
    this.routing=routing;this.native=routing._renderObjectDirect;const owner=this;
    this.wrapped=function(object,material,scene,camera,lights,group,clipping,pass){owner.direct(object,material,scene,camera,lights,group,clipping,pass);};
    this.nativeDelete=routing._attributes.delete;
    this.wrappedDelete=function(this:unknown,attribute){owner.destroyed++;return owner.nativeDelete.call(this,attribute);};
    routing._renderObjectDirect=this.wrapped;routing._handleObjectFunction=this.wrapped;routing._attributes.delete=this.wrappedDelete;
  }
  metrics(){return{...this.counts,enabled:this.enabled&&!this.disposed};}
  /** Off: every draw takes the native path and nothing is remembered. */
  setEnabled(enabled:boolean):void {this.enabled=enabled;}
  dispose():void {
    if(this.disposed)return;this.disposed=true;const r=this.routing;
    if(r._handleObjectFunction===this.wrapped)r._handleObjectFunction=this.native;
    if(r._renderObjectDirect===this.wrapped)r._renderObjectDirect=this.native;
    if(r._attributes.delete===this.wrappedDelete)r._attributes.delete=this.nativeDelete;
  }

  private direct(object:Drawn,material:Material,scene:Scene,camera:Camera,lights:unknown,group:unknown,clipping:Clipping,pass?:string|null):void {
    const r=this.routing;
    if(!this.enabled||this.disposed||r._currentRenderBundle!==null){this.native.call(r,object,material,scene,camera,lights,group,clipping,pass);return;}
    const context=r._currentRenderContext,key=pass??null,list=this.entries.get(object);
    let entry:Entry|undefined;
    if(list)for(let i=0;i<list.length;i++){const e=list[i]!;if(e.material===material&&e.context===context&&e.lights===lights&&e.pass===key){entry=e;break;}}
    if(entry&&this.admits(entry,object,material,camera,clipping)){this.draw(entry,camera,group,clipping);return;}
    this.native.call(r,object,material,scene,camera,lights,group,clipping,pass);this.counts.natives++;
    this.remember(entry,list,object,material,scene,camera,lights,context,clipping,key);
  }

  /** The native lookup would return this render object unchanged: same geometry and named streams, same
   * material version, same lights and renderer context key, clipping already compiled. */
  private admits(entry:Entry,object:Drawn,material:Material,camera:Camera,clipping:Clipping):boolean {
    const draw=entry.draw,geometry=object.geometry;
    if(entry.dead||entry.destroyed!==this.destroyed||geometry!==entry.geometry||draw.geometry!==geometry||material.version!==entry.materialVersion||draw.version!==entry.materialVersion
      ||object.receiveShadow!==entry.receiveShadow||draw.attributes!==entry.attributes||draw._bindings!==entry.bindings||draw._nodeBuilderState!==entry.state
      ||geometry.index!==entry.index||geometry.indirect!==entry.indirect||(camera as Flags).isArrayCamera===true||(material as Flags).wireframe===true)return false;
    const node=this.routing.contextNode;if(node.id!==entry.contextId||node.version!==entry.contextVersion)return false;
    if(clipping!==null&&clipping.cacheKey!==draw.clippingContextCacheKey)return false;
    if(this.nodesKey(draw)!==entry.nodesKey)return false;
    const attributes=geometry.attributes as unknown as Record<string,Attribute|undefined>,names=entry.names,ids=entry.ids;
    for(let i=0;i<names.length;i++){const a=attributes[names[i]!];if(a===undefined||(a.isInterleavedBufferAttribute?a.data!.uuid:a.id)!==ids[i])return false;}
    return true;
  }
  /** The scene part of the render object's dynamic key. Three caches it per render call; so does this. */
  private nodesKey(draw:Draw):unknown {
    if((draw.material as Flags).isShadowPassMaterial===true)return 0;
    const r=this.routing,call=r.info.calls;
    if(this.memoCall!==call||this.memoScene!==draw.scene||this.memoLights!==draw.lightsNode){this.memoKey=r._nodes.getCacheKey(draw.scene,draw.lightsNode);this.memoCall=call;this.memoScene=draw.scene;this.memoLights=draw.lightsNode;}
    return this.memoKey;
  }

  /** `Renderer._renderObjectDirect` of r186 with its lookup already answered. */
  private draw(entry:Entry,camera:Camera,group:unknown,clipping:Clipping):void {
    const r=this.routing,draw=entry.draw;this.counts.shortcuts++;
    draw.camera=camera;draw.clippingContext=clipping;draw.drawRange=entry.geometry.drawRange;draw.group=group;
    const refresh=r._nodes.needsRefresh(draw);
    if(refresh===RenderObjectRefreshType.FULL){r._nodes.updateBefore(draw);this.streams(entry);r._nodes.updateForRender(draw);this.bind(entry);}
    else if(refresh===RenderObjectRefreshType.SHARED){r._nodes.updateBefore(draw);r._nodes.updateForRender(draw);r._bindings.updateSharedForRender(draw);}
    r._pipelines.updateForRender(draw);
    if(r._pipelines.isReady(draw)){r.backend.draw(draw,r.info);if(refresh!==RenderObjectRefreshType.NONE)r._nodes.updateAfter(draw);}
  }
  /** Native upload of the vertex, index and indirect streams, skipped while none of them has a new version.
   * The versions are read before the native update: a write made during it is seen at the next draw. */
  private streams(entry:Entry):void {
    const streams=entry.streams,versions=entry.versions;let same=true;
    for(let i=0;i<streams.length;i++){const s=streams[i]!;if(s.version!==versions[i]||s.usage===DynamicDrawUsage){same=false;break;}}
    if(same){this.counts.streamSkips++;return;}
    for(let i=0;i<streams.length;i++)versions[i]=streams[i]!.version;
    this.routing._geometries.updateForRender(entry.draw);this.counts.streamUpdates++;
  }
  /** Native update of the bind groups. While every texture, sampler and storage buffer is the one already
   * bound at its version, only the uniform buffers remain to update, by the native calls in the native order. */
  private bind(entry:Entry):void {
    const r=this.routing,draw=entry.draw;
    if(!entry.plain){r._bindings.updateForRender(draw);this.counts.nativeBindings++;return;}
    const textures=entry.textures;
    for(let i=0;i<textures.length;i++){
      const b=textures[i]!,t=b.texture;
      if(t===null||t===undefined||t!==b.textureNode!.value||b.version!==t.version||t.isStorageTexture===true){r._bindings.updateForRender(draw);this.counts.bindingUpdates++;return;}
    }
    const storage=entry.storage,attributes=entry.storageAttributes,versions=entry.storageVersions;
    for(let i=0;i<storage.length;i++){
      const b=storage[i]!,a=b.attribute;
      if(a===undefined||a!==attributes[i]||a.version!==versions[i]||a.usage===DynamicDrawUsage||b.updateRanges!==undefined&&b.updateRanges.length>0){
        for(let j=0;j<storage.length;j++){const next=storage[j]!.attribute;attributes[j]=next;versions[j]=next?next.version:NaN;}
        r._bindings.updateForRender(draw);this.counts.bindingUpdates++;return;
      }
    }
    const nodes=r._nodes,backend=r.backend,uniforms=entry.uniforms;
    for(let i=0;i<uniforms.length;i++){
      const b=uniforms[i]!;if(nodes.updateGroup(b)===false)continue;
      if(b.update())backend.updateBinding(b);
      if(b.updateRanges!==undefined&&b.updateRanges.length>0)b.clearUpdateRanges!();
    }
    this.counts.bindingSkips++;
  }

  /** After a completed native draw: keep what its checks compared. */
  private remember(previous:Entry|undefined,list:Entry[]|undefined,object:Drawn,material:Material,scene:Scene,camera:Camera,lights:unknown,context:object,clipping:Clipping,pass:string|null):void {
    const r=this.routing;
    if(r._currentRenderContext!==context||(material as Flags).wireframe===true||(camera as Flags).isArrayCamera===true){this.counts.refused++;return;}
    const draw=r._objects.get(object,material,scene,camera,lights,context,clipping,pass),geometry=object.geometry;
    const attributes=draw.attributes,ids=draw.attributesId,bindings=draw._bindings,state=draw._nodeBuilderState;
    if(draw.geometry!==geometry||attributes===null||ids===null||bindings===null||state===null||!r._pipelines.isReady(draw)||clipping!==null&&clipping.cacheKey!==draw.clippingContextCacheKey){this.counts.refused++;return;}
    let entry=this.owned.get(draw);
    if(!entry){
      entry={material,context,lights,pass,draw,dead:false} as Entry;this.owned.set(draw,entry);
      const retired=entry,dispose=draw.onDispose,counts=this.counts;
      draw.onDispose=function(this:unknown){retired.dead=true;counts.retired++;return dispose.call(this);};
    }
    if(previous&&previous!==entry)previous.dead=true;
    if(!list){list=[];this.entries.set(object,list);}
    for(let i=list.length-1;i>=0;i--)if(list[i]!.dead)list.splice(i,1);
    if(!list.includes(entry))list.push(entry);
    entry.destroyed=this.destroyed;entry.geometry=geometry;entry.index=geometry.index;entry.indirect=geometry.indirect;
    entry.materialVersion=material.version;entry.nodesKey=this.nodesKey(draw);entry.contextId=r.contextNode.id;entry.contextVersion=r.contextNode.version;entry.receiveShadow=object.receiveShadow;
    entry.attributes=attributes;entry.names=Object.keys(ids);entry.ids=entry.names.map(name=>ids[name]!);
    const streams=new Set<Stream>();
    for(const attribute of attributes)streams.add(attribute.isInterleavedBufferAttribute?attribute.data!:attribute);
    if(geometry.index)streams.add(geometry.index);if(geometry.indirect)streams.add(geometry.indirect as unknown as Stream);
    // Unknown versions: the first shortcut draw runs the native stream update once, then keeps what it read before it.
    entry.streams=[...streams];entry.versions=entry.streams.map(()=>NaN);
    entry.state=state;entry.bindings=bindings;entry.plain=true;entry.uniforms=[];entry.textures=[];entry.storage=[];
    for(const group of bindings)for(const binding of group.bindings){
      if(binding.isStorageBuffer===true)entry.storage.push(binding);
      else if(binding.isUniformBuffer===true)entry.uniforms.push(binding);
      else if(binding.isSampler===true&&binding.textureNode!==undefined)entry.textures.push(binding);
      else entry.plain=false;
    }
    entry.storageAttributes=entry.storage.map(()=>undefined);entry.storageVersions=entry.storage.map(()=>NaN);
    this.counts.remembered++;
  }
}
