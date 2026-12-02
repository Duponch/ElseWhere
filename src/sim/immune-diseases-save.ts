import {medicalModel,modelHasPart} from './body-model.ts';
import {partMissing} from './injury-state.ts';
import type {BodyPartId} from './body-definition.ts';
import type { MedicalRecord } from './injury-types.ts';
import { IMMUNE_DISEASE_KINDS,isAnimalImmuneDisease420 } from './immune-diseases-types.ts';
import { IMMUNE_DISEASE_UNIT,IMMUNE_DISEASE_TEND_OVERLAP_CORE,immuneDiseaseTendCore } from './immune-diseases-rules.ts';

const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const integer=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):v is number=>Number.isSafeInteger(v)&&Number(v)>=min&&Number(v)<=max;
const keys=(v:Record<string,unknown>,allowed:readonly string[])=>Object.keys(v).every(k=>allowed.includes(k));

/** Residual immunity and an already admitted malaria
 * vomiting episode remain valid after severity reaches zero. */
export function validImmuneDiseases(value:unknown,record:MedicalRecord,version:number):boolean {
  if(value===undefined)return true;
  if(version<207||!object(value)||!Object.keys(value).length||!keys(value,IMMUNE_DISEASE_KINDS.filter(kind=>
    kind==='scaria-infection'?version>=421:isAnimalImmuneDisease420(kind)?version>=420:!record.body&&(kind!=='sleeping-sickness'||version>=309))))return false;
  for(const kind of Object.keys(value) as (typeof IMMUNE_DISEASE_KINDS[number])[]){
    const shared=value[kind];if(!object(shared))return false;
    const additional=shared.additional425;
    if(additional!==undefined&&(kind!=='scaria-infection'||version<425||!Array.isArray(additional)||!additional.length||additional.length>medicalModel(record).parts.length+1||Object.keys(additional).length!==additional.length))return false;
    const parts=new Set<unknown>();
    for(const state of [shared,...(Array.isArray(additional)?additional:[])]){
    if(!object(state)||!keys(state,['bornAt','severity','immunity','luck','tend',...(kind==='malaria'?['vomit']:[]),...(kind==='scaria-infection'&&version>=425?['part425',...(state===shared?['additional425']:[])]:[])])
      ||!integer(state.bornAt,0,record.tick)||!integer(state.severity,0,IMMUNE_DISEASE_UNIT)
      ||!integer(state.immunity,0,IMMUNE_DISEASE_UNIT)||!integer(state.luck,800_000,1_200_000)||isAnimalImmuneDisease420(kind)&&state.luck!==1_000_000
      ||!state.severity&&!state.immunity&&!state.vomit&&!(state===shared&&additional))return false;
    if(state.immunity!==shared.immunity||state!==shared&&(!state.severity||!Object.hasOwn(state,'part425')))return false;
    if(Object.hasOwn(state,'part425')){const part=state.part425;if(part!==null&&(typeof part!=='string'||!modelHasPart(medicalModel(record),part as BodyPartId)||partMissing(record,part as BodyPartId)))return false;}
    if(state.severity&&kind==='scaria-infection'){const part=state.part425??null;if(parts.has(part))return false;parts.add(part);}
    const tend=state.tend;
    if(tend!==undefined&&(!state.severity||!object(tend)||!keys(tend,['quality','expiresAtCore'])
      ||!integer(tend.quality,0,1300)||!integer(tend.expiresAtCore,state.bornAt*10+immuneDiseaseTendCore(kind),
        record.tick*10+immuneDiseaseTendCore(kind)+IMMUNE_DISEASE_TEND_OVERLAP_CORE-1)))return false;
    const vomit=state.vomit;
    if(vomit!==undefined&&(!object(vomit)||!keys(vomit,['remainingCore','cell'])||!integer(vomit.remainingCore,1,899)
      ||!object(vomit.cell)||!keys(vomit.cell,['x','z'])||!integer(vomit.cell.x)||!integer(vomit.cell.z)))return false;
    }
  }
  return true;
}
