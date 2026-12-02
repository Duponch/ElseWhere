import {effectiveCore297} from './core-phase-297.ts';
import {emptyHistory407} from './history-407.ts';
import {QUEST_RECEIPT_LIMIT_408,type QuestReceipt408} from './quest-receipts-408.ts';
import {registeredMap,registeredMapId,registeredMaps,flushRegisteredMap} from './world-map-context.ts';
import {resourcePodLanding305} from './resource-pods-305.ts';
import {prepareDrop409} from './transport-pods-409.ts';
import {rotAge} from './food-preservation.ts';
import {healthRandom} from './health.ts';
import {hitSkyfallerRoof256} from './roofing.ts';
import {journalLetter352,cell352} from './letter-producers-352.ts';
import {isColonist} from './affiliation.ts';
import {nearbyGround} from './ground-placement.ts';
import {captureStandability} from './furniture-travel.ts';
import {isRoofed} from './roof-rules.ts';
import type {MaterialPile,Cell,World} from './types.ts';
import type {CampaignState} from './world-map-state.ts';

/** Core hidden root DelayedRewardDropPods. There is deliberately no producer
 * in the storyteller: an existing caller must already own the actual Things. */
export interface RewardPackage445 {id:number;items:MaterialPile[]}
export interface QueuedReward445 {
 quest:QuestReceipt408;mapId:number;heldAt:number;dueAtCore:number;packages:RewardPackage445[];
 customLetterLabel?:string;customLetterText?:string;
 /** Source reservations are references, never extra pawn/faction owners. */
 reservedPawnIds?:number[];reservedFactionId?:number;
}
export interface IncomingReward445 extends RewardPackage445 {
 questId:number;mapId:number;heldAt:number;dispatchedAtCore:number;landAtCore:number;openAtCore:number;
 cell:Cell;roofHit:boolean;openedAtCore?:number;
}
export interface DelayedRewards445 {revision:1;waiting:QueuedReward445[];pods:IncomingReward445[]}
export const DELAYED_REWARD_LIMIT_445=64,REWARD_POD_LIMIT_445=256;
export const REWARD_POD_OPEN_DELAY_445=110;
export const REWARD_POD_RETIRE_CORE_445=30;

function deliveryMap445(root:CampaignState,id:number):World|undefined {
 if(!root.worldMaps)return 'structures' in root&&id===0?root:undefined;
 return registeredMap(root,id);
}
function retarget445(root:CampaignState,id:number):World|undefined {
 const original=deliveryMap445(root,id);if(original)return original;
 // Core canRetargetAnyMap bypasses the root script's TestRun. Retain the
 // existing stable map order instead of inventing a world-flight origin.
 return registeredMaps(root).find(w=>w.pawns.some(p=>isColonist(p)&&!p.prisoner&&p.state!=='dead'));
}
function close445(root:CampaignState,quest:QuestReceipt408):void {
 const history=root.history407??=emptyHistory407(0),receipts=history.quests408??=[];
 if(receipts.some(q=>q.id===quest.id))return;
 // Existing receipt history is bounded. Evict its oldest receipt at a real
 // new closure, never prevent the Core deadline or replay the delivery.
 if(receipts.length>=QUEST_RECEIPT_LIMIT_408)receipts.shift();
 receipts.push({...quest,outcome:'Unknown'});
}
/** Every Core boundary, only while this optional owner exists. Returns true
 * when actual state changed, so the existing physical publisher can confirm it. */
