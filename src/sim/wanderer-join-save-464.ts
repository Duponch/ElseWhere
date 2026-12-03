import {registeredCampaign,registeredMapId} from './world-map-context.ts';
import {isLetter352,type Letter352} from './letters-352.ts';
import type {WorldPawnOwner256} from './world-pawn-state-256.ts';
import type {CampaignMapPresentation,CampaignSummary} from './world-map-state.ts';
import type {World} from './types.ts';
import {WANDERER_JOIN_TIMEOUT_464,type WandererWorld464,type WandererOwner464} from './wanderer-join-464.ts';

const object=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype&&Reflect.ownKeys(value).every(key=>typeof key==='string'&&Object.getOwnPropertyDescriptor(value,key)?.enumerable===true&&Object.hasOwn(Object.getOwnPropertyDescriptor(value,key)!,'value'));
const exact=(value:Record<string,unknown>,required:readonly string[],optional:readonly string[]=[])=>required.every(key=>Object.hasOwn(value,key))&&Reflect.ownKeys(value).every(key=>typeof key==='string'&&(required.includes(key)||optional.includes(key)));
const int=(value:unknown,min=0,max=Number.MAX_SAFE_INTEGER):value is number=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=min&&value<=max;

/** Additional native off-map birth witness. This does not turn an absent
 * historical origin into a known one and never masquerades as a map exit. */
export function validWandererQuestBirth464(row:WorldPawnOwner256,version:number,atCore:number):boolean {
 const field=Object.getOwnPropertyDescriptor(row,'questBirth464');
 if(!field)return !('questBirth464'in row);
 if(version<464||!field.enumerable||!Object.hasOwn(field,'value')||row.kind!=='human')return false;
 const birth:unknown=field.value;
 return object(birth)&&exact(birth,['kind','atCore','mapId'])&&birth.kind==='wanderer-join'
  &&int(birth.atCore,0,Math.min(row.clockCore,atCore))&&birth.atCore%10===0&&int(birth.mapId)
  &&row.originMapId===null&&!row.originUnrecorded391&&!row.encounterBirth261&&!row.entryKind259&&!row.entryKind261
  &&!row.startingPawnLeftBehind;
}
/** Registered source map can later retire. It remains a reference, never an
 * assertion that this unspawned person's body once occupied that map. */
export function validWandererQuestOrigin464(w:Pick<World,'worldMaps'>,row:WorldPawnOwner256,projection?:CampaignMapPresentation|CampaignSummary):boolean {
 const birth=(row as WandererOwner464).questBirth464;if(!birth)return true;
 if(w.worldMaps)return w.worldMaps.sites.some(map=>map.id===birth.mapId)||w.worldMaps.retired.some(map=>map.id===birth.mapId);
 return !!projection&&(projection.maps.some(map=>map.id===birth.mapId)||!!projection.worldPawnOrigins?.some(map=>map.mapId===birth.mapId));
}

/** Local offer refers to its sole WorldPawn owner. No second actor or item
 * copy belongs to the offer, UI or letter archive. */
export function validateWandererJoins464(w:World,version:number,projection?:CampaignMapPresentation|CampaignSummary):string[] {
 const field=Object.getOwnPropertyDescriptor(w,'wandererJoins464');
 if(!field)return 'wandererJoins464'in w?['Inherited wanderer offer refused.']:[];
 if(version<464||!field.enumerable||!Object.hasOwn(field,'value')||!object(field.value)||!exact(field.value,['serial'],['pending'])||!int(field.value.serial,1))return ['Invalid native wanderer offer calendar.'];
 const s=field.value,pending=s.pending,root=registeredCampaign(w),mapId=projection?.activeMapId??registeredMapId(w);
 if(!Object.hasOwn(s,'pending'))return [];
 if(!object(pending)||!exact(pending,['id','pawnId','openedAt','expiresAt'])||pending.id!==s.serial||!int(pending.pawnId,1,w.nextId-1)||!int(pending.openedAt,0,w.tick)||!int(pending.expiresAt,w.tick+1)||pending.expiresAt!==pending.openedAt+WANDERER_JOIN_TIMEOUT_464)return ['Invalid native wanderer decision or deadline.'];
 const row=root.worldPawns?.owners.find((row):row is WandererOwner464=>row.kind==='human'&&row.actor.id===pending.pawnId);
 const letters=root.letters352?.archive.filter((entry):entry is Letter352=>isLetter352(entry)&&entry.mapId===mapId&&entry.offer?.kind==='arrival'&&entry.offer.id===pending.id&&!entry.offer.outcome)??[];
 if(letters.length!==1||!isLetter352(letters[0]!)||letters[0]!.offer?.kind!=='arrival'||letters[0]!.offer.expiresAt!==pending.expiresAt)return ['Wanderer decision lost its real ChoiceLetter.'];
 const letter=letters[0]!,nativeBirth=!!row?.questBirth464&&row.questBirth464.mapId===mapId&&row.questBirth464.atCore===Number(pending.openedAt)*10;
 // An imported original's map/entry history stays unrecorded. The actual
 // source quest and its already imported archive prove this current choice;
 // they do not supply a fictional new birth or a former map ownership.
 const importedChoice=row?.originUnrecorded391===true&&!row.questBirth464&&letter.tick===pending.openedAt&&!!letter.source407?.quest&&/^Quest_[0-9]+$/.test(letter.source407.quest);
 if(!row||!validWandererQuestBirth464(row,version,w.tick*10)||!nativeBirth&&!importedChoice||row.keepForever!==true)return ['Wanderer decision lost its actual WorldPawn.'];
 return [];
}

/** Letter ownership read, used instead of the historical arrival calendar
 * when validating or resolving a current native ChoiceLetter. */
export function wandererDecision464(w:WandererWorld464,id:number){
 const offer=w.wandererJoins464?.pending;return offer?.id===id?offer:undefined;
}
