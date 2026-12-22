import {noteStun653} from './battle-log-653.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {captureStandability} from './furniture-travel.ts';
import {mapHashInterval481,nextMapHashTick481} from './raid-water-plan-481.ts';
import {emitWaterArrival511,nextWaterPresentationFrontier511,WATER_ARRIVAL_PRESENTATION_SCHEMA_511} from './water-arrival-presentation-511.ts';
import {shipCasketMechanicalReferences277} from './ship-casket-notifications-277.ts';
import {healthRandom} from './health.ts';
import {markWaterSpawnRecovery484} from './water-spawn-recovery-484.ts';
import type {Mechanoid} from './mechanoid-state.ts';
import type {World} from './types.ts';

export const DEFERRED_WATER_SCHEMA_481=481;

export interface WaterSpawnPayload481 {
  actor:Mechanoid;
  /** ThingIDs are original for RWS and follow the allocated ID for native births. */
  thingId:string;
  /** A held stance does not tick until the original spawns. */
  stunCore:number;
}

export interface WaterSpawnRequest481 {
  owner:{raidId:number}|{lordId:number;madeAtCore:number;awakeAtCore:number};
  large:boolean;
  mapUniqueId:number;
  startedAtCore:number;
  intervalCore:number;
  nextCore:number;
  pending:WaterSpawnPayload481[];
}

export interface DeferredWater481 {nextCore:number;requests:WaterSpawnRequest481[];presentation511?:true}

export interface WaterRaidArrival481 {mapUniqueId:number;startedAtCore:number}

export const heldWaterOriginals481=(w:World):WaterSpawnPayload481[]=>w.raids?.deferredWater481?.requests.flatMap(r=>r.pending)??[];

export function mechanoidsAndCasketIds481(w:World,registered?:Iterable<number>):Set<number> {
  const ids=new Set(registered);
  for(const items of [w.pawns,w.piles,w.structures,w.jobs,w.resources,w.stockpiles,w.growingZones,w.wildlife?.animals??[],w.mechanoids??[],shipCasketMechanicalReferences277(w)])for(const row of items)ids.add(row.id);
  for(const p of w.packed)ids.add(p.building.id);
  return ids;
}

export function waterSpawnStun481(actor:Mechanoid,stunCore:number,core:number):void {
  if(actor.state==='dead'||stunCore<=0)return;
  actor.stun={sinceCore:core,untilCore:core+stunCore};
  if(stunCore>120)actor.stun.water481=true;
}

export function promoteWaterOriginal481(w:World,request:WaterSpawnRequest481,row:WaterSpawnPayload481,core:number):void {
  const {actor}=row,dx=Math.floor(w.width/2)-actor.x,dz=Math.floor(w.height/2)-actor.z;
  const initialHeading=Math.floor(healthRandom(w)*4)*Math.PI/2;
  actor.heading=dx===0&&dz===0?initialHeading:Math.abs(dx)>Math.abs(dz)?Math.sign(dx)*Math.PI/2:dz<0?Math.PI:0;
  if('raidId'in request.owner)actor.raid={group:request.owner.raidId,goal:null};
  else actor.temple={group:request.owner.lordId,madeAtCore:request.owner.madeAtCore,awakeAtCore:request.owner.awakeAtCore,goal:null};
  waterSpawnStun481(actor,row.stunCore,core);
  (w.mechanoids??=[]).push(actor);
  if(row.stunCore>0&&actor.state!=='dead')noteStun653(w,actor);
  if(w.schemaVersion>=484)markWaterSpawnRecovery484(w,actor,core);
  emitWaterArrival511(w,{pawnId:actor.id,x:actor.x,z:actor.z,core,kind:'emerge',large:request.large});
}

export function enqueueWaterRequests481(w:World,requests:readonly WaterSpawnRequest481[],tickNewRequests=false):void {
  if(!requests.length)return;
  const pending=w.raids!.deferredWater481;
  const nextCore=Math.min(...requests.map(r=>r.nextCore));
  if(pending){pending.requests.push(...requests);pending.nextCore=Math.min(pending.nextCore,nextCore);}
  else w.raids!.deferredWater481={nextCore,requests:[...requests]};
  if(w.schemaVersion>=WATER_ARRIVAL_PRESENTATION_SCHEMA_511){
    const queue=w.raids!.deferredWater481!;queue.presentation511=true;
    const core=effectiveCore297(w);
    // Native incidents precede MapPostTick's DeferredSpawner pass. An imported
    // request has already crossed that source frontier and replays no effect.
    if(tickNewRequests)for(const request of requests)if(mapHashInterval481(core,request.mapUniqueId,request.intervalCore,-40)){
      const {actor}=request.pending[0]!;
      emitWaterArrival511(w,{pawnId:actor.id,x:actor.x,z:actor.z,core,kind:'mist',large:request.large});
    }
    queue.nextCore=nextWaterPresentationFrontier511(queue.requests,core+1);
  }
}

/** No roster search between deadlines. Each admitted request promotes one
 * original at a time. Before484 blocked destinations wait; from484 actual
 * SpawnSetup happens on the prepared cell, without erasing its obstacles. */
export function advanceWaterSpawns481(w:World,core=effectiveCore297(w)):boolean {
  const calendar=w.raids,queue=calendar?.deferredWater481;
  if(!calendar||!queue||core<queue.nextCore)return false;
  let spawned=false;
  const stand=w.schemaVersion<484?captureStandability(w):undefined;
  for(const request of queue.requests){
    if(queue.presentation511&&core>=request.startedAtCore&&mapHashInterval481(core,request.mapUniqueId,request.intervalCore,-40)){
      const {actor}=request.pending[0]!;
      emitWaterArrival511(w,{pawnId:actor.id,x:actor.x,z:actor.z,core,kind:'mist',large:request.large});
    }
    if(core<request.nextCore)continue;
    const row=request.pending[0]!;
    if(!stand||stand(row.actor)){
      spawned=true;
      request.pending.shift();promoteWaterOriginal481(w,request,row,core);
      if(w.schemaVersion<WATER_ARRIVAL_PRESENTATION_SCHEMA_511){
        w.events.push({tick:w.tick,type:'command',message:'Un mécanoïde émerge de l’eau.'});
        if(w.events.length>80)w.events.shift();
      }
    }
    request.nextCore=nextMapHashTick481(core+1,request.mapUniqueId,request.intervalCore);
  }
  queue.requests=queue.requests.filter(r=>r.pending.length);
  if(queue.requests.length){
    if(w.schemaVersion>=WATER_ARRIVAL_PRESENTATION_SCHEMA_511)queue.presentation511=true;
    queue.nextCore=queue.presentation511?nextWaterPresentationFrontier511(queue.requests,core+1):Math.min(...queue.requests.map(r=>r.nextCore));
  }
  else delete calendar.deferredWater481;
  return w.schemaVersion>=WATER_ARRIVAL_PRESENTATION_SCHEMA_511?spawned:true;
}
