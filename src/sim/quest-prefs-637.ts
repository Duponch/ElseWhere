/** Schema 637: the player's choices of the Quests tab, as Core 1.6.
 *
 * - MainTabWindow_Quests.DoDismissButton: any quest that is not historical can
 *   be dismissed (Quest.dismissed) and restored. A dismissed quest leaves the
 *   Available or Active tab for the Historical one and keeps running: its
 *   deadline, its site and its rewards are unchanged. Elsewhere already had
 *   the toggle for the offers (trade requests, bandit camps); this lot adds
 *   it to the accepted quests held by a world Site (stash, downed refugee,
 *   prisoner, bandit camp, mineral scan, escape ship) and to an accepted
 *   trade request.
 * - Dialog_RewardPrefsConfig ("Choose rewards", button of the Quests tab):
 *   for every visible faction that CanEverGiveGoodwillRewards (not a
 *   permanent enemy, has goodwill), the checkbox Faction.allowGoodwillRewards
 *   (true by default). RewardsGenerator offers no goodwill reward from a
 *   faction whose box is unchecked. Royal favor needs an extension.
 * Facts only, no code copied. */
import {WORLD_FACTION_DEFINITIONS_256} from './world-faction-catalog.ts';
import {registeredCampaign} from './world-map-context.ts';
import type {CommandResult,World} from './types.ts';
import type {ItemStash263,WorldSitesState263} from './world-sites-state-263.ts';
import type {WorldFactionRegistry256} from './world-faction-state.ts';

export const QUEST_PREFS_SCHEMA_637=637;
export const isQuestPrefs637=(version:unknown):boolean=>Number(version)>=QUEST_PREFS_SCHEMA_637;
/** Saved in the quest registry: the factions whose goodwill rewards are refused. */
export interface RewardPrefs637 {noGoodwill:number[]}
export type QuestPrefsCommand637=
 |{type:'quest-dismiss';siteId:number;dismissed:boolean}
 |{type:'quest-reward-prefs';factionId:number;allowGoodwill:boolean};

const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
const ownData=(v:Record<string,unknown>)=>Reflect.ownKeys(v).every(k=>typeof k==='string'&&Object.hasOwn(Object.getOwnPropertyDescriptor(v,k)!,'value'));
const id=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=1;
const refuse=(reason:string,code:'invalid-command'|'missing-target'='invalid-command'):CommandResult=>({ok:false,code,reason});

/** Faction.CanEverGiveGoodwillRewards, read on a world faction. */
export function canEverGiveGoodwillRewards637(registry:WorldFactionRegistry256,factionId:number):boolean {
 const faction=registry.factions.find(f=>f.id===factionId);
 if(!faction||faction.id===registry.playerFactionId)return false;
 const def=WORLD_FACTION_DEFINITIONS_256[faction.def];
 return !!def&&!def.permanentEnemy&&!faction.hidden&&!faction.lifecycle259?.temporary;
}
/** Faction.allowGoodwillRewards: true unless the player unchecked it. */
export function allowsGoodwillRewards637(sites:Pick<WorldSitesState263,'rewardPrefs637'>|undefined,factionId:number):boolean {
 return !sites?.rewardPrefs637?.noGoodwill.includes(factionId);
}
/** Save shape of the preferences: sorted, distinct, known factions. */
export function validRewardPrefs637(value:unknown,version:number,registry:WorldFactionRegistry256|undefined):boolean {
 if(!isQuestPrefs637(version)||!plain(value)||!ownData(value)||Reflect.ownKeys(value).length!==1||!Array.isArray(value.noGoodwill))return false;
 const list=value.noGoodwill as unknown[];
 return list.length>=1&&list.length<=256&&list.every((v,i)=>id(v)&&(i===0||(list[i-1] as number)<v)&&!!registry?.factions.some(f=>f.id===v));
}
/** Save shape of the dismissal of a site's quest. */
export const validSiteDismissed637=(value:unknown,version:number):boolean=>isQuestPrefs637(version)&&value===true;

export function validQuestPrefsCommand637(value:unknown):value is QuestPrefsCommand637 {
 if(!plain(value)||!ownData(value))return false;
 const keys=Reflect.ownKeys(value);
 if(value.type==='quest-dismiss')return keys.length===3&&id(value.siteId)&&typeof value.dismissed==='boolean';
 if(value.type==='quest-reward-prefs')return keys.length===3&&id(value.factionId)&&typeof value.allowGoodwill==='boolean';
 return false;
}
const assignable=(v:object,key:string)=>Object.hasOwn(v,key)?Object.getOwnPropertyDescriptor(v,key)?.writable===true&&Object.getOwnPropertyDescriptor(v,key)?.configurable===true:Object.isExtensible(v);

/** A site's quest that the Quests tab lists as active (not historical). */
export function activeSiteQuest637(site:ItemStash263):boolean {
 if(site.closed)return false;
 if(site.rescue447)return site.rescue447.helpedAtCore===undefined&&site.rescue447.passedAtCore===undefined;
 return true;
}

/** The commands of the Quests tab, from any map of the campaign. */
export function applyQuestPrefsCommand637(world:World,command:unknown):CommandResult {
 if(!validQuestPrefsCommand637(command))return refuse('Commande de quête invalide.');
 const root=registeredCampaign(world);
 if(!isQuestPrefs637(root.schemaVersion))return refuse('Cette partie ne connaît pas encore ce choix.');
 if(command.type==='quest-dismiss'){
  const site=root.worldSites263?.entries.find((s):s is ItemStash263=>s.id===command.siteId&&s.kind==='item-stash');
  if(!site||!activeSiteQuest637(site))return refuse('Cette quête n’est plus en cours.','missing-target');
  if(!assignable(site,'dismissed637'))return refuse('Cette quête n’est pas modifiable.');
  if(command.dismissed)site.dismissed637=true;else delete site.dismissed637;
  return {ok:true};
 }
 const registry=root.worldFactions;
 if(!registry||!canEverGiveGoodwillRewards637(registry,command.factionId))return refuse('Cette faction ne donne jamais de bonne volonté en récompense.','missing-target');
 const sites=root.worldSites263??={revision:1,nextId:1,entries:[]};
 if(!assignable(sites,'rewardPrefs637'))return refuse('Les préférences ne sont pas modifiables.');
 const refused=new Set(sites.rewardPrefs637?.noGoodwill??[]);
 if(command.allowGoodwill)refused.delete(command.factionId);else refused.add(command.factionId);
 if(refused.size>256)return refuse('Trop de factions refusées.');
 if(refused.size)sites.rewardPrefs637={noGoodwill:[...refused].sort((a,b)=>a-b)};else delete sites.rewardPrefs637;
 return {ok:true};
}
