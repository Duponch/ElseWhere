import {climateCycleOffset655} from './scenario-map-state-655.ts';
import {advanceVents} from './vent.ts';
import { volcanicTemperatureOffset310 } from './volcanic-winter-state-310.ts';
import { seasonalOutdoorTemperature } from './site-climate.ts';
import { advanceCoolers } from './cooler.ts';
import { activeHeatwave,heatwaveOffset } from './heatwave.ts';
import { coldSnapOffset } from './cold-snap.ts';
import { applyThermalSources } from './thermal-sources.ts';
import { TICKS_PER_DAY, type Cell, type World } from './types.ts';
import { ThermalTopologyCache, type ThermalLayout } from './thermal-topology.ts';
import { structureById } from './structure-navigation.ts';
import {thermalCellOwners379} from './thermal-cell-owners-379.ts';
import {terrainJournalReadOwner} from './terrain-read-scope.ts';
import {verifyTerrainWriteCaches} from './terrain-mutation-journal.ts';
import {effectiveCore297} from './core-phase-297.ts';

export interface ThermalRegion {cells:number[];temperature:number}
export interface ThermalState {regions:ThermalRegion[]}
export function outdoorTemperature(input:number|Pick<World,'tick'|'heatwaves'|'miscIncidents'|'gameProfile'|'climate'>):number {const tick=typeof input==='number'?input:input.tick;return (typeof input==='number'?21+7*Math.cos(2*Math.PI*(input%TICKS_PER_DAY/TICKS_PER_DAY+.32)):seasonalOutdoorTemperature(input))+heatwaveOffset(tick,typeof input==='number'?undefined:activeHeatwave(input))+(typeof input==='number'?0:coldSnapOffset(input)+volcanicTemperatureOffset310(input)+climateCycleOffset655(input,tick));}
const contexts=new WeakMap<World,ThermalTopologyCache>();
export function thermalLayout(world:World):ThermalLayout {
  let cache=contexts.get(world);if(!cache){cache=new ThermalTopologyCache();contexts.set(world,cache);}return cache.read(world);
}
const sameCells=(a:number[],b:number[])=>a===b||a.length===b.length&&a.every((v,i)=>v===b[i]);
const sameRegions=(regions:ThermalRegion[],layout:ThermalLayout)=>regions.length===layout.rooms.length&&regions.every((r,i)=>sameCells(r.cells,layout.rooms[i]!.cells));
const reconciledLayouts=new WeakMap<World,{owner:object;regions:ThermalRegion[]|undefined;layout:ThermalLayout}>();

/** Cells, not a transient room ID, carry the thermal history across save/rebuild.
 * A split inherits its old air; merging mixes by overlapping air-cell volume. */
export function reconcileTemperature(world:World,layout=thermalLayout(world)):ThermalLayout {
  const source=world.thermal?.regions,old=source??[],owner=terrainJournalReadOwner(),known=owner&&reconciledLayouts.get(world);
  // Both region membership and the topology snapshot are immutable under the
  // actual owner. Heat sources only change temperatures; geometry commits
  // replace one of these identities. Public calls retain literal cell checks.
  if(known&&known.owner===owner&&known.regions===source&&known.layout===layout){if(verifyTerrainWriteCaches&&!sameRegions(old,layout))throw Error('Unobserved reconciled thermal geometry mutation under a closed owner');return layout;}
  if(sameRegions(old,layout)){if(owner)reconciledLayouts.set(world,{owner,regions:source,layout});return layout;}
  if(!layout.rooms.length){delete world.thermal;if(owner)reconciledLayouts.set(world,{owner,regions:undefined,layout});return layout;}
  const previous=new Map<number,number>();for(const r of old)for(const i of r.cells)previous.set(i,r.temperature);
  const outside=outdoorTemperature(world);
  world.thermal={regions:layout.rooms.map(r=>({cells:r.cells,temperature:r.cells.reduce((sum,i)=>sum+(previous.get(i)??outside),0)/r.cells.length}))};
  if(owner)reconciledLayouts.set(world,{owner,regions:world.thermal.regions,layout});
  return layout;
}

