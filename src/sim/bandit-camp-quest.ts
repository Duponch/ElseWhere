import {simpleCurveEvaluate,type CurvePoints} from './verse-rand.ts';
import {WORLD_FACTION_DEFINITIONS_256} from './world-faction-catalog.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import {QUALITY_LABELS} from './equipment-rules.ts';
import type {QuestPartRandom} from './quest-site-parts.ts';
import type {WorldFactionRegistry256} from './world-faction-state.ts';
import type {ItemStash263} from './world-sites-state-263.ts';

/* Core 1.6 Script_BanditCamp (OpportunitySite_BanditCamp), rewritten: the
 * same challenge rating and distant fight as the item stash, a faction leader
 * as asker (hostile ones weigh 0.15), a camp owned by a faction hostile to
 * both the player and the asker, and a reward valued on the camp's actual
 * threat points, inflated by 1.75. */

/** QuestScriptDef.rootMinPoints. */
export const BANDIT_CAMP_ROOT_MIN_POINTS=350;
/** QuestNode_GetPawn hostileWeight; the other leaders weigh 1. */
export const BANDIT_CAMP_HOSTILE_ASKER_WEIGHT=.15;
/** QuestNode_Multiply on rewardValue. */
export const BANDIT_CAMP_REWARD_FACTOR=1.75;
/** Util_GetDefaultRewardValueFromPoints. */
export const DEFAULT_REWARD_VALUE_CURVE:CurvePoints=[[200,550],[400,1100],[800,1600],[1600,2600],[3200,3600],[20000,20000]];
export const defaultRewardValue=(points:number):number=>simpleCurveEvaluate(DEFAULT_REWARD_VALUE_CURVE,points);
/** The camp reward: the default value at the site's threat points, x1.75. */
export const banditCampRewardValue=(sitePoints:number):number=>Math.fround(defaultRewardValue(sitePoints)*BANDIT_CAMP_REWARD_FACTOR);

type Faction=WorldFactionRegistry256['factions'][number];
const relationKind=(registry:WorldFactionRegistry256,a:number,b:number)=>registry.relations.find(r=>r.aId===Math.min(a,b)&&r.bId===Math.max(a,b))?.kind;
export interface BanditCampAsker {pawnId:number;name:string;factionId:number;factionName:string;hostile:boolean}
/** QuestNode_GetPawn mustBeFactionLeader, allowPermanentEnemyFaction false:
 * the living leader of a visible, undefeated, humanlike faction. */
export function banditCampAskerCandidates(registry:WorldFactionRegistry256):BanditCampAsker[] {
 const player=registry.playerFactionId,out:BanditCampAsker[]=[];
 for(const row of registry.leaders){
  const faction=registry.factions.find(f=>f.id===row.factionId&&f.leaderOwnerId===row.pawn.id),def=faction&&WORLD_FACTION_DEFINITIONS_256[faction.def];
  if(!faction||!def||faction.id===player||faction.hidden||faction.lifecycle259?.defeated||!def.humanlike||def.permanentEnemy)continue;
  if(row.pawn.state==='dead'||row.pawn.health?.death||row.pawn.prisoner)continue;
  out.push({pawnId:row.pawn.id,name:row.pawn.name,factionId:faction.id,factionName:faction.name,hostile:relationKind(registry,faction.id,player)==='hostile'});
 }
 return out;
}
/** RandomElementByWeight over the leaders: one leader draws nothing. */
export function chooseBanditCampAsker(registry:WorldFactionRegistry256,random:QuestPartRandom):BanditCampAsker|null {
 const candidates=banditCampAskerCandidates(registry);
 if(!candidates.length)return null;
 if(candidates.length===1)return candidates[0]!;
 const weight=(c:BanditCampAsker)=>c.hostile?BANDIT_CAMP_HOSTILE_ASKER_WEIGHT:1;
 const roll=random.value()*candidates.reduce((sum,c)=>sum+weight(c),0);
 let sum=0;for(const c of candidates){sum+=weight(c);if(sum>=roll)return c;}
 return candidates.at(-1)!;
}
/** SiteMakerHelper.FactionCanOwn(BanditCamp, faction, true, validator) with
 * mustBeHostileToFactionOf the asker, who never owns the camp. */
