import {difficultyValues347} from './game-profile.ts';
import {appendPileEntries} from './pile-identity-directory.ts';
import {giveBornTraits361} from './trait-generation-361.ts';
import {notePopulationGain320} from './population-intent-320.ts';
import {enableAndInitializeWork,initializesWorkLikeCore302} from './work-initialization.ts';
import {civilianAdmissionFits} from './civilian-away.ts';
import {assignOfferedBackground} from './background-generation.ts';
import {arrivalEntry} from './arrival-entry.ts';
import {ARRIVAL_NAMES} from './arrival-state.ts';
import {startingPawn} from './starting-pawns.ts';
import {equipCivilian575} from './civilian-gear-575.ts';
import {withSpaceRefugeeChemicals621} from './space-refugee-addictions-621.ts';
import {drawArrivalRelation637,JOINER_COLONIST_FACTOR_637} from './arrival-relatives-637.ts';
import {allowsGoodwillRewards637} from './quest-prefs-637.ts';
import {offeredRelationshipLink} from './relationship-generation.ts';
import {tryAddRelationship} from './relationship-runtime.ts';
import {combatApparelEnvironment490} from './combat-gear-570.ts';
import {visitorRandom} from './visitor-state.ts';
import {bindBornHumanFaction259} from './world-affiliation-259.ts';
import {drawStartingHumanAge446} from './starting-candidate-age-446.ts';
import {birthFactionDef370,backstoryFiltersFor370,drawAdmittedCoreBackground370} from './core-backstory-draw-370.ts';
import {RaidArrivalSpace333,resolveRaidArrivalCenter333,dropSpotNear333} from './raid-arrival-333.ts';
import {initialWorldGoodwill256,WORLD_FACTION_DEFINITIONS_256} from './world-faction-catalog.ts';
import {validWorldRelationKind274,worldGoodwillChange274,worldNaturalGoodwill274} from './world-diplomacy-274.ts';
import {planetGeography256} from './planet-geography-256.ts';
import {worldBiomeCanSettle} from './world-biome-properties.ts';
import {questPopulationIntent446} from './natural-quests-446.ts';
import {biologicalYears} from './human-age.ts';
import {ITEM_DEFINITIONS,type ItemId} from './items.ts';
import {SPECIAL_BUILDINGS_641,type SpecialBuildingKind641} from './special-buildings-data-641.ts';
import type {PackedFurniture} from './furniture-rules.ts';
import {QUALITY_LABELS} from './equipment-rules.ts';
import {tradeCatalogueEntry} from './trade-catalogue.ts';
import {AI_CORE_MARKET_VALUE_559} from './ai-core-reward-559.ts';
import {registeredCampaign} from './world-map-context.ts';
import {banditCampQuestName} from './bandit-camp-quest.ts';
import {generateQuestRewards611,type QuestReward611,type QuestRewardChoice611,type RewardGiver611,type RewardPawn611} from './quest-rewards-611.ts';
import type {QuestGenerationRandom447} from './quest-generation-random-447.ts';
import type {WorldFactionRegistry256} from './world-faction-state.ts';
import type {CampaignState} from './world-map-state.ts';
import type {ItemStash263,WorldSitesState263} from './world-sites-state-263.ts';
import {TICKS_PER_DAY,type Cell,type CommandResult,type MaterialPile,type World} from './types.ts';

/* Schema 611: the bandit camp is offered before it is accepted, as in Core.
 * QuestGen draws Script_BanditCamp's acceptance deadline (expireDaysRange
 * 4~8 days) before its nodes; the site exists but is spawned on the planet
 * only by the acceptance (QuestPart_SpawnWorldObject on the quest's
 * initiate signal), and its 12~28 day timeout (QuestNode_WorldObjectTimeout)
 * starts then. QuestNode_GiveRewards offers up to three choices; the player
 * picks one with "accept for" in the Quests tab (MainTabWindow_Quests). An
 * offer that is not accepted ends as "offer expired" without a letter
 * (Quest.End is not called, Quest.QuestTick only cleans up), and may be
 * dismissed and restored, never refused. Facts only, no code copied. */

