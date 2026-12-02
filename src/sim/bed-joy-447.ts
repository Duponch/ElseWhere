import {isColonist} from './affiliation.ts';
import {allowedAreaRecreationAllowed} from './allowed-area-services.ts';
import {televisionBedPlace446} from './bed-television-446.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {deconstructionReserved} from './deconstruction-rules.ts';
import {pawnBody} from './health-rules.ts';
import {canWatchTelevisionFromBed414} from './medical-television-414.ts';
import {hasReachableCell} from './pathfinding.ts';
import {recreationRandom,type OrdinaryRecreationTask} from './recreation-rules.ts';
import {finishRoomRest} from './room-experience.ts';
import {assignmentAt} from './schedule.ts';
import {structuresOfKind} from './structure-navigation.ts';
import {TELEVISION_WEIGHT,televisionCapacity,tvActive} from './television-recreation.ts';
import {thingHashOffset301} from './thing-interval-301.ts';
import {urgentMedicalTask} from './urgent-care.ts';
import {VerseRand} from './verse-rand.ts';
import type {NeedContext} from './needs.ts';
import type {Pawn,Structure,World} from './types.ts';

const televisionKinds=['tube-television','flatscreen-television','megascreen-television'] as const;
const toleranceWeight=(tolerance:number)=>Math.max(.001,(1-tolerance/100)**5);

/** Review the actual LayDown job once when the 211-tick Core hash interval
 * falls in this macro-tick. The source identity preserves the imported phase. */
export function offerBedTelevision447(world:World,pawn:Pawn,bed:Structure,context:NeedContext):boolean {
  if(world.schemaVersion<447||pawn.medicalSleep||pawn.recreation.task||pawn.recreation.level>50
    ||pawn.recreation.bored.television||pawn.state!=='resting'||pawn.prisoner||pawn.visitor||pawn.mental?.crisis
    ||!isColonist(pawn)||pawn.need?.kind!=='sleep'||pawn.need.phase!=='sleep'||pawn.need.bedId!==bed.id
    ||pawn.need.target.x!==pawn.x||pawn.need.target.z!==pawn.z||pawn.moveCooldown>0||(pawn.motion?.end??0)>world.tick||pawn.surgeryRequest)return false;
  const identity=pawn.nativeHuman?.sourceThingId382??pawn.id,core=effectiveCore297(world);
  const offset=((core|0)+thingHashOffset301(identity))|0;
  if(core<5000||(offset%211+211)%211>=10)return false;
  const assignment=assignmentAt(world,pawn);
  if(assignment==='work'||assignment==='anything'&&pawn.recreation.level>=35||urgentMedicalTask(pawn,world))return false;
  const families=televisionKinds.map(kind=>structuresOfKind(world,kind));
  if(!families.some(family=>family.some(tvActive)))return false;
  const body=pawnBody(pawn);
  if(!body.canBeAwake||body.capacities.sight<=0||!televisionBedPlace446(world,pawn,bed,pawn))return false;
  const target={x:pawn.x,z:pawn.z};
  const candidates: {cell:number;distance:number;task:OrdinaryRecreationTask}[]=[];
  const viewers=new Map<number,number>();
  for(const other of world.pawns){
    const watch=other.recreation.task;
    if(watch?.activity==='watch-television'&&watch.buildingId!==null)viewers.set(watch.buildingId,(viewers.get(watch.buildingId)??0)+1);
  }
  for(const family of families)for(const tv of family){
    if((viewers.get(tv.id)??0)>=televisionCapacity(tv.kind)||deconstructionReserved(world,tv.id,pawn.id)
      ||!canWatchTelevisionFromBed414(world,pawn,bed,tv,context.recreationTopology))continue;
    const task:OrdinaryRecreationTask={activity:'watch-television',buildingId:tv.id,target,phase:'active',elapsed:0,televisionBedId446:bed.id};
    if(allowedAreaRecreationAllowed(world,pawn,task))candidates.push({cell:tv.z*world.width+tv.x,distance:(tv.x-pawn.x)**2+(tv.z-pawn.z)**2,task});
  }
  if(!candidates.length)return false;
  // GenClosest uses OnCell, even though the actor will stay in bed. A
  // reachable neighbouring interaction cell cannot substitute for the anchor.
  // With several choices, prove access before comparing geometric distances.
  const reach=context.search(candidates.length===1?new Set([candidates[0]!.cell]):undefined);
  if(!reach)return false;
  candidates.sort((a,b)=>a.distance-b.distance);
  const chosen=candidates.find(({cell})=>hasReachableCell(reach,cell));
  if(!chosen)return false;

  // JoyGiverDef order is Meditate, Pray, ViewArt, WatchTelevision. ViewArt
  // has no bed job and is removed from the weighted retry when selected.
  const solitary=pawn.recreation.bored.solitary?0:toleranceWeight(pawn.recreation.tolerance.solitary);
  const tendency=new VerseRand(identity^0x3c49c49).value;
  const quiet=solitary*(Number(tendency<Math.fround(.4))+Number(tendency<.5));
  const television=TELEVISION_WEIGHT*toleranceWeight(pawn.recreation.tolerance.television);
  const draw=recreationRandom(world)*(quiet+solitary+television);
  if(draw<quiet||draw<quiet+solitary&&recreationRandom(world)*(quiet+television)<quiet)return false;

  finishRoomRest(world,pawn);
  pawn.need=null;
  pawn.recreation.task=chosen.task;
  pawn.state='recreating';
  context.event(`${pawn.name} commence à regarder la télévision depuis son lit.`);
  return true;
}
