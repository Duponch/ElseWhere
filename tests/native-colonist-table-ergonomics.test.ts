import {describe,it,expect,vi} from 'vitest';
import {applyCommand,createWorld} from '../src/sim/index';
import type {NativeControl,NativePage,NativeUiActions,NativeUiState} from '../src/ui3d/native-contract';
import {buildNativePanel} from '../src/ui3d/native-panels';
import {layoutNativePage,nativeMatrixColumns,nativeTableRowScroll} from '../src/ui3d/native-layout';
let sequence=980000;
type Kind='work'|'schedule'|'assign';
function fixture(kind:Kind='work',count=3){
 const world=createWorld(++sequence,16,16);for(const p of world.pawns)delete p.background;
 const sample=world.pawns[0]!;while(world.pawns.length<count){const p=structuredClone(sample);p.id=world.nextId++;p.name=`Colon ${p.id}`;world.pawns.push(p);}
 world.pawns[0]!.name='Étoile';world.pawns[1]!.name='Basile';
 let page:NativePage;
 const state:NativeUiState={world,epoch:sequence,panel:kind,category:'structure',tool:'select',orientation:0,selectedPawnIds:[],selectedObjects:[],constructionMaterial:'wood',creationStorage:{priority:3,filters:{wood:true,food:true}},speed:0,hasGame:true,busy:false,saves:[]};
 const noop=()=>{};
 const actions:NativeUiActions={command:vi.fn(async c=>applyCommand(world,c)),readState:()=>state,showPage:next=>{page=next;},refresh:noop,panel:vi.fn(),category:noop,tool:noop,selectPawn:vi.fn(),speed:noop,rotate:noop,material:noop,creationStorage:noop,front:noop,save:noop,exportSave:noop};
 const rebuild=()=>{page=buildNativePanel(state,actions)!;};rebuild();
 const descendants=(c:NativeControl):NativeControl[]=>[c,...(c.cells??[]).flatMap(descendants)];
 const control=(id:string):NativeControl=>{const c=[...(page.actions??[]),...page.rows.flatMap(r=>r.controls??[])].flatMap(descendants).find(c=>c.id===id);if(!c)throw Error(`Missing ${id}`);return c;};
 return{world,state,actions,rebuild,control,get page(){return page;}};
}
const records=(page:NativePage)=>page.rows.filter(r=>/^(worker|schedule|assign)-\d+$/.test(r.id));
const measure=(text:string,size:number)=>text.length*size*.51;
describe('compact opt-in colonist management tables',()=>{
 it('sorts by clickable names and data headings, then jumps to the true pawn and closes the table',async()=>{
  for(const kind of ['work','schedule','assign'] as const){
   const f=fixture(kind),source=f.world.pawns.map(p=>p.id),head=()=>f.page.rows.find(r=>r.columns)!;
   await head().labelControl!.onActivate();expect(records(f.page)[0]!.label).toBe('Basile');
   const ascending=records(f.page).map(r=>r.label);
   await head().labelControl!.onActivate();expect(records(f.page).map(r=>r.label)).toEqual([...ascending].reverse());
   await head().labelControl!.onActivate();expect(head().label).toBe('Colon');
   await head().labelControl!.onSecondary!();expect(records(f.page).map(r=>r.label)).toEqual([...ascending].reverse());
   await head().labelControl!.onSecondary!();expect(records(f.page).map(r=>r.label)).toEqual(ascending);
   if(kind==='schedule'){const p=f.world.pawns[0]!,q=f.world.pawns[1]!;p.schedule[0]='work';q.schedule[0]='anything';await head().columns![2]!.control!.onActivate();expect(records(f.page).findIndex(r=>r.id===`schedule-${q.id}`)).toBeLessThan(records(f.page).findIndex(r=>r.id===`schedule-${p.id}`));}
   if(kind==='assign')expect(head().columns!.filter(c=>c.control)).toHaveLength(head().columns!.length);
   const target=records(f.page)[1]!,id=Number(target.id.split('-').at(-1));await target.labelControl!.onActivate();expect(f.actions.selectPawn).toHaveBeenLastCalledWith(id);expect(f.actions.panel).toHaveBeenLastCalledWith(null);
   expect(f.world.pawns.map(p=>p.id)).toEqual(source);expect(f.actions.command).not.toHaveBeenCalled();
  }
 });
 it('paints schedules and allowed-area swatches across rows with the starting value and current owner guards',async()=>{
  const f=fixture('schedule'),[p,q]=f.world.pawns;await f.control('brush-sleep').onActivate();f.rebuild();const start=f.control(`hour-${p!.id}-2`).paint!,target=f.control(`hour-${q!.id}-14`).paint!;
  expect(start.group).toBe(target.group);await start.apply(start.value);await target.apply(start.value);expect(q!.schedule[14]).toBe('sleep');expect(p!.schedule[2]).toBe('sleep');
  f.state.panel='assign';f.world.allowedAreas=[{id:worldAreaId(f.world),label:'Jardin',color:0x44aa66,cells:[]}];f.rebuild();
  const areaId=f.world.allowedAreas[0]!.id,from=f.control(`assign-area-${p!.id}-${areaId}`).paint!,to=f.control(`assign-area-${q!.id}-0`).paint!;expect(from.group).toBe(to.group);await to.apply(from.value);expect(q!.allowedAreaId).toBe(areaId);
  f.state.epoch!++;await expect(Promise.resolve().then(()=>to.apply(from.value))).rejects.toThrow('autre carte');
 });
 it('opens the current policy editor from each policy cell and lays it out beside its selector',async()=>{
  const f=fixture('assign'),p=f.world.pawns[0]!,box=layoutNativePage(f.page,{width:1600,height:900},false,measure),record=box.rows.find(r=>r.row.id===`assign-${p.id}`)!;
  for(const key of ['food','apparel','drug']){const choose=record.controls.find(c=>c.control.id===`assign-${key}-${p.id}`)!,edit=record.controls.find(c=>c.control.id===`assign-${key}-${p.id}-edit`)!;expect(edit.width).toBeGreaterThanOrEqual(50);expect(edit.x).toBeGreaterThan(choose.x+choose.width);}
  await f.control(`assign-food-${p.id}-edit`).onActivate();expect(f.page.title).toContain(f.world.foodPolicies.find(v=>v.id===p.foodPolicyId)!.name);
 });
 it('searches each roster locally without changing World, ordering or commands and resets on a new scope',async()=>{
  for(const kind of ['work','schedule','assign'] as const){
   const f=fixture(kind,45),before=structuredClone(f.world),ids=records(f.page).map(r=>r.id),key=f.page.contentKey;
   expect(f.page.tableProfile).toBe('colonists');expect(records(f.page)).toHaveLength(45);
   await f.page.rows.find(r=>r.id===`${kind}-search`)!.input!.onCommit('etoile');
   expect(records(f.page).map(r=>r.label)).toEqual(['Étoile']);expect(f.page.contentKey).not.toBe(key);
   expect(f.world).toEqual(before);expect(f.actions.command).not.toHaveBeenCalled();
   await f.page.rows.find(r=>r.id===`${kind}-search`)!.input!.onCommit('');expect(records(f.page).map(r=>r.id)).toEqual(ids);
   await f.page.rows.find(r=>r.id===`${kind}-search`)!.input!.onCommit('Basile');
   f.state.epoch!++;f.rebuild();expect(records(f.page)).toHaveLength(45);expect(f.page.rows.find(r=>r.id===`${kind}-search`)!.input!.value).toBe('');
  }
 });
 it('keeps priority and schedule payloads tied to their true pawn and refuses stale retained table controls',async()=>{
  // Schema 344: a work cell is clicked (Core WidgetsWork), no longer a 0–4 selector.
  const f=fixture(),p=f.world.pawns[0]!;p.priorities.build=2;f.rebuild();const priority=f.control(`work-${p.id}-build`);
  await priority.onActivate();expect(p.priorities.build).toBe(1);expect(f.actions.command).toHaveBeenLastCalledWith({type:'priority',pawnId:p.id,work:'build',value:1});
  f.state.busy=true;await expect(Promise.resolve().then(()=>priority.onActivate())).rejects.toThrow('opération courante');f.state.busy=false;
  f.state.epoch!++;await expect(Promise.resolve().then(()=>priority.onActivate())).rejects.toThrow('autre carte');expect(f.actions.command).toHaveBeenCalledTimes(1);
  f.state.panel='schedule';f.rebuild();await f.control('brush-recreation').onActivate();f.rebuild();
  const hours=f.control(`hour-${p.id}-6`).paint!;await hours.apply(hours.value);await f.control(`hour-${p.id}-7`).paint!.apply(hours.value);
  expect(f.actions.command).toHaveBeenLastCalledWith({type:'schedule-paint',pawnId:p.id,hours:[7],assignment:'recreation'});
  expect(p.schedule[6]).toBe('recreation');expect(p.schedule[7]).toBe('recreation');
  await f.control(`copy-${p.id}`).onActivate();const copied=[...p.schedule];f.rebuild();
  const target=f.world.pawns[1]!;await f.control(`paste-${target.id}`).onActivate();
  expect(target.schedule).toEqual(copied);expect(target.schedule).not.toBe(p.schedule);
  const oldPaste=f.control(`paste-${target.id}`);f.state.epoch!++;await expect(Promise.resolve().then(()=>oldPaste.onActivate())).rejects.toThrow('autre carte');
 });
 it('assigns policies directly in cells with current IDs and keeps policy management outside the scrolling roster',async()=>{
  const f=fixture('assign',40),p=f.world.pawns[0]!,before=structuredClone(f.world);
  expect(records(f.page)).toHaveLength(40);expect(f.page.actions?.map(c=>c.id)).toEqual(['areas-manage']);
  expect(f.page.rows.some(r=>r.id==='manage-food')).toBe(false);expect(f.world).toEqual(before);
  const food=f.control(`assign-food-${p.id}`).select!,response=f.control(`assign-response-${p.id}`).select!,area=f.control(`assign-area-${p.id}-0`);
  await food.onChange(String(p.foodPolicyId));expect(f.actions.command).toHaveBeenLastCalledWith({type:'food-policy-assign',pawnId:p.id,policyId:p.foodPolicyId});
  await response.onChange('ignore');expect(f.actions.command).toHaveBeenLastCalledWith({type:'hostility-response',pawnId:p.id,response:'ignore'});
  await area.onActivate();expect(f.actions.command).toHaveBeenLastCalledWith({type:'assign-allowed-area',pawnId:p.id,areaId:null});
  const count=vi.mocked(f.actions.command).mock.calls.length;await food.onChange('999999');await response.onChange('invalid');await area.paint!.apply('-99');expect(f.actions.command).toHaveBeenCalledTimes(count);
  await f.control(`assign-food-${p.id}-edit`).onActivate();expect(f.page.forcePause).toBe(true);
  await f.control('food-policies-open').onActivate();expect(f.page.id).toBe('assign-food-policies');expect(f.page.rows.find(r=>r.id==='manage-food')!.controls!.some(c=>c.id==='food-new')).toBe(true);expect(f.actions.command).toHaveBeenCalledTimes(count);
 });
 it('pins toolbar, headings and names with readable compact cells and preserves tables without the profile',()=>{
  for(const kind of ['work','schedule','assign'] as const){
   const f=fixture(kind,55),box=layoutNativePage(f.page,{width:1280,height:720},false,measure),head=box.rows.find(r=>r.row.columns)!,record=box.rows.find(r=>/^(worker|schedule|assign)-\d+$/.test(r.row.id))!;
   expect(box.tableHeader).toBeDefined();expect(box.regions.details!.contentHeight).toBe(box.regions.details!.height);expect(box.regions.navigation!.width).toBe(box.matrixSpec!.name);
   expect(box.body.y).toBeGreaterThanOrEqual(box.tableHeader!.y+box.tableHeader!.height);expect(box.contentHeight).toBeGreaterThan(box.body.height);
   expect(record.height).toBe(30);expect(record.controls.every(c=>c.height>=24&&c.width>=24)).toBe(true);
   const cells=nativeMatrixColumns(head.row,head.x,head.width,head.row.columns!.length,head.matrixTail,box.matrixSpec);
   // Elsewhere polish (29 Nov 2026): work boxes stay Core's centred 25-point boxes; the other controls are centred in their column with paper on both sides.
   record.controls.forEach((c,i)=>{const cell=kind==='assign'?cells.find(cell=>c.x>=cell.x&&c.x+c.width<=cell.x+cell.width+1e-9)!:cells[i]!;expect(cell).toBeDefined();if(kind==='work'&&i>=2)expect(c.x).toBe(cell.x+(cell.width-25)/2);else{expect(c.x).toBeGreaterThanOrEqual(cell.x);expect(c.x+c.width).toBeLessThanOrEqual(cell.x+cell.width+1e-9);if(kind!=='assign')expect(c.x-cell.x).toBeCloseTo(cell.x+cell.width-c.x-c.width,9);}});if(kind==='work'){expect(record.controls.slice(2).every(c=>c.width===25&&c.height===25)).toBe(true);expect(record.controls[2]!.y-record.top).toBe(2.5);}
   expect(box.header+head.top-nativeTableRowScroll(box,head.row,250)).toBe(box.tableHeader!.y);expect(box.header+record.top-nativeTableRowScroll(box,record.row,250)).toBe(box.body.y-250);
   const narrow=layoutNativePage(f.page,{width:700,height:720},false,measure);expect(narrow.regions.catalogue!.contentWidth).toBeGreaterThanOrEqual(narrow.regions.catalogue!.width);expect(narrow.regions.navigation!.width).toBe(narrow.matrixSpec!.name);
   const old=layoutNativePage({...f.page,tableProfile:undefined},{width:1280,height:720},false,measure);expect(old.tableHeader).toBeUndefined();
  }
 });
});
function worldAreaId(world:ReturnType<typeof createWorld>):number{return Math.max(0,...(world.allowedAreas??[]).map(a=>a.id))+1;}