export const QUEST_OFFER_SCHEMA_611=611;
/** Script_BanditCamp expireDaysRange. */
export const BANDIT_OFFER_EXPIRE_DAYS_611={min:4,max:8} as const;
/** Expired offers kept in the Quests history. */
export const BANDIT_OFFER_HISTORY_611=16;
/** Pending offers at once (a safety bound, Core has none). */
export const BANDIT_OFFER_PENDING_MAX_611=16;
/** TileFinder.TryFindPassableTileWithTraversalDistance(tile, 1, 50) for a taken tile. */
export const BANDIT_OFFER_RELOCATE_RANGE_611=50;

export type BanditReward611=Exclude<QuestReward611,{kind:'items'}>;
/** A generated, not yet accepted bandit camp. Its id is the site id it will
 * keep; its item rewards are real stacks held for the quest, frozen. */
export interface BanditCampOffer611 {
 id:number;tile:number;factionId:number;points:number;
 requesterId:number;askerName:string;rewardMapId:number;
 offeredAtCore:number;acceptBeforeCore:number;durationCore:number;
 choices:QuestRewardChoice611[];
 dismissed?:true;
 /** The offer ran out: kept in the history, rewards gone. */
 expiredAtCore?:number;
}
/** The accepted choice's rewards other than its stacks (held in site.items). */
export interface BanditAccepted611 {atCore:number;askerName:string;rewards:BanditReward611[]}
export type BanditCampOfferCommand611=
 |{type:'bandit-camp-accept';offerId:number;choice:number}
 |{type:'bandit-camp-dismiss';offerId:number;dismissed:boolean};

const f=Math.fround;
const relationOf=(registry:WorldFactionRegistry256,a:number,b:number)=>registry.relations.find(r=>r.aId===Math.min(a,b)&&r.bId===Math.max(a,b));

/** Difficulty.EffectiveQuestRewardValueFactor: 1 / clamp(threatScale, 0.3, 10)
 * × questRewardValueFactor (1 on every Core difficulty). Easy, Medium and
 * Rough read 0.3, 0.6 and 1; a campaign without a creation profile reads
 * the Medium scale, as its threat points do. */
export function questRewardDifficultyFactor611(root:Pick<CampaignState,'gameProfile'>):number {
 // Schema 646: every Core difficulty and Custom (threatScale and questRewardValueFactor read from the profile).
 const v=difficultyValues347(root),threat=v?.threatScale??.6;
 return f(f(1/Math.min(Math.max(f(threat),f(.3)),10))*f(v?.questRewardValueFactor??1));
}
/** Reward giver as RewardsGenerator reads the asker's faction. */
export function rewardGiver611(registry:WorldFactionRegistry256,factionId:number,sites?:Pick<WorldSitesState263,'rewardPrefs637'>):RewardGiver611|null {
 const faction=registry.factions.find(x=>x.id===factionId);if(!faction)return null;
 const relation=relationOf(registry,registry.playerFactionId,factionId),def=WORLD_FACTION_DEFINITIONS_256[faction.def];
 const permanentEnemy=!!def?.permanentEnemy,hasGoodwill=!faction.hidden&&!faction.lifecycle259?.temporary;
 return {factionId,goodwill:relation?.goodwill??0,hostile:relation?.kind==='hostile',permanentEnemy,canEverGiveGoodwill:!permanentEnemy&&hasGoodwill,
  // Schema 637: Faction.allowGoodwillRewards, the player's reward preference.
  ...allowsGoodwillRewards637(sites,factionId)?{}:{allowGoodwillRewards:false}};
}
/** Quest.IncreasesPopulation for the camps: a pending offer with a person
 * among its choices, or an accepted camp whose chosen person has not come. */
export function banditCampPopulationQuests611(registry:CampaignState['worldSites263']):number {
 if(!registry)return 0;
 let n=0;
 for(const o of registry.offers611??[])if(o.expiredAtCore===undefined&&o.choices.some(c=>c.some(r=>r.kind==='pawn')))n++;
 for(const s of registry.entries)if(s.kind==='item-stash'&&!s.closed&&s.bandit411?.paidAtCore===undefined&&s.bandit411?.accepted611?.rewards.some(r=>r.kind==='pawn'))n++;
 return n;
}
const marketValue=(pile:MaterialPile,version:number)=>pile.item==='ai-core'?AI_CORE_MARKET_VALUE_559*pile.quantity:f((tradeCatalogueEntry(pile.item,version)?.baseMarketValue??0)*pile.quantity);

