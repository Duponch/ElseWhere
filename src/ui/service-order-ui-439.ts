import {serviceTargetAvailable439} from '../sim/service-order-439.ts';
import type {ServiceCommand439,ServiceWorld439} from '../sim/service-order-state-439.ts';
import type {World,Structure} from '../sim/types.ts';

export function serviceInspectionActions439(w:World,s:Structure):{id:string;label:string;command:ServiceCommand439}[]{
 if(w.schemaVersion<439)return [];
 const out:{id:string;label:string;command:ServiceCommand439}[]=[];
 for(const kind of ['open','eject-fuel','fill-in'] as const){
  const pending=(w as ServiceWorld439).service439?.some(d=>d.kind===kind&&d.targetId===s.id);
  if(!pending&&!serviceTargetAvailable439(w,s,kind))continue;
  out.push({id:kind==='fill-in'?'fill-in':kind==='open'?'open-container':'eject-fuel',label:kind==='fill-in'?pending?'Annuler le comblement':'Combler':kind==='open'?pending?'Annuler l’ouverture':'Ouvrir':pending?'Annuler l’éjection':'Éjecter le combustible',command:{type:'service-order',kind,targetId:s.id,enabled:!pending}});
 }
 return out;
}
