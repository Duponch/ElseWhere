import {AUTOCANNON_MIN_RANGE_406,AUTOCANNON_PROFILE_406,URANIUM_TURRET_MIN_RANGE_410,URANIUM_TURRET_PROFILE_410} from '../sim/autocannon-406';
import {isPenBarrier,penRegion,penTerrainBlocked} from '../sim/animal-pens';
import {isBedKind} from '../sim/bed-kinds';
import {buildingUseCell} from '../sim/building-use-cell';
import {isBookcaseKind383} from '../sim/bookcase-383';
import {coolerFaces} from '../sim/cooler';
import {footprintCells} from '../sim/definitions';
import {isDiningSeat} from '../sim/dining';
import {isPassageDoor} from '../sim/door-rules';
import {FOAM_TURRET_RANGE_406} from '../sim/foam-turret-content-406';
import {cardinalToBedHead,dresserCoversBed} from '../sim/furniture-stats';
import {IED_SPECIAL_412} from '../sim/ied-special-412';
import {miniTurretRadiusCells} from '../sim/mini-turret-presentation';
import {MORTAR_MAN_CORE_649} from '../sim/mortar-man-649';
import {orbitalBeaconCells} from '../sim/orbital-rules';
import {isPowerActive,isPowerTrader} from '../sim/power-rules';
import {researchFacilityLinked} from '../sim/research-facilities';
import {horseshoeCells} from '../sim/recreation-space';
import {isTelevision} from '../sim/flatscreen-413';
import {televisionWatchCells} from '../sim/television-recreation';
import {windClearance} from '../sim/wind-rules';
import {SUN_LAMP_DISPLAY_RADIUS} from '../sim/sun-lamp';
import {roomWithoutStats303} from '../sim/room-region-limit-303';
import {RoomTopologyCache} from '../sim/room-topology';
import {isToolCabinetBench355,toolCabinetReaches355,footprintsInSight355} from '../sim/tool-cabinet-355';
import {podLauncherPort409} from '../sim/transport-pod-content-409';
import {WALL_LAMP_GLOW_363} from '../sim/wall-lamp-363';
import {WALL_TORCH_413} from '../sim/wall-torch-413';
import {watermillOnWater414} from '../sim/watermill-414';
import {watermillGroundCells414,watermillUseRect414,watermillWaterCells414} from '../sim/watermill-content-414';
import type {Cell,Orientation,Structure,StructureKind,World} from '../sim/types';

/** What Core draws around a building, both while it is placed (PlaceWorker.
 * DrawGhost, Designator_Place) and while it is selected (Thing.DrawExtra
 * SelectionOverlays, for the defs with drawPlaceWorkersWhileSelected). Pure
 * geometry read from the confirmed World: no promise of access or power. */
export interface GuideContour {readonly cells:readonly number[];readonly color:number}
export interface GuideLink {readonly from:Cell;readonly to:Cell;readonly inactive?:true}
export interface BuildingGuides {readonly contours:readonly GuideContour[];readonly links:readonly GuideLink[]}
export type GuideSubject=Cell&{readonly kind:StructureKind;readonly orientation:Orientation;readonly structure?:Structure};

export const GUIDE_COLORS=Object.freeze({range:0x9bbeb0,danger:0xe79c7c,plain:0xf4ecda,light:0xcccc66,hot:0xed7050,cold:0x55b6ec,pen:0x86c77e,water:0x6b8ff0,bad:0xe46f58,good:0x9dd9ca});

