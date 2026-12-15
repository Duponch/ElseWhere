import {distantFightPoints,type QuestPartRandom} from './quest-site-parts.ts';
import {WORLD_FACTION_DEFINITIONS_256} from './world-faction-catalog.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import {pileMarketValue} from './trade-prices.ts';
import {QUALITY_LABELS} from './equipment-rules.ts';
import type {WorldFactionRegistry256} from './world-faction-state.ts';
import type {QuestAsker621} from './quest-asker-621.ts';
import type {ItemStash263} from './world-sites-state-263.ts';

/* Core 1.6 Script_ItemStash (OpportunitySite_ItemStash), rewritten:
 * Util_RandomizePointsChallengeRating with its own factors, then
 * Util_AdjustPointsForDistantFight, an asker that is absent or a non-hostile
 * faction leader, a threat for 85 % of the stashes, and a hidden part marker
 * so that an ambush stays unknown. */

/** Util_RandomizePointsChallengeRating: weights 0.60/0.25/0.15, factors of
 * Script_ItemStash (pointsFactorTwoStar 1.5, pointsFactorThreeStar 2). */
export const ITEM_STASH_CHALLENGE_RATINGS=Object.freeze([
 Object.freeze({rating:1,weight:.6,factor:1}),
 Object.freeze({rating:2,weight:.25,factor:1.5}),
 Object.freeze({rating:3,weight:.15,factor:2}),
] as const);
/** QuestNode_ViolentQuestsAllowed: siteThreatChance. */
export const ITEM_STASH_THREAT_CHANCE=.85;
/** QuestNode_RandomNode for the asker: askerIsNull, or a faction leader. */
export const ITEM_STASH_NO_ASKER_WEIGHT=.4;
export const ITEM_STASH_LEADER_ASKER_WEIGHT=.6;

type ChallengeRating=(typeof ITEM_STASH_CHALLENGE_RATINGS)[number];
/** One TryRandomElementByWeight over the three rating nodes (Rand.Value). */
export function itemStashChallengeRating(random:QuestPartRandom):ChallengeRating {
 const total=ITEM_STASH_CHALLENGE_RATINGS.reduce((sum,r)=>sum+r.weight,0),roll=random.value()*total;
 let sum=0;for(const rating of ITEM_STASH_CHALLENGE_RATINGS){sum+=rating.weight;if(sum>=roll)return rating;}
 return ITEM_STASH_CHALLENGE_RATINGS.at(-1)!;
}
/** The quest's points: challenge factor, then the distant fight curve. Both
 * the threat and the stash's value read them. */
export const itemStashQuestPoints=(points:number,factor:number):number=>distantFightPoints(Math.fround(points*factor));

export interface ItemStashAsker {pawnId:number;name:string;factionId:number;factionName:string}
/** QuestNode_GetPawn mustBeFactionLeader and mustBeNonHostileToPlayer: the
 * living leader of a visible, undefeated, humanlike faction at peace. */
export function itemStashAskerCandidates(registry:WorldFactionRegistry256):ItemStashAsker[] {
 const player=registry.playerFactionId,out:ItemStashAsker[]=[];
 for(const row of registry.leaders){
  const faction=registry.factions.find(f=>f.id===row.factionId&&f.leaderOwnerId===row.pawn.id);
  if(!faction||faction.id===player||faction.hidden||faction.lifecycle259?.defeated||!WORLD_FACTION_DEFINITIONS_256[faction.def].humanlike)continue;
  if(row.pawn.state==='dead'||row.pawn.health?.death||row.pawn.prisoner)continue;
  const hostile=registry.relations.some(r=>r.aId===Math.min(faction.id,player)&&r.bId===Math.max(faction.id,player)&&r.kind==='hostile');
  if(!hostile)out.push({pawnId:row.pawn.id,name:row.pawn.name,factionId:faction.id,factionName:faction.name});
 }
 return out;
}
/** The asker node, in Core's draw order: the GetPawn test run draws its
 * RandomElement inside the weight sum, then Rand.Value picks the node; the
 * chosen GetPawn is tested again, then weighs the leaders (all at 1). */
export function chooseItemStashAsker(registry:WorldFactionRegistry256,random:QuestPartRandom):ItemStashAsker|null {
 const candidates=itemStashAskerCandidates(registry);
 if(!candidates.length)return null;
 random.range(0,candidates.length);
 const roll=random.value()*(ITEM_STASH_NO_ASKER_WEIGHT+ITEM_STASH_LEADER_ASKER_WEIGHT);
 if(ITEM_STASH_NO_ASKER_WEIGHT>=roll)return null;
 random.range(0,candidates.length);
 if(candidates.length===1)return candidates[0]!;
 const pick=random.value()*candidates.length;
 for(let i=0;i<candidates.length;i++)if(i+1>=pick)return candidates[i]!;
 return candidates.at(-1)!;
}

