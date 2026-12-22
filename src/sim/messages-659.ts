import {isCoreMessage407,type CoreMessage407} from './history-core-defs-407.ts';
import {campaignAuthority} from './secondary-site-context.ts';
import type {LetterTarget352} from './letters-352.ts';
import type {World,WorldEvent} from './types.ts';

/* Core's transient messages (Verse.Messages, Verse.Message, MessageTypeDefs),
 * schema 659.
 *
 * A Core message is a line of text with a MessageTypeDef and look targets: it
 * shows in the top left corner for thirteen seconds, plays the sound of its
 * type, and stays in the History archive. Elsewhere already keeps the text as
 * a line of the journal; the line now also says which Core type it has and
 * what it is about. The presentation shows the marked lines only
 * (src/ui3d/native-messages-659.ts). */
export const MESSAGES_SCHEMA_659=659;
export interface MessageMark659 {def:CoreMessage407;target?:LetterTarget352}

/** Core MessageTypeDefs: the sound of each type. RejectInput and CautionInput
 * answer an order; SilentInput, PawnDeath and the others keep their own. */
export const MESSAGE_LIFE_SECONDS_659=13,MESSAGE_FADE_SECONDS_659=.6,LIVE_MESSAGES_659=12;
/** Messages.AcceptsMessage refuses a text already shown about the same thing:
 * thirteen real seconds, read here as thirteen seconds of game at speed 1. */
const REPEAT_TICKS_659=78;
const TEXT_MAX=240,JOURNAL_MAX=80;
const JOURNAL_OF:Readonly<Record<CoreMessage407,WorldEvent['type']>>={
  ThreatBig:'need',ThreatSmall:'need',PawnDeath:'need',NegativeHealthEvent:'need',NegativeEvent:'need',
  NeutralEvent:'command',TaskCompletion:'job',PositiveEvent:'command',SituationResolved:'command',
  RejectInput:'command',CautionInput:'command',SilentInput:'job',
};
const sameTarget=(a:LetterTarget352|undefined,b:LetterTarget352|undefined):boolean=>JSON.stringify(a)===JSON.stringify(b);

function push(events:WorldEvent[],tick:number,def:CoreMessage407,text:string,target:LetterTarget352|undefined):void {
  const message=text.length>TEXT_MAX?`${text.slice(0,TEXT_MAX-1)}…`:text;
  for(let i=events.length-1;i>=0;i--){
    const row=events[i]!;
    if(row.tick<tick-REPEAT_TICKS_659)break;
    if(row.message===message&&row.core659&&sameTarget(row.core659.target,target))return;
  }
  events.push({tick,type:JOURNAL_OF[def],message,core659:{def,...target?{target}:{}}});
  if(events.length>JOURNAL_MAX)events.splice(0,events.length-JOURNAL_MAX);
}
export const hasMessages659=(world:{readonly schemaVersion?:unknown}):boolean=>Number(world.schemaVersion)>=MESSAGES_SCHEMA_659;

/** Messages.Message on a map: a journal line of that map, with its type. */
export function sendMessage659(world:World,def:CoreMessage407,text:string,target?:LetterTarget352):void {
  if(hasMessages659(world)&&text)push(world.events,world.tick,def,text,target);
}
/** The same about a caravan or a place of the planet: the caravans' journal. */
export function sendWorldMessage659(world:Pick<World,'schemaVersion'>,def:CoreMessage407,text:string,target?:LetterTarget352):void {
  if(!hasMessages659(world)||!text)return;
  const root=campaignAuthority(world as World),events=root.worldGroups?.events;
  if(events)push(events,root.tick,def,text,target);
  else sendMessage659(root,def,text,target);
}
/** Gives its Core type to the line a producer has just written. */
export function markMessage659(world:World,def:CoreMessage407,target?:LetterTarget352):void {
  const last=world.events.at(-1);
  if(hasMessages659(world)&&last&&last.tick===world.tick&&!last.core659)last.core659={def,...target?{target}:{}};
}

export function validTarget659(value:unknown):value is LetterTarget352 {
  if(!value||typeof value!=='object'||Array.isArray(value))return false;
  const v=value as Record<string,unknown>,keys=Object.keys(v).sort().join(),whole=(n:unknown,min=0)=>Number.isSafeInteger(n)&&Number(n)>=min;
  return v.kind==='cell'?keys==='kind,x,z'&&whole(v.x)&&whole(v.z)
    :v.kind==='actor'||v.kind==='caravan'?keys==='id,kind'&&whole(v.id,1)
    :v.kind==='tile'&&keys==='kind,tile'&&whole(v.tile);
}
/** A line of a journal: no mark at all, or a strict one from schema 659. */
export function validMessageMark659(event:unknown,version:number):boolean {
  if(!event||typeof event!=='object'||!('core659'in event))return true;
  if(version<MESSAGES_SCHEMA_659||!Object.hasOwn(event,'core659'))return false;
  const mark=(event as {core659:unknown}).core659;
  if(!mark||typeof mark!=='object'||Array.isArray(mark))return false;
  const v=mark as Record<string,unknown>;
  return Object.keys(v).every(k=>k==='def'||k==='target')&&isCoreMessage407(v.def)&&(!Object.hasOwn(v,'target')||validTarget659(v.target));
}
