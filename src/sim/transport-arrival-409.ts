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
import type {MaterialPile,World} from './types.ts';
import type {CampaignState} from './world-map-state.ts';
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

function caravanInventory409(root:CampaignState,contents:PodContents409):{items:MaterialPile[];packed?:PackedFurniture[];baseline:NonNullable<AwayGroup['baseline']>}|undefined {
  const leader=contents.people.find(p=>isColonist(p)&&!p.prisoner);
  if(!leader||!root.worldMaps||!root.worldGroups||!root.planet)return;
  const items=contents.piles.map(p=>p.owner.type==='ground'?{...p,owner:{type:'inventory' as const,pawnId:leader.id}}:p);
  const baseline=departureBaseline(items,true,root.tick,true,root.schemaVersion);
  const packed=contents.packed654?.map(p=>({...p,owner:{type:'inventory' as const,pawnId:leader.id}}));
  if(!baseline||!captureGroupMass(contents.people,items,true,root.schemaVersion,packed??[],contents.animals))return;
  return {items,baseline,...packed?{packed}:{}};
}

export function validPodWorldArrival409(root:CampaignState,arrival:PodArrival409,contents:PodContents409):boolean {
  if(arrival.kind==='gift')return !!giftPlan409(root,arrival,contents);
  if(arrival.kind==='caravan')return !!caravanInventory409(root,contents);
  if(arrival.kind==='target410')return root.schemaVersion>=410&&worldTargetAccess263(root,arrival.target,arrival.tile).ok
    &&!!caravanInventory409(root,contents);
  return false;
}

function groupContext409(map:World){
  return {seed:map.seed,width:map.width,height:map.height,...map.site?{site:map.site}:{},
    ...map.climate?{climate:map.climate}:{},...map.scenario?{scenario:map.scenario}:{}};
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
  if(arrival.kind!=='caravan'&&arrival.kind!=='target410'||!root.planet||!root.worldGroups||!root.worldMaps
    ||!Number.isSafeInteger(root.planet.nextGroupId+1))return false;
  const map=registeredMap(root,flight.originMapId),inventory=caravanInventory409(root,contents);
  if(!map||!inventory)return false;
  const context=groupContext409(map),tick=root.tick,tile=arrival.tile,id=root.planet.nextGroupId;
  const actorOrder=[...contents.people,...contents.animals].map(p=>p.id);
  const origins=(ids:readonly number[])=>ids.map(pawnId=>({pawnId,originMapId:flight.originMapId,context}));
  const next:AwayGroup={id,phase:'at-site',tile,destination:tile,startedAt:tick,departedAt:tick,lastPersonalTick:tick,
    ledger:emptyGroupLedger(),provisions:newGroupProvisions(),freight:newGroupFreight(),
    route:[tile],segment:null,paused:false,stop:{kind:'at-site'},members:contents.people,items:inventory.items,
    entry:{x:contents.people[0]!.x,z:contents.people[0]!.z},baseline:inventory.baseline,
    travel:{revision:1,tickDelta:0,forage:newGroupForageRevision256(inventory.items)}};
  if(inventory.packed)next.packed=inventory.packed;
  if(contents.animals.length)next.animalOwners={revision:1,members:contents.animals,order:actorOrder,origins:origins(contents.animals.map(a=>a.id))};
  next.reorganization=openGroupReorganization(next,[],tick,origins(contents.people.map(p=>p.id)));
  next.items=contents.piles.map((original,i)=>{
    original.owner=inventory.items[i]!.owner;return original;
  });
  if(root.schemaVersion>=410)for(const p of contents.people)resumePodClinicalClock410(p,tick);
  root.planet.nextGroupId=id+1;
  root.worldGroups.groups.push({state:next,originMapId:flight.originMapId,localMapId:null,context,
    ...arrival.kind==='target410'?{encounters261:{revision:1},pendingEntry263:{revision:1,requestedAtCore:tick*10,target:arrival.target}}:{}});
  return true;
}
