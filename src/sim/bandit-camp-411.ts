import {isGunTurret406} from './autocannon-406.ts';
import {rotAge} from './food-preservation.ts';
import type {PackedFurniture} from './furniture-rules.ts';
import {nearbyGround,groundCapacity} from './ground-placement.ts';
import {healthRandom} from './health.ts';
import {refreshStock} from './materials.ts';
import {appendPileEntries} from './pile-identity-directory.ts';
import {shelfAt} from './shelf-storage.ts';
import {assignPileOwner} from './pile-index.ts';
import {flushRegisteredMap,registeredMap} from './world-map-context.ts';
import type {CampaignState} from './world-map-state.ts';
import {draftRewardItems263} from './world-site-goods-263.ts';
import {QUEST_SITE_TIMEOUT_DAYS,questPartRandom,type QuestPartRandom} from './quest-site-parts.ts';
import {itemStashChallengeRating,itemStashQuestPoints} from './item-stash-quest.ts';
import {BANDIT_CAMP_ROOT_MIN_POINTS,banditCampOwners,banditCampPaymentLetter,banditCampRewardValue,chooseBanditCampAsker,type BanditCampAsker} from './bandit-camp-quest.ts';
import {sendLetter352} from './letters-352.ts';
import type {World} from './types.ts';
import {campaignAiCoreRewardChance559,isTribalFactionDef559} from './ai-core-reward-559.ts';
import {rewardCoreOptionChance641} from './special-buildings-data-641.ts';
import type {ItemStash263} from './world-sites-state-263.ts';
import {BANDIT_OFFER_EXPIRE_DAYS_611,BANDIT_OFFER_PENDING_MAX_611,QUEST_OFFER_SCHEMA_611,banditPaymentLetters611,banditPopulationIntent611,draftBanditRewards611,prepareBanditExtras611,type BanditCampOffer611} from './bandit-camp-offer-611.ts';

/** Separate quest purpose on the same physical Site/map admission. Its items
 * are the escrowed fee, never the objects in the outpost's own room. */
export interface BanditCamp411 {
 requesterId:number|null;
 rewardMapId:number;
 paidAtCore?:number;
 packedRewards?:PackedFurniture[];
 lostPackedIds?:number[];
 /** Schema 611: the camp was offered, then accepted for this choice. */
 accepted611?:import('./bandit-camp-offer-611.ts').BanditAccepted611;
}

export function retireBanditPacks411(site:ItemStash263):void {
 const commission=site.bandit411;
 if(!commission?.packedRewards)return;
 commission.lostPackedIds=commission.packedRewards.map(p=>p.building.id);
 delete commission.packedRewards;
}

