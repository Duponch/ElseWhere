import { roomWithoutStats303 } from './room-region-limit-303.ts';
import { isBedKind } from './bed-kinds.ts';
import { BedOwners,furnitureRoomRole,roomOwners,roomRoleOf,type RoomRole,type RoomRoleParts } from './room-role.ts';
import { isStove } from './food-workstations.ts';
import { footprintCells } from './definitions.ts';
import { cookingSpot } from './cooking-bills.ts';
import { LightEnvironment, LightEnvironmentCache, lightSpeedFactor } from './light-environment.ts';
import { type RoomSpace,type RoomTopology } from './room-topology.ts';
import { schemaAtLeast } from './schema-range.ts';
import { registerWorkEnvironmentCache } from './work-environment-registry.ts';
import { peekStructureMembershipToken } from './structure-navigation.ts';
import type { Cell, Pawn, Structure, World } from './types.ts';

/* RimWorld 1.6.4871 (schema 301 family): the electric crematorium derives from
 * BuildingBase, without workTableRoomRole, so it neither suffers the 0.8
 * not-in-room factor nor counts toward a workshop; RoomRoleWorker_Laboratory
 * scores 60 per research bench or drug lab (workTableRoomRole Laboratory),
 * and the multi-analyzer, a facility without that role, does not count. */
const roomRules301=schemaAtLeast(301);

export type WorkRoomRole=RoomRole;
export interface WorkRoom {
  readonly space:RoomSpace;readonly covered:number;readonly psychologicallyOutdoors:boolean;readonly role:WorkRoomRole;
  roleIfPlaced(kind:Structure['kind']):RoomRole;
  /** Whose room it is (Room.Owners). */
  readonly owners:readonly Pawn[];
}
export const lightWorkFactor=lightSpeedFactor;
export interface ProductionFactors {light:number;lighting:number;outdoors:number;roomRole:number;station:number;total:number}

/** A room as its buildings make it, kept between reads. `beds` are places in
 * the structure list: the use and the owners of a bed change without the list. */
interface RoomRecord {readonly space:RoomSpace;readonly covered:number;readonly psychologicallyOutdoors:boolean;readonly proper:boolean;readonly counts:RoomRoleParts['counts'];readonly beds:readonly number[]}
const NO_COUNTS:RoomRoleParts['counts']=Object.freeze({});
/** The role is worked out at its first reading: most reads of a room do not ask for it. */
class ReadRoom implements WorkRoom {
  private known:RoomRole|undefined;private bedList:readonly Structure[]|undefined;
  private readonly record:RoomRecord;private readonly world:World;private readonly bedOwners:()=>BedOwners;
  constructor(record:RoomRecord,world:World,bedOwners:()=>BedOwners){this.record=record;this.world=world;this.bedOwners=bedOwners;}
  get space():RoomSpace {return this.record.space;}
  get covered():number {return this.record.covered;}
  get psychologicallyOutdoors():boolean {return this.record.psychologicallyOutdoors;}
  private get beds():readonly Structure[] {return this.bedList??=this.record.beds.map(i=>this.world.structures[i]!);}
  get role():RoomRole {return this.known??=this.record.proper?roomRoleOf({counts:this.record.counts,beds:this.beds},this.bedOwners()):'none';}
  /** Room.GetRoomRoleIfBuildingPlaced, for a building that is not a bed. */
  roleIfPlaced(kind:Structure['kind']):RoomRole {
    if(!this.record.proper)return 'none';
    const own=furnitureRoomRole(kind,this.world.schemaVersion),counts=own?{...this.record.counts,[own]:(this.record.counts[own]??0)+1}:this.record.counts;
    return roomRoleOf({counts,beds:this.beds},this.bedOwners());
  }
  get owners():readonly Pawn[] {return this.record.beds.length?roomOwners(this.role,this.beds,this.bedOwners()):[];}
}

const WORKSHOP_TABLES:ReadonlySet<Structure['kind']>=new Set<Structure['kind']>(['fueled-smithy','electric-smithy','brewery','electric-smelter','biofuel-refinery','machining-table','fabrication-bench','art-bench','stonecutter','tailor-bench','electric-tailor-bench']);
/** building.workTableRoomRole: the room where a work table keeps its full speed. */
export const workTableRole=(kind:Structure['kind']):'laboratory'|'kitchen'|'workshop'|undefined=>
  kind==='drug-lab'||kind==='research-bench'||kind==='hi-tech-research-bench'?'laboratory':isStove(kind)?'kitchen':WORKSHOP_TABLES.has(kind)?'workshop':undefined;

