import type {BodyPartId} from './body-definition.ts';
import {medicalModel} from './body-model.ts';
import {isWithinPart} from './injury-rules.ts';
import type {MedicalRecord} from './injury-types.ts';
import {immuneDiseaseEpisodes425,type ImmuneDiseaseState} from './immune-diseases-types.ts';

/** One Hediff per part, one ImmunityRecord per def, as HediffComp_Infecter. */
export function addScariaInfection425(record:MedicalRecord,episode:ImmuneDiseaseState,part:BodyPartId|null,merge=false):boolean {
 const first=record.immuneDiseases?.['scaria-infection'];
 const existing=first&&immuneDiseaseEpisodes425(first).find(s=>s.severity>0&&(s.part425??null)===part);
 if(existing){if(!merge)return false;existing.severity=Math.min(1_000_000_000,existing.severity+episode.severity);return true;}
 const next={...episode,part425:part};
 if(!first){(record.immuneDiseases??={})['scaria-infection']=next;return true;}
 next.immunity=first.immunity;(first.additional425??=[]).push(next);return true;
}
/** Amputation removes local cases without discarding residual shared immunity. */
export function removeScariaInfectionsWithin425(record:MedicalRecord,part:BodyPartId):void {
 const state=record.immuneDiseases?.['scaria-infection'];if(!state)return;
 const removed=(s:ImmuneDiseaseState)=>s.part425!==undefined&&s.part425!==null&&isWithinPart(s.part425,part,medicalModel(record));
 if(removed(state)){state.severity=0;delete state.tend;delete state.part425;}
 if(state.additional425){state.additional425=state.additional425.filter(s=>!removed(s));if(!state.additional425.length)delete state.additional425;}
}
