import { HP_UNIT } from './injury-rules.ts';
import { immuneDiseaseTendCore,IMMUNE_DISEASE_DEFINITIONS,IMMUNE_DISEASE_INITIAL,IMMUNE_DISEASE_TEND_OVERLAP_CORE,IMMUNE_DISEASE_UNIT } from './immune-diseases-rules.ts';
import { IMMUNE_DISEASE_KINDS,firstActiveImmuneEpisode425,isAnimalImmuneDisease420,type ImmuneDiseaseKind,type ImmuneDiseaseState } from './immune-diseases-types.ts';
import type { MedicalRecord } from './injury-types.ts';

/** The incident supplies its stable luck and owns the admission chance. */
export function acquireImmuneDisease(record:MedicalRecord,kind:ImmuneDiseaseKind,luck:number):boolean {
  if(!IMMUNE_DISEASE_KINDS.includes(kind)||!Number.isSafeInteger(luck)||luck<800_000||luck>1_200_000)throw new Error('Invalid immune disease acquisition');
  const previous=record.immuneDiseases?.[kind];
  if(record.death||record.body&&!isAnimalImmuneDisease420(kind)&&kind!=='scaria-infection'||previous&&firstActiveImmuneEpisode425(previous)||previous?.vomit||(previous?.immunity??0)>=600_000_000)return false;
  const state:ImmuneDiseaseState={bornAt:record.tick,severity:IMMUNE_DISEASE_INITIAL,immunity:previous?.immunity??0,luck};
  (record.immuneDiseases??={})[kind]=state;return true;
}
/** Renewal is strictly after the 7500-Core remaining boundary. */
export function immuneDiseaseNextTendCore(state:ImmuneDiseaseState):number {
  return state.tend?state.tend.expiresAtCore-IMMUNE_DISEASE_TEND_OVERLAP_CORE+1:state.bornAt*10;
}
export function immuneDiseaseTendable(record:MedicalRecord,kind:ImmuneDiseaseKind):boolean {
  const state=record.immuneDiseases?.[kind];
  if(record.death||!state||!(state.immunity<IMMUNE_DISEASE_UNIT))return false;
  const core=record.tick*10;
  if(state.severity>0&&core>=immuneDiseaseNextTendCore(state))return true;
  if(state.additional425)for(const child of state.additional425)if(child.severity>0&&core>=immuneDiseaseNextTendCore(child))return true;
  return false;
}
export function tendImmuneDisease(record:MedicalRecord,kind:ImmuneDiseaseKind,quality:number):boolean {
  if(!Number.isSafeInteger(quality)||quality<0||quality>1300)throw new Error('Invalid immune disease tending quality');
  const shared=record.immuneDiseases?.[kind];if(!shared||record.death||!(shared.immunity<IMMUNE_DISEASE_UNIT))return false;
  const core=record.tick*10;
  let state=shared.severity>0&&core>=immuneDiseaseNextTendCore(shared)?shared:undefined;
  // The earlier primary/list entry wins equal severity, as the stable sort did.
  if(shared.additional425)for(const child of shared.additional425)if(child.severity>0&&core>=immuneDiseaseNextTendCore(child)&&(!state||child.severity>state.severity))state=child;
  if(!state)return false;
  const expiresAtCore=Math.max(record.tick*10,state.tend?.expiresAtCore??0)+immuneDiseaseTendCore(kind);
  if(!Number.isSafeInteger(expiresAtCore))throw new Error('Immune disease treatment clock exhausted');
  state.tend={quality,expiresAtCore};return true;
}
export function immuneDiseaseTargets(record:MedicalRecord):{disease:ImmuneDiseaseKind;priority:number;severity:number}[] {
  const targets:{disease:ImmuneDiseaseKind;priority:number;severity:number}[]=[];
  if(!record.immuneDiseases||record.death)return targets;
  const core=record.tick*10;
  for(const kind of IMMUNE_DISEASE_KINDS){
    const shared=record.immuneDiseases[kind];if(!shared||!(shared.immunity<IMMUNE_DISEASE_UNIT))continue;
    const additional=shared.additional425;
    for(let i=-1;i<(additional?.length??0);i++){
      const state=i<0?shared:additional![i]!;
      if(state.severity>0&&core>=immuneDiseaseNextTendCore(state)){
        const severity=state.severity;targets.push({disease:kind,priority:severity>=IMMUNE_DISEASE_DEFINITIONS[kind].lifeThreateningAt?1:.025,severity:severity/IMMUNE_DISEASE_UNIT*HP_UNIT});
      }
    }
  }
  return targets;
}
export function immuneDiseasesNeedRest(record:MedicalRecord):boolean {
  if(record.death||!record.immuneDiseases)return false;
  for(const kind of IMMUNE_DISEASE_KINDS){
    const state=record.immuneDiseases[kind];if(state&&state.immunity<IMMUNE_DISEASE_UNIT&&firstActiveImmuneEpisode425(state))return true;
  }
  return false;
}
