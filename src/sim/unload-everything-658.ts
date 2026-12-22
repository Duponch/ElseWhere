/** Schema 658: Pawn_InventoryTracker.UnloadEverything, read from RimWorld 1.6 Core.
 *
 * - CaravanFormingUtility.SetToUnloadEverything (StopFormingCaravan) and
 *   RemovePawnFromCaravan mark every person and animal that leaves a forming
 *   caravan: what it carries goes back to storage by itself.
 * - FirstUnloadableThing: everything in the inventory, except the drugs the
 *   policy tells to carry (takeToInventory) and the medicine of the
 *   inventory stock.
 * - JobGiver_UnloadYourInventory: a free colonist unloads itself.
 * - WorkGiver_UnloadCarriers (Hauling, priorityInType 130), driver
 *   JobDriver_UnloadInventory: any colonist empties somebody marked who is
 *   not a free colonist, pack animals first of all: UnloadDuration 10 ticks
 *   beside it, then the first thing goes to its best storage.
 *
 * Here the mark is the "unloading" group that already exists for a caravan
 * coming home; its members drop their goods beside them. Animals alone make a
 * group without member, which the helpers empty. */
import {ambrosiaPolicyOf383,coreDrugPolicyOf395,drugPolicyFor265} from './alcohol-policy-265.ts';
import {isColonist} from './affiliation.ts';
import {allowedAreaAllows,allowedAreaWorkAllowed} from './allowed-area-state.ts';
import {admitBornCaravan261} from './caravan-incidents-261.ts';
import {backgroundWorkRefusal} from './colonist-backgrounds.ts';
import {isCoreDrug395} from './core-drugs-395.ts';
import {carryStackLimit379} from './carry-quantity-379.ts';
import {eggBoxStorage374} from './egg-box-374.ts';
import {dropRetainingIdentity} from './ground-placement.ts';
import {emptyGroupLedger} from './group-loading.ts';
import {medicalWorkRefusal,pawnBody} from './health-rules.ts';
import {refreshStock} from './materials.ts';
import {adjacent,routeToJob,type Reachability} from './pathfinding.ts';
import {medicineStockOf657} from './personal-stock-657.ts';
import {inventoryPiles657} from './pile-index.ts';
import {horizontalDistanceSquared} from './work-givers-rimworld.ts';
import {releaseWork} from './work-release.ts';
import {workPriority} from './work-types.ts';
import {localWorldGroups,registeredCampaign,registeredMap,registeredMapId} from './world-map-context.ts';
import type {PreparingGroup} from './group-capture.ts';
import type {GroupState} from './group-state.ts';
import type {ItemId} from './items.ts';
import type {StorageCell} from './shelf-storage.ts';
import type {Cell,HaulTask,MaterialPile,Pawn,World} from './types.ts';
import type {CampaignState,WorldGroupRecord} from './world-map-state.ts';

export const UNLOAD_EVERYTHING_SCHEMA_658=658;
/** JobDriver_UnloadInventory.UnloadDuration: 10 ticks, one local tick. */
export const UNLOAD_CARRIER_TICKS_658=1;
export const unloadsEverything658=(version:unknown):boolean=>Number(version)>=UNLOAD_EVERYTHING_SCHEMA_658;
export type UnloadingGroup658=Extract<GroupState,{phase:'unloading'}>;

/** What a colonist keeps on itself: policy drugs and the medicine stock. */
function keptCount(w:World,p:Pawn,item:ItemId):number {
 const stock=medicineStockOf657(p);if(stock.item===item)return stock.count;
 const policy=drugPolicyFor265(w,p),entry:{takeToInventory?:number}|undefined=item==='beer'?policy.beer:item==='ambrosia'?ambrosiaPolicyOf383(policy):isCoreDrug395(item)?coreDrugPolicyOf395(policy,item):undefined;
 return entry?.takeToInventory??0;
}
/** FirstUnloadableThing, for the whole inventory. Core splits the stack it
 * keeps a part of; a stack above the count is unloaded whole here, and the
 * stock is taken again by its own job. */
export function unloadablePiles658(w:World,ownerId:number):MaterialPile[] {
 const piles=[...inventoryPiles657(w,ownerId)],p=w.pawns.find(q=>q.id===ownerId);
 if(!p||!isColonist(p)||p.prisoner||!unloadsEverything658(w.schemaVersion))return piles;
 const left=new Map<ItemId,number>();
 return piles.filter(pile=>{
  const keep=left.get(pile.item)??keptCount(w,p,pile.item);
  if(pile.quantity>keep){left.set(pile.item,keep);return true;}
  left.set(pile.item,keep-pile.quantity);return false;
 });
}
const present=(w:World,id:number)=>w.pawns.some(p=>p.id===id&&p.state!=='dead')||!!w.wildlife?.animals.some(a=>a.id===id&&a.state!=='dead');
/** Goods go back to a colony's storage; on a camp or a battlefield they stay
 * where they are (Core forms no caravan there, it reforms one at once). */
