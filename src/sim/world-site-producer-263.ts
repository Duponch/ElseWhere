import {isSchema298OrLater} from './schema-compatibility-257.ts';
import {effectiveCore297 as frontierCore297} from './core-phase-297.ts';
import {preparePaidAiSiteTile298} from './paid-ai-site-tile-298.ts';
import type {AiCoreSiteRequest298,AiCoreInformationReceipt298} from './faction-comms-state-298.ts';
import {isSchema263OrLater} from '../sim/schema-compatibility-257.ts';
import {planetGeography256} from './planet-geography-256.ts';
import {worldBiomeCanSettle} from './world-biome-properties.ts';
import {draftItemStashGoods263,draftAiCoreSiteGoods298,itemStashValue263} from './world-site-goods-263.ts';
import {campaignAiCoreRewardChance559} from './ai-core-reward-559.ts';
import {QUEST_SITE_TIMEOUT_DAYS,chooseQuestSiteParts,questPartRandom,questThreatRecord,type QuestPartRandom} from './quest-site-parts.ts';
import {ITEM_STASH_THREAT_CHANCE,chooseItemStashAsker,itemStashAskerRecord621,itemStashChallengeRating,itemStashQuestPoints,type ItemStashAsker} from './item-stash-quest.ts';
import {healthRandom} from './health.ts';
import type {CampaignState} from './world-map-state.ts';
import type {ItemStash263} from './world-sites-state-263.ts';
import type {QuestGenerationRandom447} from './quest-generation-random-447.ts';

/** Use the live geographic surface and occupation. Core's successful
 * FastTileFinder query selects one tile uniformly with Rand.Range(int,int).
 * Explicit legacy callers and the scanner retain their existing selectors. */
export function siteTile263(root:CampaignState,homeTile:number,draw:(()=>number)|Pick<QuestGenerationRandom447,'integer'>,preferCloser=false):number|undefined {
 if(root.planet?.revision!==3)return;
 const surface=planetGeography256(root.planet).surface,tiles=surface.tiles,distances=new Int16Array(tiles.length).fill(-1),queue=[homeTile],candidates:number[]=[];
 const occupied=new Set([...(root.worldMaps?.sites??[]).map(s=>s.tile),...root.worldFactions!.settlements.map(s=>s.tile),...root.worldSites263!.entries.filter(s=>!('closed'in s)||!s.closed).map(s=>s.tile),...(root.worldMaps?.retired??[]).filter(s=>s.markerUntilCore!==undefined&&s.markerUntilCore>root.tick*10).map(s=>s.tile)]);
 distances[homeTile]=0;
 for(let head=0;head<queue.length;head++){const id=queue[head]!,d=distances[id]!,tile=tiles[id]!;if(d>=7&&!occupied.has(id)&&worldBiomeCanSettle(tile.biome)&&tile.hilliness!=='impassable')candidates.push(id);if(d===27)continue;
  for(const next of tile.neighbours){const t=tiles[next]!;if(distances[next]!==-1||!worldBiomeCanSettle(t.biome)||t.hilliness==='impassable')continue;distances[next]=d+1;queue.push(next);}
 }
 if(!candidates.length)return;
 if(typeof draw!=='function')return candidates[draw.integer(0,candidates.length)];
 if(!preferCloser)return candidates[Math.floor(draw()*candidates.length)];
 const weight=(tile:number)=>1-(distances[tile]!-7)/20.01;
 let roll=draw()*candidates.reduce((sum,tile)=>sum+weight(tile),0);
 for(const tile of candidates){roll-=weight(tile);if(roll<=0)return tile;}
 return candidates.at(-1);
}
/** Declared incident stimulus calls this SAME producer as the natural
 * calendar. It supplies real threat points, never a Site/pending/actor list.
 * Unsupported generated threat controllers retain their own selected ticket;
 * they are not silently converted to a peaceful Site. */