/** Schema 641: the MarketValue of the minified special buildings of a reward. */
const packedValue641=(packed:readonly PackedFurniture[]|undefined)=>{let sum=0;for(const p of packed??[])sum=f(sum+(SPECIAL_BUILDINGS_641[p.building.kind as SpecialBuildingKind641]?.marketValue??0));return sum;};
export interface BanditRewardDraft611 {choices:QuestRewardChoice611[];nextId:number}
/** QuestNode_GiveRewards of Script_BanditCamp (allowGoodwill, royal favor
 * impossible, camp loot added), drawing on the quest's stream. Item stacks
 * are the existing Reward_ItemsStandard adaptation (draftRewardItems263). */
export function draftBanditRewards611(root:CampaignState,input:{siteId:number;requesterId:number;rewardValue:number;random:QuestGenerationRandom447;
 populationIntent:number;items:(siteId:number,nextId:number,value:number)=>{items:MaterialPile[];nextId:number;packed641?:PackedFurniture[]}|null}):BanditRewardDraft611 {
 let nextId=root.nextId;
 const random=input.random,version=root.schemaVersion,giver=rewardGiver611(root.worldFactions!,input.requesterId,root.worldSites263);
 const owner={type:'world-site263' as const,siteId:input.siteId};
 const choices=generateQuestRewards611({rewardValue:input.rewardValue,difficultyFactor:questRewardDifficultyFactor611(root),giver,allowGoodwill:true,
  populationIntent:input.populationIntent,autoAccept:false,addCampLoot:true,daysSincePsylink:root.tick*10/60000,random,
  items:value=>{
   const made=input.items(input.siteId,nextId,value);
   if(!made)return {items:[],value:0};
   nextId=made.nextId;
   return {items:made.items,...made.packed641?{packed641:made.packed641}:{},value:made.items.reduce((sum,p)=>f(sum+marketValue(p,version)),packedValue641(made.packed641))};
  },
  filler:(item,count)=>{
   const limit=ITEM_DEFINITIONS[item].stackLimit,items:MaterialPile[]=[];
   for(let left=count;left>0;left-=limit)items.push({id:nextId++,kind:ITEM_DEFINITIONS[item].kind,item,quantity:Math.min(limit,left),owner:{...owner}} as MaterialPile);
   return {items,value:f(count*(tradeCatalogueEntry(item,version)?.baseMarketValue??0))};
  },
  pawn:()=>{
   // Reward_Pawn: a SpaceRefugee, drawn as the pursued joiner's person.
   const age=drawStartingHumanAge446({float:(a,b)=>random.float(a,b),value:()=>random.draw(),integer:(a,b)=>random.integer(a,b)},'crashlanded',5500+Math.floor(root.tick/(60*TICKS_PER_DAY)));
   const faction=birthFactionDef370(root as World,()=>random.draw(),'random',undefined);
   const background=drawAdmittedCoreBackground370(()=>random.draw(),age.biologicalTicks,backstoryFiltersFor370('SpaceRefugee',faction));
   const name=ARRIVAL_NAMES[random.integer(0,ARRIVAL_NAMES.length)]!,profile=random.integer(0,3) as 0|1|2;
   return {name,profile,age,background};
  },
  unitValue:(item:ItemId)=>tradeCatalogueEntry(item,version)?.baseMarketValue??1});
 return {choices,nextId};
}
/** The quest's PopulationIntentForQuest, from its adjusted population
 * (colonists, half prisoners, population quests) and adaptation days. */
export const banditPopulationIntent611=(adjustedPopulation:number,adaptationDays:number):number=>questPopulationIntent446(adjustedPopulation,adaptationDays);

/** QuestPart_SpawnWorldObject at the acceptance: a tile taken since the
 * offer moves the camp with TryFindPassableTileWithTraversalDistance(tile,
 * 1, 50, Near): every free passable tile of the flood fill, weighted by
 * 1 - (distance - 1) / 49.01. The draw uses a private stream of the offer. */
