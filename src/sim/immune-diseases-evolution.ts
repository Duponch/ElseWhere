import { assessMedical,reconcileMedicalDeath } from './injury-state.ts';
import { IMMUNE_DISEASE_INTERVAL,IMMUNE_DISEASE_UNIT,immuneDiseaseImmunityPerDay,immuneDiseaseSeverityPerDay } from './immune-diseases-rules.ts';
import { IMMUNE_DISEASE_KINDS,immuneDiseaseEpisodes425 } from './immune-diseases-types.ts';
import type { MedicalContext,MedicalRecord } from './injury-types.ts';

/** All severity changes and lethal thresholds precede immunity gains. */
export function advanceImmuneDiseases(record:MedicalRecord,context:MedicalContext):void {
  const states=record.immuneDiseases;if(!states||record.death)return;
  for(const kind of IMMUNE_DISEASE_KINDS){
    const shared=states[kind];if(!shared)continue;
    for(const state of immuneDiseaseEpisodes425(shared)){
    if(state.severity&&record.tick>state.bornAt&&record.tick%IMMUNE_DISEASE_INTERVAL===context.phase%IMMUNE_DISEASE_INTERVAL){
      state.severity=Math.max(0,Math.min(IMMUNE_DISEASE_UNIT,state.severity+Math.round(immuneDiseaseSeverityPerDay(kind,state,record.tick)*IMMUNE_DISEASE_UNIT/300)));
      if(kind==='scaria-infection'&&state.severity===IMMUNE_DISEASE_UNIT){
        record.scaria261??={manhunterCore:-999999};
        state.severity=0;
      }
      if(!state.severity)delete state.tend;
      reconcileMedicalDeath(record);if(record.death)return;
    }
    }
    if(shared.additional425){shared.additional425=shared.additional425.filter(s=>s.severity>0);if(!shared.additional425.length)delete shared.additional425;}
  }
  const filtration=IMMUNE_DISEASE_KINDS.some(kind=>!!states[kind]&&immuneDiseaseEpisodes425(states[kind]!).some(s=>s.severity>0))?assessMedical(record).capacities.bloodFiltration:1;
  for(const kind of IMMUNE_DISEASE_KINDS){
    const state=states[kind];if(!state)continue;
    state.immunity=Math.max(0,Math.min(IMMUNE_DISEASE_UNIT,state.immunity+Math.round(immuneDiseaseImmunityPerDay(record,kind,context,filtration)*IMMUNE_DISEASE_UNIT/6000)));
    if(state.additional425)for(const child of state.additional425)child.immunity=state.immunity;
    if(!state.severity&&!state.immunity&&!state.vomit&&!state.additional425?.length)delete states[kind];
  }
  if(!IMMUNE_DISEASE_KINDS.some(kind=>states[kind]))delete record.immuneDiseases;
}
