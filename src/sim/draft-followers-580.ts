import {isColonist} from './affiliation.ts';
import {readAnimalTraining282} from './animal-training-282.ts';
import {interruptAnimalHaul282} from './animal-hauling-282.ts';
import {releaseAnimalAreaReturn287} from './animal-area-runtime-287.ts';
import {releaseAnimalThermalRefuge288} from './animal-thermal-refuge-288.ts';
import {endPetRescue415,petRescuerOf415} from './animal-rescue-ledger-415.ts';
import {animalHandlingHolding} from './animal-handling.ts';
import {animalCareInProgress} from './animal-care.ts';
import {animalFeedingInProgress} from './animal-feeding.ts';
import {animalCarrier} from './animal-rest-state.ts';
import {groupAnimalPreparation} from './group-animal-formation-256.ts';
import type {Cell,Pawn,World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';

/** Schema 580: Core Pawn_DraftController.Drafted, Pawn_JobTracker.
 * Notify_MasterDraftedOrUndrafted and ThinkNode_ConditionalShouldFollowMaster.
 * No state of its own: the draft itself and the existing animal jobs suffice. */
export const DRAFT_FOLLOWERS_SCHEMA_580=580;
export const isDraftFollowersSchema580=(version:unknown):boolean=>Number(version)>=DRAFT_FOLLOWERS_SCHEMA_580;

const masterOf=(a:WildAnimal)=>a.training?.masterId??a.startingPet?.masterId;

/** Core clears animalsReleased on every undraft and the toggle needs a drafted
 * master, so the flag only ever exists during a draft. From 580 it is read only
 * while drafted; a flag left by an older undraft path stays inert. */
export function animalsReleasedEffective580(w:World,p:Pawn):boolean {
  return !!p.animalsReleased415&&(!isDraftFollowersSchema580(w.schemaVersion)||!!p.draft);
}

/** A rope, a forming caravan, a carrier or a human service owns this animal's
 * position; in Core it re-asserts its own job after any interruption. */
function heldByAnotherOwner(w:World,a:WildAnimal):boolean {
  if(animalCarrier(w,a.id)||petRescuerOf415(w,a.id,'animal',true)||groupAnimalPreparation(w,a.id)
    ||animalHandlingHolding(w,a.id)||animalCareInProgress(w,a)||animalFeedingInProgress(w,a))return true;
  if(w.wildlife?.animals.some(other=>other.mating?.femaleId===a.id))return true;
  return w.pawns.some(p=>p.animalHandling?.kind==='lead'&&p.animalHandling.phase!=='approach'
    &&(p.animalHandling.ropees??[p.animalHandling.animalId]).includes(a.id));
}

/** Core EndCurrentJob(InterruptForced) on a follower: sleep, meal, rest spot,
 * area return, thermal refuge, haul, pet rescue, nuzzle, wander and defense end.
 * States that are not jobs here (burning, fleeing, manhunter, predation, egg
 * laying, mating, confusion) are restarted by the same Core node and are kept. */
export function interruptFollowerJob580(w:World,a:WildAnimal):void {
  if(a.haul)interruptAnimalHaul282(w,a);
  releaseAnimalAreaReturn287(w,a);releaseAnimalThermalRefuge288(w,a);
  const rescue=w.wildlife?.petRescues415?.find(task=>task.animalId===a.id);if(rescue)endPetRescue415(w,rescue);
  delete a.defendMaster415;delete a.meal;delete a.animalRest;
  if(a.wander){
    delete a.wander.job;
    const nuzzle=a.wander.nuzzle350;if(nuzzle?.targetId!==undefined)a.wander.nuzzle350={tryCore:nuzzle.tryCore};
  }
  if(a.state==='sleeping'||a.state==='eating'||a.state==='hungry')a.state='idle';
  if(!a.haul){a.path=[];if(a.state==='moving'&&(a.motion?.end??0)<=w.tick)a.state='idle';}
  a.nextDecision=w.tick;
}

/** Every draft change of a master (draft, undraft by order, by waiting, by a
 * fall or a mental state): Core clears the release on undraft, then ends the
 * current job of each spawned follower set to follow drafted on its map.
 * Called after the change, never per tick: draft events are player-scale. */
export function notifyMasterDraftChange580(w:World,p:Pawn):void {
  if(!isDraftFollowersSchema580(w.schemaVersion))return;
  // Undraft clears it; at a draft it can only be a leftover of an older path.
  delete p.animalsReleased415;
  for(const a of w.wildlife?.animals??[])if(masterOf(a)===p.id&&a.training?.followDrafted407)endMasteredAnimalJob580(w,a);
}

/** EndCurrentJob(InterruptForced) on one spawned mastered animal of this map,
 * unless it has no interruptible job here (see interruptFollowerJob580). */
export function endMasteredAnimalJob580(w:World,a:WildAnimal):boolean {
  if(!a.domestic||a.state==='dead'||a.state==='downed'||a.health?.death||a.exiting||a.shipCryptosleepHeldAt277!==undefined
    ||a.burning||a.flee||a.manhunter||a.strike||a.predation||a.confusion||a.mating||a.eggLay||heldByAnotherOwner(w,a))return false;
  interruptFollowerJob580(w,a);return true;
}

/** ShouldFollowMaster's followDrafted branch, under the Obedience node. The
 * reachability test is the caller's own bounded route search. */
export function draftedFollowMaster580(w:World,a:WildAnimal):Pawn|undefined {
  if(!isDraftFollowersSchema580(w.schemaVersion)||!a.training?.followDrafted407||!a.domestic||a.confusion)return;
  if(!readAnimalTraining282(a,'obedience').learned)return;
  const id=masterOf(a);if(id===undefined)return;
  const m=w.pawns.find(p=>p.id===id);
  if(!m?.draft||!isColonist(m)||m.prisoner||m.state==='dead'||m.state==='downed')return;
  return m;
}

/** A job begun while the follow node did not apply keeps running (Core only
 * re-thinks when it ends); asleep is MustKeepLyingDown. */
export function followerJobInProgress580(w:World,a:WildAnimal):boolean {
  return a.state==='sleeping'||a.state==='eating'||!!a.meal||!!a.animalRest||!!a.animalAreaReturn287||!!a.animalThermalRefuge288
    ||!!a.haul&&a.haul.phase!=='holding'||!!a.mating||!!a.eggLay||!!w.wildlife?.petRescues415?.some(task=>task.animalId===a.id);
}

export type DraftFollow580='moving'|'near'|'unreachable'|'deferred';
/** JobGiver_AIFollowMaster: radius 3, or 50 for a released animal that has
 * learned Release; a job starts only beyond 1.2 times the radius. The walk ends
 * within three cells of the master, ignoring allowed areas like FollowClose. */
export function followDraftedMaster580(w:World,a:WildAnimal,m:Pawn,takeSearch:()=>boolean,
  route:(goals:Cell[])=>Cell[]|null|undefined):DraftFollow580 {
  const radius=animalsReleasedEffective580(w,m)&&readAnimalTraining282(a,'release').learned?50:3,start=radius*1.2;
  if((a.x-m.x)**2+(a.z-m.z)**2<=start*start)return 'near';
  if(!takeSearch())return 'deferred';
  const goals:Cell[]=[];
  for(let z=Math.max(0,m.z-3);z<=Math.min(w.height-1,m.z+3);z++)
    for(let x=Math.max(0,m.x-3);x<=Math.min(w.width-1,m.x+3);x++)
      if((x-m.x)**2+(z-m.z)**2<=9)goals.push({x,z});
  const path=route(goals);
  if(!path?.length)return 'unreachable';
  delete a.wander?.job;
  a.path=path;a.state='moving';a.nextDecision=w.tick+20;
  return 'moving';
}