/** SitePartWorker_ItemStash: totalMarketValueRange (0.7~1.3) x PointsToRewardMarketValueCurve, no making faction. */
const itemStashAiCoreChance559=(root:CampaignState,points:number)=>campaignAiCoreRewardChance559(root,itemStashValue263(points)*1.3,false);
export function prepareItemStashBirth263(root:CampaignState,points:number,request?:AiCoreSiteRequest298,questRandom?:QuestGenerationRandom447):{ok:false;reason:string}|{ok:true;site:ItemStash263;asker:ItemStashAsker|null;questPoints:number;current():boolean;commit():void} {
 if(request!==undefined&&!validAiInformationIntent298(request,root))return {ok:false,reason:'Invalid prospective paid information intent'};
 const registry=root.worldSites263,maps=root.worldMaps,factions=root.worldFactions;
 const homeRecord=request?maps?.sites.find(s=>s.id===request.homeMapId&&s.kind==='settlement'&&s.tile!==null):maps?.sites.find(s=>s.kind==='settlement'&&s.tile!==null);
 const mono=!!request&&!maps&&request.homeMapId===0&&'tiles'in root&&Array.isArray(root.tiles)&&root.planet?.revision===3&&Number.isSafeInteger(root.planet.homeTile);
 const home=homeRecord??(mono?{id:0,tile:root.planet!.homeTile}:undefined),tick=root.tick,nextId=root.nextId,rng=root.rng,atCore=request?.atCore??root.tick*10;
 if(!isSchema263OrLater(Number(root.schemaVersion))||!registry||(!maps&&!mono)||!factions||!home||typeof home.tile!=='number'||!Number.isFinite(points)||points<0||points>10000||registry.entries.length>=4096||!Number.isSafeInteger(registry.nextId+1))return {ok:false,reason:'Actual263 home, Site registry and threat budget required'};
 const random={rng},draw=()=>questRandom?questRandom.draw():healthRandom(random);
 const parts:QuestPartRandom=questRandom?{value:()=>questRandom.draw(),range:(min,max)=>questRandom.integer(min,max),chance:c=>c<=0?false:c>=1?true:questRandom.draw()<c}:questPartRandom(draw);
 // Script_ItemStash: Util_RandomizePointsChallengeRating, then
 // Util_AdjustPointsForDistantFight. The threat and the value read them.
 const questPoints=itemStashQuestPoints(points,itemStashChallengeRating(parts).factor);
 // QuestNode_GetMap: one TryRandomElement over the home maps (one colony).
 parts.range(0,1);
 // QuestNode_IsSet asker: the paid information names its leader already.
 const asker=request?null:chooseItemStashAsker(factions,parts);
 const paidSelection=request?preparePaidAiSiteTile298(root,atCore,draw):undefined;
 if(paidSelection&&!paidSelection.ok)return paidSelection;
 const tile=paidSelection?.ok?paidSelection.tile:siteTile263(root,home.tile,questRandom??draw);if(tile===undefined)return {ok:false,reason:'No actual reachable unoccupied Site tile at distance7..27'};
 // QuestNode_GetSitePartDefsByTagsAndFaction {ItemStash, ItemStashQuestThreat
 // at ITEM_STASH_THREAT_CHANCE}, then QuestNode_GetDefaultSitePartsParams.
 const chosen=chooseQuestSiteParts(factions,questPoints,ITEM_STASH_THREAT_CHANCE,parts);
 if(!chosen)return {ok:false,reason:'No Core site part can own this stash'};
 const threat=questThreatRecord(chosen),factionId=chosen.factionId;
 // Util_GenerateSite hiddenSitePartsPossible: PossibleUnknownThreatMarker draws its randomValue.
 parts.value();
 const goods=request?draftAiCoreSiteGoods298(registry.nextId,nextId,random.rng,Number(root.schemaVersion)):draftItemStashGoods263(registry.nextId,nextId,questPoints,tick,random.rng,root.schemaVersion,questRandom,itemStashAiCoreChance559(root,questPoints));if(!goods)return {ok:false,reason:'Actual original reward producer refused'};random.rng=goods.rng;
 const {min,max}=QUEST_SITE_TIMEOUT_DAYS,durationDays=questRandom?questRandom.integerInclusive(min,max):min+Math.floor((max-min+1)*draw());
 const expiresAtCore=atCore+durationDays*60000;if(!Number.isSafeInteger(expiresAtCore))return {ok:false,reason:'Actual Site timeout exceeds the safe clock'};
 const site:ItemStash263={kind:'item-stash',id:registry.nextId,tile,factionId,createdAtCore:atCore,mapId:null,expiresAtCore,heldAtCore:atCore,items:goods.items,threat};
 // Schema 621: the leader who reports the stash stays with the quest (the paid information has none).
 if(Number(root.schemaVersion)>=621&&asker)site.asker621=itemStashAskerRecord621(asker)!;
 if(request){const receipt:AiCoreInformationReceipt298={revision:1,atCore,mapId:home.id,pawnId:request.pawnId,factionId:request.factionId,consoleId:request.consoleId,cost:1500,silver:request.silver.map(row=>({...row})),coreId:goods.items[0]!.id};site.aiCoreInformation298=receipt;}
 const requestStamp=request?JSON.stringify(request):null;
 const entries=registry.entries,refs=entries.slice(),nextSiteId=registry.nextId,sites=maps?.sites,settlements=factions.settlements,factionRows=factions.factions,relations=factions.relations,planet=root.planet;
 const sourceStamp=()=>JSON.stringify([home,sites?.map(s=>[s.id,s.tile])??[],settlements,factionRows,relations,maps?.retired??[],entries.map(s=>[s.id,s.tile,s.mapId,'closed'in s?s.closed:null])]);
 const sourceBefore=sourceStamp(),candidateBefore=JSON.stringify(site),itemRefs=site.items.slice(),items=site.items;let used=false;
 const mutable=()=>['rng','nextId'].every(k=>Object.getOwnPropertyDescriptor(root,k)?.writable===true)&&['nextId'].every(k=>Object.getOwnPropertyDescriptor(registry,k)?.writable===true)&&Object.isExtensible(entries)&&Object.getOwnPropertyDescriptor(entries,'length')?.writable===true;
 const current=()=>!used&&(!paidSelection||paidSelection.ok&&paidSelection.current())&&(request===undefined||validAiInformationIntent298(request,root)&&JSON.stringify(request)===requestStamp&&frontierCore297(root)===atCore)&&root.tick===tick&&root.nextId===nextId&&root.rng===rng&&root.planet===planet&&root.worldSites263===registry&&root.worldMaps===maps&&root.worldFactions===factions&&maps?.sites===sites&&factions.settlements===settlements&&factions.factions===factionRows&&factions.relations===relations&&(homeRecord?!!sites?.includes(homeRecord):mono&&!root.worldMaps&&root.planet?.homeTile===home.tile)&&registry.nextId===nextSiteId&&registry.entries===entries&&entries.length===refs.length&&entries.every((s,i)=>s===refs[i])&&sourceStamp()===sourceBefore&&site.items===items&&items.length===itemRefs.length&&items.every((p,i)=>p===itemRefs[i])&&JSON.stringify(site)===candidateBefore&&!settlements.some(s=>s.tile===tile)&&!(sites??[]).some(s=>s.tile===tile)&&mutable();
 if(!current())return {ok:false,reason:'Actual Site birth recipients are immutable'};
 return {ok:true,site,asker,questPoints,current,commit(){if(!current())throw Error('Actual Site producer changed before publication');used=true;entries.push(site);registry.nextId++;root.nextId=goods.nextId;root.rng=random.rng;}};
}

