import {validatePileRecordShape} from './material-record-save.ts';
import {isPerishable,ROT_DAYS} from './food-preservation.ts';
import {validOfferedBackground} from './background-save.ts';
import {planetTileCount} from './planet-geography-256.ts';
import {BANDIT_OFFER_EXPIRE_DAYS_611,BANDIT_OFFER_HISTORY_611,BANDIT_OFFER_PENDING_MAX_611,QUEST_OFFER_SCHEMA_611} from './bandit-camp-offer-611.ts';
import {QUEST_SITE_TIMEOUT_DAYS} from './quest-site-parts.ts';
import type {NumericMembershipSink} from './numeric-membership.ts';
import type {CampaignState} from './world-map-state.ts';
import type {MaterialPile} from './types.ts';
import type {PackedFurniture} from './furniture-rules.ts';
import {validatePackedFurnitureRecords} from './furniture-transfer-save.ts';
import {SPECIAL_BUILDINGS_SCHEMA_641,isSpecialBuilding641} from './special-buildings-data-641.ts';

/* Schema 611: strict save contract of the bandit camp offers and of the
 * rewards kept by an accepted camp. */
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
const list=(v:unknown):v is unknown[]=>Array.isArray(v)&&Object.getPrototypeOf(v)===Array.prototype&&v.every((_,i)=>Object.hasOwn(v,i));
const int=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
const keys=(r:Record<string,unknown>,required:readonly string[],optional:readonly string[]=[])=>required.every(k=>Object.hasOwn(r,k))&&Object.keys(r).every(k=>required.includes(k)||optional.includes(k));
const text=(v:unknown,max:number):v is string=>typeof v==='string'&&v.length>0&&v.length<=max;

