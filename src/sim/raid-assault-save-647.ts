/** Schema 647: strict validation of a home assault Lord (raid-assault-647.ts)
 * and of a raider's steal job (raid-steal-647.ts). Both fields are refused
 * below schema 647. */
import {validKidnapLord261} from './caravan-kidnap-lord-save-261.ts';
import {raidGroup261} from './temp-map-raids-261.ts';
import {SATISFIED_FRACTION_647} from './raid-assault-647.ts';
import {STEAL_EXIT_JOB_CORE_647} from './raid-steal-647.ts';
import type {RaidGroup} from './raid-state.ts';
import type {Pawn,World} from './types.ts';

const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
const int=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
const exact=(v:Record<string,unknown>,required:string[],optional:string[]=[])=>required.every(k=>Object.hasOwn(v,k))&&Object.keys(v).every(k=>required.includes(k)||optional.includes(k));
const finite=(v:unknown,min:number,max:number):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const idList=(v:unknown,w:World,members:readonly number[]):v is number[]=>Array.isArray(v)&&v.length<=members.length&&new Set(v).size===v.length&&v.every(id=>int(id,1,w.nextId-1)&&members.includes(id));

export function validAssaultLord647(w:World,g:RaidGroup):boolean {
  const l:unknown=g.assault647,version=Number(w.schemaVersion);
  if(version<647||!plain(l)||!exact(l,['revision','factionId','lastPawnHarmCore','stealThreshold','satisfy'],['kidnapLord261','steal647'])||l.revision!==1)return false;
  const f=w.worldFactions;if(!f||!int(l.factionId,1)||l.factionId===f.playerFactionId||!f.factions.some(x=>x.id===l.factionId))return false;
  if(l.lastPawnHarmCore!==-99999&&!int(l.lastPawnHarmCore,g.startedAt*10,w.tick*10))return false;
  if(!finite(l.stealThreshold,0,1e9))return false;
  const s=l.satisfy;if(!plain(s)||!exact(s,['fraction','initialHealth','taken'])||!finite(s.fraction,SATISFIED_FRACTION_647[0],SATISFIED_FRACTION_647[1])||!int(s.initialHealth,0)||!finite(s.taken,0,1e12))return false;
  if(l.kidnapLord261!==undefined&&!validKidnapLord261(l.kidnapLord261,w,g.startedAt,g.members))return false;
  const st=l.steal647;
  if(st!==undefined){
    if(!plain(st)||!exact(st,['phase','enteredAtCore','dutyIds','exitJobs'])||st.phase!=='cover'&&st.phase!=='take'||!int(st.enteredAtCore,g.startedAt*10,w.tick*10)||!idList(st.dutyIds,w,g.members))return false;
    const jobs=st.exitJobs;if(!Array.isArray(jobs)||jobs.length>st.dutyIds.length)return false;
    const seen=new Set<number>();
    for(const j of jobs){if(!plain(j)||!exact(j,['pawnId','untilCore'])||!int(j.pawnId,1)||!st.dutyIds.includes(j.pawnId)||seen.has(j.pawnId)||!int(j.untilCore,g.startedAt*10,w.tick*10+STEAL_EXIT_JOB_CORE_647))return false;seen.add(j.pawnId);}
    // The kidnap subgraph and the steal subgraph exclude each other.
    if(plain(l.kidnapLord261)&&l.kidnapLord261.phase!=='assault')return false;
  }
  return true;
}
/** The raider's steal job: a ground item while approaching, the item in hand while carrying. */
export function validRaidSteal647(w:World,p:Pawn):boolean {
  const t:unknown=p.raid?.steal647;
  if(Number(w.schemaVersion)<647||!plain(t)||!exact(t,['pileId','count','phase'])||!int(t.pileId,1,w.nextId-1)||!int(t.count,1)||t.phase!=='approach'&&t.phase!=='carry')return false;
  const g=raidGroup261(w,p.raid?.group);if(!g?.assault647)return false;
  const pile=w.piles.find(i=>i.id===t.pileId);
  if(t.phase==='approach')return !!g.assault647.steal647&&g.phase==='assault'&&!p.raid!.exiting&&!!pile&&pile.owner.type==='ground'&&!w.pawns.some(q=>q!==p&&q.raid?.steal647?.pileId===t.pileId);
  // Carrying: the stolen pile is in the thief's inventory and the thief walks out.
  return p.raid!.exiting&&!!pile&&pile.owner.type==='inventory'&&pile.owner.pawnId===p.id;
}
/** A steal duty member on its ExitMapBest job, or a thief carrying its loot, walks out. */
export function stealExiting647(w:World,p:Pawn):boolean {
  const g=raidGroup261(w,p.raid?.group),l=g?.assault647?.steal647;
  return p.raid?.steal647?.phase==='carry'||!!l?.exitJobs.some(j=>j.pawnId===p.id);
}
