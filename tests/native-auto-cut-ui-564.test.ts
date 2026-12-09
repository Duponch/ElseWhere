import {expect,test,vi} from 'vitest';
import {nativeSpecialRows} from '../src/ui3d/native-special-inspection';
import type {NativeControl,NativePage,NativeUiActions,NativeUiState} from '../src/ui3d/native-contract';
import {applyCommand} from '../src/sim/engine';
import {validateWorld} from '../src/sim/serialization';
import {windClearance} from '../src/sim/wind-rules';
import {newWindTurbineState} from '../src/sim/wind';
import {newPowerState} from '../src/sim/power-rules';
import {createPlantLife} from '../src/sim/plant-life';
import {FLORA_DEFINITIONS} from '../src/sim/biome-flora';
import {forestryCamp471} from './scenarios/forestry-v471';
import type {Cell,Command,Resource,Structure,World} from '../src/sim/types';
vi.mock('../src/ui/native-cardboard-cursors',()=>({setNativeCursor:vi.fn()}));

/* ITab_WindTurbineAutoCut / ITab_PenAutoCut on the native inspector. Declared
 * page host: the commands are the real ones, applied to the real world. */
function host(world:World,structureId:number){
  let page:NativePage|undefined;const sent:Command[]=[];
  const state=():NativeUiState=>({world,epoch:1,panel:null,category:'power',tool:'select',orientation:0,selectedPawnIds:[],selectedObjects:[{kind:'structure',id:structureId}],
    constructionMaterial:'steel',creationStorage:{filters:{wood:true,food:true},priority:3},speed:0,hasGame:true,busy:false,saves:[]}) as unknown as NativeUiState;
  const actions={showPage:(next:NativePage)=>{page=next;},closePage:()=>{page=undefined;},refresh:()=>{},readState:state,
    command:async(command:Command)=>{sent.push(command);return applyCommand(world,command);}} as unknown as NativeUiActions;
  const control=(id:string):NativeControl=>{
    const found=[...(page?.actions??[]),...(page?.rows.flatMap(r=>r.controls??[])??[])].find(c=>c.id===id);
    if(!found)throw Error('No visible control '+id);return found;
  };
  const open=async(owner:'wind'|'pen')=>{
    const row=nativeSpecialRows(state(),actions).find(r=>r.id===`special-${owner}-auto-cut-filter564`);
    if(!row)throw Error('No filter row');await row.controls![0]!.onActivate();return row;
  };
  return {open,control,sent,page:()=>page,value:(id:string)=>page?.rows.find(r=>r.id===id)?.value};
}
const plantAt=(w:World,cell:Cell,species:NonNullable<Resource['species']>)=>{
  const def=FLORA_DEFINITIONS[species],r={id:w.nextId++,kind:def.kind,x:cell.x,z:cell.z,amount:def.yield,growth:1,growthTick:w.tick,species} as Resource;
  r.plantLife=createPlantLife(w,r,false);w.resources=[...w.resources,r];if(w.flora?.revision===1)w.flora.capacity++;return r;
};
const designated=(w:World,r:Resource)=>w.jobs.some(j=>j.x===r.x&&j.z===r.z&&j.kind==='cut');

