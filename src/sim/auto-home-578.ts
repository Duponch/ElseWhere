import { prepareAnimalAreaCellsEdit287 } from './animal-area-commands-287.ts';
import { footprintCells } from './definitions.ts';
import type { Cell,CommandResult,World } from './types.ts';

/** Schema 578: Core AutoHomeAreaMaker. While PlaySettings.autoHomeArea is on
 * (Core default; the campaign stores only "off"), every frame and every
 * player building that spawns marks the home area around itself
 * (MarkHomeAroundThing: a 4-cell border on the rotated size, measured from
 * the building's Position), a building claimed by the player does the same
 * (Notify_BuildingClaimed), and every cell added to a stockpile or growing
 * zone marks the 9 × 9 square centred on it (Notify_ZoneCellAdded). Nothing
 * is ever removed. Repairs, cleaning, firefighting and breakdowns read the
 * new cells at their next pass. Before 578 nothing here runs. */
export const AUTO_HOME_SCHEMA_578=578;
export const BORDER=4;

export interface AutoHomeOwner578 {schemaVersion:unknown;autoHomeOff578?:true}
export const autoHomeActive578=(w:AutoHomeOwner578):boolean=>Number(w.schemaVersion)>=AUTO_HOME_SCHEMA_578&&w.autoHomeOff578!==true;

/** Strict: absent, or exactly `true` from schema 578 as an own enumerable
 * data property (a map view forwards the campaign value by an accessor). */
export function validAutoHomeOff578(input:Record<string,unknown>,version:number):boolean {
  const descriptor=Object.getOwnPropertyDescriptor(input,'autoHomeOff578');
  const value=descriptor&&'value'in descriptor?descriptor.value:input.autoHomeOff578;
  if(value===undefined)return true;
  if(version<AUTO_HOME_SCHEMA_578||value!==true)return false;
  return !descriptor||!('value'in descriptor)||descriptor.enumerable===true;
}
export type AutoHomeCommand578={type:'auto-home-mode';enabled:boolean};
/** The play setting toggle (Core PlaySettings row), on the campaign root. */
export function applyAutoHomeMode578(root:World,command:AutoHomeCommand578):CommandResult {
  if(root.schemaVersion<AUTO_HOME_SCHEMA_578)return {ok:false,code:'invalid-command',reason:'Commande inconnue.'};
  const keys=Reflect.ownKeys(command);
  if(keys.length!==2||!keys.includes('type')||!keys.includes('enabled')||typeof command.enabled!=='boolean')return {ok:false,code:'invalid-command',reason:'Réglage de la zone domestique invalide.'};
  if(command.enabled)delete root.autoHomeOff578;else root.autoHomeOff578=true;
  return {ok:true};
}

/** Core building.expandHomeArea false among the player's buildings: hidden
 * conduit, spike and IED traps, grave. Their frames still expand (a frame
 * def keeps the default). */
const KEEPS_HOME=new Set<string>(['hidden-conduit','spike-trap','ied-high-explosive','ied-incendiary','ied-emp','ied-smoke','ied-firefoam','ied-antigrain','grave']);
export const expandsHomeArea578=(kind:string):boolean=>!KEEPS_HOME.has(kind);

/** MarkHomeAroundThing: CellRect(Position.x - RotatedSize.x/2 - 4,
 * Position.z - RotatedSize.z/2 - 4, RotatedSize + 8), clipped to the map.
 * The anchor is Core's Position wherever the footprint follows
 * GenAdj.OccupiedRect (an even size reaches one cell further on the low
 * side, as in Core); a footprint the formula would not cover takes the same
 * 4-cell border on its own bounds. */