export function banditCampOwners(registry:WorldFactionRegistry256,askerFactionId:number):Faction[] {
 const player=registry.playerFactionId;
 return registry.factions.filter(f=>!f.lifecycle259?.temporary&&f.id!==player&&!f.lifecycle259?.defeated&&!f.hidden
  &&relationKind(registry,f.id,player)==='hostile'&&f.id!==askerFactionId&&relationKind(registry,f.id,askerFactionId)==='hostile');
}

const CAMP_WORDS=[['le','camp'],['l’','avant-poste'],['le','repaire'],['le','campement']] as const;
const BANDIT_WORDS=['bandits','pillards','hors-la-loi','desperados','fugitifs','maraudeurs','voleurs','brigands'] as const;
/** Core's questName "The [bandit] [camp]" or "[bandit] [camp]", adapted;
 * the imported quest keeps its own title. Fixed by the site's id. */
export function banditCampQuestName(site:Pick<ItemStash263,'id'|'sourceQuest580'>):string {
 if(site.sourceQuest580?.title)return site.sourceQuest580.title;
 const [article,camp]=CAMP_WORDS[site.id%CAMP_WORDS.length]!,bandits=BANDIT_WORDS[Math.floor(site.id/CAMP_WORDS.length)%BANDIT_WORDS.length]!;
 if(Math.floor(site.id/(CAMP_WORDS.length*BANDIT_WORDS.length))%2===0){const lead=article==='le'?'Le ':'L’';return `${lead}${camp} des ${bandits}`;}
 return `${camp[0]!.toUpperCase()}${camp.slice(1)} de ${bandits}`;
}
function rewardLines(site:Pick<ItemStash263,'items'>):string {
 return site.items.map(p=>{const quality=p.apparel?.quality??p.weapon?.quality;return `- ${ITEM_DEFINITIONS[p.item].label}${quality?` (${QUALITY_LABELS[quality]})`:''}${p.quantity>1?` × ${p.quantity}`:''}`;}).join('\n');
}
/** The quest's description, sent as its letter. */
export function banditCampLetterText(site:Pick<ItemStash263,'items'|'factionId'>,asker:Pick<BanditCampAsker,'name'|'factionName'>,registry:Pick<WorldFactionRegistry256,'factions'>):string {
 const owner=registry.factions.find(f=>f.id===site.factionId)?.name??'une faction hostile';
 return `${asker.name}, à la tête de ${asker.factionName}, nous a envoyé un message : des combattants installés dans un camp non loin attaquent leurs caravanes. Le camp est tenu par ${owner}.\n\n${asker.name} nous demande de détruire le camp, c’est-à-dire d’éliminer tous les ennemis et toutes les tourelles. Le camp est gardé.\n\nRécompense, livrée à la colonie après la victoire :\n\n${rewardLines(site)}`;
}
/** QuestNode_WorldObjectTimeout: the expiry letter. */
export function banditCampExpiredLetter(site:Pick<ItemStash263,'id'|'sourceQuest580'>):{title:string;text:string} {
 const name=banditCampQuestName(site);
 return {title:`Quête expirée : ${name}`,text:`Le camp de bandits a plié bagage et s’est déplacé. La quête « ${name} » a expiré.`};
}
/** site.Destroyed: the camp's map was left before its defeat. */
export function banditCampFailedLetter(site:Pick<ItemStash263,'id'|'sourceQuest580'>):{title:string;text:string} {
 const name=banditCampQuestName(site);
 return {title:`Quête échouée : ${name}`,text:`Une fois découvert, le camp de bandits s’est dispersé. La quête « ${name} » a pris fin.`};
}
/** QuestNode_GiveRewards customLetterLabel and customLetterText. */
export function banditCampPaymentLetter(askerFactionName:string|undefined):{title:string;text:string} {
 return {title:'Paiement reçu',text:`Vous avez vaincu le camp de bandits !\n\nLe paiement de ${askerFactionName??'la faction qui le demandait'} est arrivé.`};
}