function relocatedTile611(root:CampaignState,offer:Pick<BanditCampOffer611,'id'|'tile'>):number|undefined {
 if(root.planet?.revision!==3||!root.worldSites263||!root.worldFactions)return;
 const tile=offer.tile;
 const occupied=new Set([...(root.worldMaps?.sites??[]).map(s=>s.tile),...root.worldFactions.settlements.map(s=>s.tile),...root.worldSites263.entries.filter(s=>!('closed'in s)||!s.closed).map(s=>s.tile)]);
 if(!occupied.has(tile))return tile;
 const tiles=planetGeography256(root.planet).surface.tiles,distances=new Map<number,number>([[tile,0]]),queue=[tile],found:{tile:number;weight:number}[]=[];
 for(let head=0;head<queue.length;head++){
  const id=queue[head]!,d=distances.get(id)!;
  if(d>=1&&!occupied.has(id))found.push({tile:id,weight:f(1-f(f(d-1)/f(BANDIT_OFFER_RELOCATE_RANGE_611-1+.01)))});
  if(d===BANDIT_OFFER_RELOCATE_RANGE_611)continue;
  for(const next of tiles[id]!.neighbours){const t=tiles[next]!;if(distances.has(next)||!worldBiomeCanSettle(t.biome)||t.hilliness==='impassable')continue;distances.set(next,d+1);queue.push(next);}
 }
 if(!found.length)return;
 // A private stream, mixed from the offer and the tick, so the command
 // leaves the campaign's own stream untouched.
 let h=Math.imul(offer.id^0x611a11,0x9e3779b1)^Math.imul(root.tick|0,0x85ebca6b);
 h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);h^=h>>>16;
 const total=found.reduce((sum,c)=>sum+c.weight,0),stream={rng:(h>>>0)||1};
 let roll=visitorRandom(stream)*total;
 for(const c of found){if(roll<c.weight)return c.tile;roll-=c.weight;}
 return found.at(-1)!.tile;
}
function log(root:CampaignState,message:string):void {
 const events=root.worldGroups?.events;if(!events)return;
 events.push({tick:root.tick,type:'command',message});if(events.length>80)events.splice(0,events.length-80);
}
const refuse=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});
export const banditOfferAvailable611=(offer:BanditCampOffer611,core:number):boolean=>offer.expiredAtCore===undefined&&core<offer.acceptBeforeCore&&offer.choices.length>0;

/** MainTabWindow_Quests "accept for": the choice is kept, the others are
 * dropped, the camp appears on the planet and its timeout starts. */
export function acceptBanditCampOffer611(root:CampaignState,offerId:number,choiceIndex:number):CommandResult {
 const registry=root.worldSites263,offer=registry?.offers611?.find(o=>o.id===offerId),core=root.tick*10;
 if(!registry||!offer||!banditOfferAvailable611(offer,core))return refuse('Cette offre n’est plus disponible.');
 const choice=offer.choices[choiceIndex];if(!choice)return refuse('Choisissez une récompense de cette offre.');
 if(registry.entries.length>=256)return refuse('La planète compte déjà trop de sites.');
 const tile=relocatedTile611(root,offer);if(tile===undefined)return refuse('Aucune case libre n’accueille le camp près du lieu annoncé.');
 const expires=core+offer.durationCore;if(!Number.isSafeInteger(expires))return refuse('L’échéance dépasse les limites de la campagne.');
 const itemReward=choice.find((r):r is Extract<QuestReward611,{kind:'items'}>=>r.kind==='items'),items=itemReward?.items??[];
 const site:ItemStash263={kind:'item-stash',id:offer.id,tile,factionId:offer.factionId,threat:{kind:'outpost',factionId:offer.factionId,points:offer.points},
  createdAtCore:offer.offeredAtCore,heldAtCore:offer.offeredAtCore,expiresAtCore:expires,mapId:null,items,
  bandit411:{requesterId:offer.requesterId,rewardMapId:offer.rewardMapId,...itemReward?.packed641?{packedRewards:itemReward.packed641}:{},accepted611:{atCore:core,askerName:offer.askerName,rewards:choice.filter((r):r is BanditReward611=>r.kind!=='items')}}};
 registry.offers611=registry.offers611!.filter(o=>o!==offer);
 registry.entries.push(site);
 log(root,`Quête acceptée : ${banditCampQuestName(site)}. Le camp est signalé sur la planète ; il se déplacera dans ${questPeriodText611(offer.durationCore)}.`);
 return {ok:true};
}
/** The dismiss toggle of the Quests tab: the offer keeps its deadline. */
export function dismissBanditCampOffer611(root:CampaignState,offerId:number,dismissed:boolean):CommandResult {
 const offer=root.worldSites263?.offers611?.find(o=>o.id===offerId);
 if(!offer||!banditOfferAvailable611(offer,root.tick*10))return refuse('Cette offre n’est plus disponible.');
 if(dismissed)offer.dismissed=true;else delete offer.dismissed;
 return {ok:true};
}
const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
export function validBanditCampOfferCommand611(value:unknown):value is BanditCampOfferCommand611 {
 if(!plain(value))return false;
 const v=value,keys=Reflect.ownKeys(v),id=(n:unknown)=>typeof n==='number'&&Number.isSafeInteger(n)&&n>0;
 if(keys.some(k=>typeof k!=='string'||!Object.hasOwn(Object.getOwnPropertyDescriptor(v,k)!,'value'))||keys.length!==3||!id(v.offerId))return false;
 return v.type==='bandit-camp-accept'?typeof v.choice==='number'&&Number.isSafeInteger(v.choice)&&v.choice>=0&&v.choice<3
  :v.type==='bandit-camp-dismiss'&&typeof v.dismissed==='boolean';
}
/** Campaign command, valid from any map of the campaign. */
export function applyBanditCampOfferCommand611(w:World,value:unknown):CommandResult {
 if(!validBanditCampOfferCommand611(value))return refuse('Commande de quête invalide.');
 const root=registeredCampaign(w);
 if(Number(root.schemaVersion)<QUEST_OFFER_SCHEMA_611||!root.worldSites263||!root.worldFactions)return refuse('Le registre des quêtes est indisponible.');
 return value.type==='bandit-camp-accept'?acceptBanditCampOffer611(root,value.offerId,value.choice):dismissBanditCampOffer611(root,value.offerId,value.dismissed);
}
/** Quest.QuestTick: an offer past its deadline ends as "offer expired",
 * its quest parts cleaned up (the held stacks are destroyed), no letter. */
