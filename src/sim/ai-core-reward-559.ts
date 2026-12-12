import {registeredCampaign,registeredMap} from './world-map-context.ts';
import type {CampaignState} from './world-map-state.ts';
import type {WorldFactionDef256} from './world-faction-catalog.ts';
import type {MaterialPile,World} from './types.ts';
import {multiAnalyzerUnlocked} from './research.ts';

/** Schema 559: the persona core option of Core's Reward_ItemsStandard
 * (ThingSetMakers_Reward.xml), used by the trade request rewards
 * and bandit camp rewards (Reward_Items.InitFromValue) and by the item stash contents
 * (SitePartWorker_ItemStash). The option draws one AIPersonaCore when the
 * reward's maximum market value reaches 2500 and Multi-analyzer is researched;
 * its weight is 1 while the player holds none (weightIfPlayerHasNoItem), else
 * 0.2. Elsewhere does not model Core's other reward categories one by one, so
 * the option is drawn with its Core share of the weights that can generate
 * without DLC: 3 + 5 + 2.5 + 1 + 1.5 (books) + 1.5 (quality) + 0.5 (raw), and
 * 10 more when a tribal faction makes the reward (techprints and the Empire
 * option need Royalty). */
export const AI_CORE_REWARD_SCHEMA_559=559;
export const AI_CORE_REWARD_MIN_MAX_VALUE_559=2500;
export const AI_CORE_MARKET_VALUE_559=4000;
const OTHER_CORE_WEIGHTS_559=15,TRIBAL_WEIGHT_559=10;
export const isTribalFactionDef559=(def:WorldFactionDef256|undefined):boolean=>def==='TribeCivil'||def==='TribeRough'||def==='TribeSavage';

const holdsCore=(piles:readonly MaterialPile[]|undefined,spawnedOnly:boolean)=>!!piles?.some(p=>p.item==='ai-core'&&(!spawnedOnly||p.owner.type==='ground'));
/** PlayerItemAccessibilityUtility.PlayerOrQuestRewardHas(def, 1): spawned
 * things on any map (ListerThings: not carried inventories), player caravans'
 * inventories and the things held by world sites. Read once per reward draft. */
export function playerHoldsAiCore559(input:CampaignState):boolean {
 const root=registeredCampaign(input as World) as CampaignState,maps=root.worldMaps;
 if(maps){for(const site of maps.sites){const map=registeredMap(root,site.id);if(map&&holdsCore(map.piles,true))return true;}}
 else if('piles'in root&&holdsCore(root.piles,true))return true;
 for(const g of root.worldGroups?.groups??[])if('items'in g.state&&holdsCore(g.state.items,false))return true;
 return !!root.worldSites263?.entries.some(s=>s.kind==='item-stash'&&!s.closed&&holdsCore(s.items,false));
}
/** Chance that Reward_ItemsStandard's random option is the persona core. */
export function aiCoreRewardChance559(input:{version:number;maxMarketValue:number;multiAnalyzer:boolean;playerHolds:boolean;tribalMaker:boolean}):number {
 if(input.version<AI_CORE_REWARD_SCHEMA_559||!input.multiAnalyzer||!(input.maxMarketValue>=AI_CORE_REWARD_MIN_MAX_VALUE_559))return 0;
 const weight=input.playerHolds?.2:1;
 return weight/(weight+OTHER_CORE_WEIGHTS_559+(input.tribalMaker?TRIBAL_WEIGHT_559:0));
}
/** Campaign reading for the quest producers: research and holdings of the
 * player, read once when the reward is drafted. */
export function campaignAiCoreRewardChance559(root:CampaignState,maxMarketValue:number,tribalMaker:boolean,research:Pick<World,'schemaVersion'|'research'>|undefined=('research' in root?root as World:undefined)):number {
 const version=Number(root.schemaVersion);if(version<AI_CORE_REWARD_SCHEMA_559)return 0;
 // The holdings are only read once the option can generate at all.
 const multiAnalyzer=!!research&&multiAnalyzerUnlocked(research);
 if(!multiAnalyzer||!(maxMarketValue>=AI_CORE_REWARD_MIN_MAX_VALUE_559))return 0;
 return aiCoreRewardChance559({version,maxMarketValue,multiAnalyzer,playerHolds:playerHoldsAiCore559(root),tribalMaker});
}