export function advanceDelayedRewards445(root:CampaignState):boolean {
 const state=root.delayedRewards445;if(root.schemaVersion<445||!state)return false;
 const core=effectiveCore297(root);let changed=false;
 for(let i=0;i<state.waiting.length;){
  const q=state.waiting[i]!;if(core<q.dueAtCore){i++;continue;}
  const map=retarget445(root,q.mapId),seed=q.quest.id>>>0;
  const anchor=map?resourcePodLanding305(map,seed):undefined;
  // A map without a valid local landing is retried without consuming a draw
  // or ending the owner. Core's no-map case does close and cleans its items.
  if(map&&!anchor){i++;continue;}
  if(map&&state.pods.length+q.packages.length>REWARD_POD_LIMIT_445){i++;continue;}
  if(map&&anchor){
   const mapId=registeredMapId(map)??0;
   const standable=captureStandability(map),occupied=new Set(state.pods.filter(p=>p.mapId===mapId).map(p=>p.cell.z*map.width+p.cell.x));
   const cells=nearbyGround(map,anchor,16).filter(c=>standable(c)&&!map.tiles[c.z*map.width+c.x]!.fogged&&!isRoofed(map,c.z*map.width+c.x)&&!occupied.has(c.z*map.width+c.x));
   if(cells.length<q.packages.length){i++;continue;}
   for(const [index,pack] of q.packages.entries()){
    for(const pile of pack.items)delete pile.forbidden; // DropThingsNear(forbid:false)
    // DropPodIncoming's definition inherits 120..200 Core ticks to impact.
    // The local stream is the campaign stream, consumed once per real pod.
    const fall=120+Math.floor(healthRandom(root)*81);
    const landAtCore=core+fall;
    state.pods.push({...pack,questId:q.quest.id,mapId,heldAt:q.heldAt,dispatchedAtCore:core,
     landAtCore,openAtCore:landAtCore+REWARD_POD_OPEN_DELAY_445+1,cell:{...cells[index]!},roofHit:false});
   }
   const title=q.customLetterLabel??'Récompense par capsules',message=q.customLetterText??'Les récompenses promises arrivent par capsules.';
   map.events.push({tick:map.tick,type:'need',message});if(map.events.length>80)map.events.shift();
   journalLetter352(map,'positive',title,[cell352(anchor)]);flushRegisteredMap(map);
  }
  close445(root,q.quest);state.waiting.splice(i,1);changed=true;
 }
 for(let i=0;i<state.pods.length;){
  const pod=state.pods[i]!;
  if(pod.openedAtCore!==undefined){
   if(core>=pod.openedAtCore+REWARD_POD_RETIRE_CORE_445){state.pods.splice(i,1);changed=true;}else i++;
   continue;
  }
  const map=deliveryMap445(root,pod.mapId);
  // A dispatched local pod cannot teleport after its map is removed. Core
  // removes that spawned owner with its map, including the still-held Things.
  if(!map){state.pods.splice(i,1);changed=true;continue;}
  if(!pod.roofHit&&core>=pod.landAtCore-15){
   if(!hitSkyfallerRoof256(map,pod.cell,core)){i++;continue;}
   pod.roofHit=true;changed=true;
  }
  if(pod.roofHit&&core>=pod.openAtCore){
   const plan=map.piles.length+pod.items.length<=32768?prepareDrop409(map,{people:[],animals:[],piles:pod.items},pod.cell,false):undefined;
   if(plan){
    // Contents were unticked inside the quest and the closed capsule. Preserve
    // original condition and rebase its clock exactly when it becomes local.
    for(const pile of pod.items)if(pile.rot)pile.rot={...pile.rot,progress:rotAge(pile,pod.heldAt),atTick:map.tick};
    plan.commit();pod.items=[];pod.openedAtCore=core;changed=true;
   }
  }
  i++;
 }
 if(!state.waiting.length&&!state.pods.length)delete root.delayedRewards445;
 return changed;
}
/** Reuse the resident capsule family. No new render mesh or simulated actor. */
export function delayedRewardPodsForMap445(w:World):IncomingReward445[] {
 const id=(w.campaignMap?.revision===2?w.campaignMap.activeMapId:undefined)??registeredMapId(w)??0;
 return w.schemaVersion>=445?w.delayedRewards445?.pods.filter(p=>p.mapId===id)??[]:[];
}
