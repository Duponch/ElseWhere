import {isSchema284OrLater} from './schema-compatibility-257.ts';
import {healthRandom} from './health.ts';
import {registeredMap} from './world-map-context.ts';
import {worldSettlementAccess256} from './world-faction-access.ts';
import {previewTradeRequestItinerary284} from './group-travel-estimate.ts';
import {tradeRequestHomeCandidates447,tradeRequestSettlementCandidates284,tradeRequestProductCandidates284} from './trade-request-selection-284.ts';
import {tradeRequestRewardBudget284,tradeRequestRewardBudgetFromFactor284,tradeRequestDuration284,coreTradeRequestDuration447} from './trade-request-rules-284.ts';
import {draftTradeRequestRewards284} from './trade-request-rewards-284.ts';
import {rewardGiver611} from './bandit-camp-offer-611.ts';
import {campaignAiCoreRewardChance559,isTribalFactionDef559} from './ai-core-reward-559.ts';
import {roundTradeSilver} from './trade-prices.ts';
import {TRADE_REQUEST_MAX_ENTRIES_284} from './trade-request-holder-284.ts';
import {canLogTradeRequest284} from './trade-request-runtime-284.ts';
import type {CampaignState} from './world-map-state.ts';
import type {TradeRequest284} from './trade-request-state-284.ts';

const no=(reason:string)=>({ok:false as const,reason});
const writable=(v:object,key:string)=>Object.getOwnPropertyDescriptor(v,key)?.writable===true;
/** Natural calendar and declared stimuli use the same producer. No fake
 * destination, stock, people, ingredients or favorable destination retry. */
