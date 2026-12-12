import { coreCameraAltitude, listenerPose, type AudioCamera } from './spatial.ts';
import type { Resource, World } from '../sim/types.ts';
import { plantGrowth,createPlantGrowthReader } from '../sim/plants.ts';
import { plantLeafless } from '../sim/plant-life.ts';
import { TICKS_PER_DAY } from '../sim/types.ts';
import { calendarTick } from '../sim/calendar.ts';
import { outdoorTemperature } from '../sim/temperature.ts';
import type { WeatherKind } from '../sim/weather-definitions.ts';
import { biomeHasNightInsects, NIGHT_INSECTS_BED, nightInsectsGain } from './game-sounds.ts';
import type { ContinuousSource } from './continuous.ts';
import {readResidentCollectionChanges379,readResidentCollectionDirectory379,type ResidentCollectionDirectory379} from '../bridge/resident-collection-changes-379.ts';

/** Global weather follows the map camera but softens as the listener rises. */
export function ambientCameraGain(camera: AudioCamera): number {
  const height = listenerPose(camera).y;
  return Math.max(0.15, 1 / (1 + Math.max(0, height - 2) / 32));
}

/** Core volume curves by camera altitude, for the orthographic view only (the
 * perspective keeps the gain above). Ambient_NightInsects_Standard: 0.99 at 11,
 * 0.24 at 27.5, silent from 42.5 (about 76 visible cells). */
export function insectsCameraGain(camera: AudioCamera): number {
  if (camera.mode === 'perspective') return ambientCameraGain(camera);
  const altitude = coreCameraAltitude(camera);
  if (altitude <= 11.0473) return .9918624;
  if (altitude <= 27.45536) return .9918624 + (altitude - 11.0473) / (27.45536 - 11.0473) * (.2410323 - .9918624);
  return Math.max(0, .2410323 * (42.48009 - altitude) / (42.48009 - 27.45536));
}
/** Core Ambient_Wind_*: full up to altitude 40.9, silent from 60.1. */
export function windCameraGain(camera: AudioCamera): number {
  const gain = ambientCameraGain(camera);
  return camera.mode === 'perspective' ? gain : gain * Math.max(0, Math.min(1, (60.1 - coreCameraAltitude(camera)) / (60.1 - 40.9)));
}

const FOLIAGE_CELL = 8;
const FOLIAGE_RADIUS = 28;
type CanopyDeposit={cell:number;right:number;lower:number;lowerRight:number;a:number;b:number;c:number;d:number};
type ResidentCanopyRow={plant:Resource;cells:readonly number[];deposit:CanopyDeposit|undefined;stable:boolean};
type ResidentCanopy={world:World;records:Map<number,ResidentCanopyRow>;ordered:number[]};
const canopyPlant=(plant:Resource)=> (plant.kind==='tree'||plant.kind==='berries')&&plant.species!=='saguaro';
function canopyCells(plant:Resource,columns:number):readonly number[]{const x=Math.floor(plant.x/FOLIAGE_CELL),z=Math.floor(plant.z/FOLIAGE_CELL),cell=z*columns+x;return [cell,cell+1,cell+columns,cell+columns+1];}
function canopyDeposit(world:World,plant:Resource,cells:readonly number[],readGrowth:(plant:Resource)=>number):CanopyDeposit|undefined{
 if(plantLeafless(world,plant))return;
 const growth=readGrowth(plant),weight=(plant.kind==='tree'?1:.15)*growth*growth,gx=plant.x/FOLIAGE_CELL,gz=plant.z/FOLIAGE_CELL,fx=gx-Math.floor(gx),fz=gz-Math.floor(gz);
 return {cell:cells[0]!,right:cells[1]!,lower:cells[2]!,lowerRight:cells[3]!,a:weight*(1-fx)*(1-fz),b:weight*fx*(1-fz),c:weight*(1-fx)*fz,d:weight*fx*fz};
}

/** Snapshot-only canopy census. Bilinear deposition keeps the listening field
 * continuous across cells; camera queries visit a bounded neighbourhood, never
 * resources. This controls one existing rustle loop, not one voice per tree. */
export class FoliageAmbience {
  private density = new Float32Array(0);
  private columns = 0;
  private rows = 0;
  private snapshotResources:readonly Resource[]|undefined;
  private snapshotTimeInvariant=false;
  private stableDeposits:WeakMap<Resource,CanopyDeposit>|undefined;
  private resident:ResidentCanopy|undefined;
  reset():void {this.resident=undefined;this.snapshotResources=undefined;this.snapshotTimeInvariant=false;this.stableDeposits=undefined;this.density=new Float32Array(0);this.columns=this.rows=0;}

