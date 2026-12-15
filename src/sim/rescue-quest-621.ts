import {biologicalYears} from './human-age.ts';
import {backgroundDefinitions} from './colonist-backgrounds.ts';
import {itemStashThreatClauses} from './item-stash-quest.ts';
import {questAskerFactionName621} from './quest-asker-621.ts';
import type {WorldFactionRegistry256} from './world-faction-state.ts';
import type {ItemStash263} from './world-sites-state-263.ts';

/* Schema 621: the names, descriptions and letters of Script_DownedRefugee
 * (OpportunitySite_DownedRefugee) and Script_PrisonerWillingToJoin
 * (OpportunitySite_PrisonerWillingToJoin), adapted in French. Facts only:
 * Core's own rule strings are not copied, and the person's pronouns follow
 * the appearance's sex. */

type RescueSite=Pick<ItemStash263,'id'|'rescue447'|'asker621'|'threat'|'sourceQuest580'>;
const REFUGEE_NAMES=[(n:string)=>`Sauver ${n}`,(n:string)=>`Le sauvetage de ${n}`,(n:string)=>`Le secours de ${n}`,(n:string)=>`Le salut de ${n}`] as const;
const PRISONER_NAMES=[(n:string)=>`Le salut de ${n}`,(n:string)=>`Le secours de ${n}`,(n:string)=>`L’évasion de ${n}`,(n:string)=>`Secourir ${n}`,(n:string)=>`Sauver ${n}`,(n:string)=>`Faire évader ${n}`] as const;
/** The quest's name (questName rules), the same site always reading the same rule. */
export function rescueQuestName621(site:Pick<ItemStash263,'id'|'rescue447'|'sourceQuest580'>):string {
 if(site.sourceQuest580?.title)return site.sourceQuest580.title;
 const rescue=site.rescue447!,rules=rescue.kind==='downed-refugee'?REFUGEE_NAMES:PRISONER_NAMES;
 return rules[site.id%rules.length]!(rescue.name);
}
/** The status line of the expiry of a refugee's signal. */
export function rescueSignalLostLetter621(site:Pick<ItemStash263,'id'|'rescue447'|'sourceQuest580'>):{title:string;text:string} {
 const name=rescueQuestName621(site);
 return {title:`Quête expirée : ${name}`,text:`Le signal de ${site.rescue447!.name} est perdu et ${site.rescue447!.name} ne peut plus être secouru. La quête « ${name} » a expiré.`};
}
/** QuestNode_End (Fail) with sendStandardLetter: Quest.End's failed letter. */
export function questFailedLetter621(name:string):{title:string;text:string} {
 return {title:'Quête échouée',text:`Vous avez échoué à la quête « ${name} ».`};
}
export function questCompletedLetter621(name:string):{title:string;text:string} {
 return {title:'Quête accomplie',text:`Vous avez accompli la quête « ${name} » !`};
}
const que=(clause:string)=>/^[aeiouyàâéèêh]/i.test(clause)?`qu’${clause}`:`que ${clause}`;
const said=(clauses:readonly string[])=>clauses.map(que).join(' et ');
interface Person {name:string;years?:number;title?:string;female:boolean}
/** What the held person tells the quest text; the name alone once the person is on a map. */
export function rescuePerson621(site:RescueSite):Person {
 const rescue=site.rescue447!,pawn=rescue.held?.pawn;
 if(!pawn)return {name:rescue.name,female:false};
 const defs=backgroundDefinitions(pawn);
 return {name:rescue.name,...pawn.age?{years:biologicalYears(pawn.age)}:{},...defs.length?{title:defs.at(-1)!.label}:{},female:pawn.appearance?.sex==='female'};
}
const profile=(p:Person)=>`${p.years!==undefined?`${p.years} ans`:''}${p.title?`${p.years!==undefined?', ':''}${p.title}`:''}`;
/** The quest description, read by the letter and the Quests tab. */
export function rescueQuestDescription621(site:RescueSite,factions?:Pick<WorldFactionRegistry256,'factions'>):string {
 const rescue=site.rescue447!,person=rescuePerson621(site),he=person.female?'Elle':'Il',him=person.female?'la':'le',details=profile(person);
 const identity=details?` (${details})`:'';
 const threat=itemStashThreatClauses({threat:site.threat},factions);
 if(rescue.kind==='prisoner-joiner'){
  const threatFaction=site.threat.kind==='outpost'||site.threat.kind==='turrets'?site.threat.factionId:undefined,holder=factions?.factions.find(f=>f.id===threatFaction)?.name;
  return `Un prisonnier détenu par ${holder??'une faction hostile'} a réussi à voler une radio et vous appelle !\n\n${person.name}${identity} est retenu dans un camp à proximité de la colonie, sous bonne garde. Secourez-${person.female?'la':'le'} et ${person.female?'elle':'il'} rejoindra la colonie. ${he} précise ${said(threat)}.\n\nSi vous manquez cette occasion, vous n’entendrez peut-être plus jamais parler de ${person.name}.`;
 }
 if(!site.asker621)return `${person.name}${identity} vous contacte et demande de l’aide. ${he} est blessé${person.female?'e':''} et ne peut plus bouger.\n\n${he} promet de vous rejoindre si vous ${him} secourez. ${he} précise ${said(threat)}.`;
 const asker=site.asker621,faction=questAskerFactionName621(asker,factions);
 return `${asker.name}, à la tête de ${faction}, dit qu’un${person.female?'e amie':' ami'} a été blessé${person.female?'e':''} en voyageant : ${person.name}${identity}.\n\n${asker.name} n’a personne à envoyer secourir ${person.name}, mais si vous atteignez sa position et ${him} secourez, ${person.female?'elle':'il'} vous rejoindra. ${asker.name} précise ${said(threat)}.`;
}
/** The letter of the quest: its name and, below, what it says. */
export function rescueQuestLetter621(site:RescueSite,factions?:Pick<WorldFactionRegistry256,'factions'>):{title:string;text:string} {
 return {title:rescueQuestName621(site),text:rescueQuestDescription621(site,factions)};
}