/** Verb range and minimum range of each turret gun (Buildings_Security_Turrets). */
const TURRET_RANGES:Partial<Record<StructureKind,{range:number;minimum?:number}>>={
  'mini-turret':{range:28.9},
  'autocannon-turret':{range:AUTOCANNON_PROFILE_406.range,minimum:AUTOCANNON_MIN_RANGE_406},
  'uranium-slug-turret':{range:URANIUM_TURRET_PROFILE_410.range,minimum:URANIUM_TURRET_MIN_RANGE_410},
  'foam-turret':{range:FOAM_TURRET_RANGE_406},'rocket-swarm-turret':{range:29.9},
};
/** ThingDef.specialDisplayRadius, on selection and under the cursor. */
const DISPLAY_RADIUS:Partial<Record<StructureKind,number>>={
  'firefoam-popper':9.9,'moisture-pump':6.9,'deep-drill':2.6,'psychic-emanator':14.9,column:6.9,
  'ied-high-explosive':3.9,'ied-incendiary':3.9,'ied-emp':IED_SPECIAL_412['ied-emp'].radius,'ied-smoke':IED_SPECIAL_412['ied-smoke'].radius,
  'ied-firefoam':IED_SPECIAL_412['ied-firefoam'].radius,'ied-antigrain':IED_SPECIAL_412['ied-antigrain'].radius,
};
/** PlaceWorker_GlowRadius: glow radius less 2.1, only while placing. The sun
 * lamp keeps its own exact preview of lit cells (RecreationHints). */
const GLOW_RADIUS:Partial<Record<StructureKind,number>>={'torch-lamp':10,'wall-torch':WALL_TORCH_413.glow.radius,campfire:10,'standing-lamp':12,'wall-lamp':WALL_LAMP_GLOW_363.radius,'flood-light':24};
const GLOW_OFFSET=2.1;
const HEATERS:ReadonlySet<StructureKind>=new Set<StructureKind>(['torch-lamp','wall-torch','campfire','heater']);
const FACILITY_KINDS:ReadonlySet<StructureKind>=new Set<StructureKind>(['tool-cabinet','multi-analyzer','vitals-monitor','end-table','dresser']);

const center=(cells:readonly Cell[]):Cell=>({x:cells.reduce((n,c)=>n+c.x,0)/cells.length,z:cells.reduce((n,c)=>n+c.z,0)/cells.length});
const inMap=(w:World,c:Cell):boolean=>c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height;
const indices=(w:World,cells:readonly Cell[]):number[]=>cells.filter(c=>inMap(w,c)).map(c=>c.z*w.width+c.x);

/** The cells of the room at a place when that room keeps its own temperature
 * (Room.UsesOutdoorTemperature false): exactly the live thermal regions. */
function indoorCells(world:World,cell:Cell):readonly number[]|undefined {
  if(!inMap(world,cell))return;
  const index=cell.z*world.width+cell.x;
  return world.thermal?.regions.find(r=>r.cells.includes(index))?.cells;
}

/* ------------------------------------------------------------- facilities */

const isBench=(kind:StructureKind):boolean=>isToolCabinetBench355(kind);
const isLinkableBed=(kind:StructureKind):boolean=>isBedKind(kind)&&kind!=='sleeping-spot'&&kind!=='double-sleeping-spot';
/** CompProperties_Facility.linkableBuildings, read from the served side. */
function facilitiesOf(kind:StructureKind):readonly StructureKind[] {
  return [...isBench(kind)?['tool-cabinet' as const]:[],...kind==='hi-tech-research-bench'?['multi-analyzer' as const]:[],
    ...kind==='hospital-bed'?['vitals-monitor' as const]:[],...isLinkableBed(kind)?['end-table' as const,'dresser' as const]:[]];
}
const maxSimultaneous=(facility:StructureKind):number=>facility==='tool-cabinet'?2:1;
/** CompAffectedByFacilities.CanPotentiallyLinkTo without the count. */
function reaches(world:World,served:Structure,facility:Structure):boolean {
  if(facility.kind==='tool-cabinet')return toolCabinetReaches355(world,served,facility);
  if(facility.kind==='multi-analyzer')return researchFacilityLinked(world,served,facility);
  const bed=footprintCells(served),cells=footprintCells(facility);
  if(facility.kind==='vitals-monitor')return bed.some(b=>cells.some(c=>Math.abs(b.x-c.x)<=1&&Math.abs(b.z-c.z)<=1))&&footprintsInSight355(world,bed,cells);
  return (facility.kind==='end-table'?cardinalToBedHead(bed[0]!,cells[0]!):dresserCoversBed(bed,cells))&&footprintsInSight355(world,bed,cells);
}
/** IsBetter: nearest true center first, then lower x, then lower z. */
function rank(served:Structure,list:readonly Structure[]):Structure[] {
  const origin=center(footprintCells(served)),at=(s:Structure)=>{const c=center(footprintCells(s));return Math.hypot(c.x-origin.x,c.z-origin.z);};
  return list.map(s=>({s,d:at(s)})).sort((a,b)=>a.d-b.d||a.s.x-b.s.x||a.s.z-b.s.z||a.s.id-b.s.id).map(v=>v.s);
}
function linked(world:World,served:Structure,kind:StructureKind,extra?:Structure):Structure[] {
  const list=world.structures.filter(s=>s.kind===kind&&s!==served&&reaches(world,served,s));
  return rank(served,extra?[...list,extra]:list).slice(0,maxSimultaneous(kind));
}
/** CompFacility.CanBeActive: a facility that needs power must have it. */
const inactive=(s:Structure):boolean=>isPowerTrader(s.kind)&&!isPowerActive(s);
const link=(a:Structure,b:Structure,off:boolean):GuideLink=>({from:center(footprintCells(a)),to:center(footprintCells(b)),...off?{inactive:true as const}:{}});

