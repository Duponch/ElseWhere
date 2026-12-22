import type {World} from '../sim/types';
import {hasMessages659,MESSAGE_LIFE_SECONDS_659} from '../sim/messages-659';
import type {LetterClass352,LetterTarget352} from '../sim/letters-352';
import type {CoreMessage407} from '../sim/history-core-defs-407';
import {ConfirmedJournalCursor} from '../ui/journal-events';

/* Core's Verse.Messages on the screen: the lines of the journal that carry a
 * MessageTypeDef show in the top left corner for thirteen seconds. The notices
 * of the stage already stack twelve lines with the newest on top; this class
 * only says which confirmed lines are new. */
export const MESSAGE_LIFE_MS_659=MESSAGE_LIFE_SECONDS_659*1000;
export interface ShownMessage659 {text:string;def:CoreMessage407;target?:LetterTarget352;mapId?:number}
/** The cue of each MessageTypeDef, borrowed from the letters' ones. Nothing
 * for an answer to an order, a silent line or a death (it has its own cue). */
const CUE_OF:Readonly<Partial<Record<CoreMessage407,LetterClass352>>>={ThreatBig:'threat-big',ThreatSmall:'threat-small',NegativeHealthEvent:'negative',NegativeEvent:'negative',PositiveEvent:'positive'};
export const messageCueClasses659=(messages:readonly ShownMessage659[]):LetterClass352[]=>messages.flatMap(m=>CUE_OF[m.def]??[]);

export class NativeMessageFeed659 {
  private readonly local=new ConfirmedJournalCursor();
  private readonly caravans=new ConfirmedJournalCursor();
  private session='';
  /** The marked lines confirmed since the last reading of the same map: a
   * load, a new game or another map adopts its journal silently. */
  update(world:World|undefined,session:string,mapId:number|undefined):ShownMessage659[] {
    if(!world||!hasMessages659(world)){this.clear();return [];}
    const key=`${session}:${mapId??''}`,reset=key!==this.session;this.session=key;
    const rows=[...this.local.read(world.events,world.tick,reset).map(row=>({row,map:mapId})),
      ...this.caravans.read(world.worldGroups?.events??[],world.tick,reset).map(row=>({row,map:undefined}))];
    return rows.flatMap(({row,map})=>row.core659?[{text:row.message,def:row.core659.def,...row.core659.target?{target:row.core659.target}:{},...map!==undefined?{mapId:map}:{}}]:[]);
  }
  clear():void {this.session='';this.local.clear();this.caravans.clear();}
}