test('the turbine page lists the plants of the map, edits the filter and cuts now with the switch off',async()=>{
  const w=forestryCamp471(false);expect(applyCommand(w,{type:'climate-adopt'}).ok).toBe(true);
  const turbine={id:w.nextId++,kind:'wind-turbine',x:22,z:22,orientation:1,footprint:'standard',material:'steel',power:newPowerState('wind-turbine'),wind:newWindTurbineState()} as Structure;
  w.structures.push(turbine);
  const lane=windClearance(turbine).filter(c=>c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height&&!w.resources.some(r=>r.x===c.x&&r.z===c.z)&&!w.structures.some(s=>s.x===c.x&&s.z===c.z));
  const oak=plantAt(w,lane[0]!,'oak'),grass=plantAt(w,lane[1]!,'grass');
  const h=host(w,turbine.id),row=await h.open('wind');
  expect(row.value).toBe('2 sur 9');
  expect(h.page()?.title).toBe('Coupe automatique de l’éolienne');
  expect(h.page()?.rows.filter(r=>r.id.startsWith('auto-cut-Plant_')||/Stump|BurnedTree/.test(r.id)).map(r=>r.label)).toEqual(
    ['Souche calcinée','Souche coupée','Buisson de baies','Ronces','Herbe','Herbe haute','Chêne','Peuplier','Souche brisée']);
  expect(h.value('auto-cut-Plant_TreeOak')).toBe('Oui');expect(h.value('auto-cut-Plant_Grass')).toBe('Non');
  await h.control('auto-cut-Plant_Grass').onActivate();
  expect(h.sent.at(-1)).toEqual({type:'wind-auto-cut-filter',structureId:turbine.id,defs:['Plant_Grass'],allowed:true});
  expect(h.value('auto-cut-Plant_Grass')).toBe('Oui');expect(h.value('auto-cut-scope')).toBe('3 sur 9');
  expect(turbine.wind!.allowed562).toEqual(['Plant_Grass','Plant_TreeOak','Plant_TreePoplar']);
  await h.control('auto-cut-Plant_TreeOak').onActivate();
  expect(h.value('auto-cut-Plant_TreeOak')).toBe('Non');
  expect(turbine.wind!.autoCut).toBe(false);
  await h.control('auto-cut-now').onActivate();
  expect(designated(w,grass)).toBe(true);expect(designated(w,oak)).toBe(false);
  await h.control('auto-cut-none').onActivate();
  expect(turbine.wind!.allowed562).toEqual([]);expect(h.control('auto-cut-none').disabled).toBe(true);expect(h.control('auto-cut-all').disabled).toBe(false);
  await h.control('auto-cut-all').onActivate();
  expect(turbine.wind!.allowed562).toHaveLength(9);expect(h.value('auto-cut-scope')).toBe('9 sur 9');
  expect(validateWorld(w)).toEqual([]);
});

test('the pen page says an open pen cuts nothing and offers the pass once it is closed',async()=>{
  const w=forestryCamp471(false);
  const building=(kind:Structure['kind'],x:number,z:number)=>{const s={id:w.nextId++,kind,x,z,orientation:0,footprint:'standard',...(kind==='fence'?{material:'wood'}:{})} as Structure;w.structures.push(s);return s;};
  w.resources=w.resources.filter(r=>!(r.x>=19&&r.x<=26&&r.z>=19&&r.z<=26));
  for(let z=20;z<=25;z++)for(let x=20;x<=25;x++)if((x===20||x===25||z===20||z===25)&&!(x===20&&z===22))building('fence',x,z);
  const marker=building('pen-marker',22,22);marker.pen={accepted:[]};
  const oak=plantAt(w,{x:23,z:23},'oak');
  const h=host(w,marker.id),row=await h.open('pen');
  expect(row.value).toBe('5 sur 9');expect(h.page()?.title).toBe('Coupe automatique de l’enclos');
  expect(h.page()?.rows.some(r=>r.id==='auto-cut-open')).toBe(true);expect(h.control('auto-cut-now').disabled).toBe(true);
  await h.control('auto-cut-now').onActivate();expect(h.sent).toEqual([]);expect(designated(w,oak)).toBe(false);
  building('fence',20,22);
  await h.open('pen');
  expect(h.page()?.rows.some(r=>r.id==='auto-cut-open')).toBe(false);expect(h.control('auto-cut-now').disabled).toBe(false);
  await h.control('auto-cut-now').onActivate();
  expect(h.sent).toEqual([{type:'pen-auto-cut-now',markerId:marker.id}]);expect(designated(w,oak)).toBe(true);
});
