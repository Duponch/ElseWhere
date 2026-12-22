import type {PawnLogLine653} from '../sim/pawn-log-653';

/** Answer to a Log or Social tab (schema 653). `mark` alone when nothing was
 * added since the mark the tab already holds. */
export interface PawnLogReply653 {mark:string;lines?:PawnLogLine653[]}
export const validPawnLogReply653=(value:unknown):value is PawnLogReply653=>{
  if(!value||typeof value!=='object'||typeof (value as PawnLogReply653).mark!=='string')return false;
  const lines=(value as PawnLogReply653).lines;
  return lines===undefined||Array.isArray(lines)&&lines.every(l=>!!l&&(l.k==='gap'?Number.isFinite(l.height):l.k==='battle'?typeof l.text==='string':l.k==='entry'&&typeof l.id==='string'&&typeof l.text==='string'&&Number.isFinite(l.at)));
};