/** One current cell, without allocating the all-cell view used by batch readers.
 * Read the original region lists on every call, including public in-place edits.
 * Reverse order preserves TemperatureView's last-write priority for overlaps. */
export function temperatureAt(world:World,cell:Cell):number {
  const index=cell.z*world.width+cell.x,regions=world.thermal?.regions;
  if(!regions?.length)return outdoorTemperature(world);
  // Actual closed thermal membership already owns a cell-to-last-region
  // table. Point readers (mood, farming, brewery, sleeping) observe the
  // live temperature rather than allocating a snapshot or searching every
  // room's member cells. Unowned/public callers retain their exact reverse
  // literal scan, including malformed/out-of-map fixtures.
  const owners=thermalCellOwners379(world);
  if(owners){const slot=owners.slots[index];return slot?owners.regions[slot-1]!.temperature:outdoorTemperature(world);}
  for(let i=(regions?.length??0)-1;i>=0;i--)if(regions![i]!.cells.includes(index))return regions![i]!.temperature;
  return outdoorTemperature(world);
}

/** RoomTempTracker.DeepEqualizationTempChangePerInterval: 15 °C, 5E-05 per Core tick. */
export const DEEP_ROOF_TEMPERATURE=15,DEEP_ROOF_EXCHANGE=.00005;

export class TemperatureView {
  private temperatures?:Map<number,number>;
  /* Without a layout: region slot + 1 per cell (0: no region) and the region
   * temperatures read at construction, the same answers as a Map from cell to
   * temperature filled in region order (last region wins). The Map is kept
   * when a region cell is not an index of this map. */
  private slots?:Int32Array;private temps?:number[];
  private layout?:ThermalLayout;
  private regions:ThermalRegion[];
  readonly outside:number;
  constructor(world:World,layout?:ThermalLayout) {
    this.outside=outdoorTemperature(world);this.layout=layout;this.regions=world.thermal?.regions??[];
    if(!layout){
      const owners=thermalCellOwners379(world);
      if(owners){this.slots=owners.slots;this.temps=this.regions.map(r=>r.temperature);return;}
      const regions=this.regions,size=world.width*world.height;let valid=Number.isSafeInteger(size)&&size>=0;
      if(valid){
        const slots=new Int32Array(size),temps:number[]=[];
        fill:for(let k=0;k<regions.length;k++){const r=regions[k]!;temps.push(r.temperature);for(const i of r.cells){if(!(Number.isInteger(i)&&i>=0&&i<size)){valid=false;break fill;}slots[i]=k+1;}}
        if(valid){this.slots=slots;this.temps=temps;}
      }
      if(!valid){this.temperatures=new Map();for(const r of regions)for(const i of r.cells)this.temperatures.set(i,r.temperature);}
    }
  }
  at(world:Pick<World,'width'>,cell:Cell):number {
    const i=cell.z*world.width+cell.x;
    if(this.layout)return this.regions[this.layout.indices[i]!]?.temperature??this.outside;
    if(this.slots){const slot=this.slots[i];return slot?this.temps![slot-1]??this.outside:this.outside;}
    return this.temperatures!.get(i)??this.outside;
  }
}

/** Core MapTemperature runs the passive room exchange at Core 7 modulo120.
 * This physical-frontier entry point leaves active sources and portals on
 * their existing clocks. Wall exchange is the mean of every wall cell, not
 * Core's sampled fifth. RoomTempTracker: a thin roof exchanges with outside, no
 * roof fourteen times faster; overhead mountain isolates and only cools the
 * room towards DEEP_ROOF_TEMPERATURE. */