function facilityLinks(world:World,subject:Structure,placing:boolean):GuideLink[] {
  const links:GuideLink[]=[];
  for(const kind of facilitiesOf(subject.kind))
    for(const facility of linked(world,subject,kind))links.push(link(subject,facility,!placing&&inactive(facility)));
  if(!FACILITY_KINDS.has(subject.kind))return links;
  for(const served of world.structures){
    if(served===subject||!facilitiesOf(served.kind).includes(subject.kind))continue;
    if(!placing){if(linked(world,served,subject.kind).includes(subject))links.push(link(subject,served,inactive(subject)));continue;}
    if(!reaches(world,served,subject))continue;
    const before=linked(world,served,subject.kind),after=linked(world,served,subject.kind,subject);
    if(!after.includes(subject))continue;
    links.push(link(subject,served,false));
    // DrawRedLineToPotentiallySupplantedFacility.
    const lost=before.find(f=>!after.includes(f));if(lost)links.push(link(served,lost,true));
  }
  return links;
}

/** PlaceWorker_DrawLinesToBookcasesInRoom and its mirror: the closed room
 * under the cursor, and a line to each research bench or bookcase in it. */
function libraryGuides(world:World,subject:Structure,contours:GuideContour[],links:GuideLink[]):void {
  const topology=new RoomTopologyCache().read(world),room=topology.at(subject.x,subject.z);
  if(room?.kind!=='space'||room.touchesMapEdge||roomWithoutStats303(world.schemaVersion,topology,room.id))return;
  const cells:number[]=[];for(let i=0;i<world.width*world.height;i++)if(topology.labelAt(i)===room.id)cells.push(i);
  contours.push({cells,color:GUIDE_COLORS.plain});
  const wanted=isBookcaseKind383(subject.kind)?(k:StructureKind)=>k==='research-bench'||k==='hi-tech-research-bench':(k:StructureKind)=>isBookcaseKind383(k);
  for(const s of world.structures)if(wanted(s.kind)&&topology.labelAt(s.z*world.width+s.x)===room.id)links.push({from:{x:subject.x,z:subject.z},to:center(footprintCells(s))});
}

/** AnimalPenBlueprintEnclosureCalculator: the ground a pen marker would hold
 * once the planned fences, walls and doors are built; nothing if it leaks. */
