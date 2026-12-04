import {isColonist} from './affiliation.ts';
import {effectiveCore297} from './core-phase-297.ts';
import type {Pawn,World} from './types.ts';

const unchanged=()=>{};

/** Core PreApplyDamage notifies DangerWatcher before armor/shields, even if
 * they absorb the hit. Capture that eligibility before the impact can kill or
 * remove its target; commit only after the producer accepts its transaction.
 * Call only for DamageDefs whose ExternalViolenceFor(human) is true, never
 * from generic health reconciliation, surgery, EMP or direct hediff changes. */
export function prepareColonistExternalHarm486(w:World,p:Pawn,core?:number):()=>void {
  if(w.schemaVersion<486)return unchanged;
  const now=effectiveCore297(w),at=core??now;
  if(!Number.isSafeInteger(at)||at!==now)throw new RangeError('Invalid colonist damage clock');
  const faction=w.worldFactions,home=p.worldAffiliation259?.factionId;
  if(p.state==='dead'||p.health?.death||(home!==undefined&&faction?home!==faction.playerFactionId:!isColonist(p)))return unchanged;
  return ()=>{w.lastColonistHarmCore486=Math.max(w.lastColonistHarmCore486??at,at);};
}

/** Map-local state: Core omits DangerWatcher from RWS, so imports start with
 * no recent-harm marker. Native saves retain it for exact continuation. */
export function recentColonistExternalHarm486(w:World):boolean {
  return w.schemaVersion>=486&&w.lastColonistHarmCore486!==undefined&&w.lastColonistHarmCore486>effectiveCore297(w)-900;
}
