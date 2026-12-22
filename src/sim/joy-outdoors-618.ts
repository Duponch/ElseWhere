import {recordTale659} from './tales-659.ts';
import { deconstructionReserved } from './deconstruction-rules.ts';
import { campaignAuthority } from './secondary-site-context.ts';
import { effectiveCore297 } from './core-phase-297.ts';
import { emptyHistory407, HISTORIC_TALE_LIMIT_407 } from './history-407.ts';
import { footprintCells } from './definitions.ts';
import { furnitureQuality } from './furniture-stats.ts';
import { isBurialContainer256 } from './ancient-monument-runtime-256.ts';
import { corpsePawn,humanCorpse } from './human-corpses.ts';
import { factionOf } from './affiliation.ts';
import { isTrapKind357 } from './ied-traps-357.ts';
import { caveRadialPattern256 } from './local-cave-radial-256.ts';
import { cellIndex, routeToCell, type Reachability } from './pathfinding.ts';
import { gainRecreation, RECREATION_DURATION, RECREATION_GAIN, type OrdinaryRecreationTask } from './recreation-rules.ts';
import type { NeedContext } from './needs.ts';
import { isRoofed, roofIndex } from './roof-rules.ts';
import { captureRoomQuality } from './room-quality.ts';
import { filteredStructures } from './structure-navigation.ts';
import { enjoyableOutsideNow366, joyQualityFactor366, playerOwned366, viewArtTouchCell366 } from './view-art-366.ts';
import { terrainIsWater256 } from './natural-terrain-runtime-256.ts';
import type { Cell, Pawn, Structure, World } from './types.ts';

/* RimWorld 1.6.4871, schema 618: the two Meditative joy givers that need no
 * building of their own, JoyGiver_GoForWalk and JoyGiver_VisitGrave (Defs/Joy/
 * JoyGivers.xml, Defs/JobDefs/Jobs_Joy.xml, JobDriver_GoForWalk,
 * JobDriver_VisitGrave, WalkPathFinder). Below 618 neither exists and the
 * draws of the joy givers are unchanged. */
export const JOY_OUTDOORS_SCHEMA_618=618;
export const isJoyOutdoors618=(version:unknown):boolean=>Number(version)>=JOY_OUTDOORS_SCHEMA_618;

/** JoyGiverDef baseChance and JobDef joyDuration (8000 and 4000 Core ticks,
 * ten Core ticks per local tick). */
export const GO_FOR_WALK_618=Object.freeze({baseChance:1,duration:800});
export const VISIT_GRAVE_618=Object.freeze({baseChance:1,duration:RECREATION_DURATION});
/** JoyGiver_Skygaze: the rain rate above which the sky is not watched, and the
 * aurora's SkyGazeChanceFactor and SkyGazeJoyGainFactor (GameConditionDef Aurora). */
export const SKYGAZE_618=Object.freeze({maxRain:.1,auroraChance:8,auroraGain:5});
/** PawnUtility.WillSoonHaveBasicNeed: rest under 0.28 + 0.05, food under 0.3 + 0.05 (meters of 0 to 100). */
export const BASIC_NEED_SOON_618=Object.freeze({rest:33,hunger:35});
/** JoyGiver_VisitGrave: a grave weighs max(150 - distance, 5). RoomStatDef GraveVisitingJoyGainFactor: the curve over Impressiveness. */
export const GRAVE_WEIGHT_618=Object.freeze({base:150,min:5});
export const GRAVE_ROOM_CURVE_618:readonly (readonly [number,number])[]=Object.freeze([[-150,1],[0,1],[150,1.4]] as const);

/** The rest of the walk: every cell still to reach after the current target,
 * the tick the job began and the last tick it was paid (JoyTickCheckEnd is
 * paid for every tick, also those spent between two cells of a step). */
export interface Walk618 {since:number;last:number;rest:Cell[]}

export const willSoonHaveBasicNeed618=(pawn:Pick<Pawn,'rest'|'hunger'>):boolean=>pawn.rest<BASIC_NEED_SOON_618.rest||pawn.hunger<BASIC_NEED_SOON_618.hunger;

/** WalkPathFinder constants: eight cells, radial steps from 2 to 14, every third one, a turn of more than 110 degrees
 * scored down to a hundredth, a cell more than 40 away (Manhattan) from the root scored down to nothing at 70. */