  /** Accepted resources have an ordered private membership journal. Maintain
   * only the actual canopy members and stable deposits. A dirty-bin variant
   * was slower on Forges (most trees have a time-dependent growth input),
   * so fold this much smaller directory in original order instead. A single
   * environment reader serves all dynamic trees. Unknown/reordered history
   * takes the exact complete census. */
  private adoptResident(world:World,directory:ResidentCollectionDirectory379,columns:number,rows:number,resized:boolean):void {
    let state=this.resident;
    if(state?.world===world&&!resized)return;
    let growthReader:((plant:Resource)=>number)|undefined;
    const readGrowth=(plant:Resource)=>(plant.growth??1)===1?1:(growthReader??=createPlantGrowthReader(world))(plant);
    const proof=!resized&&state?readResidentCollectionChanges379(state.world,world,'resources'):undefined;
    if(!state||!proof){
      this.columns=columns;this.rows=rows;this.density=new Float32Array(columns*rows);
      state={world,records:new Map(),ordered:[]};this.resident=state;
      for(const plant of world.resources)if(canopyPlant(plant)){state.ordered.push(plant.id);this.registerCanopy(state,world,plant,readGrowth);}
    }else{
      const dirty=new Set<number>();let membershipChanged=false;
      for(const edge of proof.edges){membershipChanged||=!!(edge.removed.length||edge.added.length);for(const changes of [edge.removed,edge.added,edge.updated])for(const row of changes)dirty.add(row.id);}
      for(const id of dirty){
        const old=state.records.get(id),slot=directory.source(id),plant=slot===undefined?undefined:world.resources[slot];
        if(plant&&canopyPlant(plant)){if(!old)membershipChanged=true;if(old?.plant!==plant)this.registerCanopy(state,world,plant,readGrowth);}
        else if(old){state.records.delete(id);membershipChanged=true;}
      }
      if(membershipChanged)state.ordered=[...state.records.keys()].map(id=>({id,slot:directory.source(id)})).sort((a,b)=>(a.slot??Infinity)-(b.slot??Infinity)).map(row=>row.id);
      this.density.fill(0);
    }
    // Refold Float32 in exactly the original source order, including growth
    // rounding and skipped leaves, without reading unrelated plants at all.
    for(const id of state.ordered){const row=state.records.get(id)!,d=row.stable?row.deposit:canopyDeposit(world,row.plant,row.cells,readGrowth);
      if(d){this.density[d.cell]!+=d.a;this.density[d.right]!+=d.b;this.density[d.lower]!+=d.c;this.density[d.lowerRight]!+=d.d;}}
    state.world=world;
  }
  private registerCanopy(state:ResidentCanopy,world:World,plant:Resource,readGrowth:(plant:Resource)=>number):ResidentCanopyRow {
    const cells=canopyCells(plant,this.columns),stable=(plant.growth??1)===1&&plant.plantLife?.leaflessAt===undefined,row={plant,cells,stable,deposit:stable?canopyDeposit(world,plant,cells,readGrowth):undefined};
    state.records.set(plant.id,row);
    return row;
  }

  /** Opt-in is reserved for immutable decoder snapshots; direct callers retain
   * the original census and same-tick mutation semantics. */
  adopt(world: World,immutableSnapshot=false): void {
    const columns = Math.ceil(world.width / FOLIAGE_CELL) + 1;
    const rows = Math.ceil(world.height / FOLIAGE_CELL) + 1;
    const resized=columns!==this.columns||rows!==this.rows;
    const directory=immutableSnapshot?readResidentCollectionDirectory379(world,'resources'):undefined;
    if(directory){this.snapshotResources=undefined;this.snapshotTimeInvariant=false;this.stableDeposits=undefined;this.adoptResident(world,directory,columns,rows,resized);return;}
    this.resident=undefined;
    if(immutableSnapshot&&!resized&&this.snapshotResources===world.resources&&this.snapshotTimeInvariant)return;
    if (columns !== this.columns || rows !== this.rows) {
      this.columns = columns; this.rows = rows;
      this.density = new Float32Array(columns * rows);
    } else this.density.fill(0);
    if(immutableSnapshot){
      if(resized||!this.stableDeposits)this.stableDeposits=new WeakMap();
      const deposits=this.stableDeposits;
      let timeInvariant=true;
      for(const plant of world.resources){
        if(plant.kind!=='tree'&&plant.kind!=='berries'||plant.species==='saguaro')continue;
        const stable=(plant.growth??1)===1&&plant.plantLife?.leaflessAt===undefined;
        if(!stable)timeInvariant=false;
        const deposit=deposits.get(plant);
        if(!deposit){
          if(plantLeafless(world,plant))continue;
          const growth=plantGrowth(world,plant),weight=(plant.kind==='tree'?1:.15)*growth*growth;
          const gx=plant.x/FOLIAGE_CELL,gz=plant.z/FOLIAGE_CELL;
          const x=Math.floor(gx),z=Math.floor(gz),fx=gx-x,fz=gz-z;
          const cell=z*columns+x,right=z*columns+x+1,lower=(z+1)*columns+x,lowerRight=(z+1)*columns+x+1;
          const a=weight*(1-fx)*(1-fz),b=weight*fx*(1-fz),c=weight*(1-fx)*fz,d=weight*fx*fz;
          this.density[cell]!+=a;this.density[right]!+=b;this.density[lower]!+=c;this.density[lowerRight]!+=d;
          if(stable)deposits.set(plant,{cell,right,lower,lowerRight,a,b,c,d});
          continue;
        }
        // Keep unrounded JS contributions and the original per-resource order.
        this.density[deposit.cell]!+=deposit.a;this.density[deposit.right]!+=deposit.b;
        this.density[deposit.lower]!+=deposit.c;this.density[deposit.lowerRight]!+=deposit.d;
      }
      this.snapshotResources=world.resources;this.snapshotTimeInvariant=timeInvariant;
      return;
    }
    // A mutable read revokes every cached Resource witness, even if unchanged.
    this.snapshotResources=undefined;this.snapshotTimeInvariant=false;this.stableDeposits=undefined;
    for (const plant of world.resources) {
      if (plant.kind !== 'tree' && plant.kind !== 'berries') continue;
      if (plant.species === 'saguaro' || plantLeafless(world, plant)) continue;
      const growth = plantGrowth(world, plant);
      const weight = (plant.kind === 'tree' ? 1 : .15) * growth * growth;
      const gx = plant.x / FOLIAGE_CELL, gz = plant.z / FOLIAGE_CELL;
      const x = Math.floor(gx), z = Math.floor(gz), fx = gx - x, fz = gz - z;
      // Resource coordinates are validated by simulation/save boundaries.
      this.density[z * columns + x]! += weight * (1 - fx) * (1 - fz);
      this.density[z * columns + x + 1]! += weight * fx * (1 - fz);
      this.density[(z + 1) * columns + x]! += weight * (1 - fx) * fz;
      this.density[(z + 1) * columns + x + 1]! += weight * fx * fz;
    }
  }