/** Closed internal intent. All mutable sources are still sealed by its caller. */
function validAiInformationIntent298(value:unknown,root:CampaignState):value is AiCoreSiteRequest298 {
 const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
 const own=(v:object,k:string)=>{const d=Object.getOwnPropertyDescriptor(v,k);return d?.enumerable&&Object.hasOwn(d,'value')?d.value as unknown:undefined;};
 const int=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
 if(!isSchema298OrLater(Number(root.schemaVersion))||!plain(value)||Reflect.ownKeys(value).length!==7||own(value,'kind')!=='ai-core-information'||!int(own(value,'homeMapId'))||own(value,'atCore')!==frontierCore297(root)||!int(own(value,'pawnId'),1,root.nextId-1)||!int(own(value,'factionId'),1)||!int(own(value,'consoleId'),1,root.nextId-1))return false;
 const rows=own(value,'silver');if(!Array.isArray(rows)||Object.getPrototypeOf(rows)!==Array.prototype||rows.length<1||rows.length>1500||Reflect.ownKeys(rows).length!==rows.length+1)return false;
 let sum=0;const ids=new Set<number>();for(let i=0;i<rows.length;i++){const row=own(rows,String(i));if(!plain(row)||Reflect.ownKeys(row).length!==2)return false;const id=own(row,'pileId'),quantity=own(row,'quantity');if(!int(id,1,root.nextId-1)||!int(quantity,1,1500)||ids.has(id))return false;ids.add(id);sum+=quantity;}return sum===1500;
}