export function prepareTradeRequestBirth284(root:CampaignState,questRandom?:import('./quest-generation-random-447.ts').QuestGenerationRandom447):{ok:false;reason:string}|{ok:true;request:TradeRequest284;current():boolean;commit():void} {
 const registry=root.tradeRequests284,maps=root.worldMaps,factions=root.worldFactions,planet=root.planet,tick=root.tick,nextId=root.nextId,rng=root.rng;
 const firstHomeRow=questRandom?undefined:maps?.sites.find(s=>s.kind==='settlement'&&s.tile!==null),firstHome=firstHomeRow&&registeredMap(root,firstHomeRow.id);
 if(!isSchema284OrLater(root.schemaVersion)||!registry||!maps||!factions||planet?.revision!==3||!questRandom&&(!firstHomeRow||firstHomeRow.tile===null||!firstHome)||registry.entries.length>=TRADE_REQUEST_MAX_ENTRIES_284||!Number.isSafeInteger(registry.nextId+1))return no('La demande exige une colonie et les registres mondiaux réels.');
 // InitializeQuestGen draws expireDaysRange before running the root nodes.
 const acceptanceCore=questRandom?Math.trunc(Math.fround(questRandom.float(4,8)*60000)):undefined;
 const homes=questRandom?tradeRequestHomeCandidates447(root):undefined;
 if(homes&&!homes.length)return no('Aucune colonie réelle avec un colon libre disponible.');
 // RandomElement uses Range(0, Count), including a one-element list. The
 // read-only selector projection is replaced by its actual registered owner.
 const selectedHome=questRandom?homes![questRandom.integer(0,homes!.length)]!:undefined;
 const homeRow=selectedHome?maps.sites.find(s=>s.id===selectedHome.id):firstHomeRow,home=selectedHome?registeredMap(root,selectedHome.id):firstHome;
 if(!homeRow||homeRow.kind!=='settlement'||homeRow.tile===null||!home)return no('La colonie sélectionnée ne possède plus sa vraie carte.');
 const candidates=tradeRequestSettlementCandidates284(root,homeRow.tile);
 if(!candidates.length)return no('Aucun établissement réel disponible à proximité.');
 const random={rng},draw=()=>questRandom?questRandom.draw():healthRandom(random),settlement=candidates[questRandom?questRandom.integer(0,candidates.length):Math.floor(draw()*candidates.length)]!,leader=factions.leaders.find(l=>l.factionId===settlement.factionId)!;
 const days=questRandom?.integerInclusive(12,28);
 const route=previewTradeRequestItinerary284(home,[homeRow.tile,settlement.tile]);if(!route.ok)return no(route.reason);
 const durationCore=questRandom?coreTradeRequestDuration447(route.durationCore,days!):tradeRequestDuration284(route.durationCore,draw());
 if(!questRandom&&durationCore===undefined)return no('Le trajet impose plus de28jours pour cette demande.');
 const {wealth,eligible}=tradeRequestProductCandidates284(root,home);
 if(!eligible.length)return no('Aucun produit demandable dont le potentiel actuel suffise.');
 const chosen=eligible[questRandom?questRandom.integer(0,eligible.length):Math.floor(draw()*eligible.length)]!,access=worldSettlementAccess256(factions,settlement.id);if(!access.ok)return no(access.reason);
 const budget=questRandom?tradeRequestRewardBudgetFromFactor284(chosen.def.baseMarketValue,chosen.quantity,wealth.value,questRandom.float(1.5,2.1)):tradeRequestRewardBudget284(chosen.def.baseMarketValue,chosen.quantity,wealth.value,draw()),id=registry.nextId;
 const aiCoreChance=campaignAiCoreRewardChance559(root,budget*1.3,isTribalFactionDef559(factions.factions?.find(f=>f.id===settlement.factionId)?.def),home);
 const rewards=draftTradeRequestRewards284({requestId:id,family:chosen.def.family,budget,goodwill:access.goodwill,allowGoodwill:true,nextId,tick,rng:random.rng,schemaVersion:root.schemaVersion,aiCoreChance,giverFor621:()=>rewardGiver611(factions,settlement.factionId,root.worldSites263),...questRandom?{questRandom}:{}});if(!rewards)return no('Aucune récompense originale représentable.');
 random.rng=rewards.rng;
 // Core Run keeps timeout=-1, adds its trade part and generates rewards;
 // only Initiate.TestRun rejects that timeout. At acceptance the Core request
 // is already inactive and its delay is due. Our positive-duration registry
 // cannot retain that quest: finish the represented private reward draft,
 // then refuse explicitly without publishing a substitute or any identities.
 if(durationCore===undefined)return no('La durée négative de cette quête Core ne peut pas être conservée dans le registre des demandes.');
 const request:TradeRequest284={id,homeMapId:homeRow.id,settlementId:settlement.id,factionId:settlement.factionId,giverId:leader.pawn.id,tile:settlement.tile,settlementName:settlement.name,
  offeredAtCore:tick*10,offerExpiresAtCore:tick*10+(acceptanceCore??roundTradeSilver((4+4*draw())*60000)),durationCore,
  family:chosen.def.family,quantity:chosen.quantity,baseMarketValue:chosen.def.baseMarketValue,wealth,rewardBudget:budget,
  options:rewards.options,dismissed:false,status:'offered',cleanup:[]};
 const entries=registry.entries,entryRefs=entries.slice(),nextRequestId=registry.nextId,source=()=>JSON.stringify([home.pawns,home.piles,home.packed,home.structures,home.resources,home.tiles,home.research,factions,maps.sites.map(s=>[s.id,s.tile,s.kind,s.map]),root.worldGroups]);
 const before=source(),candidate=JSON.stringify(request);let used=false;
 const current=()=>!used&&isSchema284OrLater(root.schemaVersion)&&root.tick===tick&&root.nextId===nextId&&root.rng===rng&&root.tradeRequests284===registry&&root.worldMaps===maps&&root.worldFactions===factions&&root.planet===planet&&registry.nextId===nextRequestId&&registry.entries===entries&&entries.length===entryRefs.length&&entries.every((q,i)=>q===entryRefs[i])&&registeredMap(root,homeRow.id)===home&&source()===before&&JSON.stringify(request)===candidate
  &&canLogTradeRequest284(root)&&writable(root,'nextId')&&writable(root,'rng')&&writable(registry,'nextId')&&writable(entries,'length')&&Object.isExtensible(entries);
 if(!current())return no('Les destinataires de cette offre ne sont pas modifiables.');
 return {ok:true,request,current,commit(){if(!current())throw Error('Trade request birth changed before commit');used=true;entries.push(request);registry.nextId++;root.nextId=rewards.nextId;root.rng=random.rng;}};
}