  gain(x: number, z: number): number {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return 0;
    const radius2 = FOLIAGE_RADIUS * FOLIAGE_RADIUS;
    const minX = Math.max(0, Math.ceil((x - FOLIAGE_RADIUS) / FOLIAGE_CELL));
    const maxX = Math.min(this.columns - 1, Math.floor((x + FOLIAGE_RADIUS) / FOLIAGE_CELL));
    const minZ = Math.max(0, Math.ceil((z - FOLIAGE_RADIUS) / FOLIAGE_CELL));
    const maxZ = Math.min(this.rows - 1, Math.floor((z + FOLIAGE_RADIUS) / FOLIAGE_CELL));
    let canopy = 0;
    for (let iz = minZ; iz <= maxZ; iz++) for (let ix = minX; ix <= maxX; ix++) {
      const d2 = (ix * FOLIAGE_CELL - x) ** 2 + (iz * FOLIAGE_CELL - z) ** 2;
      const weight = Math.max(0, 1 - d2 / radius2);
      canopy += this.density[iz * this.columns + ix]! * weight * weight;
    }
    return 1 - Math.exp(-canopy / 24);
  }
}

/** Core WeatherDef.ambientSounds gives fog and foggy rain their own wind. */
const STORM_WEATHER: ReadonlySet<WeatherKind> = new Set(['dry-thunderstorm', 'rainy-thunderstorm', 'snow-hard']);
const CLEAR_WIND_WEATHER: ReadonlySet<WeatherKind> = new Set(['clear', 'snow-gentle']);

/** The biome and weather beds of the game sounds of 22 November: night insects
 * (Core Ambient_NightInsects_Standard, by hour and outdoor temperature) and the
 * weather's wind bed. Built with the other loops on a snapshot or a camera move,
 * never per image; each is one non-spatial voice. */
export function gameAmbienceSources(world: World, focus: { x: number; z: number }, weather: WeatherKind, cameraGain: number, insectsGain = cameraGain): ContinuousSource[] {
  const sources: ContinuousSource[] = [];
  if (biomeHasNightInsects(world.site?.biome)) {
    const hour = 24 * (calendarTick(world) % TICKS_PER_DAY) / TICKS_PER_DAY;
    const insects = nightInsectsGain(hour, outdoorTemperature(world)) * insectsGain;
    if (insects > .02) sources.push({ id: 'ambient:night-insects', kind: NIGHT_INSECTS_BED, x: focus.x, z: focus.z, gain: insects });
  }
  const bed = weather === 'fog' || weather === 'foggy-rain' ? 'weather.wind-fog'
    : STORM_WEATHER.has(weather) ? 'weather.wind-storm' : CLEAR_WIND_WEATHER.has(weather) ? 'weather.wind-clear' : undefined;
  if (bed) sources.push({ id: `ambient:${bed}`, kind: bed, x: focus.x, z: focus.z, gain: cameraGain });
  return sources;
}
