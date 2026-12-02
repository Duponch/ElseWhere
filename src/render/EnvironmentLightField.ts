import {lightSources,type LightSource} from '../sim/light-sources';
import {roofCoverage} from '../sim/roof-rules';
import { LocalLightCache } from '../sim/local-light';
import { RoomTopologyCache, type RoomTopology } from '../sim/room-topology';
import type { World } from '../sim/types';

/** Renderer-owned derived field. Reads are snapshot work, never frame work.
 * Do not rely on array identity: fixtures and checkpoint consumers may mutate
 * objects in place. Only meaningful changes replace the upload data. */
export interface PreparedEnvironmentLight {readonly world:World;readonly topology:RoomTopology;readonly sources:readonly LightSource[];readonly roofs:readonly number[];readonly roofKey:string}
export class EnvironmentLightField {
  constructor(private readonly rooms:{read(world:World):RoomTopology}=new RoomTopologyCache(),private readonly prepared?:(world:World)=>PreparedEnvironmentLight|undefined) {}
  private readonly lights = new LocalLightCache();
  private previousLight?: Float32Array;
  private previousTopology?:RoomTopology;
  private roofKey = '';
  width = 0;
  height = 0;
  private layers = new Uint8Array(8);
  data = this.layers.subarray(0, 4);
  colorData:Uint8Array|undefined;
  get textureData():Uint8Array{return this.layers;}
  revision = 0;
  /** Conservative bounds, including the filtering fringe and exposed faces. */
  readonly bounds = { minX: 1, minZ: 1, maxX: 0, maxZ: 0 };

  update(world: World): boolean {
    const candidate=this.prepared?.(world),prepared=candidate?.world===world?candidate:undefined;
    const topology = prepared?.topology??this.rooms.read(world),sources=prepared?.sources??lightSources(world);
    const light = this.lights.read(world, topology,sources,sources.some(s=>s.colored===true));
    const roofs = prepared?.roofs??roofCoverage(world), roofKey = prepared?.roofKey??roofs.join(',');
    // Opacity also feeds wall-side shading: it can change outside the lamps'
    // influence while LocalLightCache correctly keeps the same light array.
    if (this.width === world.width && this.height === world.height && this.previousLight === light && this.previousTopology===topology && this.roofKey === roofKey) return false;
    const size = world.width * world.height, resized=this.width !== world.width || this.height !== world.height;
    if (resized) {
      this.layers=new Uint8Array(size*8);
      this.data=this.layers.subarray(0,size*4);
    }
    const data = this.data, bounds = this.bounds;
    bounds.minX = world.width; bounds.minZ = world.height; bounds.maxX = bounds.maxZ = -1;
    const include = (i: number) => {
      const x = i % world.width, z = Math.floor(i / world.width);
      bounds.minX = Math.min(bounds.minX, x - 1.1); bounds.minZ = Math.min(bounds.minZ, z - 1.1);
      bounds.maxX = Math.max(bounds.maxX, x + 1.1); bounds.maxZ = Math.max(bounds.maxZ, z + 1.1);
    };
    for (let i = 0; i < size; i++) {
      // The business field may reach full growth light. Rendering retains its
      // existing half-light range without wrapping a full value in one byte.
      data[i * 4] = Math.round(Math.min(.5, light[i]!) * 510);
      if (data[i * 4]) include(i);
      data[i * 4 + 1] = 0;
      data[i * 4 + 2] = topology.at(i % world.width, Math.floor(i / world.width))?.kind === 'space' ? 0 : 255;
      data[i * 4 + 3] = 255;
    }
    for (const i of roofs) { data[i * 4 + 1] = 255; include(i); }
    this.width = world.width; this.height = world.height;
    const rgb=this.lights.rgb;
    if(rgb&&(resized||rgb!==this.colorData))this.layers.set(rgb,size*4);
    this.colorData=rgb;
    this.previousLight = light;this.previousTopology=topology; this.roofKey = roofKey; this.revision++;
    return true;
  }
}
