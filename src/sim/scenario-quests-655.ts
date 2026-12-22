import type {NaturalQuest446} from './natural-quests-446.ts';
import type {ScenarioQuest655} from './scenario-catalog-655.ts';

/** The natural quest roots and their Core QuestScriptDef (schema 655). */
export const QUEST_OF_ROOT_655:Readonly<Record<NaturalQuest446,ScenarioQuest655>>=Object.freeze({
 'pursued-joiner':'ThreatReward_Raid_Joiner','bandit-camp':'OpportunitySite_BanditCamp','downed-refugee':'OpportunitySite_DownedRefugee','item-stash':'OpportunitySite_ItemStash',
 'peace-talks':'OpportunitySite_PeaceTalks','prisoner-joiner':'OpportunitySite_PrisonerWillingToJoin','trade-request':'TradeRequest',
});
export const ROOT_OF_QUEST_655:Readonly<Record<ScenarioQuest655,NaturalQuest446>>=Object.freeze(
 Object.fromEntries(Object.entries(QUEST_OF_ROOT_655).map(([root,quest])=>[quest,root])) as Record<ScenarioQuest655,NaturalQuest446>);
