import {mirrorPetRescue415,petRescues415,petRescuerOf415} from './animal-rescue-ledger-415.ts';
import {shiftActorPath297} from './actor-path-source-297.ts';
import {markActorRecordSource297} from './actor-record-source-297.ts';
import {roofCells} from './roof-rules.ts';
import {annualNaturalLight} from './environment.ts';
import {terrainWriteCount} from './terrain-mutation-journal.ts';
import {isSchema300OrLater} from './schema-compatibility-257.ts';
import {idleWanderTask300,idleMotionAllowed300,idleOtherActivity300,releaseIdleWander300} from './idle-wander-300.ts';
import {createAnimalCoreMovement297} from './animal-core-movement-297.ts';
import {captureCorePassengers297} from './core-passengers-297.ts';
import {advancePhysicalDoors297,invalidatePhysicalDoors297} from './doors.ts';
import {recordFilthMovement297} from './filth.ts';
import {captureFootstepSound545,footstepArrival545} from './sleep-clamor-545.ts';
import {SLEEP_CLAMOR_SCHEMA_545} from './sleep-clamor-state-545.ts';
import {finishSnowStep} from './snow-surface.ts';
import {isForcedConsuming} from './consuming.ts';
import {isDraftedTending} from './drafted-tending.ts';
import {isDraftedRescue} from './rescue.ts';
import {effectiveCore297,effectiveLocal297} from './core-phase-297.ts';
import {startTravel} from './movement.ts';
import {roperHeld377} from './animal-leading-377.ts';
import {processDraft} from './drafting.ts';
import {isDraftedEquipment346} from './drafted-orders-346.ts';
import {blockedCells,canStep} from './pathfinding.ts';
import {CIVIL_TRANSIT_BLOCKERS} from './travel.ts';
import {captureStructureNavigation} from './structure-navigation.ts';
import {createPhysicalHumanCarrierReader} from './rescue-state.ts';
import {dressedTargets633,dressHeld633} from './dress-633.ts';
import {medicallyStopped} from './health-rules.ts';
import {isStunned} from './stun.ts';
import {sharedLightEnvironmentCache,type LightEnvironmentCache,type LightReader} from './light-environment.ts';
import type {SearchBudget} from './work-planner.ts';
import type {Cell,World} from './types.ts';
import {beginHumanThreatCandidates379} from './human-threat-candidates-379.ts';
import {terrainJournalReadOwner} from './terrain-read-scope.ts';
import {recordMovementMotionCandidates379} from './core-motion-publication-receipt-379.ts';
import {bombRefugeTakesTravel,trackBombDangerSources} from './bomb-danger-sources.ts';
import {beginFleeCowering} from './threats.ts';