export function expireBanditCampOffers611(root:CampaignState):void {
 const registry=root.worldSites263,offers=registry?.offers611;if(!offers?.length)return;
 const core=root.tick*10;
 for(const offer of offers){
  if(offer.expiredAtCore!==undefined||core<offer.acceptBeforeCore)continue;
  offer.expiredAtCore=offer.acceptBeforeCore;offer.choices=[];delete offer.dismissed;
  log(root,`L’offre « ${banditCampQuestName(offer)} » a expiré sans être acceptée.`);
 }
 const expired=offers.filter(o=>o.expiredAtCore!==undefined);
 if(expired.length>BANDIT_OFFER_HISTORY_611){const drop=new Set(expired.slice(0,expired.length-BANDIT_OFFER_HISTORY_611));registry!.offers611=offers.filter(o=>!drop.has(o));}
}

/** Reward.GetDescription of each reward, in French. */
export function questRewardLine611(reward:QuestReward611,registry?:Pick<WorldFactionRegistry256,'factions'>):string {
 if(reward.kind==='items')return [...(reward.packed641??[]).map(p=>`${SPECIAL_BUILDINGS_641[p.building.kind as SpecialBuildingKind641]?.label??p.building.kind} (en paquet)`),...reward.items.map(p=>{const quality=p.apparel?.quality??p.weapon?.quality;return `${ITEM_DEFINITIONS[p.item].label}${quality?` (${QUALITY_LABELS[quality]})`:''}${p.quantity>1?` × ${p.quantity}`:''}`;})].join(', ');
 if(reward.kind==='goodwill')return `vos relations avec ${registry?.factions.find(x=>x.id===reward.factionId)?.name??'la faction'} s’amélioreront de ${reward.amount}`;
 if(reward.kind==='pawn')return `${reward.pawn.name}, ${biologicalYears(reward.pawn.age)} ans, ${reward.pawn.arrival==='walk-in'?'arrivera à pied et rejoindra la colonie':'arrivera en capsule de transport et rejoindra la colonie'}`;
 return 'vous pourrez piller tout le camp';
}
export const questRewardChoiceText611=(choice:QuestRewardChoice611,registry?:Pick<WorldFactionRegistry256,'factions'>):string=>choice.map(r=>questRewardLine611(r,registry)).filter(Boolean).join(' ; ');
/** Mathf.RoundToInt: halves to even. */
const roundToEven=(x:number)=>{const r=Math.round(x);return Math.abs(x%1)===.5&&r%2?r-1:r;};
/** GenDate.ToStringTicksToPeriod without seconds or decimals, in core ticks. */
export function questPeriodText611(core:number):string {
 if(core<60000){const hours=roundToEven(f(Math.max(0,core)/2500));return hours===1?'1 heure':`${hours} heures`;}
 const days=roundToEven(f(core/60000));return days===1?'1 jour':`${days} jours`;
}
/** QuestUtility.SendLetterQuestAvailable for a quest that is not accepted:
 * "Quest available", Core's generic text, its name and the time left to
 * accept it. The description and the rewards are in the Quests tab. */