const settled=(w:World)=>{const id=registeredMapId(w),site=registeredCampaign(w).worldMaps?.sites.find(s=>s.id===id);return !site||site.kind==='settlement';};
/** The unloading state of these owners, nothing when they carry nothing. */
export function unloadingState658(w:World,g:PreparingGroup,people:readonly number[],animals:readonly number[],id=g.id):UnloadingGroup658|undefined {
 if(!unloadsEverything658(w.schemaVersion)||!settled(w))return;
 const memberIds=people.filter(i=>present(w,i)),beasts=animals.filter(i=>present(w,i)),owners=[...memberIds,...beasts],set=new Set(owners);
 const piles=owners.flatMap(i=>unloadablePiles658(w,i).map(p=>p.id)),packs=w.packed.filter(p=>p.owner.type==='inventory'&&set.has(p.owner.pawnId)).map(p=>p.building.id);
 if(!piles.length&&!packs.length)return;
 return {...g.admission?{admission:{...g.admission}}:{},id,startedAt:w.tick,destination:g.destination,ledger:emptyGroupLedger(),...g.originTile!==undefined?{originTile:g.originTile}:{},
  ...g.provisions?{provisions:{...g.provisions,pemmicanLoadedUnits:0,pemmicanConsumedUnits:0,pemmicanSpoiledUnits:0}}:{},...g.freight?{freight:{...g.freight,woodLoaded:0,steelLoaded:0}}:{},
  phase:'unloading',memberIds,...beasts.length?{animalIds:beasts}:{},pendingPileIds:piles,...packs.length?{pendingPackedIds:packs}:{}};
}
/** A second record on the same map: the person or the animal taken out of a
 * formation that goes on without it. */
export function bornUnloading658(root:CampaignState,record:WorldGroupRecord,map:World,g:PreparingGroup,people:readonly number[],animals:readonly number[]):void {
 const planet=root.planet;if(!planet||!Number.isSafeInteger(planet.nextGroupId+1))return;
 const state=unloadingState658(map,g,people,animals,planet.nextGroupId);if(!state)return;
 planet.nextGroupId++;
 const born:WorldGroupRecord={originMapId:record.originMapId,localMapId:record.localMapId,...record.postId!==undefined?{postId:record.postId}:{},context:record.context,state};
 admitBornCaravan261(root,born);root.worldGroups!.groups.push(born);
}
const unloading=(g:GroupState):g is UnloadingGroup658=>g.phase==='unloading';
/** Somebody marked who joins a new caravan keeps its goods, as in Core where
 * the inventory simply leaves with it. Returns how to put the marks back. */
export function leaveUnloading658(root:CampaignState,ids:readonly number[]):()=>void {
 const registry=root.worldGroups;if(!registry||!unloadsEverything658(root.schemaVersion)||!registry.groups.some(r=>unloading(r.state)))return ()=>{};
 const taken=new Set(ids),groups=registry.groups,states=groups.map(r=>r.state),selected=registry.selectedGroupId;
 registry.groups=groups.filter(r=>{
  const g=r.state;if(!unloading(g)||![...g.memberIds,...g.animalIds??[]].some(i=>taken.has(i)))return true;
  const memberIds=g.memberIds.filter(i=>!taken.has(i)),animalIds=(g.animalIds??[]).filter(i=>!taken.has(i));
  const map=registeredMap(root,r.localMapId??r.originMapId);if(!map)return true;
  const owners=new Set([...memberIds,...animalIds]),next=prune(map,{...g,memberIds,...animalIds.length?{animalIds}:{}},owners,animalIds.length>0);
  if(!next)return false;r.state=next;return true;
 });
 if(selected!==null&&!registry.groups.some(r=>r.state.id===selected))registry.selectedGroupId=null;
 return ()=>{groups.forEach((r,i)=>{r.state=states[i]!;});registry.groups=groups;registry.selectedGroupId=selected;};
}
/** The group with only the goods its owners still carry; nothing left: undefined. */
function prune(w:World,g:UnloadingGroup658,owners:ReadonlySet<number>,animals:boolean):UnloadingGroup658|undefined {
 const held=new Set(w.piles.filter(p=>p.owner.type==='inventory'&&owners.has(p.owner.pawnId)).map(p=>p.id)),packed=new Set(w.packed.filter(p=>p.owner.type==='inventory'&&owners.has(p.owner.pawnId)).map(p=>p.building.id));
 const next:UnloadingGroup658={...g,pendingPileIds:g.pendingPileIds.filter(i=>held.has(i))},packs=g.pendingPackedIds?.filter(i=>packed.has(i));
 if(packs?.length)next.pendingPackedIds=packs;else delete next.pendingPackedIds;if(!animals)delete next.animalIds;
 return next.pendingPileIds.length||next.pendingPackedIds?next:undefined;
}
/** End of a tick: goods taken by a helper, dropped or eaten leave the list;
 * the dead leave the group; an empty one ends. Reads only unloading groups. */