export function plannedPenCells(world:World,cell:Cell):number[]|undefined {
  const {width,height}=world,size=width*height,blocked=new Uint8Array(size);
  for(let i=0;i<size;i++)if(penTerrainBlocked(world,i))blocked[i]=1;
  for(const s of world.structures)if(isPenBarrier(s))for(const c of footprintCells(s))blocked[c.z*width+c.x]=1;
  for(const j of world.jobs)if(j.kind==='fence'||j.kind==='wall'||j.kind==='cooler'||j.kind==='vent'||j.kind==='barricade'||isPassageDoor(j.kind)&&j.kind!=='animal-flap')
    for(const c of footprintCells({...j,kind:j.kind,orientation:j.orientation??0}))if(inMap(world,c))blocked[c.z*width+c.x]=1;
  const origin=cell.z*width+cell.x;if(!inMap(world,cell)||blocked[origin])return;
  const queue=[origin];blocked[origin]=1;
  for(let head=0;head<queue.length;head++){
    const i=queue[head]!,x=i%width,z=Math.floor(i/width);
    if(x===0||z===0||x===width-1||z===height-1)return;
    for(const next of [i-1,i+1,i-width,i+width])if(!blocked[next]){blocked[next]=1;queue.push(next);}
  }
  return queue;
}

/** Everything drawn for one building, placed (no `structure`) or selected. */
export function buildingGuides(world:World,subject:GuideSubject):BuildingGuides {
  const contours:GuideContour[]=[],links:GuideLink[]=[],{kind,structure}=subject,placing=!structure;
  const thing:Structure=structure??{id:-1,kind,x:subject.x,z:subject.z,orientation:subject.orientation,footprint:'standard'} as Structure;
  const ring=(radius:number,color:number)=>contours.push({cells:miniTurretRadiusCells(world,subject,radius),color});
  const room=(cell:Cell,color:number)=>{const cells=indoorCells(world,cell);if(cells)contours.push({cells,color});};

  const turret=TURRET_RANGES[kind];
  if(turret){
    if(structure?.turret?.wick)ring(kind==='uranium-slug-turret'?5.9:3.9,GUIDE_COLORS.danger);
    else{ring(turret.range,GUIDE_COLORS.range);if(turret.minimum)ring(turret.minimum,GUIDE_COLORS.range);}
  }
  // A mortar reaches the whole map: only its dead zone is drawn, once built.
  if(kind==='mortar'&&!placing)ring(MORTAR_MAN_CORE_649.minRange,GUIDE_COLORS.range);
  const display=DISPLAY_RADIUS[kind];if(display)ring(display,GUIDE_COLORS.plain);
  const glow=GLOW_RADIUS[kind];if(glow&&placing)ring(glow-GLOW_OFFSET,GUIDE_COLORS.light);
  // PlaceWorker_WatchArea; while placing, the first pin and television keep
  // the finer preview of RecreationHints, as the wind turbine and sun lamp do.
  if(kind==='hoopstone-ring'||kind==='horseshoes'&&!placing)contours.push({cells:indices(world,horseshoeCells(subject)),color:GUIDE_COLORS.plain});
  if(isTelevision(kind)&&(kind!=='tube-television'||!placing))contours.push({cells:indices(world,televisionWatchCells(subject)),color:GUIDE_COLORS.plain});
  if(kind==='wind-turbine'&&!placing)contours.push({cells:indices(world,windClearance(subject)),color:GUIDE_COLORS.plain});
  if(kind==='sun-lamp'&&!placing)ring(SUN_LAMP_DISPLAY_RADIUS,GUIDE_COLORS.plain);
  if(HEATERS.has(kind))room(subject,GUIDE_COLORS.hot);
  if(kind==='passive-cooler')room(subject,GUIDE_COLORS.cold);
  if(kind==='cooler'||kind==='vent'){
    const {hot,cold}=coolerFaces(subject),a=indoorCells(world,hot),b=indoorCells(world,cold),cooler=kind==='cooler';
    if(a)contours.push({cells:a,color:!cooler||a===b?GUIDE_COLORS.plain:GUIDE_COLORS.hot});
    if(b&&b!==a)contours.push({cells:b,color:cooler?GUIDE_COLORS.cold:GUIDE_COLORS.plain});
  }
  if(kind==='orbital-beacon')contours.push({cells:[...orbitalBeaconCells(world,subject)],color:GUIDE_COLORS.plain});
  if(kind==='billiards-table'&&placing){
    const cells=footprintCells(thing),x0=Math.min(...cells.map(c=>c.x))-1,x1=Math.max(...cells.map(c=>c.x))+1,z0=Math.min(...cells.map(c=>c.z))-1,z1=Math.max(...cells.map(c=>c.z))+1;
    contours.push({cells:rectangle(world,x0,x1,z0,z1),color:GUIDE_COLORS.plain});
  }
  if(kind==='pod-launcher')contours.push({cells:indices(world,[podLauncherPort409(subject)]),color:GUIDE_COLORS.good});
  if(kind==='pen-marker'){
    if(structure){const pen=penRegion(world,structure.id);if(pen?.closed)contours.push({cells:[...pen.cells],color:GUIDE_COLORS.pen});}
    else{const cells=plannedPenCells(world,subject);if(cells)contours.push({cells,color:GUIDE_COLORS.plain});}
  }
  if(kind==='watermill-generator'&&placing)watermillGuides(world,subject,contours);
  if(placing&&(kind==='research-bench'||kind==='hi-tech-research-bench'||isBookcaseKind383(kind)))libraryGuides(world,thing,contours,links);
  // GenDraw.DrawInteractionCells, except where a seat already marks the cell.
  const use=buildingUseCell(subject);
  if(use&&!world.structures.some(s=>isDiningSeat(s.kind)&&s.x===use.x&&s.z===use.z))contours.push({cells:indices(world,[use]),color:GUIDE_COLORS.plain});
  if(FACILITY_KINDS.has(kind)||facilitiesOf(kind).length)links.push(...facilityLinks(world,thing,placing));
  return {contours,links};
}
function rectangle(world:World,x0:number,x1:number,z0:number,z1:number):number[] {
  const cells:number[]=[];
  for(let z=Math.max(0,z0);z<=Math.min(world.height-1,z1);z++)for(let x=Math.max(0,x0);x<=Math.min(world.width-1,x1);x++)cells.push(z*world.width+x);
  return cells;
}
/** PlaceWorker_WatermillGenerator: the ground under the house, the water under
 * the wheel, and the stretch of river each mill uses. */
