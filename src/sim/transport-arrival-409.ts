import {isColonist} from './affiliation.ts';
import {captureGroupMass,departureBaseline,type AwayGroup} from './group-capture.ts';
import {emptyGroupLedger} from './group-loading.ts';
import {newGroupProvisions} from './group-provisions.ts';
import {newGroupFreight} from './group-freight.ts';
import {newGroupForageRevision256} from './group-forage-state-256.ts';
import {openGroupReorganization} from './group-reorganization-balance.ts';
import {diplomaticGiftGainFromBase274} from './diplomatic-gift-value-274.ts';
import {initialWorldGoodwill256} from './world-faction-catalog.ts';
import {worldGoodwillChange274,worldNaturalGoodwill274} from './world-diplomacy-274.ts';
import {settlementTradeUnitPrice} from './trade-prices.ts';
import {resumePodClinicalClock410} from './transport-passengers-410.ts';
import {pendingWorldEntry263,worldTargetAccess263} from './world-target-access-263.ts';
import {registeredMap} from './world-map-context.ts';
import {packedGiftValue654} from './transport-packed-654.ts';
import type {PackedFurniture} from './furniture-rules.ts';
import {planetTile} from './planet-geography-256.ts';
import {mergedGroupState261} from './group-reorganization.ts';
import {newGroupAdmissionRevision259} from './group-human-admission-259.ts';
import {actualCampRemovalAbsCore256} from './world-pawn-map-removed-256.ts';
import {worldSettlementAccess256} from './world-faction-access.ts';
import {podShareIds658} from './transport-group-658.ts';
import type {MaterialPile,Pawn,World} from './types.ts';
import type {CampaignState,WorldGroupRecord} from './world-map-state.ts';
import type {PodArrival409,PodContents409,PodFlight409} from './transport-flight-409.ts';

type Gift409=Extract<PodArrival409,{kind:'gift'}>;
function giftPlan409(root:CampaignState,arrival:Gift409,contents:PodContents409):{commit():void}|undefined {
  // The trade settlement receives the real transported stacks. Pawn gifts
  // require world ownership and prisoner/bond consequences of their own.
  if(contents.people.length||contents.animals.length||!contents.piles.length&&!contents.packed654?.length)return;
  const registry=root.worldFactions,settlement=registry?.settlements.find(s=>s.id===arrival.settlementId&&s.tile===arrival.tile);
  if(!registry||!settlement||root.worldMaps?.sites.some(s=>s.tile===arrival.tile))return;
  const faction=registry.factions.find(f=>f.id===settlement.factionId);
  const player=registry.factions.find(f=>f.id===registry.playerFactionId);
  if(!faction||!player||faction===player||faction.hidden||faction.lifecycle259?.defeated||initialWorldGoodwill256(player.def,faction.def)===-100)return;
  const a=Math.min(player.id,faction.id),b=Math.max(player.id,faction.id);
  const relation=registry.relations.find(r=>r.aId===a&&r.bId===b),natural=worldNaturalGoodwill274(faction);
  if(!relation||natural===undefined)return;
  let base=0;
  for(const pile of contents.piles){
    const unit=settlementTradeUnitPrice(pile,'sell',0,0,root.schemaVersion);
    if(unit===undefined||pile.owner.type!=='ground')return;
    base=Math.fround(base+Math.fround(Math.fround(unit*pile.quantity)/40));
  }
  for(const pack of contents.packed654??[]){
    const unit=packedGiftValue654(pack);if(unit===undefined)return;
    base=Math.fround(base+Math.fround(unit/40));
  }
  const requested=diplomaticGiftGainFromBase274(relation.goodwill,base);
  const change=worldGoodwillChange274(relation.goodwill,relation.kind,natural,requested);
  if(!change)return;
  return {commit(){
    relation.goodwill=change.goodwillAfter;relation.kind=change.kindAfter;
    const events=root.worldGroups?.events??('events' in root?root.events:undefined);
    if(events){
      events.push({tick:root.tick,type:'command',message:`Don livré à ${faction.name} par capsule (${change.appliedGain>=0?'+':''}${change.appliedGain} de bonne volonté).`});
      if(events.length>80)events.splice(0,events.length-80);
    }
  }};
}

