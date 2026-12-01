import {describe,expect,it,vi} from 'vitest';
import {createWorld} from '../src/sim/index';
import {adoptColonyEconomy} from '../src/sim/colony-economy';
import {defaultAutoSlaughterConfig,LEGACY_AUTO_SLAUGHTER_SPECIES} from '../src/sim/auto-slaughter-state';
import {buildNativePanel} from '../src/ui3d/native-panels';
import {createNativeTextLexicon,tokenizeNativeText} from '../src/ui3d/native-rich-text';
import type {NativePage,NativeUiActions,NativeUiState} from '../src/ui3d/native-contract';

function fixture(panel:'history'|'animals'){
 const world=createWorld(480331+(panel==='animals'?1:0),16,16),noop=()=>{};
 const state:NativeUiState={world,epoch:480331,panel,category:'structure',tool:'select',orientation:0,
  selectedPawnIds:[],selectedObjects:[],constructionMaterial:'wood',creationStorage:{priority:3,filters:{wood:true,food:true}},speed:0,hasGame:true,busy:false,saves:[]};
 let shown:NativePage|undefined;
 const actions:NativeUiActions={command:vi.fn(async()=>({ok:true})),panel:noop,category:noop,tool:noop,selectPawn:noop,speed:noop,
  rotate:noop,material:noop,creationStorage:noop,front:noop,save:noop,exportSave:noop,showPage:page=>{shown=page;},refresh:noop,readState:()=>state};
 return {world,state,actions,get shown(){return shown;}};
}

describe('native list presentation preserves the original data and actions',()=>{
 it('keeps chronological events and semantic labels in Messages with economy in Statistics',async()=>{
  const f=fixture('history');f.world.pawns[0]!.name='Éloïse';
  expect(adoptColonyEconomy(f.world)).toBe(true);
  f.world.events=[{tick:0,type:'job',message:'Éloïse a cuisiné 1 Repas simple (10 riz).'},
   {tick:12,type:'need',message:'Éloïse se repose.'}];
  const before=JSON.stringify(f.world),page=buildNativePanel(f.state,f.actions)!;
  expect(JSON.stringify(f.world)).toBe(before);expect(f.actions.command).not.toHaveBeenCalled();
  const events=page.rows.filter(row=>row.id.startsWith('event-'));
  expect(events.map(row=>row.value)).toEqual([...f.world.events].reverse().map(event=>event.message));
  expect(events.map(row=>[row.region,row.labelWidth,row.historyEntry?.kind,row.historyEntry?.body])).toEqual(
   [...f.world.events].reverse().map(event=>['navigation',90,'journal',event.message]));
  expect(page.rows.filter(row=>row.id.startsWith('economy-'))).toEqual([]);
  const spans=tokenizeNativeText(events[1]!.value!,createNativeTextLexicon(page.textEntities));
  expect(spans.some(span=>span.kind==='person'&&span.text==='Éloïse')).toBe(true);
  expect(spans.some(span=>span.kind==='item'&&span.text==='Repas simple')).toBe(true);
  expect(spans.map(span=>span.text).join('')).toBe(events[1]!.value);
  await events[1]!.controls!.find(control=>control.id==='history-select-event-0')!.onActivate();
  expect(f.shown?.rows.find(row=>row.id==='history-selected-body')).toMatchObject({region:'details',label:f.world.events[0]!.message});
  await page.rows.find(row=>row.id==='history-tabs')!.controls!.find(control=>control.id==='history-tab-stats')!.onActivate();
  expect(f.shown?.rows.filter(row=>row.id.startsWith('economy-')).map(row=>[row.id,row.region])).toEqual(
   ['total','items','buildings','floors','expectations','coverage','sample'].map(field=>['economy-'+field,'details']));
  expect(f.actions.command).not.toHaveBeenCalled();expect(JSON.stringify(f.world)).toBe(before);
 });

 it('keeps every quota action within its species record and decorates the real editor without issuing commands',async()=>{
  const f=fixture('animals');
  f.world.autoSlaughter=[{...defaultAutoSlaughterConfig('tortoise'),maxTotal:3}];
  const before=JSON.stringify(f.world),page=buildNativePanel(f.state,f.actions)!;
  const openQuotas=page.actions!.find(control=>control.id==='animals-quotas-open')!;
  expect(openQuotas.label).toBe('Abattage automatique');
  await openQuotas.onActivate();
  const quotas=f.shown!;
  expect(quotas).toMatchObject({id:'animals-quotas',title:'Abattage automatique',layout:'table'});
  expect(quotas.rows[0]!.columns?.map(column=>column.label)).toEqual(['Adultes ♂','Adultes ♀','Jeunes ♂','Jeunes ♀','Gestantes','Limite','Modifier']);
  expect(quotas.rows.slice(1).map(row=>row.id)).toEqual([...LEGACY_AUTO_SLAUGHTER_SPECIES,'tortoise'].map(species=>'quota-'+species));
  for(const record of quotas.rows.slice(1)){
   expect(record.value).toBe('0');
   expect(record.controls?.map(control=>control.id)).toEqual(['males','females','males-young','females-young','pregnant','limit','edit'].map(column=>record.id+'-'+column));
   expect(record.controls?.find(control=>control.id===record.id+'-limit')?.label).toBe(record.id==='quota-tortoise'?'3':'∞');
  }
  await quotas.rows.find(row=>row.id==='quota-hare')!.controls!.find(control=>control.id==='quota-hare-edit')!.onActivate();
  expect(f.shown?.id).toBe('quota-hare');expect(f.shown?.textEntities).toBe(page.textEntities);
  expect(f.shown?.rows.some(row=>row.id==='quota-maxTotal'&&row.input)).toBe(true);
  expect(f.actions.command).not.toHaveBeenCalled();expect(JSON.stringify(f.world)).toBe(before);
 });
});