export const WALK_PATH_618=Object.freeze({nodes:8,stepMin:2,stepMax:14,stride:3,maxTurn:110,farFromRoot:40,farthest:70});
const NUM_PATH_NODES=WALK_PATH_618.nodes,STEP_MAX=WALK_PATH_618.stepMax,STEP_MIN=WALK_PATH_618.stepMin,STRIDE=WALK_PATH_618.stride;
const f=Math.fround;
const manhattan=(a:Cell,b:Cell):number=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
/** IntVec3.AngleFlat: the yaw of the vector, 0 toward +z, 90 toward +x. */
const angleFlat=(dx:number,dz:number):number=>dx===0&&dz===0?0:f(((Math.atan2(dx,dz)*180/Math.PI)%360+360)%360);
/** Mathf.InverseLerp(70, 40, value), clamped. */
const inverseLerp=(value:number):number=>Math.max(0,Math.min(1,f(f(value-WALK_PATH_618.farthest)/f(WALK_PATH_618.farFromRoot-WALK_PATH_618.farthest))));

/** WalkPathFinder.TryFindWalkPath: from the root, eight cells chosen one after
 * the other among the radial cells between 2 and 14 away (every third one,
 * farthest first) for the largest summed distance to the cells already
 * chosen, then the root again. `valid(cell,from)` is ValidCell: in the map,
 * not fogged, not water or mud, unroofed, standable, allowed, in sight of
 * `from` and with no known danger. Null when a step has no valid cell. */
export function findWalkPath618(root:Cell,valid:(cell:Cell,from:Cell)=>boolean):Cell[]|null {
  const wide=caveRadialPattern256(STEP_MAX),narrow=caveRadialPattern256(STEP_MIN);
  const start=wide.count,end=narrow.count,offsets=wide.offsets;
  const list:Cell[]=[root];let current=root;
  for(let i=0;i<NUM_PATH_NODES;i++){
    let best:Cell|undefined,bestScore=-1;
    for(let index=start;index>end;index-=STRIDE){
      const [dx,dz]=offsets[index]!;
      const cell={x:current.x+dx,z:current.z+dz};
      if(!valid(cell,current))continue;
      let score=10000;
      for(const placed of list)score+=manhattan(placed,cell);
      const fromRoot=manhattan(cell,root);
      if(fromRoot>WALK_PATH_618.farFromRoot)score=f(score*inverseLerp(fromRoot));
      if(list.length>=2){
        let previous=angleFlat(list[list.length-1]!.x-list[list.length-2]!.x,list[list.length-1]!.z-list[list.length-2]!.z);
        const next=angleFlat(cell.x-current.x,cell.z-current.z);
        let turn:number;
        if(next>previous)turn=f(next-previous);else{previous=f(previous-360);turn=f(next-previous);}
        if(turn>WALK_PATH_618.maxTurn)score=f(score*f(.01));
      }
      if(list.length>=4&&manhattan(current,root)<fromRoot)score=f(score*f(1e-5));
      if(score>bestScore){best=cell;bestScore=score;}
    }
    if(!best)return null;
    list.push(best);current=best;
  }
  list.push(root);
  return list;
}

export interface WalkIo618 {
  /** The decision-local standability of recreation cells. */
  standable(cell:Cell):boolean;
  /** GenSight.LineOfSight between two cells. */
  sight(from:Cell,to:Cell):boolean;
  /** Not forbidden for this pawn: inside its allowed area. */
  allowed(cell:Cell):boolean;
  random():number;
  search(goals:ReadonlySet<number>):Reachability|null;
}
export interface WalkChoice618 {task:OrdinaryRecreationTask;path:Cell[]}

/** TerrainDef.avoidWander: water, marsh and mud, unless a floor or a bridge
 * covers them. */
export function avoidWander618(world:World,index:number):boolean {
  const tile=world.tiles[index]!;
  if(tile.bridge||tile.floor)return false;
  const t=tile.terrain;
  return t==='mud'||t==='marsh'||t==='water'||t==='water-shallow'||terrainIsWater256(t);
}

/** The known dangers a walker avoids (PawnUtility.KnownDangerAt, an edifice
 * dangerous for the pawn): the colony's own traps. */
function trapCells(world:World):ReadonlySet<number> {
  const cells=new Set<number>();
  for(const s of filteredStructures(world,'traps-357',s=>isTrapKind357(s.kind)))for(const c of footprintCells(s))cells.add(cellIndex(world,c.x,c.z));
  return cells;
}

/** RegionGrid span: a region never reaches over a 12 by 12 block of the map. */
export const WALK_ROOT_618=Object.freeze({span:12,rings:4,tries:10});
const REGION_SPAN=WALK_ROOT_618.span,REGION_RINGS=WALK_ROOT_618.rings,REGION_TRIES=WALK_ROOT_618.tries;
/** JoyGiver_GoForWalk.TryGiveJob after the weather and need checks. The clone
 * has no regions: the 12 by 12 blocks of the map, taken ring after ring around
 * the walker's own, stand for the closest outdoor region (breadth first, at
 * most a hundred of them). In each block ten random cells are tried
 * (CellFinder.TryFindRandomCellInRegion without its exhaustive second pass);
 * the first valid cell is the walk's root. The path is then the exact Core
 * path finder. A root nobody can reach, or a path that does not close, gives
 * no walk. 'pending' waits for the shared navigation budget. */
