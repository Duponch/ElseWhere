import {tradeRequestHomeCandidates447,tradeRequestSettlementCandidates284,tradeRequestProductCandidates284} from './trade-request-selection-284.ts';
import {previewTradeRequestItinerary284} from './group-travel-estimate.ts';
import {coreTradeRequestDuration447,tradeRequestRewardBudgetFromFactor284} from './trade-request-rules-284.ts';
import type {CampaignState} from './world-map-state.ts';
import type {VerseRand} from './verse-rand.ts';

/** The actual root TestRun consumes the caller's shared stream. Only the
 * slate is discarded: no acceptance deadline, rewards, Thing/quest IDs,
 * letter, held contents or prepared birth are created here. */
export function testTradeRequest447(root:CampaignState,random:VerseRand):boolean {
 const homes=tradeRequestHomeCandidates447(root);if(!homes.length)return false;
 const chosenHome=homes[random.range(0,homes.length)]!;
 const settlements=tradeRequestSettlementCandidates284(root,chosenHome.tile);if(!settlements.length)return false;
 const settlement=settlements[random.range(0,settlements.length)]!;
 /* Core draws the duration before asking the route estimator. This remains
  * consumed when the local estimator cannot represent the chosen itinerary. */
 const days=random.rangeInclusive(12,28);
 const route=previewTradeRequestItinerary284(chosenHome.home,[chosenHome.tile,settlement.tile]);if(!route.ok)return false;
 const duration=coreTradeRequestDuration447(route.durationCore,days);
 const {wealth,eligible}=tradeRequestProductCandidates284(root,chosenHome.home);if(!eligible.length)return false;
 const product=eligible[random.range(0,eligible.length)]!;
 /* TradeRequest_Initiate is AFTER GetRequestedThing in the XML. A duration
  * exceeding 28 days must not skip the preceding product-selection draw. */
 if(duration===undefined||duration<=0||product.quantity<=0)return false;
 /* QuestNode_Set evaluates rewardValue during TestRun too. GiveRewards and
  * Delay do not generate rewards or evaluate their delay fields in this pass. */
 tradeRequestRewardBudgetFromFactor284(product.def.baseMarketValue,product.quantity,wealth.value,random.rangeFloat(1.5,2.1));
 return true;
}