export function advancePassiveTemperature468(world:World):boolean {
  if(world.schemaVersion<468||effectiveCore297(world)%120!==7)return false;
  const before=world.thermal,layout=reconcileTemperature(world),regions=world.thermal?.regions;
  let changed=before!==world.thermal;
  if(!regions?.length)return changed;
  const outside=outdoorTemperature(world),previous=regions.map(r=>r.temperature);
  const air=(id:number)=>id>=0?previous[id]!:outside;
  for(let id=0;id<regions.length;id++) {
    const r=regions[id]!,shape=layout.rooms[id]!,temperature=r.temperature;
    if(shape.door)continue;
    const difference=outside-temperature;
    const adjusted=Math.abs(difference)<100?difference:Math.sign(difference)*100+5*(difference-Math.sign(difference)*100);
    const open=shape.unroofed/r.cells.length,thick=(shape.thick??0)/r.cells.length;
    let change=adjusted*((1-open-thick)*.00005+open*.0007)*120;
    for(const i of shape.equalize){const target=layout.indices[i]!;change+=((target===-2?(temperature+outside)/2:air(target))-temperature)*.00017*120/r.cells.length;}
    if(thick>=.001&&temperature>DEEP_ROOF_TEMPERATURE)change+=(DEEP_ROOF_TEMPERATURE-temperature)*thick*DEEP_ROOF_EXCHANGE*120;
    r.temperature=Math.max(-273.15,Math.min(1000,temperature+change));
    changed||=r.temperature!==temperature;
  }
  for(let id=0;id<regions.length;id++)if(layout.rooms[id]!.isolatedDoor) {
    const r=regions[id]!,temperature=r.temperature;let change=0;
    for(const i of layout.rooms[id]!.equalize){const target=layout.indices[i]!;change+=((target===-2?(temperature+outside)/2:air(target))-temperature)*.00017*120;}
    r.temperature=Math.max(-273.15,Math.min(1000,temperature+change));
    changed||=r.temperature!==temperature;
  }
  return changed;
}

/** Ten Core ticks per local step for sources and door conductance. Historical
 * schemas also retain their passive exchange at this old local cadence. */
export function advanceTemperature(world:World,layout:ThermalLayout):void {
  const regions=world.thermal?.regions;if(!regions?.length){applyThermalSources(world,layout);advanceCoolers(world,layout,outdoorTemperature(world));return;}
  const outside=outdoorTemperature(world),previous=world.schemaVersion<468?regions.map(r=>r.temperature):undefined;
  const air=(id:number)=>id>=0?previous![id]!:outside;
  if(world.schemaVersion<468)for(let id=0;id<regions.length;id++) {
    const r=regions[id]!,shape=layout.rooms[id]!,difference=outside-r.temperature;
    if(shape.door)continue;
    const adjusted=Math.abs(difference)<100?difference:Math.sign(difference)*100+5*(difference-Math.sign(difference)*100);
    let change=adjusted*((1-shape.unroofed/r.cells.length)*.00005+shape.unroofed/r.cells.length*.0007)*10;
    for(const i of shape.equalize){const target=layout.indices[i]!;change+=((target===-2?(r.temperature+outside)/2:air(target))-r.temperature)*.00017*10/r.cells.length;}
    r.temperature=Math.max(-273.15,Math.min(1000,r.temperature+change));
  }
  // This call mutates air and cooler modes only. Array.find's first matching
  // ID, from the shared id index (validated on each read), without a scan of
  // every structure.
  for(const door of layout.doors) {
    const neighbors=door.neighbors;if(!neighbors.length)continue;
    const mean=neighbors.reduce((n,id)=>n+(id<0?outside:regions[id]!.temperature),0)/neighbors.length;
    const own=layout.indices[door.cell]!;if(own>=0)regions[own]!.temperature=mean;
    if(neighbors.length<2)continue;
    const open=structureById(world,door.id)!.door!.open,rate=10/(open?34:375);
    for(const id of neighbors)if(id>=0){const r=regions[id]!;r.temperature+=(mean-r.temperature)*Math.min(1,rate/r.cells.length);}
  }
  // Core also exchanges through walls for a doorway without an adjacent
  // ordinary air region. Apply after the portal mean so it cannot erase heat.
  if(world.schemaVersion<468)for(let id=0;id<regions.length;id++)if(layout.rooms[id]!.isolatedDoor) {
    const r=regions[id]!,temperature=r.temperature;let change=0;
    for(const i of layout.rooms[id]!.equalize){const target=layout.indices[i]!;change+=((target===-2?(temperature+outside)/2:air(target))-temperature)*.00017*10;}
    r.temperature=Math.max(-273.15,Math.min(1000,temperature+change));
  }
  advanceVents(world,layout,outside);
  applyThermalSources(world,layout);
  advanceCoolers(world,layout,outside);
}