export function banditCampOfferLetter611(offer:Pick<BanditCampOffer611,'id'|'offeredAtCore'|'acceptBeforeCore'>):{title:string;text:string} {
 const name=banditCampQuestName(offer);
 return {title:`Quête disponible : ${name}`,text:`Une nouvelle quête est disponible.\n\nLa quête s’appelle « ${name} ».\n\nSi vous ne l’acceptez pas d’ici ${questPeriodText611(offer.acceptBeforeCore-offer.offeredAtCore)}, elle expirera.`};
}
/** Script_BanditCamp questDescription, adapted in French, with
 * [allRewardsDescriptions] read from the choices. */
export function banditCampOfferDescription611(offer:Pick<BanditCampOffer611,'askerName'|'factionId'|'requesterId'>,registry:Pick<WorldFactionRegistry256,'factions'>):string {
 const owner=registry.factions.find(x=>x.id===offer.factionId)?.name??'une faction hostile',asker=registry.factions.find(x=>x.id===offer.requesterId)?.name??'sa faction';
 return `${offer.askerName}, à la tête de ${asker}, nous a envoyé un message : des combattants installés dans un camp non loin attaquent leurs caravanes. Le camp est tenu par ${owner}.\n\n${offer.askerName} nous demande de détruire le camp, c’est-à-dire d’éliminer tous les ennemis et toutes les tourelles. Le camp est gardé.`;
}
/** Reward.TotalMarketValue of a choice, as the Quests tab sums it: the stacks
 * only (goodwill, a person's place and the camp loot count as zero here). */
export function questChoiceValue611(choice:QuestRewardChoice611,version:number):number {
 let sum=0;for(const r of choice)if(r.kind==='items'){sum=f(sum+packedValue641(r.packed641));for(const p of r.items)sum=f(sum+marketValue(p,version));}
 return sum;
}

/** QuestPart_FactionGoodwillChange through Faction.TryAffectGoodwillWith
 * (CanChangeGoodwillFor, natural-goodwill bonus, clamp, relation kinds). */
function planQuestGoodwill611(registry:WorldFactionRegistry256,factionId:number,requested:number,version:number):{apply():string}|undefined {
 const player=registry.factions.find(x=>x.id===registry.playerFactionId),faction=registry.factions.find(x=>x.id===factionId);
 if(!player||!faction||player===faction||requested===0)return;
 if(player.hidden||faction.hidden||player.lifecycle259?.temporary||faction.lifecycle259?.temporary||player.lifecycle259?.defeated||faction.lifecycle259?.defeated)return;
 if(initialWorldGoodwill256(player.def,faction.def)===-100)return;
 if(requested>0&&registry.settlements.some(s=>s.factionId===faction.id&&s.attack263&&s.attack263.mapId!==null))return;
 const relation=relationOf(registry,player.id,faction.id);
 if(!relation||!validWorldRelationKind274(relation.goodwill,relation.kind,version))return;
 const natural=worldNaturalGoodwill274(faction);if(natural===undefined)return;
 const change=worldGoodwillChange274(relation.goodwill,relation.kind,natural,requested);
 if(!change||change.goodwillAfter===relation.goodwill)return;
 const before=relation.goodwill;
 return {apply(){relation.goodwill=change.goodwillAfter;relation.kind=change.kindAfter;return `Relations avec ${faction.name} : ${before} → ${change.goodwillAfter} (quête accomplie).`;}};
}
/** The cell where a reward person appears: EdgeWalkIn from the map edge, or
 * CenterDrop (the trade drop spot near a powered beacon four times in ten,
 * otherwise near a colonist, otherwise the distant drop) and its drop spot.
 * The person lands at once; the pod itself is not modelled. */