/** No needs, work production or autonomous planner is run at the physical rate. */
export function createCoreMovement297(world:World){
 let blocked:Uint8Array|undefined,light:LightEnvironmentCache=sharedLightEnvironmentCache(world),passengers:ReturnType<typeof captureCorePassengers297>|undefined;
 let owned=world.corePathBudget297;
 if(!owned){if(world.phaseCore297!==0)throw Error('Missing owned path budget inside physical interval');owned=world.corePathBudget297={tick:world.tick,remaining:8,pairs:32768};}
 if(owned.tick!==world.tick)throw Error('Stale physical path budget');
 const budget:SearchBudget={get remaining(){return owned!.remaining;},set remaining(value){owned!.remaining=value;},get pairs(){return owned!.pairs;},set pairs(value){owned!.pairs=value;}};
 // One light snapshot per advance() while its inputs stay the same objects:
 // structures (membership), tiles and their write count, roofs, resources
 // (cave plant light) and the sky light of the hour. Door states do not affect
 // light (a doorway always blocks it) and source activity (fuel, power) is not
 // changed by a movement pass. read() returns the same snapshot while those
 // inputs are unchanged, so this is the same answer without its full checks.
 let lightPass:ReturnType<LightEnvironmentCache['read']>|undefined;
 let lightKey:{structures:World['structures'];count:number;first:unknown;last:unknown;tiles:World['tiles'];writes:number;roofs:ReadonlySet<number>;resources:World['resources'];sky:number}|undefined;
 const passLight=()=>{
  const structures=world.structures,count=structures.length,tiles=world.tiles,roofs=roofCells(world),sky=annualNaturalLight(world),k=lightKey;
  if(lightPass&&k&&k.structures===structures&&k.count===count&&k.first===structures[0]&&k.last===structures[count-1]&&k.tiles===tiles
   &&k.writes===terrainWriteCount(tiles)&&k.roofs===roofs&&k.resources===world.resources&&(k.sky===sky||k.sky!==k.sky&&sky!==sky))return lightPass;
  lightPass=light.read(world);
  lightKey={structures,count,first:structures[0],last:structures[count-1],tiles,writes:terrainWriteCount(tiles),roofs,resources:world.resources,sky};
  return lightPass;
 };
 const readLight:LightReader=Object.assign(()=>passLight(),{speedAt:(cell:Cell)=>light.speedAt(world,cell,passLight)});
 const grid=()=>blocked??=blockedCells(world);
 const dangerSources=trackBombDangerSources(world);
 const animals=createAnimalCoreMovement297(world);
 return {
  invalidate(){lightPass=undefined;lightKey=undefined;animals.invalidate();passengers=undefined;budget.structureGeometry=undefined;invalidatePhysicalDoors297(world);blocked=undefined;},
  beginMacro(next:SearchBudget){animals.beginMacro();passengers=undefined;owned=world.corePathBudget297={tick:world.tick,remaining:next.remaining,pairs:next.pairs};budget.stats=next.stats;budget.structureGeometry=next.structureGeometry;invalidatePhysicalDoors297(world);blocked=undefined;},
  budget(){return budget;},
  advance():{actorsChanged:number[];changedCells:boolean;requiresFull:boolean;topologyChanged:boolean;deferredChange297:boolean;doorsMoved297:readonly number[]}{
   lightPass=undefined;lightKey=undefined;
   const now=effectiveLocal297(world),core=effectiveCore297(world),changed:number[]=[];let changedCells=false,requiresFull=false,deferredChange297=false;
   const stepsSound=world.schemaVersion>=SLEEP_CLAMOR_SCHEMA_545;
   let acoustic:ReturnType<typeof captureFootstepSound545>|undefined;
   const sound=()=>acoustic??=captureFootstepSound545(world);
   const closedMotion=!!terrainJournalReadOwner();let motionCandidates:number[]|undefined,pureCooldown=false;
   const keepMotion=(id:number)=>{if(closedMotion)(motionCandidates??=[]).push(id);};
   // This physical pass moves existing owners and may release them; it never
   // assigns a new human rescue/casket/kidnap task. Re-read the live mandates
   // of possible carriers, captured in pawn order for this advance only.
   const readHumanCarrier=createPhysicalHumanCarrierReader(world);
   const readCarrier=(id:number)=>readHumanCarrier(id)??petRescuerOf415(world,id,'human',true);
   const touchPassengers=(carrier:World['pawns'][number])=>{
    passengers??=captureCorePassengers297(world);
    for(const mirror of passengers.get(carrier.id)??[]){if(Object.hasOwn(mirror,'moveCooldown'))mirror.moveCooldown=carrier.moveCooldown;if(!changed.includes(mirror.id))changed.push(mirror.id);
     // A mirror may itself appear later in the movement roster. Keep every
     // passenger conservative, including a copied or stopped carried edge.
     keepMotion(mirror.id);}
   };
   // This pass never assigns new affiliation or melee tasks. The broad
   // hostility directory still reads live positions/states and retains any
   // prisoner, foreigner or berserk actor; it ends before animal decisions.
   const closeThreatCandidates=beginHumanThreatCandidates379(world);
   const dressed633=dressedTargets633(world);
   try{for(const pawn of world.pawns){
    markActorRecordSource297('human',pawn);
    const before=pawn.moveCooldown;pawn.moveCooldown=Math.max(0,(pawn.motion?.end??now)-now);
    if(before!==pawn.moveCooldown){changed.push(pawn.id);
     // This actual writer is about to continue without motion/path work while
     // the existing edge is still in flight. The integer tick (history expiry
     // clock) has not changed. Arrival, idle release and all later producers
     // remain candidates; only this pure ongoing payment can be omitted.
     if(pawn.moveCooldown>0)pureCooldown ||=closedMotion;else keepMotion(pawn.id);
     touchPassengers(pawn);}
    if(before>0&&pawn.moveCooldown===0)changedCells=true;
    if(before>0&&pawn.moveCooldown===0&&!readCarrier(pawn.id)){
      const m=pawn.motion,index=m?m.to.z*world.width+m.to.x:-1,depth=index<0?undefined:world.tiles[index]?.snowDepth;
      if(stepsSound&&m&&(m.from.x!==m.to.x||m.from.z!==m.to.z)&&footstepArrival545(world,pawn,core,sound))deferredChange297=true;
      finishSnowStep(world,pawn);const snowChanged=index>=0&&world.tiles[index]?.snowDepth!==depth;
      // Footprint filth and trodden snow are ground presentation, and a released
      // idle wander changes no physical field: the next calm Full (or the macro
      // dependency check) publishes them, not a hard Full.
      deferredChange297=recordFilthMovement297(world,pawn)||snowChanged||deferredChange297;
    }
    if(isSchema300OrLater(Number(world.schemaVersion))&&idleWanderTask300(pawn)?.kind==='move'&&!idleMotionAllowed300(world,pawn)){releaseIdleWander300(pawn,!idleOtherActivity300(pawn));if(!changed.includes(pawn.id))changed.push(pawn.id);keepMotion(pawn.id);deferredChange297=true;}
    if(pawn.moveCooldown>0)continue;
    // Clinical/task invalidation stays authoritative. A stale path is never
    // extended after an impact, command, retirement or ownership transfer.
    if(pawn.state!=='moving'&&!pawn.draft)continue;
    // Combat retains its own approach and recovery before a queued drafted move.
    const tactical=!!pawn.draft&&!pawn.shooting&&!pawn.melee&&!pawn.openCasket&&!isForcedConsuming(pawn)&&!isDraftedTending(pawn)&&!isDraftedRescue(world,pawn)&&!isDraftedEquipment346(world,pawn)
      &&(pawn.draft.target!==null||!pawn.path.length||!isRocketOperator415(world,pawn.id));
    const target=pawn.draft?.target,tacticalActive=tactical&&(pawn.draft!.queue.length>0||!!target&&(target.x!==pawn.x||target.z!==pawn.z)||before>0);
    if(!pawn.path.length&&!tacticalActive)continue;
    // Let the already captured edge finish. An exhausted actor may not
    // begin a second edge while waiting for the macro owner to lay them down.
    if(pawn.collapsePending||medicallyStopped(pawn)||isStunned(pawn,core)||readCarrier(pawn.id)||dressHeld633(dressed633,pawn))continue;
    if(dangerSources.size&&bombRefugeTakesTravel(world,pawn,core,dangerSources))continue;
    const x=pawn.x,z=pawn.z,m=pawn.motion;
    if(tactical)processDraft(world,pawn,grid,budget,readLight);
    // The shared structure index (validated on each read) answers the door-corner
    // test of a diagonal step without scanning every structure, as for transit exits.
    // startTravel is admitted: the stun/medical/carrier tests above and canStep's
    // actorStepAllowed(world, pawn, next) were just answered, nothing changed since.
    else if(roperHeld377(world,pawn,core))continue;
    else {const next=pawn.path[0];if(next&&canStep(world,pawn,next,grid(),CIVIL_TRANSIT_BLOCKERS,captureStructureNavigation(world))&&startTravel(world,pawn,next,readLight,undefined,false,true)){
     shiftActorPath297(pawn.path);
     if(!pawn.path.length){
      // Pursuit may search again after arrival. A fleeing civilian cowers first.
      if(pawn.melee)pawn.planCooldown=0;
      if(pawn.flee)beginFleeCowering(pawn,pawn.flee);
     }
    }}
    if(m!==pawn.motion||x!==pawn.x||z!==pawn.z){if(!changed.includes(pawn.id))changed.push(pawn.id);keepMotion(pawn.id);touchPassengers(pawn);changedCells=true;}
   }}finally{closeThreatCandidates();}
   const animal=animals.advance();for(const id of animal.actorsChanged){if(!changed.includes(id))changed.push(id);keepMotion(id);}
   const rescues=petRescues415(world);
   if(rescues)for(const task of rescues){
    const id=mirrorPetRescue415(world,task,now);
    if(id!==undefined){if(!changed.includes(id))changed.push(id);keepMotion(id);changedCells=true;}
   }
   changedCells||=animal.changedCells;requiresFull||=animal.requiresFull;deferredChange297||=animal.deferredChange297;
   const doors=advancePhysicalDoors297(world);if(doors.topologyChanged)animals.invalidate();
   // Re-entering an open door or extending its close deadline changes nothing
   // visible; doors that open or close are reported for a door patch; a door
   // that reveals fog keeps the hard barrier.
   if(doors.changed&&!doors.moved297.length&&!doors.exploration297)deferredChange297=true;
   const result={actorsChanged:changed,changedCells,requiresFull:doors.exploration297||requiresFull,topologyChanged:doors.topologyChanged,deferredChange297,doorsMoved297:doors.moved297.map(s=>s.id)};
   if(pureCooldown)recordMovementMotionCandidates379(result,world,motionCandidates??[]);
   return result;
  }
 };
}
import {isRocketOperator415} from './rocket-swarm-414.ts';
