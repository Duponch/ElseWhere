import {isColonist} from './affiliation.ts';
import {createArtInscription408} from './art-tales-408.ts';
import {gainMoodPoolMemory350} from './mood-pool-memories-350.ts';
import type {MaterialPile,Pawn,Structure,World} from './types.ts';

/** Schema 561: what Core does when a corpse is hauled into a sarcophagus.
 * - Building_Grave.Notify_HauledTo: CompArt (mustBeFullGrave) is not active
 *   yet, so the hauler signs it (JustCreatedBy) and the plate takes a tale
 *   concerning the dead pawn (InitializeArt(Corpse.InnerPawn)); it keeps it
 *   afterwards, even once the sarcophagus is emptied.
 * - Building_Sarcophagus.Notify_HauledTo: the first body ever accepted by
 *   this sarcophagus (everNonEmpty), hauled by a colonist, a humanlike corpse
 *   never buried in a sarcophagus before (Corpse.everBuriedInSarcophagus):
 *   every free colonist of the map gains KnowBuriedInSarcophagus. */
export const SARCOPHAGUS_SCHEMA_561=561;
export const isSarcophagusSchema561=(version:unknown):boolean=>Number(version)>=SARCOPHAGUS_SCHEMA_561;
/** A signed plate (author identity) is admitted on a sarcophagus from 561. */
export const sarcophagusArt561=(version:number,kind:unknown):boolean=>isSarcophagusSchema561(version)&&kind==='sarcophagus';

export function noteSarcophagusBurial561(w:World,hauler:Pawn,body:Pawn,grave:Structure,corpse:MaterialPile):void {
  if(grave.kind!=='sarcophagus'||!grave.grave||!isSarcophagusSchema561(w.schemaVersion))return;
  if(!grave.art)grave.art={authorId:hauler.id,createdAt:w.tick,inscription391:createArtInscription408(w,hauler,grave.id,body)};
  const first=!grave.grave.everFilled561;
  grave.grave.everFilled561=true;
  const state=corpse.humanCorpse;
  if(!first||!isColonist(hauler)||hauler.prisoner||!state||state.sarcophagus561)return;
  state.sarcophagus561=true;
  for(const p of w.pawns)if(isColonist(p)&&!p.prisoner&&!p.visitor&&p.state!=='dead'&&!p.health?.death)gainMoodPoolMemory350(p,'buried-in-sarcophagus',w.tick);
}

/** 560 → 561 by number, plus the two Core flags that a 560 save already
 * implies: a sarcophagus holding a corpse has been non-empty, and that corpse
 * has been buried in a sarcophagus. Neither grants a memory or an art. */
export function markFilledSarcophagi561(input:unknown):void {
  const stack:unknown[]=[input],graves=new Set<number>(),corpses:Record<string,unknown>[]=[];
  while(stack.length){
    const node=stack.pop();
    if(node===null||typeof node!=='object')continue;
    if(Array.isArray(node)){for(const v of node)if(v!==null&&typeof v==='object')stack.push(v);continue;}
    const o=node as Record<string,unknown>;
    for(const k in o){const v=o[k];if(v!==null&&typeof v==='object')stack.push(v);}
    const grave=o.grave as Record<string,unknown>|undefined;
    if(o.kind==='sarcophagus'&&typeof o.id==='number'&&grave&&typeof grave==='object'&&typeof grave.corpseId==='number'){grave.everFilled561=true;graves.add(o.id);}
    const owner=o.owner as Record<string,unknown>|undefined;
    if(o.item==='human-corpse'&&o.humanCorpse&&typeof o.humanCorpse==='object'&&owner&&typeof owner==='object'&&owner.type==='grave')corpses.push(o);
  }
  for(const c of corpses)if(graves.has(Number((c.owner as Record<string,unknown>).graveId)))(c.humanCorpse as Record<string,unknown>).sarcophagus561=true;
}