function rewardPawnCell611(home:World,pawn:RewardPawn611,salt:number):Cell|null {
 if(pawn.arrival==='walk-in')return arrivalEntry(home,salt);
 const random={rng:salt>>>0||1},space=new RaidArrivalSpace333(home),resolved=resolveRaidArrivalCenter333(space,'center-drop',random);
 return resolved.center?dropSpotNear333(space,resolved.center,random,new Set(home.pawns.map(p=>p.z*home.width+p.x)))??resolved.center:null;
}
/** Prepares the goodwill and the person of an accepted choice without
 * touching the world; null while the person cannot arrive yet. */
export function prepareBanditExtras611(root:CampaignState,site:ItemStash263,home:World):{commit():void}|null {
 const accepted=site.bandit411?.accepted611;if(!accepted)return {commit(){}};
 const pawnReward=accepted.rewards.find((r):r is Extract<BanditReward611,{kind:'pawn'}>=>r.kind==='pawn');
 let pawnPlan:{commit():void}|undefined;
 if(pawnReward){
  if(!home.foodPolicies[0]||!civilianAdmissionFits(home,1,1)||!Number.isSafeInteger(home.nextId+64))return null;
  const salt=(home.seed^Math.imul(site.id,0x9e3779b1)^0x61161ab)>>>0;
  const cell=rewardPawnCell611(home,pawnReward.pawn,salt);if(!cell)return null;
  const plan=pawnReward.pawn,p=startingPawn(home.nextId,plan.name,cell.x,cell.z,plan.profile,55,home.seed,home.tick,home.schemaVersion);
  if(!home.worldFactions||!bindBornHumanFaction259(home,p,home.worldFactions.playerFactionId))return null;
  assignOfferedBackground(p,{age:plan.age,background:plan.background},home.seed,home.tick,home.schemaVersion);giveBornTraits361(home,p);
  if(initializesWorkLikeCore302(home.schemaVersion))enableAndInitializeWork(p);
  p.hunger=75;p.rest=80;p.foodPolicyId=home.foodPolicies[0].id;
  const gear=withSpaceRefugeeChemicals621(home,p,salt,equipCivilian575(home,p,'space-refugee',home.nextId+1,(r=>()=>visitorRandom(r))({rng:salt^0x5eed611||1}),combatApparelEnvironment490(home)));
  if(!civilianAdmissionFits(home,1,gear.piles.length))return null;
  // Schema 637: Reward_Pawn's GeneratePawnRelations (no faction, factor 1).
  const relation637=p.age?drawArrivalRelation637(home,p.age,{faction:null,colonistFactor:JOINER_COLONIST_FACTOR_637},salt^0x637ca11,root.worldFactions):undefined;
  pawnPlan={commit(){
   home.nextId=gear.nextId;home.pawns.push(p);appendPileEntries(home.piles,...gear.piles);notePopulationGain320(home);
   if(relation637)tryAddRelationship(home,offeredRelationshipLink(p.id,relation637,home.tick));
   home.events.push({tick:home.tick,type:'command',message:`${p.name} rejoint la colonie : la récompense promise pour le camp de bandits est arrivée.`});if(home.events.length>80)home.events.splice(0,home.events.length-80);
  }};
 }
 return {commit(){
  const registry=root.worldFactions;
  for(const r of accepted.rewards)if(r.kind==='goodwill'&&registry){const plan=planQuestGoodwill611(registry,r.factionId,r.amount,root.schemaVersion);if(plan)log(root,plan.apply());}
  pawnPlan?.commit();
 }};
}
/** The "payment arrived" letters of the accepted choice. QuestNode_GiveRewards
 * gives its custom letter to every part that carries a reward: the drop pods
 * of the stacks and the arrival of the person each send one (two when both
 * come); a goodwill change alone only shows its message. A camp accepted
 * before 611 sends its single letter. */
export function banditPaymentLetters611(site:ItemStash263,hadStacks:boolean):number {
 const accepted=site.bandit411?.accepted611;
 if(!accepted)return 1;
 return (hadStacks?1:0)+(accepted.rewards.some(r=>r.kind==='pawn')?1:0);
}