export function prepareBanditCamp411(root:CampaignState,points:number,chooseTile:(home:number,draw:()=>number)=>number|undefined,questRandom?:import('./quest-generation-random-447.ts').QuestGenerationRandom447,
 population?:{adjusted:number;adaptationDays:number}):
 {site:ItemStash263;asker:BanditCampAsker;offer611?:BanditCampOffer611;commit():void}|undefined {
 const registry=root.worldSites263,factions=root.worldFactions,home=root.worldMaps?.sites.find(s=>s.kind==='settlement'&&s.tile!==null);
 if(root.schemaVersion<411||!registry||registry.entries.length>=256||!factions||!home||home.tile===null||points<BANDIT_CAMP_ROOT_MIN_POINTS)return;
 const offered=Number(root.schemaVersion)>=QUEST_OFFER_SCHEMA_611;
 if(offered&&(registry.offers611??[]).filter(o=>o.expiredAtCore===undefined).length>=BANDIT_OFFER_PENDING_MAX_611)return;
 const stream={rng:root.rng},draw=()=>questRandom?questRandom.draw():healthRandom(stream);
 const parts:QuestPartRandom=questRandom?{value:()=>questRandom.draw(),range:(min,max)=>questRandom.integer(min,max),chance:c=>c<=0?false:c>=1?true:questRandom.draw()<c}:questPartRandom(draw);
 const random=questRandom??{draw:()=>parts.value(),integer:(min:number,max:number)=>parts.range(min,max),integerInclusive:(min:number,max:number)=>parts.range(min,max+1),
  float:(min:number,max:number)=>{min=Math.fround(min);max=Math.fround(max);return max<=min?min:Math.fround(parts.value()*(max-min)+min);}};
 const atCore=root.tick*10;
 // Schema 611: QuestGen.InitializeQuestGen draws the acceptance deadline
 // (expireDaysRange 4~8 days) before any node of the script.
 const acceptBeforeCore=offered?atCore+Math.trunc(Math.fround(random.float(BANDIT_OFFER_EXPIRE_DAYS_611.min,BANDIT_OFFER_EXPIRE_DAYS_611.max)*60000)):0;
 // Script_BanditCamp: Util_RandomizePointsChallengeRating (1.5, 2), then
 // Util_AdjustPointsForDistantFight, then QuestNode_GetMap (one colony).
 const questPoints=itemStashQuestPoints(points,itemStashChallengeRating(parts).factor);
 parts.range(0,1);
 // QuestNode_GetPawn: a faction leader, the hostile ones at 0.15.
 const asker=chooseBanditCampAsker(factions,parts);if(!asker)return;
 const askerFaction=factions.factions.find(f=>f.id===asker.factionId)!;
 const tile=chooseTile(home.tile,draw);if(tile===undefined)return;
 // QuestNode_GetSitePartDefsByTagsAndFaction {BanditCamp}, hostile to the
 // asker: one Range over the part, one over its owners, then randomValue.
 const owners=banditCampOwners(factions,asker.factionId);if(!owners.length)return;
 parts.range(0,1);
 const factionId=owners[parts.range(0,owners.length)]!.id;
 parts.value();
 const sitePoints=questPoints,id=registry.nextId;
 // QuestNode_WorldObjectTimeout comes before the rewards of the defeat signal.
 const {min,max}=QUEST_SITE_TIMEOUT_DAYS,durationDays=questRandom?questRandom.integerInclusive(min,max):min+Math.floor(draw()*(max-min+1));
 // QuestNode_GiveRewards at the inflated reward value.
 const rewardValue=banditCampRewardValue(sitePoints);
 const items=(siteId:number,nextId:number,value:number)=>{
  const made=draftRewardItems263(siteId,nextId,value,root.tick,stream.rng,root.schemaVersion,questRandom,campaignAiCoreRewardChance559(root,value*1.3,isTribalFactionDef559(askerFaction.def)),
   rewardCoreOptionChance641(Number(root.schemaVersion),isTribalFactionDef559(askerFaction.def)));
  if(made)stream.rng=made.rng;return made;
 };
 const site:ItemStash263={kind:'item-stash',id,tile,factionId,threat:{kind:'outpost',factionId,points:sitePoints},
  createdAtCore:atCore,heldAtCore:atCore,expiresAtCore:atCore+durationDays*60_000,mapId:null,items:[],
  bandit411:{requesterId:asker.factionId,rewardMapId:home.id}};
 if(offered){
  // Schema 611: QuestGen_Rewards.GiveRewards with up to three choices.
  const people=population??{adjusted:0,adaptationDays:0};
  const draft=draftBanditRewards611(root,{siteId:id,requesterId:asker.factionId,rewardValue,random,
   populationIntent:banditPopulationIntent611(people.adjusted,people.adaptationDays),items});
  if(!draft.choices.length)return;
  const offer:BanditCampOffer611={id,tile,factionId,points:sitePoints,requesterId:asker.factionId,askerName:asker.name,rewardMapId:home.id,
   offeredAtCore:atCore,acceptBeforeCore,durationCore:durationDays*60_000,choices:draft.choices};
  return {site,asker,offer611:offer,commit(){root.rng=stream.rng;root.nextId=draft.nextId;registry.nextId++;(registry.offers611??=[]).push(offer);}};
 }
 const reward=items(id,root.nextId,rewardValue);
 if(!reward)return;
 site.items=reward.items;
 if(reward.packed641)site.bandit411!.packedRewards=reward.packed641;
 return {site,asker,commit(){root.rng=stream.rng;root.nextId=reward.nextId;registry.nextId++;registry.entries.push(site);}};
}