function watermillGuides(world:World,mill:GuideSubject,contours:GuideContour[]):void {
  const use=(m:Cell&{orientation?:Orientation})=>watermillUseRect414(m),mine=use(mill);
  const cells=(r:typeof mine)=>rectangle(world,r.left,r.right,r.top,r.bottom);
  let shared=false;
  for(const other of [...world.structures.filter(s=>s.kind==='watermill-generator'),...world.jobs.filter(j=>j.kind==='watermill-generator')]){
    const rect=use(other);contours.push({cells:cells(rect),color:GUIDE_COLORS.water});
    if(rect.left<=mine.right&&rect.right>=mine.left&&rect.top<=mine.bottom&&rect.bottom>=mine.top)shared=true;
  }
  contours.push({cells:cells(mine),color:shared?GUIDE_COLORS.danger:GUIDE_COLORS.good});
  contours.push({cells:indices(world,watermillGroundCells414(mill)),color:GUIDE_COLORS.plain});
  contours.push({cells:indices(world,watermillWaterCells414(mill)),color:watermillOnWater414(world,mill)?GUIDE_COLORS.good:GUIDE_COLORS.bad});
}
/** The kinds whose guides are worth computing at all. */
export function hasBuildingGuides(kind:StructureKind,placing:boolean):boolean {
  return !!buildingUseCell({kind,x:0,z:0,orientation:0})||kind==='hoopstone-ring'||isTelevision(kind)&&(kind!=='tube-television'||!placing)||!placing&&(kind==='horseshoes'||kind==='wind-turbine'||kind==='sun-lamp')||!!TURRET_RANGES[kind]||!!DISPLAY_RADIUS[kind]||HEATERS.has(kind)||FACILITY_KINDS.has(kind)||kind==='mortar'||kind==='passive-cooler'||kind==='cooler'||kind==='vent'
    ||kind==='orbital-beacon'||kind==='pod-launcher'||kind==='pen-marker'||facilitiesOf(kind).length>0
    ||placing&&(!!GLOW_RADIUS[kind]||kind==='billiards-table'||kind==='watermill-generator'||kind==='research-bench'||isBookcaseKind383(kind));
}