export function planWalk618(world:World,pawn:Pawn,io:WalkIo618):WalkChoice618|'pending'|null {
  const traps=trapCells(world);
  const cellOk=(cell:Cell):boolean=>{
    if(cell.x<0||cell.z<0||cell.x>=world.width||cell.z>=world.height)return false;
    const index=cellIndex(world,cell.x,cell.z),tile=world.tiles[index]!;
    return !tile.fogged&&!avoidWander618(world,index)&&!isRoofed(world,index)&&!traps.has(index)&&io.allowed(cell)&&io.standable(cell);
  };
  const bx=Math.floor(pawn.x/REGION_SPAN),bz=Math.floor(pawn.z/REGION_SPAN);
  const blocksX=Math.ceil(world.width/REGION_SPAN),blocksZ=Math.ceil(world.height/REGION_SPAN);
  let root:Cell|undefined;
  for(let ring=0;ring<=REGION_RINGS&&!root;ring++){
    for(let dz=-ring;dz<=ring&&!root;dz++)for(let dx=-ring;dx<=ring&&!root;dx++){
      if(Math.max(Math.abs(dx),Math.abs(dz))!==ring)continue;
      const x0=bx+dx,z0=bz+dz;
      if(x0<0||z0<0||x0>=blocksX||z0>=blocksZ)continue;
      for(let attempt=0;attempt<REGION_TRIES&&!root;attempt++){
        const cell={x:x0*REGION_SPAN+Math.floor(io.random()*REGION_SPAN),z:z0*REGION_SPAN+Math.floor(io.random()*REGION_SPAN)};
        if(cellOk(cell))root=cell;
      }
    }
  }
  if(!root)return null;
  const path=findWalkPath618(root,(cell,from)=>cellOk(cell)&&io.sight(from,cell));
  if(!path)return null;
  const reach=io.search(new Set([cellIndex(world,root.x,root.z)]));
  if(!reach)return 'pending';
  const route=routeToCell(world,root,reach);
  if(!route)return null;
  const [first,...rest]=path;
  return {task:{activity:'go-for-walk',buildingId:null,target:first!,phase:'travel',elapsed:0,walk618:{since:world.tick,last:world.tick,rest}},path:route};
}

/** JobDriver_GoForWalk: the joy is paid on every tick of the walk, also those
 * spent between two cells (the engine only calls a walker when it stands on
 * a cell, so the ticks since the last call are paid at once). The walk ends
 * when its 8000 Core ticks are over, when the need is full (JoyTickCheckEnd),
 * or when the last cell, the root again, is reached. Otherwise the walker
 * heads for the next cell. */
export function processWalk618(world:World,pawn:Pawn,task:OrdinaryRecreationTask,context:Pick<NeedContext,'move'>):'walking'|'done' {
  const walk=task.walk618!,joy=pawn.recreation;
  const ticks=Math.max(1,world.tick-walk.last);
  walk.last=world.tick;
  task.elapsed=Math.min(GO_FOR_WALK_618.duration-1,world.tick-walk.since);
  gainRecreation(joy,'solitary',RECREATION_GAIN*ticks);
  if(joy.level>99.99||world.tick-walk.since>GO_FOR_WALK_618.duration)return 'done';
  if(pawn.x===task.target.x&&pawn.z===task.target.z){
    const next=walk.rest.shift();
    if(!next)return 'done';
    task.target=next;pawn.path=[];pawn.planCooldown=0;
  }
  context.move(task.target,true);
  return 'walking';
}

/** Facts a saved or running walk must keep: the walker is under way and the
 * cell it heads for is one it can still stand on. */
export function walkSiteValid618(world:World,task:OrdinaryRecreationTask):boolean {
  return !!task.walk618&&!isRoofed(world,roofIndex(world,task.target));
}

/** The weight a grave has among the graves of the colony: 150 minus the
 * distance, but at least 5. */
export const graveWeight618=(grave:Cell,pawn:Cell):number=>Math.max(GRAVE_WEIGHT_618.base-Math.hypot(grave.x-pawn.x,grave.z-pawn.z),GRAVE_WEIGHT_618.min);

/** The graves one pawn may visit (JoyGiver_VisitGrave validator), reachability
 * excepted: a grave of the colony holding the body of one of its own people,
 * in the open only if the outdoors are enjoyable now, not forbidden, and not
 * visited by someone else. `undefined` below 618 or without such a grave. */