/** BanditCamp reacts to the actual defeat signal of its admitted outpost.
 * The payout preflights every stack before freeing its original owner. */
export function advanceBanditCamp411(root:CampaignState,site:ItemStash263):void {
 const quest=site.bandit411;
 if(!quest||quest.paidAtCore!==undefined||site.mapId===null||site.closed)return;
 const camp=registeredMap(root,site.mapId);
 if(!camp||camp.pawns.some(p=>p.worldAffiliation259?.factionId===site.factionId&&p.state!=='dead'&&p.state!=='downed')
   ||camp.structures.some(s=>s.factionId===site.factionId&&(isGunTurret406(s.kind)||s.kind==='mortar')))return;
 const home=registeredMap(root,quest.rewardMapId);
 if(!home||home.piles.length+site.items.length>32768||home.packed.length+(quest.packedRewards?.length??0)>4096)return;
 const anchor=home.pawns.find(p=>p.state!=='dead')??{x:Math.floor(home.width/2),z:Math.floor(home.height/2)};
 const cells=nearbyGround(home,anchor),used=new Set<number>(),placements=[];
 for(const pile of home.piles)if(pile.owner.type==='ground')used.add(pile.owner.x+pile.owner.z*home.width);
 for(const pack of home.packed)if(pack.owner.type==='ground')used.add(pack.owner.x+pack.owner.z*home.width);
 for(const pile of site.items){
  const place=cells.find(c=>!used.has(c.x+c.z*home.width)&&groundCapacity(home,c,pile.item)>=pile.quantity);
  if(!place)return;
  used.add(place.x+place.z*home.width);
  placements.push({pile,place});
 }
 const packages=[];
 for(const pack of quest.packedRewards??[]){
  const place=cells.find(c=>!used.has(c.x+c.z*home.width)&&!shelfAt(home,c)&&groundCapacity(home,c,'wood')>0);
  if(!place)return;
  used.add(place.x+place.z*home.width);packages.push({pack,place});
 }
 // Schema 611: the goodwill and the person of the accepted choice.
 const extras=prepareBanditExtras611(root,site,home);if(!extras)return;
 const hadStacks=site.items.length>0||!!quest.packedRewards?.length;
 for(const {pile,place} of placements){
  assignPileOwner(pile,{type:'ground',...place});
  if(pile.rot)pile.rot={progress:rotAge(pile,Math.floor(site.heldAtCore/10)),atTick:home.tick};
 }
 appendPileEntries(home.piles,...site.items);
 for(const {pack,place} of packages){pack.owner={type:'ground',...place};home.packed.push(pack);}
 delete quest.packedRewards;
 quest.paidAtCore=root.tick*10;site.items=[];
 extras.commit();
 refreshStock(home);flushRegisteredMap(home);
 // QuestNode_GiveRewards: its custom "Payment arrived" letter, carried by
 // the drop pods and the arriving person, not by a goodwill change.
 for(let letters=banditPaymentLetters611(site,hadStacks);letters>0;letters--)sendLetter352(root as World,{cls:'positive',...banditCampPaymentLetter(root.worldFactions?.factions.find(f=>f.id===quest.requesterId)?.name)});
 const events=root.worldGroups?.events;
 if(events){
  events.push({tick:root.tick,type:'command',message:'Le camp de bandits est neutralisé. La récompense a été livrée.'});
  if(events.length>80)events.splice(0,events.length-80);
 }
}
