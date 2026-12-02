import { HP_UNIT } from './injury-rules.ts';
import { immuneDiseaseTendCore,IMMUNE_DISEASE_DEFINITIONS,IMMUNE_DISEASE_INITIAL,IMMUNE_DISEASE_TEND_OVERLAP_CORE,IMMUNE_DISEASE_UNIT } from './immune-diseases-rules.ts';
import { IMMUNE_DISEASE_KINDS,immuneDiseaseEpisodes425,isAnimalImmuneDisease420,type ImmuneDiseaseKind,type ImmuneDiseaseState } from './immune-diseases-types.ts';
import type { MedicalRecord } from './injury-types.ts';

/** The incident supplies its stable luck and owns the admission chance. */
export function acquireImmuneDisease(record:MedicalRecord,kind:ImmuneDiseaseKind,luck:number):boolean {
  if(!IMMUNE_DISEASE_KINDS.includes(kind)||!Number.isSafeInteger(luck)||luck<800_000||luck>1_200_000)throw new Error('Invalid immune disease acquisition');
  const previous=record.immuneDiseases?.[kind];
  if(record.death||record.body&&!isAnimalImmuneDisease420(kind)&&kind!=='scaria-infection'||previous&&immuneDiseaseEpisodes425(previous).some(s=>s.severity>0)||previous?.vomit||(previous?.immunity??0)>=600_000_000)return false;
  const state:ImmuneDiseaseState={bornAt:record.tick,severity:IMMUNE_DISEASE_INITIAL,immunity:previous?.immunity??0,luck};
  (record.immuneDiseases??={})[kind]=state;return true;
}
/** Renewal is strictly after the 7500-Core remaining boundary. */
export function immuneDiseaseNextTendCore(state:ImmuneDiseaseState):number {
  return state.tend?state.tend.expiresAtCore-IMMUNE_DISEASE_TEND_OVERLAP_CORE+1:state.bornAt*10;
}
export function immuneDiseaseTendable(record:MedicalRecord,kind:ImmuneDiseaseKind):boolean {
  const state=record.immuneDiseases?.[kind];
  return !record.death&&!!state&&state.immunity<IMMUNE_DISEASE_UNIT&&immuneDiseaseEpisodes425(state).some(s=>s.severity>0&&record.tick*10>=immuneDiseaseNextTendCore(s));
}
export function tendImmuneDisease(record:MedicalRecord,kind:ImmuneDiseaseKind,quality:number):boolean {
  if(!Number.isSafeInteger(quality)||quality<0||quality>1300)throw new Error('Invalid immune disease tending quality');
  const shared=record.immuneDiseases?.[kind];if(!shared||!immuneDiseaseTendable(record,kind))return false;
  const state=immuneDiseaseEpisodes425(shared).filter(s=>s.severity>0&&record.tick*10>=immuneDiseaseNextTendCore(s)).sort((a,b)=>b.severity-a.severity)[0]!;
  const expiresAtCore=Math.max(record.tick*10,state.tend?.expiresAtCore??0)+immuneDiseaseTendCore(kind);
  if(!Number.isSafeInteger(expiresAtCore))throw new Error('Immune disease treatment clock exhausted');
  state.tend={quality,expiresAtCore};return true;
}
export function immuneDiseaseTargets(record:MedicalRecord):{disease:ImmuneDiseaseKind;priority:number;severity:number}[] {
  const targets:{disease:ImmuneDiseaseKind;priority:number;severity:number}[]=[];
  if(!record.immuneDiseases)return targets;
  for(const kind of IMMUNE_DISEASE_KINDS)if(immuneDiseaseTendable(record,kind)){
    for(const state of immuneDiseaseEpisodes425(record.immuneDiseases![kind]!))if(state.severity>0&&record.tick*10>=immuneDiseaseNextTendCore(state)){
      const severity=state.severity;targets.push({disease:kind,priority:severity>=IMMUNE_DISEASE_DEFINITIONS[kind].lifeThreateningAt?1:.025,severity:severity/IMMUNE_DISEASE_UNIT*HP_UNIT});
    }
  }
  return targets;
}
export function immuneDiseasesNeedRest(record:MedicalRecord):boolean {
  return !record.death&&!!record.immuneDiseases&&IMMUNE_DISEASE_KINDS.some(kind=>{
    const state=record.immuneDiseases?.[kind];return !!state&&state.immunity<IMMUNE_DISEASE_UNIT&&immuneDiseaseEpisodes425(state).some(s=>s.severity>0);
  });
}
