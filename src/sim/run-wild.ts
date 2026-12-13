import {aggressiveCrisisPopulation,freePresentColonist} from './aggressive-crisis-admission.ts';
import {notifyBillWorkerUnavailable283} from './bill-worker-owners-283.ts';
import {notifyMasterDraftChange580} from './draft-followers-580.ts';
import {groupOnMapMember} from './group-state.ts';
import {scoutOnMapId} from './caravan-trip.ts';
import {commercialOnMapId} from './commercial-trip.ts';
import {releaseForFactionChange608} from './give-up-exit.ts';
import {murderousRageWeight} from './mental-catalog.ts';
import {CATHARSIS_DURATION,mentalState} from './mental-state.ts';
import {leaveColonyFaction378} from './pawn-identity-378.ts';
import {HUMAN_COMFY_MAX,HUMAN_COMFY_MIN,RUN_WILD_COMMONALITY,RUN_WILD_TEMPERATURE_MARGIN,isRemainingBreaksSchema} from './remaining-breaks-state.ts';
import {carrierOf} from './rescue-state.ts';
import {toxicFalloutActive294} from './toxic-fallout-state-294.ts';
import {wildHumanSeasonTemperature470} from './wild-man-470.ts';
import type {WildHuman470} from './wild-man-state-470.ts';
import type {Pawn,World} from './types.ts';

/* RunWild (MentalStates_Mood.xml, extreme, commonality 0.5 × the curve
 * (2, 0.1), (7, 1)): MentalBreakWorker_RunWild has no mental state. The
 * colonist turns into a wild person (PawnKindDefOf.WildMan) without faction,
 * whom the player can tame back (wild-man-taming-470) or arrest. */

/** MentalBreakWorker_RunWild.BreakCanOccur: a spawned, player-controlled
 * colonist (no mental state) that is not downed, no toxic fallout, and a
 * season temperature within 7 °C of the human comfort range (above 9 and
 * below 33). A member of a forming caravan, scout or trade party stays with it. */
export function runWildCanOccur(w:World,p:Pawn):boolean {
  if(!isRemainingBreaksSchema(w.schemaVersion)||!freePresentColonist(w,p)||p.state==='downed'||p.state==='sleeping'||p.mental?.crisis||carrierOf(w,p.id))return false;
  if(groupOnMapMember(w,p.id)||scoutOnMapId(w)===p.id||commercialOnMapId(w)===p.id||!w.foodPolicies[0]||toxicFalloutActive294(w))return false;
  const temperature=wildHumanSeasonTemperature470(w);
  return temperature>HUMAN_COMFY_MIN-RUN_WILD_TEMPERATURE_MARGIN&&temperature<HUMAN_COMFY_MAX+RUN_WILD_TEMPERATURE_MARGIN;
}
/** CommonalityFor: base 0.5 × the murderous rage's population curve. */
export const runWildWeight=(w:World):number=>RUN_WILD_COMMONALITY*murderousRageWeight(aggressiveCrisisPopulation(w));

/** TryStart after the letter: ChangeKind(WildMan), SetFaction(null) (ClearMind,
 * BillUtility.Notify_ColonistUnavailable), the Catharsis memory and
 * jobs.StopAll (the release, done first here so that a refusal writes
 * nothing). The wild person then lives as one (wild-man-470). */
export function turnWild608(w:World,p:Pawn):void {
  if(p.draft){delete p.draft;notifyMasterDraftChange580(w,p);}
  leaveColonyFaction378(w,p);
  const wild=p as WildHuman470;
  wild.wildMan470={revision:1};p.bedId=null;p.foodPolicyId=w.foodPolicies[0]!.id;p.apparelAutomation=false;
  for(const work of Object.keys(p.priorities) as (keyof Pawn['priorities'])[])p.priorities[work]=0;
  // A wild human without faction: null authority in a registry world.
  if(w.worldFactions&&!p.worldAffiliation259)p.worldAffiliation259={revision:1,factionId:null,hostFactionId:null,guestStatus:'Guest'};
  notifyBillWorkerUnavailable283(w,p.id);
  // A person outside the colony keeps only Core's wander memory and its thoughts.
  const m=mentalState(p);m.wander??={revision:1,nextMoveOrderIsWait:true};
  m.catharsis=m.catharsis.filter(t=>t>w.tick);if(m.catharsis.length===5)m.catharsis.shift();m.catharsis.push(w.tick+CATHARSIS_DURATION);
  p.path=[];p.planCooldown=0;p.needCooldown=0;if(p.state!=='dead'&&p.state!=='downed')p.state='idle';
}
/** Release the person's work (jobs.StopAll) before anything is written. */
export const prepareRunWild608=(w:World,p:Pawn):boolean=>releaseForFactionChange608(w,p);
