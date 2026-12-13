import {aggressiveCrisisPopulation,freePresentColonist} from './aggressive-crisis-admission.ts';
import {commercialOnMapId} from './commercial-trip.ts';
import {scoutOnMapId} from './caravan-trip.ts';
import {canStandAt} from './furniture-travel.ts';
import {groupOnMapMember} from './group-state.ts';
import {healthRandom} from './health.ts';
import {stopCapturedTravel297} from './movement.ts';
import {processNeeds,type NeedContext} from './needs.ts';
import {hasReachableCell,routeToCell,type Reachability} from './pathfinding.ts';
import {leaveColonyFaction378} from './pawn-identity-378.ts';
import {clearQueuedOrders} from './player-orders.ts';
import {atMapEdge} from './raid-space.ts';
import {effectiveLocal297} from './core-phase-297.ts';
import {giveUpExitPopulationFactor,isRemainingBreaksSchema} from './remaining-breaks-state.ts';
import {carrierOf} from './rescue-state.ts';
import {reservedServiceCells} from './service-reservations.ts';
import {planCommandDrops,releaseWork} from './work-release.ts';
import type {MentalCrisis} from './mental-state.ts';
import type {Cell,Pawn,World} from './types.ts';

/* GiveUpExit (MentalStates_Mood.xml, extreme, commonality 1 × the population
 * curve (7, 0), (12, 1)): the colonist gives up on the colony and walks off
 * the map. MentalState_GiveUpExit (Misc, not for prisoners, at least 10 000
 * ticks, MTB 0.3 days, no maximum, catharsis, no recoverFromSleep) runs
 * JobGiver_ExitMapRandom (a Goto at walking pace to RCellFinder.
 * TryFindRandomExitSpot, exitMapOnArrival), else JobGiver_WanderAnywhere: no
 * food nor rest node. At the edge, Pawn.ExitMap clears its mind (no catharsis)
 * and passes it to the world, where Notify_PassedToWorld gives it another
 * faction. Elsewhere leaves through the banishment's map exit (SetFaction(null)
 * then the same world transition at the end of the tick). */
type Crisis=Extract<MentalCrisis,{kind:'give-up-exit'}>;
const crisisOf=(p:Pawn):Crisis|undefined=>{const c=p.mental?.crisis;return c?.kind==='give-up-exit'?c:undefined;};

/** MentalBreakWorker.BreakCanOccur and MentalStateWorker.StateCanOccur: a free
 * colonist (prisonersCanDo false), spawned, not downed. A member of a forming
 * caravan, scout or trade party stays with it (Elsewhere: its lord owns it). */
export function giveUpExitCanOccur(w:World,p:Pawn):boolean {
  return isRemainingBreaksSchema(w.schemaVersion)&&freePresentColonist(w,p)&&p.state!=='downed'&&p.state!=='sleeping'&&!p.mental?.crisis
    &&!carrierOf(w,p.id)&&!groupOnMapMember(w,p.id)&&scoutOnMapId(w)!==p.id&&commercialOnMapId(w)!==p.id;
}
/** CommonalityFor: base 1 × curve over the free colonists. */
export const giveUpExitWeight=(w:World):number=>giveUpExitPopulationFactor(aggressiveCrisisPopulation(w));
export function newGiveUpExitCrisis(w:World):MentalCrisis {return {kind:'give-up-exit',age:0,target:null,waitUntil:w.tick,exiting:false};}

/** RCellFinder.TryFindRandomExitSpot: 40 tries of a random cell pushed to a
 * random side, standable, unreserved and reachable on the cell. */
export function randomExitSpot(w:World,p:Pawn,reach:Reachability):Cell|undefined {
  const reserved=reservedServiceCells(w,p.id);
  for(let n=0;n<40;n++){
    const c={x:Math.floor(healthRandom(w)*w.width),z:Math.floor(healthRandom(w)*w.height)};
    const side=Math.floor(healthRandom(w)*4);
    if(side===0)c.x=0;else if(side===1)c.x=w.width-1;else if(side===2)c.z=0;else c.z=w.height-1;
    const index=c.z*w.width+c.x;
    if(canStandAt(w,c)&&!reserved.has(index)&&hasReachableCell(reach,index))return c;
  }
}

/** The break's own job. False: no exit spot now, the ordinary wander
 * (JobGiver_WanderAnywhere) runs instead. */
export function processGiveUpExit(w:World,p:Pawn,context:NeedContext,candidatesReach:()=>Reachability|null):boolean {
  const c=crisisOf(p);if(!c)return false;
  // Only an exhaustion collapse gives it a need: it sleeps it off.
  if(p.need){if(processNeeds(w,p,context)&&p.need){c.target=null;c.exiting=false;}return true;}
  if(c.exiting&&c.target){
    if(p.x===c.target.x&&p.z===c.target.z){
      const still=p.moveCooldown===0&&(p.motion?.end??0)<=w.tick;
      p.state=still?'idle':'moving';
      // Retained cargo is dropped first (interrupted-cargo), then it leaves.
      if(still&&!p.interruptedCargo)leaveAtEdge(w,p,context);
      return true;
    }
    context.move(c.target,true);
    if(p.state==='idle'&&!p.path.length){c.target=null;c.exiting=false;c.waitUntil=w.tick+1;}
    return true;
  }
  if(c.target||w.tick<c.waitUntil||p.planCooldown>0)return false;
  const reach=candidatesReach();if(!reach)return true;
  const spot=randomExitSpot(w,p,reach);if(!spot)return false;
  const path=routeToCell(w,spot,reach);if(!path)return false;
  c.target={x:spot.x,z:spot.z};c.exiting=true;p.path=path;p.planCooldown=0;
  if(path.length)context.move(c.target,true);
  return true;
}

/** The banishment's release before SetFaction(null): the current edge stops
 * at its committed source, the carried things are dropped there and every
 * work and order is released. False (nothing written) when they cannot be. */
export function releaseForFactionChange608(w:World,p:Pawn):boolean {
  const motion=p.motion,at=motion&&motion.end>effectiveLocal297(w)?motion.from:p;
  const source=at===p?w:{...w,pawns:w.pawns.map(q=>q===p?{...q,x:at.x,z:at.z,motion:null,moveCooldown:0}:q)};
  const drops=planCommandDrops(source,{type:'clear-orders',pawnId:p.id});if(!drops)return false;
  const stopped={x:p.x,z:p.z,moveCooldown:p.moveCooldown,path:p.path,motion:p.motion},hadMotion=Object.hasOwn(p,'motion');
  stopCapturedTravel297(w,p);
  if(!releaseWork(w,p,drops,true)){Object.assign(p,stopped);if(!hadMotion)delete p.motion;return false;}
  clearQueuedOrders(w,p);delete p.priorityWork;
  return true;
}
/** Pawn.ExitMap on the edge: ClearMind without catharsis, then the colony
 * faction is left as by a banishment (no thought), and the banishment's
 * departure carries it to the world at the end of this tick. */
function leaveAtEdge(w:World,p:Pawn,context:NeedContext):boolean {
  if(!atMapEdge(w,p)||groupOnMapMember(w,p.id)||scoutOnMapId(w)===p.id||commercialOnMapId(w)===p.id)return false;
  if(!releaseForFactionChange608(w,p))return false;
  const name=p.name;
  leaveColonyFaction378(w,p);
  p.identity378={...(p.identity378??{revision:1}),banishedAt:w.tick};p.path=[];p.planCooldown=0;
  context.event(`${name} abandonne la colonie et s’en va.`);
  return true;
}
