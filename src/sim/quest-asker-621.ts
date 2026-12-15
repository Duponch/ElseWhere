import type {WorldFactionRegistry256} from './world-faction-state.ts';

/* Schema 621: the person who reported a quest to the colony (Core's slate
 * variable "asker", the leader of a faction not hostile to the player) is
 * kept with the quest. Core keeps a Pawn reference; the leader may die and be
 * replaced, so the name is kept too, and the faction stays a live reference
 * (its name is read when the quest is shown, like [asker_faction_name]).
 * A closed record: the people registries never see it. */
export interface QuestAsker621 {pawnId:number;name:string;factionId:number}
export const QUEST_ASKER_SCHEMA_621=621;
export const QUEST_ASKER_NAME_LIMIT_621=80;
const CONTROL=/[\u0000-\u001f\u007f-\u009f]/;
const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
/** Strict shape of a saved asker; the faction must exist in the registry. */
export function validQuestAsker621(value:unknown,factions:Pick<WorldFactionRegistry256,'factions'>|undefined,version:number):value is QuestAsker621 {
 if(version<QUEST_ASKER_SCHEMA_621||!factions||!plain(value))return false;
 const keys=Reflect.ownKeys(value);
 if(keys.length!==3||keys.some(k=>typeof k!=='string'||!['pawnId','name','factionId'].includes(k)||!Object.hasOwn(Object.getOwnPropertyDescriptor(value,k)!,'value')))return false;
 const {pawnId,name,factionId}=value;
 return typeof pawnId==='number'&&Number.isSafeInteger(pawnId)&&pawnId>0
  &&typeof name==='string'&&!!name.trim()&&name.length<=QUEST_ASKER_NAME_LIMIT_621&&!CONTROL.test(name)
  &&typeof factionId==='number'&&Number.isSafeInteger(factionId)&&factionId>0&&factions.factions.some(f=>f.id===factionId);
}
/** [asker_faction_name]: the faction's current name. */
export const questAskerFactionName621=(asker:QuestAsker621,factions?:Pick<WorldFactionRegistry256,'factions'>):string=>
 factions?.factions.find(f=>f.id===asker.factionId)?.name??'sa faction';
