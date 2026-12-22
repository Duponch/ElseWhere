import type {AiCoreInformationReceipt298} from './faction-comms-state-298.ts';
import type {MaterialPile} from './types.ts';
import type {RetainedCaravan261} from './caravan-encounter-state-261.ts';
/** New actual world intents only. No load/bootstrap creates a target. */
export type WorldEntryTarget263=
 |{kind:'attack-settlement';settlementId:number;factionId:number;confirmed:true}
 |{kind:'visit-site';siteId:number};
export interface PendingWorldEntry263 {revision:1;requestedAtCore:number;target:WorldEntryTarget263;
 /** Schema 658: the travellers fall from transport pods instead of walking in (pod-drop-658.ts). */
 drop658?:import('./pod-drop-658.ts').PendingDrop658}
/** Born only after an actual first foreign-base generation; absence in an
 * older settlement never pretends that inhabitants were already generated. */
export interface ForeignSettlementAdmission263 {revision:1;mapId:number|null;generatedAtCore:number;inhabitantIds:number[];cooldownUntilCore?:number}
export type LocalWorldTarget263=
 |{revision:1;kind:'foreign-settlement';settlementId:number;factionId:number;retained:RetainedCaravan261;destroyedSiteId?:number}
 |{revision:1;kind:'quest-site';siteId:number;retained:RetainedCaravan261};
interface WorldSiteHeader263 {id:number;tile:number;factionId:number|null;createdAtCore:number;mapId:number|null;enterCooldownUntilCore?:number}
/** The closed receipt has no Thing/actor owner; unvisited expiry consumes only
 * the actual held contents, never stocks belonging to a map or a caravan. */
export interface ClosedWorldSite263 {atCore:number;reason:'expired'|'map-removed';lost:{id:number;item:MaterialPile['item'];quantity:number}[]}
export type ItemStashThreat263={kind:'none'}
 |{kind:'ambush-edge'|'ambush-hidden';points:number}
 |{kind:'outpost'|'turrets';factionId:number;points:number}
 |{kind:'manhunters'|'sleeping-mechanoids';points:number};
export interface ItemStash263 extends WorldSiteHeader263 {
 rescue447?:import('./rescue-site-447.ts').RescueSite447;
 kind:'item-stash';expiresAtCore:number|null;heldAtCore:number;items:MaterialPile[];
 /** Schema 621: the faction leader who reported this quest (Core's asker); absent when nobody did. */
 asker621?:import('./quest-asker-621.ts').QuestAsker621;
 /** Schema 637: the quest is dismissed (Core's Quest.dismissed): listed in the history, still running. */
 dismissed637?:true;
 aiCoreInformation298?:AiCoreInformationReceipt298;
 bandit411?:import('./bandit-camp-411.ts').BanditCamp411;
 mineral412?:import('./local-ore-scattering-256.ts').LocalOre256;
 escapeShip419?:import('./escape-ship-site-419.ts').EscapeShip419;
 threat:ItemStashThreat263;closed?:ClosedWorldSite263;
 /** Schema 580: the imported Core quest's own title and text. */
 sourceQuest580?:import('./source-quest-580.ts').SourceQuest580;
}
export interface DestroyedSettlement263 extends WorldSiteHeader263 {kind:'destroyed-settlement';factionId:number;sourceSettlementId:number}
export type WorldSite263=ItemStash263|DestroyedSettlement263|import('./peace-talks-state-293.ts').PeaceTalksSite293;
/** One narrow non-Royalty Cassandra quest cycle; persisted future checks only.
 * Absent families keep their own tickets and never become another ItemStash. */
export interface WorldQuestCalendar263 {
 coreCycle446?:import('./natural-quests-446.ts').CoreQuestCycle446;
 natural446?:import('./natural-quests-446.ts').NaturalQuestFrontier446;
 revision:1;adoptedAtCore:number;nextCheckCore:number;cycle:number;
 pendingCore:number|null;previousHitInterval:number;rng:number;
 opportunities:number;siteOffers:number;recent:string[];
 /** Prospective watcher: never reconstructed from a pre263 campaign history. */
 populationAdaptationDays:number;populationAtCore:number;knownColonistIds:number[];
}
export interface WorldSitesState263 {revision:1;nextId:number;entries:WorldSite263[];quest?:WorldQuestCalendar263;
 /** Schema 611: bandit camps offered and not yet accepted (Core's unspawned
  * site of a NotYetAccepted quest), and the expired offers of the history. */
 offers611?:import('./bandit-camp-offer-611.ts').BanditCampOffer611[];
 /** Schema 637: the reward preferences of the Quests tab (Faction.allowGoodwillRewards). */
 rewardPrefs637?:import('./quest-prefs-637.ts').RewardPrefs637}