function caravanInventory409(root:CampaignState,contents:PodContents409,bearer?:Pawn):{items:MaterialPile[];packed?:PackedFurniture[];baseline:NonNullable<AwayGroup['baseline']>}|undefined {
  const leader=contents.people.find(p=>isColonist(p)&&!p.prisoner)??bearer;
  if(!leader||!root.worldMaps||!root.worldGroups||!root.planet)return;
  const items=contents.piles.map(p=>p.owner.type==='ground'?{...p,owner:{type:'inventory' as const,pawnId:leader.id}}:p);
  const baseline=departureBaseline(items,true,root.tick,true,root.schemaVersion);
  const packed=contents.packed654?.map(p=>({...p,owner:{type:'inventory' as const,pawnId:leader.id}}));
  if(!baseline||contents.people.length&&!captureGroupMass(contents.people,items,true,root.schemaVersion,packed??[],contents.animals))return;
  return {items,baseline,...packed?{packed}:{}};
}

type AwayRecord658=WorldGroupRecord&{state:AwayGroup};
const leads658=(contents:PodContents409)=>contents.people.some(p=>isColonist(p)&&!p.prisoner);
/** TransportersArrivalAction_GiveToCaravan: a caravan of the player on the
 * tile aimed at, or on one next to it. */
export function podCaravanAt658(root:CampaignState,tile:number,groupId?:number):AwayRecord658|undefined {
  const near=root.planet&&planetTile(root.planet,tile)?.neighbours;
  return root.worldGroups?.groups.find((r):r is AwayRecord658=>'members'in r.state&&r.localMapId===null&&!r.pending261&&!r.pendingEntry263
    &&(groupId===undefined?r.state.tile===tile:r.state.id===groupId&&(r.state.tile===tile||!!near?.includes(r.state.tile))));
}
/** TransportersArrivalAction_VisitSettlement and _Trade: a settlement the
 * player can trade with; the caravan forms on its tile. */
export function podTradeSettlement658(root:CampaignState,tile:number,settlementId:number):{settlementId:number;factionId:number;postId:number|null}|undefined {
  const access=root.worldFactions&&worldSettlementAccess256(root.worldFactions,settlementId);
  return access?.ok&&access.canTrade&&access.settlement.tile===tile?{settlementId,factionId:access.settlement.factionId,postId:access.settlement.postId}:undefined;
}
export function validPodWorldArrival409(root:CampaignState,arrival:PodArrival409,contents:PodContents409):boolean {
  if(arrival.kind==='gift')return !!giftPlan409(root,arrival,contents);
  if(arrival.kind==='caravan')return leads658(contents)&&!!caravanInventory409(root,contents)&&(arrival.trade658===undefined||!!podTradeSettlement658(root,arrival.tile,arrival.trade658));
  if(arrival.kind==='give658'){
    const record=podCaravanAt658(root,arrival.tile,arrival.groupId);
    return !!record&&!!caravanInventory409(root,contents,record.state.members.find(p=>isColonist(p)&&!p.prisoner));
  }
  if(arrival.kind==='target410')return root.schemaVersion>=410&&worldTargetAccess263(root,arrival.target,arrival.tile).ok
    &&leads658(contents)&&!!caravanInventory409(root,contents);
  return false;
}

function groupContext409(map:World){
  return {seed:map.seed,width:map.width,height:map.height,...map.site?{site:map.site}:{},
    ...map.climate?{climate:map.climate}:{},...map.scenario?{scenario:map.scenario}:{}};
}

/** The true date these passengers join the world, as for a caravan leaving on
 * foot; absent where the map has no geographic clock (older worlds). */
function entryDate658(root:CampaignState,map:World):number|undefined {
  if(newGroupAdmissionRevision259(map)!==2)return;
  try{return actualCampRemovalAbsCore256(root,map);}catch{return;}
}
export function podNews658(root:CampaignState,message:string):void {
  const events=root.worldGroups?.events??('events'in root?root.events:undefined);
  if(events){events.push({tick:root.tick,type:'command',message});if(events.length>80)events.splice(0,events.length-80);}
}
/** TravellingTransporters.Arrived once the chosen action is no longer valid:
 * land on the map if there is one, else form a caravan, else give everything
 * to a caravan of the player standing there. What nobody receives is lost. */
export function podFallback658(root:CampaignState,flight:PodFlight409):PodArrival409|'lost'|undefined {
  const {tile}=flight.arrival,{contents}=flight;
  if(root.worldMaps?.sites.some(s=>s.tile===tile))return {kind:'land',tile};
  if(leads658(contents))return {kind:'caravan',tile};
  const host=podCaravanAt658(root,tile);if(host)return {kind:'give658',tile,groupId:host.state.id};
  // Living beings are never discarded: their flight keeps trying.
  return contents.people.length||contents.animals.length?undefined:'lost';
}

/** Enter the normal caravan registry with the original beings and cargo.
 * The ledger starts with exactly the stock that actually reached the tile. */
