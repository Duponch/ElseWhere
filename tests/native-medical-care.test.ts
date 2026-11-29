import {describe,it,expect,vi} from 'vitest';
import {nativeMedicalCare} from '../src/ui3d/native-medical-care';
import {layoutHealthTab} from '../src/ui3d/native-tab-health';
import {layoutPrisonerTab} from '../src/ui3d/native-tab-prisoner';
import {MEDICAL_CARE} from '../src/sim/medicine-rules';

describe('five direct medical care pictograms',()=>{
 it('applies the explicit policy from clicks and painting, preserving the disabled guard',async()=>{
  const apply=vi.fn(),control=nativeMedicalCare('care','industrial',apply),herbal=control.cells![2]!;
  expect(control.cells!.map(c=>c.label)).toEqual(Object.values(MEDICAL_CARE));expect(control.cells!.filter(c=>c.active).map(c=>c.id)).toEqual(['care-industrial']);
  await herbal.onActivate();expect(apply).toHaveBeenLastCalledWith('herbal');await herbal.paint!.apply('best');expect(apply).toHaveBeenLastCalledWith('best');
  await herbal.paint!.apply('invalid');expect(apply).toHaveBeenCalledTimes(2);
  const disabled=nativeMedicalCare('dead','none',apply,true).cells![4]!;await disabled.onActivate();await disabled.paint!.apply('best');expect(apply).toHaveBeenCalledTimes(2);
 });
 it('gives health and prisoner cards five separate readable targets and a visible active choice',()=>{
  const control=nativeMedicalCare('care','herbal',()=>{}),measure=(text:string)=>text.length*7;
  const health=layoutHealthTab({type:'health',tab:'overview',tabs:{overview:{id:'overview',label:'Vue d’ensemble',onActivate:()=>{}},operationsLabel:'Opérations'},settings:[{id:'care',label:'Médicaments :',hint:'',kind:'select',control}],capacities:[],entries:[],emptyText:''},measure);
  const prisoner=layoutPrisonerTab({type:'prisoner',lines:[],medical:{label:'Médicaments autorisés :',value:control.label,control,hint:''},modes:[]},measure);
  for(const card of [health,prisoner]){const targets=card.targets.filter(t=>t.id.startsWith('care-'));expect(targets).toHaveLength(5);expect(targets.every(t=>t.w>=40&&t.h===24)).toBe(true);expect(new Set(targets.map(t=>t.y)).size).toBe(1);targets.slice(1).forEach((target,i)=>expect(target.x).toBeGreaterThan(targets[i]!.x+targets[i]!.w));expect(card.items.filter(i=>i.k==='button'&&i.active)).toHaveLength(card===health?2:1);}
 });
});
