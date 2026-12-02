import {bedSlotCell,bedSlotsCount,pawnBedSlot,bedSlotClaimed} from './bed-slots.ts';
import {isBedKind} from './bed-kinds.ts';
import {canWatchTelevisionFromBed414} from './medical-television-414.ts';
import {deconstructionReserved} from './deconstruction-rules.ts';
import {targetBuildingPlayerUse263} from './world-target-building-263.ts';
import type {OrdinaryRecreationTask} from './recreation-rules.ts';
import type {Cell,Pawn,Structure,World} from './types.ts';
import type {RoomTopology} from './room-topology.ts';
const same=(a:Cell,b:Cell)=>a.x===b.x&&a.z===b.z;

export function televisionBedPlace446(w:World,p:Pawn,bed:Structure,target:Cell):boolean {
 if(w.schemaVersion<446||!isBedKind(bed.kind)||!targetBuildingPlayerUse263(w,bed)||!!bed.prisoner!==!!p.prisoner||deconstructionReserved(w,bed.id,p.id))return false;
 for(const slot of [0,1] as const){
  const cell=slot<bedSlotsCount(bed)?bedSlotCell(bed,slot):undefined;
  if(cell&&same(cell,target)&&(bed.medical||pawnBedSlot(p,bed)===slot)&&!bedSlotClaimed(w,bed,slot,p.id))return true;
 }
 return false;
}
export function bedTelevisionSiteValid446(w:World,p:Pawn,t:OrdinaryRecreationTask,tv:Structure,topology?:()=>RoomTopology):boolean {
 const bed=w.structures.find(s=>s.id===t.televisionBedId446);
 return !!bed&&t.activity==='watch-television'&&t.seatId===undefined&&televisionBedPlace446(w,p,bed,t.target)
  &&!deconstructionReserved(w,tv.id,p.id)&&canWatchTelevisionFromBed414(w,t.target,bed,tv,topology);
}
