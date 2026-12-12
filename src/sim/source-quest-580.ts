/** Schema 580: the name and description that RimWorld saved for an active
 * Core quest (`Quest.name`, `Quest.description`), kept beside the imported
 * world Site or accepted trade request that this quest owns. Written once by
 * the importer, read by the quests tab instead of Elsewhere's generic titles.
 * Native Elsewhere offers never carry it.
 *
 * `hidden` records that Core lists the quest in no tab of ordinary play:
 * `MainTabWindow_Quests.ShouldListNow` skips `Quest.hidden` (except the
 * developer "Show all" box) and `Quest.hiddenInUI` in all three tabs. */
export interface SourceQuest580 {questId:number;title:string;body?:string;hidden?:true}

export const SOURCE_QUEST_SCHEMA_580=580;
export const SOURCE_QUEST_TITLE_LIMIT_580=300;
export const SOURCE_QUEST_BODY_LIMIT_580=8192;
/** C0, DEL and C1 control characters. A body keeps only its line breaks. */
const TITLE_CONTROL=/[\u0000-\u001f\u007f-\u009f]/;
const BODY_CONTROL=/[\u0000-\u0009\u000b-\u001f\u007f-\u009f]/;
const KEYS=['questId','title','body','hidden'];

export const isSourceQuestSchema580=(version:unknown):boolean=>Number(version)>=SOURCE_QUEST_SCHEMA_580;

/** Closed plain record with own data properties only. */
export function validSourceQuest580(value:unknown):value is SourceQuest580 {
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.getPrototypeOf(value)!==Object.prototype)return false;
 for(const key of Reflect.ownKeys(value)){
  if(typeof key!=='string'||!KEYS.includes(key))return false;
  const d=Object.getOwnPropertyDescriptor(value,key)!;if(!d.enumerable||!Object.hasOwn(d,'value'))return false;
 }
 const q=value as Record<string,unknown>;
 if(!Object.hasOwn(q,'questId')||!Object.hasOwn(q,'title'))return false;
 if(typeof q.questId!=='number'||!Number.isSafeInteger(q.questId)||q.questId<0)return false;
 if(typeof q.title!=='string'||!q.title.trim()||q.title.length>SOURCE_QUEST_TITLE_LIMIT_580||TITLE_CONTROL.test(q.title))return false;
 if(Object.hasOwn(q,'body')&&(typeof q.body!=='string'||!q.body.trim()||q.body.length>SOURCE_QUEST_BODY_LIMIT_580||BODY_CONTROL.test(q.body)))return false;
 return !Object.hasOwn(q,'hidden')||q.hidden===true;
}

/** Saved-field admission: absent, or a valid record from schema 580 only. */
export function sourceQuestFieldError580(owner:object,version:unknown):string|undefined {
 if(!Object.hasOwn(owner,'sourceQuest580'))return undefined;
 if(!isSourceQuestSchema580(version))return 'Future580 source quest text in an older campaign.';
 return validSourceQuest580((owner as {sourceQuest580?:unknown}).sourceQuest580)?undefined:'Invalid580 source quest text.';
}

/** Import-side shaping of text already cleaned of Core rich text: a title on
 * one line, a body with line breaks only, both trimmed and bounded. Empty
 * results are absent rather than invented. */
export function sourceQuestTitle580(text:string):string|undefined {
 const title=text.replace(/[\u0000-\u001f\u007f-\u009f]+/g,' ').trim().slice(0,SOURCE_QUEST_TITLE_LIMIT_580).trimEnd();
 return title||undefined;
}
export function sourceQuestBody580(text:string):string|undefined {
 const body=text.replace(/\t/g,' ').replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/g,'').trim().slice(0,SOURCE_QUEST_BODY_LIMIT_580).trimEnd();
 return body||undefined;
}