export function reconcileUnloading658(w:World):boolean {
 const g=w.group;if(!g||!unloading(g)||!unloadsEverything658(w.schemaVersion))return false;
 const memberIds=g.memberIds.filter(i=>present(w,i)),animalIds=(g.animalIds??[]).filter(i=>present(w,i)),owners=new Set([...memberIds,...animalIds]);
 const next=prune(w,{...g,memberIds,...animalIds.length?{animalIds}:{}},owners,animalIds.length>0);
 if(!next){delete w.group;return true;}
 if(next.memberIds.length!==g.memberIds.length||next.pendingPileIds.length!==g.pendingPileIds.length||(next.animalIds?.length??0)!==(g.animalIds?.length??0)||(next.pendingPackedIds?.length??0)!==(g.pendingPackedIds?.length??0))w.group=next;
 return true;
}

/** An able colonist lays down its own things: nobody comes to empty it. */
export function unloadsItself658(w:World,id:number):boolean {
 const p=w.pawns.find(q=>q.id===id);return !!p&&isColonist(p)&&!p.prisoner&&p.state!=='dead'&&p.state!=='downed';
}
/** A member with nothing of its own left to lay down works again (Core: the
 * job giver returns nothing once UnloadEverything is cleared). */
export function unloadedMember658(w:World,p:Pawn):boolean {
 if(!unloadsEverything658(w.schemaVersion)||p.draft||p.orders.active!==null||p.orders.queue.length)return false;
 const row=localWorldGroups(w).find(r=>unloading(r.state)&&r.state.memberIds.includes(p.id));if(!row||!unloading(row.state))return false;
 const g=row.state;return !w.piles.some(i=>i.owner.type==='inventory'&&i.owner.pawnId===p.id&&g.pendingPileIds.includes(i.id))&&!w.packed.some(i=>i.owner.type==='inventory'&&i.owner.pawnId===p.id&&!!g.pendingPackedIds?.includes(i.building.id));
}

/* ---- WorkGiver_UnloadCarriers ---- */
const capable=(w:World,p:Pawn)=>!backgroundWorkRefusal(p,'haul')&&!medicalWorkRefusal(p)&&!p.collapsePending&&isColonist(p)&&!p.prisoner&&!p.visitor&&!p.raid&&!p.podRescue&&!p.draft&&!p.stun&&!p.burning&&!p.mental?.crisis&&p.state!=='dead'&&p.state!=='downed'&&pawnBody(p).capacities.manipulation>0&&allowedAreaWorkAllowed(w,p)&&workPriority(p,'haul')>0;
const claimed=(w:World,ownerId:number,except?:number)=>w.pawns.some(p=>p.id!==except&&p.haul?.unload658!==undefined&&w.piles.some(i=>i.id===p.haul!.sourcePileId&&i.owner.type==='inventory'&&i.owner.pawnId===ownerId));
/** The unloading group and the holder of a marked pile. */
function marked(w:World,pileId:number):{holder:Cell&{id:number;motion?:{end:number}|null};pile:MaterialPile}|undefined {
 const pile=w.piles.find(p=>p.id===pileId);if(pile?.owner.type!=='inventory')return;
 const id=pile.owner.pawnId;
 if(!localWorldGroups(w).some(r=>unloading(r.state)&&r.state.pendingPileIds.includes(pileId)))return;
 const holder=w.wildlife?.animals.find(a=>a.id===id&&a.state!=='dead')??w.pawns.find(p=>p.id===id&&!!p.prisoner&&p.state!=='dead');
 return holder&&{holder,pile};
}
/** Cheap test for the planner: no unloading group on this map, no search. */
export const unloadingCarriers658=(w:World):boolean=>unloadsEverything658(w.schemaVersion)&&localWorldGroups(w).some(r=>unloading(r.state)&&r.state.pendingPileIds.length>0);
/** Storage 0: no storage takes the thing, it is laid beside the carrier
 * (JobDriver_UnloadInventory without a store cell). */