export function graveVisitCandidates618(world:World,pawn:Pawn,allowed:(cell:Cell)=>boolean):Structure[]|undefined {
  if(!isJoyOutdoors618(world.schemaVersion))return undefined;
  const graves=filteredStructures(world,'burial-containers-618',s=>isBurialContainer256(s.kind,world.schemaVersion));
  if(!graves.length)return undefined;
  const visited=new Set<number>();
  for(const p of world.pawns)if(p.id!==pawn.id&&p.recreation?.task?.activity==='visit-grave'&&p.recreation.task.buildingId!==null)visited.add(p.recreation.task.buildingId);
  let outside:boolean|undefined;
  const out:Structure[]=[];
  for(const s of graves){
    if(s.grave?.corpseId===undefined||visited.has(s.id)||!playerOwned366(world,s)||deconstructionReserved(world,s.id,pawn.id))continue;
    if(world.tiles[s.z*world.width+s.x]?.fogged)continue;
    const pile=world.piles.find(p=>p.id===s.grave!.corpseId);
    if(!pile||!humanCorpse(pile)||pile.owner.type!=='grave'||pile.owner.graveId!==s.id)continue;
    const dead=corpsePawn(world,pile);
    if(!dead||factionOf(dead)!=='colony'||dead.prisoner)continue;
    if(!isRoofed(world,roofIndex(world,s))&&!(outside??=enjoyableOutsideNow366(world,pawn)))continue;
    if(!footprintCells(s).every(allowed))continue;
    out.push(s);
  }
  return out;
}

/** RoomStatDef GraveVisitingJoyGainFactor: the room's impressiveness through
 * a curve from 1 (at 0 and below) to 1.4 (at 150 and above); a place that is
 * no proper room has the roomless score 1. */
export function graveRoomFactor618(impressiveness:number|undefined):number {
  if(impressiveness===undefined)return 1;
  const curve=GRAVE_ROOM_CURVE_618;
  if(impressiveness<=curve[0]![0])return curve[0]![1];
  for(let i=1;i<curve.length;i++){
    const [x0,y0]=curve[i-1]!,[x1,y1]=curve[i]!;
    if(impressiveness<=x1)return y0+(y1-y0)*(impressiveness-x0)/(x1-x0);
  }
  return curve[curve.length-1]![1];
}

/** JobDriver_VisitGrave.WaitTickAction: the room factor of the visitor's
 * cell, times the grave's own JoyGainFactor (its quality, 1 without one). */
export function graveGainFactor618(world:World,pawn:Pawn,grave:Structure|undefined):number {
  const room=captureRoomQuality(world).room(pawn);
  return graveRoomFactor618(room?.impressiveness)*(grave?.quality===undefined?1:joyQualityFactor366(furnitureQuality(grave.quality)));
}

/** A running or saved visit: the grave is still there, not claimed by a
 * deconstruction, and the visitor stands on a cell touching it. */
export function graveVisitSiteValid618(world:World,task:OrdinaryRecreationTask,grave:Structure|undefined):boolean {
  return isJoyOutdoors618(world.schemaVersion)&&!!grave&&isBurialContainer256(grave.kind,world.schemaVersion)&&grave.id===task.buildingId&&task.seatId===undefined
    &&!deconstructionReserved(world,grave.id)&&viewArtTouchCell366(world,grave,task.target);
}

/** JobDef VisitGrave taleOnCompletion VisitedGrave (Tale_DoublePawn: the visitor,
 * then the dead person), recorded when the visit goes to its end. */
export function appendGraveVisitTale618(world:World,visitor:Pawn,grave:Structure|undefined):void {
  if(!isJoyOutdoors618(world.schemaVersion)||!grave?.grave)return;
  const pile=world.piles.find(p=>p.id===grave.grave!.corpseId),dead=pile&&humanCorpse(pile)?corpsePawn(world,pile):undefined;
  if(!dead)return;
  if(Number(world.schemaVersion)>=659){recordTale659(world,'VisitedGrave',[visitor,dead]);return;}
  const root=campaignAuthority(world),history=root.history407??emptyHistory407(0),last=history.tales.at(-1);
  const date=history.startAbsCore+effectiveCore297(root),id=(last?.id??0)+1;
  if(!Number.isSafeInteger(id)||!Number.isSafeInteger(date)||date<(last?.date??0))return;
  root.history407={...history,tales:[...history.tales.slice(1-HISTORIC_TALE_LIMIT_407),{id,date,def:'VisitedGrave',actors:[visitor,dead].map(p=>({name:p.name,reference:`Pawn_${p.id}`,kind:'Human'}))}]};
}