export function homeCellsAroundFootprint578(w:Pick<World,'width'|'height'>,anchor:Cell,cells:readonly Cell[]):number[] {
  let minX=anchor.x,maxX=anchor.x,minZ=anchor.z,maxZ=anchor.z;
  for(const c of cells){if(c.x<minX)minX=c.x;if(c.x>maxX)maxX=c.x;if(c.z<minZ)minZ=c.z;if(c.z>maxZ)maxZ=c.z;}
  const width=maxX-minX+1,height=maxZ-minZ+1;
  let x0=anchor.x-Math.floor(width/2)-BORDER,z0=anchor.z-Math.floor(height/2)-BORDER;
  let x1=x0+width+2*BORDER-1,z1=z0+height+2*BORDER-1;
  if(x0>minX-BORDER+1||z0>minZ-BORDER+1||x1<maxX+BORDER-1||z1<maxZ+BORDER-1){x0=minX-BORDER;z0=minZ-BORDER;x1=maxX+BORDER;z1=maxZ+BORDER;}
  const out:number[]=[];
  for(let z=Math.max(0,z0);z<=Math.min(w.height-1,z1);z++)for(let x=Math.max(0,x0);x<=Math.min(w.width-1,x1);x++)out.push(z*w.width+x);
  return out;
}
/** CellRect.CenteredOn(c, 4) for each zone cell added, clipped to the map. */
export function homeCellsAroundZoneCells578(w:Pick<World,'width'|'height'>,cells:Iterable<number>):number[] {
  const out:number[]=[];
  for(const c of cells){const x=c%w.width,z=Math.floor(c/w.width);
    for(let nz=Math.max(0,z-BORDER);nz<=Math.min(w.height-1,z+BORDER);nz++)for(let nx=Math.max(0,x-BORDER);nx<=Math.min(w.width-1,x+BORDER);nx++)out.push(nz*w.width+nx);}
  return out;
}
const sortedHas=(a:readonly number[],v:number):boolean=>{let lo=0,hi=a.length-1;while(lo<=hi){const m=(lo+hi)>>1,x=a[m]!;if(x===v)return true;if(x<v)lo=m+1;else hi=m-1;}return false;};
/** Adds cells to this map's home area (Area_Home[c] = true); a no-op when
 * all of them are already home. Animals kept to the home area follow its new
 * cells exactly as after a painted rectangle. */
export function addHomeCells578(w:World,cells:readonly number[]):boolean {
  if(!autoHomeActive578(w)||!cells.length)return false;
  const home=w.home??[],added=new Set<number>();
  for(const c of cells)if(!sortedHas(home,c))added.add(c);
  if(!added.size)return false;
  const extra=[...added].sort((a,b)=>a-b),future:number[]=new Array(home.length+extra.length);
  for(let i=0,j=0,k=0;k<future.length;k++)future[k]=j>=extra.length||i<home.length&&home[i]!<extra[j]!?home[i++]!:extra[j++]!;
  const animal=prepareAnimalAreaCellsEdit287(w,{kind:'home'},future);
  if(!animal.ok||!animal.begin()||!animal.adoptOwner())return false;
  w.home=future;
  if(!animal.adoptRuntime())throw Error('Automatic home area animal phase failed');
  return true;
}
type Footprinted={kind:string;x:number;z:number;orientation?:number};
const cellsOf=(s:Footprinted):Cell[]=>footprintCells(s as Parameters<typeof footprintCells>[0]);
/** Notify_BuildingSpawned / Notify_BuildingClaimed for a player building. */
export function expandHomeAroundBuilding578(w:World,s:Footprinted):boolean {
  if(!autoHomeActive578(w)||!expandsHomeArea578(s.kind))return false;
  return addHomeCells578(w,homeCellsAroundFootprint578(w,s,cellsOf(s)));
}
/** A frame (Building) spawning: always, whatever it will become. */
export function expandHomeAroundFrame578(w:World,job:Footprinted):boolean {
  if(!autoHomeActive578(w))return false;
  return addHomeCells578(w,homeCellsAroundFootprint578(w,job,cellsOf(job)));
}
export function expandHomeAroundZoneCells578(w:World,cells:readonly number[]):boolean {
  if(!autoHomeActive578(w)||!cells.length)return false;
  return addHomeCells578(w,homeCellsAroundZoneCells578(w,cells));
}