export interface UnloadProposal658 {holderId:number;pileId:number;quantity:number;stockpileId:number;cell:Cell;path:Cell[]}
/** Closest marked carrier, then its first thing. */
export function unloadCarrierProposal658(w:World,p:Pawn,reach:Reachability,allows:(c:Cell)=>boolean,storeReachable:(c:StorageCell)=>boolean):UnloadProposal658|undefined {
 if(!unloadingCarriers658(w)||!capable(w,p))return;
 const holders:{id:number;x:number;z:number;piles:MaterialPile[]}[]=[];
 for(const row of localWorldGroups(w)){
  const g=row.state;if(!unloading(g))continue;
  for(const id of [...g.animalIds??[],...g.memberIds]){
   const holder=w.wildlife?.animals.find(a=>a.id===id&&a.state!=='dead')??w.pawns.find(q=>q.id===id&&!!q.prisoner&&q.state!=='dead');if(!holder)continue;
   const piles=w.piles.filter(i=>i.owner.type==='inventory'&&i.owner.pawnId===id&&g.pendingPileIds.includes(i.id));
   if(piles.length&&allows(holder)&&!claimed(w,id,p.id))holders.push({id,x:holder.x,z:holder.z,piles});
  }
 }
 for(const h of holders.sort((a,b)=>horizontalDistanceSquared(p,a)-horizontalDistanceSquared(p,b)||a.id-b.id)){
  const path=routeToJob(w,h,reach,true);if(!path)continue;
  // FirstUnloadableThing: the first thing, wherever it can go.
  const pile=h.piles[0]!,storage=eggBoxStorage374(w,p,pile,h,storeReachable,allows);
  return {holderId:h.id,pileId:pile.id,quantity:storage?Math.min(carryStackLimit379(w,p,pile.item),pile.quantity,storage.capacity):pile.quantity,stockpileId:storage?.zone.id??0,cell:{x:h.x,z:h.z},path};
 }
}
export function startUnloadCarrier658(p:Pawn,proposal:UnloadProposal658):void {
 p.haul={sourcePileId:proposal.pileId,quantity:proposal.quantity,phase:'pickup',destination:{type:'stockpile',stockpileId:proposal.stockpileId},carryPileId:null,unload658:0};
 p.path=proposal.path;p.state=proposal.path.length?'moving':'working';p.planCooldown=0;
}
const touching=(a:Cell,b:Cell)=>a.x===b.x&&a.z===b.z||adjacent(a,b);
/** Walk to the carrier (it may move), wait, take the thing out: it lies beside
 * both, and the ordinary pickup of the hauling task carries it to storage. */
export function processUnloadCarrier658(w:World,p:Pawn,task:HaulTask,move:(target:Cell,allowTarget:boolean)=>void):void {
 const at=marked(w,task.sourcePileId);
 if(!at||at.pile.quantity<task.quantity||!capable(w,p)||!allowedAreaAllows(w,p,at.holder)){releaseWork(w,p);return;}
 if(!touching(p,at.holder)){if(task.unload658)task.unload658=0;move(at.holder,true);return;}
 if((p.motion?.end??0)>w.tick||p.moveCooldown>0)return;
 p.path=[];p.state='working';task.unload658=(task.unload658??0)+1;
 if(task.unload658<UNLOAD_CARRIER_TICKS_658)return;
 if(!dropRetainingIdentity(w,at.pile,{x:p.x,z:p.z})){releaseWork(w,p);return;}
 for(const row of localWorldGroups(w))if(unloading(row.state))row.state.pendingPileIds=row.state.pendingPileIds.filter(i=>i!==at.pile.id);
 delete task.unload658;refreshStock(w);
 if(task.destination.type==='stockpile'&&task.destination.stockpileId===0)releaseWork(w,p);
}
/** A pile a helper is about to take out is not unloaded twice. */
export const helperTakes658=(w:World,pileId:number):boolean=>w.pawns.some(p=>p.haul?.unload658!==undefined&&p.haul.sourcePileId===pileId);
/** Strict reading: the field exists from 658 on, during the approach only. */
export function validateUnloadCarriers658(w:World,version:number):string[] {
 const errors:string[]=[];
 for(const p of w.pawns){
  if(!p.haul||!Object.hasOwn(p.haul,'unload658'))continue;
  const t=p.haul,n=t.unload658;
  if(version<UNLOAD_EVERYTHING_SCHEMA_658){errors.push('Carrier unloading in an older save.');continue;}
  if(!Number.isSafeInteger(n)||Number(n)<0||Number(n)>UNLOAD_CARRIER_TICKS_658||t.phase!=='pickup'||t.carryPileId!==null||t.destination.type!=='stockpile'||t.whole||t.eggBox374!==undefined)errors.push('Invalid carrier unloading task.');
 }
 return errors;
}