/** Read-only decision snapshot. No temperature, beauty, comfort or mood implied. */
export class WorkEnvironment extends LightEnvironment {
  private readonly records:ReadonlyMap<number,RoomRecord>;private readonly world:World;
  private readonly rooms=new Map<number,ReadRoom>();private bedOwners:BedOwners|undefined;
  private readonly rules301:boolean;
  constructor(light:LightEnvironment,records:ReadonlyMap<number,RoomRecord>,world:World,rules301=false){
    super(light.topology,light.roofs,light.artificial,light.sky);this.records=records;this.world=world;this.rules301=rules301;
  }
  room(cell:Cell):WorkRoom|undefined {
    const space=this.topology.at(cell.x,cell.z);if(space?.kind!=='space')return undefined;
    let room=this.rooms.get(space.id);
    if(!room){const record=this.records.get(space.id);if(!record)return undefined;room=new ReadRoom(record,this.world,()=>this.bedOwners??=new BedOwners(this.world));this.rooms.set(space.id,room);}
    return room;
  }
  /** `glowIgnored`: the worker is blind, its work speed ignores darkness (schema 301).
   * `facilityOffset` (schema 355): linked tool cabinets' WorkTableWorkSpeedFactor
   * offset, added to the bench's base before the unpowered StatPart. */
  production(station:Structure,worker:Cell,glowIgnored=false,facilityOffset=0):ProductionFactors {
    const room=this.room(station.kind==='electric-crematorium'?cookingSpot(station):station),light=this.lightAt(worker),lighting=glowIgnored?1:lightWorkFactor(light);
    const outdoors=room?.psychologicallyOutdoors ? .8 : 1;
    const requiredRole=station.kind==='electric-crematorium'?'workshop':workTableRole(station.kind);
    const roomRole=requiredRole&&!(this.rules301&&station.kind==='electric-crematorium')&&room&&!room.psychologicallyOutdoors&&room.role!==requiredRole ? .8 : 1;
    const base=station.kind==='campfire'||station.kind==='crafting-spot'||station.kind==='tailor-bench'||station.kind==='electric-tailor-bench'&&!station.power?.on ? .5 : 1;
    if(facilityOffset>0){
      const coreBase=station.kind==='campfire'||station.kind==='crafting-spot'||station.kind==='tailor-bench' ? .5 : 1,unpowered=station.kind==='electric-tailor-bench'&&!station.power?.on ? .5 : 1,boosted=(coreBase+facilityOffset)*unpowered;
      return {light,lighting,outdoors,roomRole,station:boosted,total:lighting*outdoors*roomRole*boosted};
    }
    return {light,lighting,outdoors,roomRole,station:base,total:lighting*outdoors*roomRole*base};
  }
}

/** Caller owned: validates barriers on each useful read, not per pawn/frame.
 * Local glow is rebuilt only on barrier or lit-source changes. Tick and roof
 * coverage affect sky sampling without rerunning the flood. */
export class WorkEnvironmentCache {
  private readonly light:LightEnvironmentCache;
  readonly localLight:LightEnvironmentCache['localLight'];
  /** `light`: the map's shared cache (sharedLightEnvironmentCache) for the engine; a private one otherwise. */
  constructor(light=new LightEnvironmentCache()){this.light=light;this.localLight=light.localLight;}
  /* The rooms of the last read. They depend only on the topology, the roofed
   * cells, the structure list (kinds, cells and orientations are immutable:
   * an unchanged shared membership token proves the same structures in the
   * same order), the map width and the rule family, so the same inputs give
   * the same rooms. The map is never mutated after its read. */
  private last?:{topology:RoomTopology;roofs:ReadonlySet<number>;token:object;width:number;rules301:boolean;rooms:ReadonlyMap<number,RoomRecord>};
  readLight(world:World):LightEnvironment {return this.light.read(world);}
  read(world:World,light=this.readLight(world)):WorkEnvironment {
    const {topology,roofs}=light,rules301=roomRules301(Number(world.schemaVersion)),token=peekStructureMembershipToken(world),last=this.last;
    if(token&&last&&last.token===token&&last.topology===topology&&last.roofs===roofs&&last.width===world.width&&last.rules301===rules301)return new WorkEnvironment(light,last.rooms,world,rules301);
    const covered=new Map<number,number>(),parts=new Map<number,{counts:{-readonly [K in keyof RoomRoleParts['counts']]:number};beds:number[]}>();
    for(const index of roofs){const room=topology.at(index%world.width,Math.floor(index/world.width));if(room?.kind==='space')covered.set(room.id,(covered.get(room.id)??0)+1);}
    for(let at=0;at<world.structures.length;at++) {
      const s=world.structures[at]!,bed=isBedKind(s.kind),counts=bed?undefined:furnitureRoomRole(s.kind,world.schemaVersion);
      if(!bed&&!counts)continue;
      const ids=new Set<number>();for(const cell of s.kind==='electric-crematorium'?[cookingSpot(s)]:footprintCells(s)){const r=topology.at(cell.x,cell.z);if(r?.kind==='space')ids.add(r.id);}
      for(const id of ids){let v=parts.get(id);if(!v)parts.set(id,v={counts:{},beds:[]});if(counts)v.counts[counts]=(v.counts[counts]??0)+1;else v.beds.push(at);}
    }
    const rooms=new Map<number,RoomRecord>();
    for(const space of topology.allSpaces()) {
      const count=covered.get(space.id)??0,unroofed=space.cellCount-count,own=parts.get(space.id);
      const psychologicallyOutdoors=unroofed>=300||space.touchesMapEdge&&unroofed>=space.cellCount*.5;
      rooms.set(space.id,{space,covered:count,psychologicallyOutdoors,proper:!space.touchesMapEdge&&!roomWithoutStats303(world.schemaVersion,topology,space.id),counts:own?.counts??NO_COUNTS,beds:own?.beds??[]});
    }
    this.last=token?{topology,roofs,token,width:world.width,rules301,rooms}:undefined;
    return new WorkEnvironment(light,rooms,world,rules301);
  }
}
registerWorkEnvironmentCache(WorkEnvironmentCache);
