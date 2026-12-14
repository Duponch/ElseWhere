import {executionThoughtKind613} from './guilt-thoughts-613.ts';
import {isColonist} from './affiliation.ts';
import {prisonBreakActive} from './prison-break-state.ts';
import {partMissing,remainingPartHealth,addResolvedInjury,createMedicalRecord} from './injury-state.ts';
import {HP_UNIT} from './injury-rules.ts';
import {healthRandom,reconcilePawnHealth,updatePawnHealth} from './health.ts';
import {medicalCivilTick271} from './suspended-human-clock-271.ts';
import {addFilth} from './filth.ts';
import {rememberDeathThought,deathThoughtObserver} from './death-thoughts.ts';
import {carrierOf} from './rescue-state.ts';
import {notifyEuthanasiaViolation458} from './visitor-hostility-384.ts';
import {SCHEMA_VERSION} from './types.ts';
import type {Pawn,World} from './types.ts';
import type {NeedContext} from './needs.ts';

/** Core Recipes_Surgery_Misc: Anesthetize work0 and Euthanize work500,
 * one ordinary allowed medicine each. Recipe_Surgery's base worker and
 * Recipe_ExecuteByCut do not call CheckSurgeryFail. */
export const COMMON_SURGERY_SCHEMA_458=458;
export const COMMON_SURGERIES_458=['anesthetize','euthanize'] as const;
export type CommonSurgery458=typeof COMMON_SURGERIES_458[number];
export const isCommonSurgery458=(value:unknown):value is CommonSurgery458=>value==='anesthetize'||value==='euthanize';
export const commonSurgeryLabel458=(kind:CommonSurgery458)=>kind==='anesthetize'?'Anesthésier':'Euthanasier par incision';
export function commonSurgeryRequestReason458(patient:Pawn,part:unknown,kind:unknown,version:number,allowAnesthetic=false):string|undefined {
 if(version<COMMON_SURGERY_SCHEMA_458||version>SCHEMA_VERSION||!isCommonSurgery458(kind)||part!=='torso')return 'Cette opération n’est pas disponible.';
 const captive=!!patient.prisoner&&!patient.prisoner.escape&&!prisonBreakActive(patient)&&patient.prisoner.releasedAt===undefined;
 if(!captive&&(!isColonist(patient)||patient.prisoner||patient.visitor||patient.raid||patient.podRescue))return 'Le patient doit être un colon ou une personne détenue.';
 if(patient.state==='dead'||patient.health?.death||patient.health?.body!==undefined)return 'Le patient doit être une personne vivante.';
 if(patient.health?.anesthetic&&!allowAnesthetic)return 'Attendre la disparition de l’anesthésie avant une nouvelle demande.';
 return;
}

/** Actual ExecutionUtility cut/death and GenericHumane memories. This does
 * not reuse the warden's GenericBrutal consequence or grant a forced order. */
export function commitEuthanasia458(w:World,doctor:Pawn,patient:Pawn,context:Pick<NeedContext,'event'>):void {
 if(!patient.health||medicalCivilTick271(patient.health)<w.tick)updatePawnHealth(w,patient);
 if(patient.state==='dead'||patient.health?.death)return;
 const record=patient.health??=createMedicalRecord(w.tick);
 if(!partMissing(record,'neck')){
  const damage=Math.min(HP_UNIT,Math.max(0,(Math.floor(remainingPartHealth(record,'neck')/HP_UNIT)-1)*HP_UNIT));
  if(damage>0)addResolvedInjury(record,'neck','execution-cut',damage,()=>healthRandom(w));
 }
 notifyEuthanasiaViolation458(w,patient);
 if(!record.death)record.death={tick:medicalCivilTick271(record),cause:'execution'};
 addFilth(w,patient,'blood',8);reconcilePawnHealth(w,patient,undefined,true);
 const colonist=isColonist(patient)&&!patient.prisoner;
 // Schema 613: a guilty patient gives the justified stage.
 const kind=executionThoughtKind613(w,patient,colonist,colonist?'colonist-euthanized458':'guest-euthanized458');
 for(const witness of w.pawns){
  if(witness===patient||witness===doctor||!deathThoughtObserver(witness)||carrierOf(w,witness.id)||witness.cryptosleepHeldAt271!==undefined||witness.shipCryptosleepHeldAt277!==undefined)continue;
  if(witness.traits?.includes('psychopath')||!colonist&&witness.traits?.some(t=>t==='bloodlust'||t==='cannibal'))continue;
  rememberDeathThought(witness,kind,patient.id,w.tick);
 }
 if(doctor.traits?.includes('bloodlust')&&doctor.state!=='dead')rememberDeathThought(doctor,'killed-humanlike-bloodlust',patient.id,w.tick);
 context.event(`${doctor.name} a euthanasié ${patient.name}.`);
}