/** A goodwill, person or camp loot reward; `items` only inside an offer. */
export function validBanditReward611(raw:unknown,version:number,requesterId:number):boolean {
 if(!record(raw))return false;
 if(raw.kind==='camp-loot')return keys(raw,['kind']);
 if(raw.kind==='goodwill')return keys(raw,['kind','factionId','amount'])&&raw.factionId===requesterId&&int(raw.amount,1,200);
 if(raw.kind!=='pawn'||!keys(raw,['kind','pawn'])||!record(raw.pawn))return false;
 const p=raw.pawn;
 return keys(p,['name','profile','age','background','arrival'])&&text(p.name,40)&&int(p.profile,0,2)&&(p.arrival==='walk-in'||p.arrival==='drop-pod')
  &&validOfferedBackground({age:p.age,background:p.background},version);
}
/** The accepted choice of a camp (BanditCamp411.accepted611). */
export function validBanditAccepted611(raw:unknown,version:number,requesterId:number|null,createdAtCore:number,core:number):boolean {
 if(version<QUEST_OFFER_SCHEMA_611||requesterId===null||!record(raw)||!keys(raw,['atCore','askerName','rewards'])||!int(raw.atCore,createdAtCore,core)||!text(raw.askerName,80)||!list(raw.rewards)||raw.rewards.length>3)return false;
 const kinds=new Set<unknown>();
 for(const r of raw.rewards){if(!validBanditReward611(r,version,requesterId)||kinds.has((r as {kind:unknown}).kind))return false;kinds.add((r as {kind:unknown}).kind);}
 return true;
}
interface OfferContext {schemaVersion:number;tick:number;nextId:number;planet?:CampaignState['planet'];worldFactions?:CampaignState['worldFactions']}
/** WorldSitesState263.offers611. Item stacks join the campaign's identity set. */
export function validateBanditCampOffers611(value:unknown,root:OfferContext,sitesNextId:number,siteIds:ReadonlySet<number>,core:number,globalIds:NumericMembershipSink):string[] {
 const factions=root.worldFactions,version=Number(root.schemaVersion);
 if(version<QUEST_OFFER_SCHEMA_611)return ['Future611 bandit camp offers in an older campaign.'];
 if(!list(value)||value.length>BANDIT_OFFER_PENDING_MAX_611+BANDIT_OFFER_HISTORY_611||!factions||!root.planet)return ['Invalid bandit camp offer list.'];
 const ids=new Set<number>();let pending=0,expired=0;
 const known=(id:unknown):id is number=>int(id,1)&&id!==factions.playerFactionId&&factions.factions.some(f=>f.id===id);
 for(const o of value){
  if(!record(o)||!keys(o,['id','tile','factionId','points','requesterId','askerName','rewardMapId','offeredAtCore','acceptBeforeCore','durationCore','choices'],['dismissed','expiredAtCore'])
   ||!int(o.id,1,sitesNextId-1)||ids.has(o.id)||siteIds.has(o.id)||!int(o.tile,0,planetTileCount(root.planet)-1)
   ||!known(o.factionId)||!known(o.requesterId)||o.factionId===o.requesterId||typeof o.points!=='number'||!Number.isFinite(o.points)||o.points<0||o.points>10000
   ||!text(o.askerName,80)||!int(o.rewardMapId,0)||!int(o.offeredAtCore,0,core)||o.offeredAtCore%10
   ||!int(o.acceptBeforeCore,o.offeredAtCore+BANDIT_OFFER_EXPIRE_DAYS_611.min*60000,o.offeredAtCore+BANDIT_OFFER_EXPIRE_DAYS_611.max*60000)
   ||!int(o.durationCore,QUEST_SITE_TIMEOUT_DAYS.min*60000,QUEST_SITE_TIMEOUT_DAYS.max*60000)||o.durationCore%60000
   ||Object.hasOwn(o,'dismissed')&&(o.dismissed!==true||Object.hasOwn(o,'expiredAtCore'))||!list(o.choices))return ['Invalid bandit camp offer.'];
  ids.add(o.id);
  if(Object.hasOwn(o,'expiredAtCore')){
   if(o.expiredAtCore!==o.acceptBeforeCore||o.acceptBeforeCore>core||o.choices.length)return ['Invalid expired bandit camp offer.'];
   expired++;continue;
  }
  pending++;
  if(!o.choices.length||o.choices.length>3)return ['A bandit camp offer needs one to three choices.'];
  const holderTick=o.offeredAtCore/10;
  for(const choice of o.choices){
   if(!list(choice)||!choice.length||choice.length>4)return ['Invalid bandit camp reward choice.'];
   const kinds=new Set<unknown>();
   for(const r of choice){
    if(!record(r)||kinds.has(r.kind))return ['Invalid bandit camp reward.'];kinds.add(r.kind);
    if(r.kind!=='items'){if(!validBanditReward611(r,version,o.requesterId))return ['Invalid bandit camp reward.'];continue;}
    if(!keys(r,['kind','items'],version>=SPECIAL_BUILDINGS_SCHEMA_641?['packed641']:[])||!list(r.items)||r.items.length>64)return ['Invalid bandit camp item reward.'];
    if(Object.hasOwn(r,'packed641')){
     // Schema 641: minified special buildings of the RewardStandardCore option.
     const packs=r.packed641,ids=new Set<number>();
     if(!list(packs)||!packs.length||packs.length>3||packs.some(p=>!record(p)||!record(p.owner)||p.owner.type!=='ground'||p.owner.x!==0||p.owner.z!==0||!record(p.building)||!isSpecialBuilding641(p.building.kind))
      ||validatePackedFurnitureRecords(packs as unknown as PackedFurniture[],{width:1,height:1,tick:holderTick,nextId:root.nextId},version,ids).length)return ['Invalid bandit camp special building reward.'];
     for(const id of ids){if(globalIds.has(id))return ['Duplicate bandit camp special building reward.'];globalIds.add(id);}
    }
    for(const p of r.items){
     if(!record(p)||!int(p.id,1,root.nextId-1)||globalIds.has(p.id)||!record(p.owner)||p.owner.type!=='world-site263'||p.owner.siteId!==o.id||!keys(p.owner,['type','siteId']))return ['Duplicate or invalid bandit camp reward stack.'];
     if(validatePileRecordShape(p,{width:1,height:1,tick:holderTick,nextId:root.nextId,climate:undefined},version,holderTick,undefined,o.id).length)return ['Invalid bandit camp reward stack payload.'];
     const pile=p as unknown as MaterialPile;if(isPerishable(pile.item)&&(!pile.rot||pile.rot.atTick!==holderTick||pile.rot.rate!==0||pile.rot.progress<0||pile.rot.progress>=ROT_DAYS[pile.item]*6000))return ['Bandit camp reward stacks must remain frozen.'];
     globalIds.add(p.id);
    }
   }
  }
 }
 if(pending>BANDIT_OFFER_PENDING_MAX_611||expired>BANDIT_OFFER_HISTORY_611)return ['Too many bandit camp offers.'];
 return [];
}