export function completePodWorldArrival409(root:CampaignState,flight:PodFlight409):boolean {
  const {arrival,contents}=flight;
  if(arrival.kind==='gift'){
    const plan=giftPlan409(root,arrival,contents);
    if(!plan)return false;
    plan.commit();return true;
  }
  if(arrival.kind==='target410'&&(pendingWorldEntry263(root)||!worldTargetAccess263(root,arrival.target,arrival.tile).ok))return false;
  if(arrival.kind!=='caravan'&&arrival.kind!=='target410'&&arrival.kind!=='give658'||!root.planet||!root.worldGroups||!root.worldMaps
    ||!Number.isSafeInteger(root.planet.nextGroupId+1))return false;
  const host=arrival.kind==='give658'?podCaravanAt658(root,arrival.tile,arrival.groupId):undefined;
  if(arrival.kind==='give658'?!host||host.state.lastPersonalTick!==root.tick&&host.state.lastPersonalTick!==root.tick-1:!leads658(contents))return false;
  const map=registeredMap(root,flight.originMapId),inventory=caravanInventory409(root,contents,host?.state.members.find(p=>isColonist(p)&&!p.prisoner));
  if(!map||!inventory)return false;
  // What each pod holds, before its goods pass to a bearer.
  const shares=arrival.kind==='target410'&&arrival.mode658?{mode:arrival.mode658,pods:flight.pods658??[podShareIds658(contents)]}:undefined;
  const context=groupContext409(map),tick=root.tick,tile=arrival.tile,id=root.planet.nextGroupId;
  const actorOrder=[...contents.people,...contents.animals].map(p=>p.id);
  const entered=entryDate658(root,map);
  const origins=(ids:readonly number[])=>ids.map(pawnId=>({pawnId,originMapId:flight.originMapId,context,...entered!==undefined?{enteredAtAbsCore:entered}:{}}));
  const next:AwayGroup={id,phase:'at-site',tile,destination:tile,startedAt:tick,departedAt:tick,lastPersonalTick:tick,
    ledger:emptyGroupLedger(),provisions:newGroupProvisions(),freight:newGroupFreight(),
    ...entered!==undefined?{admission:{revision:2 as const}}:{},
    route:[tile],segment:null,paused:false,stop:{kind:'at-site'},members:contents.people,items:inventory.items,
    entry:{x:contents.people[0]?.x??0,z:contents.people[0]?.z??0},baseline:inventory.baseline,
    travel:{revision:1,tickDelta:0,forage:newGroupForageRevision256(inventory.items)}};
  if(inventory.packed)next.packed=inventory.packed;
  if(contents.animals.length)next.animalOwners={revision:1,members:contents.animals,order:actorOrder,origins:origins(contents.animals.map(a=>a.id))};
  next.reorganization=openGroupReorganization(next,[],tick,origins(contents.people.map(p=>p.id)));
  let joined:AwayGroup|undefined;
  if(host){
    // The caravan that receives the pods keeps its own way, stock and history.
    joined=mergedGroupState261(root,host,[{state:next,originMapId:flight.originMapId,localMapId:null,context}]);
    if(!joined||!captureGroupMass(joined.members,joined.items,true,root.schemaVersion,joined.packed??[],joined.animalOwners?.members??[]))return false;
  }
  const originals=contents.piles.map((original,i)=>{original.owner=inventory.items[i]!.owner;return original;});
  if(root.schemaVersion>=410)for(const p of contents.people)resumePodClinicalClock410(p,tick);
  if(host&&joined){
    const byId=new Map(originals.map(p=>[p.id,p]));joined.items=joined.items.map(p=>byId.get(p.id)??p);host.state=joined;
    podNews658(root,`Des capsules de transport ont rejoint la caravane n° ${host.state.id}.`);
    return true;
  }
  next.items=originals;
  const trade=arrival.kind==='caravan'&&arrival.trade658!==undefined?podTradeSettlement658(root,tile,arrival.trade658):undefined;
  // A caravan formed on one of the player's own colonies walks in by itself.
  const home=root.worldMaps.sites.some(m=>m.tile===tile&&m.kind==='settlement');
  root.planet.nextGroupId=id+1;
  root.worldGroups.groups.push({state:next,originMapId:flight.originMapId,localMapId:null,context,
    ...home&&arrival.kind==='caravan'||Number(root.schemaVersion)<261?{}:{encounters261:{revision:1}},
    ...trade?{arrival261:{tile,action:{kind:'trade',...trade}}}:{},
    ...arrival.kind==='target410'?{pendingEntry263:{revision:1,requestedAtCore:tick*10,target:arrival.target,...shares?{drop658:shares}:{}}}:{}});
  return true;
}
