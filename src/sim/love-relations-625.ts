/** Schema 625: the love relations of a person as Core counts them, and the
 * classic ideoligion that decides whether that person is willing to take one
 * more (the infidelity of the base game).
 *
 * Every Core pawn, even without the Ideology expansion, carries the classic
 * ideoligion of its faction. Its precepts SpouseCount_Male_MaxOne and
 * SpouseCount_Female_MaxOne make the history event GotMarried_SpouseCount_Two
 * unwilling (PreceptComp_UnwillingToDo_Gendered); the Three, Four and
 * FiveOrMore events exist only with the expansion, so they stay willing.
 * Hence, with the base game alone:
 * - a person with exactly one living love relation (Lover, Fiance or Spouse)
 *   is unwilling to take a second one (GetHistoryEventForLoveRelationCountPlusOne);
 * - a person with exactly two is unwilling by GetHistoryEventLoveRelationCount,
 *   which makes the Affair situation and the Affair letter;
 * - for marriage proposals only the Fiance and Spouse relations count
 *   (GetHistoryEventForSpouseAndFianceCountPlusOne): exactly one is unwilling.
 * Nothing is stored: every answer is derived from the links at read time. */
import {captureRelationshipPeople} from './relationship-namespace.ts';
import {relationshipIndex} from './relationship-runtime.ts';
import type {RelationshipPeople} from './relationship-state.ts';
import type {World} from './types.ts';

export type LoveKind625='lover'|'fiance'|'spouse';
export interface LoveRelation625 {readonly otherId:number;readonly kind:LoveKind625}

/** DoerWillingToDo of the event for one more love relation, from the living count. */
export const willingForOneMoreLove625=(livingCount:number):boolean=>livingCount!==1;
/** DoerWillingToDo of the event of the current love relation count. */
export const willingAtLoveCount625=(livingCount:number):boolean=>livingCount!==2;
/** DoerWillingToDo of the event for one more Fiance or Spouse (Lover not counted). */
export const willingForOneMoreSpouse625=(livingNonLoverCount:number):boolean=>livingNonLoverCount!==1;

/** Pawn_RelationsTracker.GetLoveRelations(includeDead: false): lovers, fiances
 * and spouses whose person is not dead. A person who left the map is alive.
 * A partner on this map is read from its pawn; any other one from the people
 * registry, which is captured only when a partner is not on the map. */
export function livingLoveRelations625(world:World,personId:number,people?:RelationshipPeople):LoveRelation625[] {
  const index=relationshipIndex(world),partners=index.lovePartners(personId);
  if(!partners.length)return [];
  const out:LoveRelation625[]=[];
  for(const otherId of partners){
    const onMap=world.pawns.find(p=>p.id===otherId);
    let dead:boolean;
    if(onMap)dead=onMap.state==='dead';
    else{const status=(people??=captureRelationshipPeople(world)).get(otherId)?.status;if(status===undefined)continue;dead=status==='dead';}
    if(dead)continue;
    const kinds=index.kinds(personId,otherId),kind=kinds.includes('spouse')?'spouse':kinds.includes('fiance')?'fiance':kinds.includes('lover')?'lover':undefined;
    if(kind)out.push({otherId,kind});
  }
  return out;
}
/** ThoughtWorker_Affair, for `pawn` looking at its spouse `other`: -70 while
 * `other` also has a living lover or fiance and is unwilling by the count of its
 * love relations (exactly two, the spouse included). */
export function affairOpinionOffset625(world:World,other:{readonly id:number},pawn:{readonly id:number}):number {
  const index=relationshipIndex(world);
  if(!index.kinds(pawn.id,other.id).includes('spouse'))return 0;
  const living=livingLoveRelations625(world,other.id);
  return willingAtLoveCount625(living.length)||!living.some(r=>r.otherId!==pawn.id&&(r.kind==='lover'||r.kind==='fiance'))?0:-70;
}
