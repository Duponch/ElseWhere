import {isColonist} from './affiliation.ts';
import {footprintCells} from './definitions.ts';
import {isRoomDoor} from './door-rules.ts';
import {pawnBody} from './health-rules.ts';
import {gainRecreation,RECREATION_GAIN} from './recreation-rules.ts';
import {captureStructureNavigation,structuresOfKind} from './structure-navigation.ts';
import {isTelevisionCell,televisionGain,televisionSameRoom,tvActive} from './television-recreation.ts';
import {targetBuildingPlayerUse263} from './world-target-building-263.ts';
import type {RoomTopology} from './room-topology.ts';
import type {Cell,Pawn,Structure,World} from './types.ts';

const feet=[[0,1],[1,0],[0,-1],[-1,0]] as const;

/** Core WatchBuildingUtility.CanWatchFromBed checks the ordinary viewing
 * rectangle as well as bed facing, same room and line of sight. */
export function canWatchTelevisionFromBed414(w:World,p:Cell,bed:Structure,tv:Structure,topology?:()=>RoomTopology):boolean {
  if(!tvActive(tv)||!targetBuildingPlayerUse263(w,tv)||w.tiles[tv.z*w.width+tv.x]?.fogged)return false;
  if(w.schemaVersion>=446&&!isTelevisionCell(tv,p))return false;
  const [dx,dz]=feet[bed.orientation]!;
  if(!footprintCells(tv).some(c=>(c.x-p.x)*dx+(c.z-p.z)*dz>=0))return false;
  if(!televisionSameRoom(w,tv,p,topology))return false;
  const geometry=captureStructureNavigation(w);
  const xDistance=p.x-tv.x,zDistance=p.z-tv.z,steps=Math.max(Math.abs(xDistance),Math.abs(zDistance));
  for(let i=1;i<steps;i++){
    const c={x:Math.round(tv.x+xDistance*i/steps),z:Math.round(tv.z+zDistance*i/steps)};
    if(w.tiles[c.z*w.width+c.x]?.terrain==='rock'
      ||geometry.at(c).some(s=>s.kind==='wall'||s.kind==='cooler'||isRoomDoor(s.kind)&&!s.door?.open))return false;
  }
  return true;
}

/** Watching shares the occupied bed with care. Nothing claims a seat or
 * disturbs the patient job. Draws and path searches are unnecessary. */
export function watchTelevisionDuringCare414(w:World,p:Pawn,bed:Structure,topology?:()=>RoomTopology):void {
  const joy=p.recreation;
  if(w.schemaVersion<414||joy.level>=95||joy.bored.television||p.prisoner||!isColonist(p))return;
  const mega=structuresOfKind(w,'megascreen-television'),flat=structuresOfKind(w,'flatscreen-television'),tubes=structuresOfKind(w,'tube-television');
  if(!mega.length&&!flat.length&&!tubes.length)return;
  const body=pawnBody(p);
  if(!body.canBeAwake||body.capacities.sight<=0)return;
  let best:Structure|undefined,distance=Infinity;
  for(const family of [tubes,flat,mega])for(const tv of family){
    const candidate=(tv.x-p.x)**2+(tv.z-p.z)**2;
    if(candidate<distance&&canWatchTelevisionFromBed414(w,p,bed,tv,topology)){best=tv;distance=candidate;}
  }
  if(best)gainRecreation(joy,'television',RECREATION_GAIN*televisionGain(best.kind));
}