const STASH_WORDS=['Planque','Cache','Collection','Cabane'] as const;
const TREASURE_WORDS=['trésors','valeurs','richesses','merveilles','provisions'] as const;
/** Core's questName "[stash] of [treasure]", adapted; the imported quest
 * keeps its own title. The same site always gets the same name. */
export function itemStashQuestName(site:Pick<ItemStash263,'id'|'sourceQuest580'>&{asker621?:ItemStash263['asker621']}):string {
 if(site.sourceQuest580?.title)return site.sourceQuest580.title;
 const base=`${STASH_WORDS[site.id%STASH_WORDS.length]} de ${TREASURE_WORDS[Math.floor(site.id/STASH_WORDS.length)%TREASURE_WORDS.length]}`;
 // Schema 621: the rule with the asker has priority 1 ("[asker_nameDef]'s [stash] of [treasure]").
 return site.asker621?`${base} de ${site.asker621.name}`:base;
}
/** The asker kept with the quest: the leader's id, name and faction. */
export const itemStashAskerRecord621=(asker:ItemStashAsker|null):QuestAsker621|undefined=>asker?{pawnId:asker.pawnId,name:asker.name,factionId:asker.factionId}:undefined;
const que=(clause:string)=>/^[aeiouyàâéèêh]/i.test(clause)?`qu’${clause}`:`que ${clause}`;
/** allSitePartsDescriptionsExceptFirst: the visible threat parts, then the
 * PossibleUnknownThreatMarker that hiddenSitePartsPossible always adds. Both
 * ambushes are defaultHidden, so they are never named. */
export function itemStashThreatClauses(site:Pick<ItemStash263,'threat'>,registry?:Pick<WorldFactionRegistry256,'factions'>):string[] {
 const threat=site.threat,clauses:string[]=[];
 if(threat.kind==='outpost'){const name=registry?.factions.find(f=>f.id===threat.factionId)?.name;clauses.push(name?`un avant-poste ennemi de ${name} garde le site`:'un avant-poste ennemi garde le site');}
 else if(threat.kind==='turrets')clauses.push('des tourelles défendent le site');
 else if(threat.kind==='manhunters')clauses.push('des animaux enragés rôdent dans les environs');
 else if(threat.kind==='sleeping-mechanoids')clauses.push('des mécanoïdes dorment à proximité');
 clauses.push('une menace inconnue pourrait s’y cacher');
 return clauses;
}
const threatSentence=(lead:string,clauses:readonly string[])=>`${lead} ${clauses.map(que).join(' et ')}.`;
/** Market value of the generated things (GenThing.GetMarketValue). */
export function itemStashContentsValue(site:Pick<ItemStash263,'items'>,version:number):number {
 return Math.round(site.items.reduce((sum,p)=>sum+(pileMarketValue(p,version)??0)*p.quantity,0));
}
function contentsLines(site:Pick<ItemStash263,'items'>):string {
 return site.items.map(p=>{const quality=p.apparel?.quality??p.weapon?.quality;return `- ${ITEM_DEFINITIONS[p.item].label}${quality?` (${QUALITY_LABELS[quality]})`:''}${p.quantity>1?` × ${p.quantity}`:''}`;}).join('\n');
}
/** The quest's description, sent as its letter: no asker, or the leader. */
export function itemStashLetterText(site:Pick<ItemStash263,'items'|'threat'>,asker:ItemStashAsker|null,version:number,registry?:Pick<WorldFactionRegistry256,'factions'>):string {
 const value=itemStashContentsValue(site,version),clauses=itemStashThreatClauses(site,registry);
 if(!asker)return `Nous avons intercepté des messages au sujet d’une collection d’objets de valeur, estimée à ${value} pièces d’argent, non loin de la colonie. Elle contient :\n\n${contentsLines(site)}\n\n${threatSentence('Il semble',clauses)}`;
 return `${asker.name}, à la tête de ${asker.factionName}, nous a signalé une collection d’objets de valeur, estimée à ${value} pièces d’argent, non loin de nous. Elle contient :\n\n${contentsLines(site)}\n\n${threatSentence(`${asker.name} affirme`,clauses)}`;
}
/** The quest tab's summary of what the site is known to hold. */
export function itemStashThreatSummary(site:Pick<ItemStash263,'threat'>,registry?:Pick<WorldFactionRegistry256,'factions'>):string {
 return threatSentence('Il semble',itemStashThreatClauses(site,registry));
}
/** QuestNode_WorldObjectTimeout: the expiry letter, before End(Fail). */
export function itemStashExpiredLetter(site:Pick<ItemStash263,'id'|'sourceQuest580'>):{title:string;text:string} {
 const name=itemStashQuestName(site);
 return {title:`Quête expirée : ${name}`,text:`Des communications interceptées indiquent que d’autres se sont emparés de la cache. La quête « ${name} » a expiré.`};
}
