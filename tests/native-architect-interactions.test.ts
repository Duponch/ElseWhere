import {describe,expect,it,vi} from 'vitest';
import {applyCommand,createWorld} from '../src/sim/engine';
import type {Job,MaterialPile} from '../src/sim/types';
import {buildNativePanel,buildNativeToolPalette,resetNativePanelSession} from '../src/ui3d/native-panels';
import {nativeBulkOrderCommands} from '../src/ui3d/native-architect-orders';
import {layoutNativePage} from '../src/ui3d/native-layout';
import type {NativeControl,NativePage,NativeUiActions,NativeUiState} from '../src/ui3d/native-contract';

let serial=291700;
function fixture(){
 const world=createWorld(++serial,16,16);world.tiles=world.tiles.map(()=>({terrain:'soil'}));world.piles=[];world.stockpiles=[];world.jobs=[];world.resources=[];world.structures=[];
 const state:NativeUiState={world,epoch:serial,panel:'architect',category:'structure',tool:'select',orientation:0,selectedPawnIds:[],selectedObjects:[],constructionMaterial:'wood',creationStorage:{priority:3,filters:{wood:true,food:true}},speed:0,hasGame:true,busy:false,saves:[]};
 let shown:NativePage|undefined;const noop=()=>{};
 const actions:NativeUiActions={readState:()=>state,command:vi.fn(async command=>applyCommand(world,command)),panel:noop,category:vi.fn(value=>{state.category=value;}),tool:vi.fn(value=>{state.tool=value;}),selectPawn:noop,speed:noop,rotate:noop,material:vi.fn(value=>{state.constructionMaterial=value;}),creationStorage:noop,front:noop,save:noop,exportSave:noop,showPage:page=>{shown=page;},refresh:noop};
 const page=()=>buildNativePanel(state,actions)!;
 const control=(page:NativePage,id:string):NativeControl=>{const found=page.rows.flatMap(row=>row.controls??[]).find(control=>control.id===id);if(!found)throw Error('Missing '+id);return found;};
 const pile=(item:MaterialPile['item'],quantity=25,x=2,z=2,stored=true)=>{
  const value:MaterialPile={id:world.nextId++,kind:item==='wood'?'wood':item==='granite-blocks'?'blocks':'steel',item,quantity,owner:{type:'ground',x,z}};world.piles.push(value);
  if(stored)world.stockpiles.push({id:world.nextId++,x,z,filters:{wood:true,food:true,steel:true,blocks:true},priority:3,capacity:75});return value;
 };
 return{world,state,actions,page,control,pile,get shown(){return shown!;}};
}

describe('Architect search and material gestures',()=>{
 it('opens a float menu of counted materials before arming the chosen building',async()=>{
  const f=fixture(),wood=f.pile('wood',30),steel=f.pile('steel',50,3,2);f.pile('granite-blocks',75,4,2,false);
  const before=JSON.stringify(f.world);await f.control(f.page(),'tool-wall-select').onActivate({shift:false,x:410,y:260});
  expect(f.shown.floatMenu).toEqual({x:410,y:260});expect(f.shown.rows.map(row=>row.label)).toEqual(['Bois (30)','Acier (50)','Blocs de granite (75)']);expect(f.actions.tool).not.toHaveBeenCalled();
  await f.control(f.shown,'architect-stuff-steel-choose').onActivate();expect(f.state.tool).toBe('wall');expect(f.state.constructionMaterial).toBe('steel');expect(wood.quantity+steel.quantity).toBe(80);expect(JSON.stringify(f.world)).toBe(before);expect(f.actions.command).not.toHaveBeenCalled();
 });
 it('refuses to arm a Stuff construction without a material on the map',()=>{
  const f=fixture();
  expect(()=>f.control(f.page(),'tool-wall-select').onActivate({shift:false,x:410,y:260})).toThrow('Aucun matériau disponible');
  expect(f.actions.tool).not.toHaveBeenCalled();
 });
 it('searches all available categories without accents and accepts only a unique result',async()=>{
  const f=fixture();let page=f.page();const search=(value:string)=>page.rows.find(row=>row.id==='architect-search')!.input!.onCommit(value);
  await search('REFROIDISSEUR PASSIF');page=f.page();expect(page.rows.find(row=>row.id==='architect-tools')!.controls!.map(control=>control.id)).toEqual(['tool-passive-cooler-select']);
  await page.onAccept!();expect(f.state.tool).toBe('passive-cooler');
  await search('table');page=f.page();expect(page.onAccept).toBeUndefined();
  await search('inexistant');page=f.page();expect(page.onAccept).toBeUndefined();expect(page.rows.some(row=>row.id==='architect-no-results')).toBe(true);
  resetNativePanelSession('architect');expect(f.page().rows.find(row=>row.id==='architect-search')!.input!.value).toBe('');
 });
 it('folds the active category on its second click and keeps the search field above whole gizmos',async()=>{
  const f=fixture();await f.control(f.page(),'category-structure').onActivate();expect(f.page().rows.find(row=>row.id==='architect-tools')!.controls).toHaveLength(0);
  await f.control(f.page(),'category-structure').onActivate();const page=f.page();expect(page.rows.find(row=>row.id==='architect-tools')!.controls!.length).toBeGreaterThan(0);
  for(const viewport of [{width:1280,height:720},{width:420,height:400}]){
   const box=layoutNativePage(page,viewport,false,(text,size)=>text.length*size*.53),field=box.rows.find(row=>row.row.id==='architect-search')!,tools=box.rows.find(row=>row.row.id==='architect-tools')!;
   expect(field.inputRect!.width).toBeGreaterThan(0);expect(tools.controls.every(control=>control.y>=field.inputRect!.y+field.inputRect!.height+10&&control.width===75&&control.height===75)).toBe(true);
  }
 });
 it('rejects an old material menu after changing the map session',async()=>{
  const f=fixture();f.pile('steel');await f.control(f.page(),'tool-wall-select').onActivate();const choose=f.control(f.shown,'architect-stuff-steel-choose');f.state.epoch!++;
  expect(()=>choose.onActivate()).toThrow('autre carte');expect(f.actions.tool).not.toHaveBeenCalled();
 });
});

describe('Orders secondary menus',()=>{
 it('removes only the designations belonging to the right-clicked tool',async()=>{
  const f=fixture();
  const job=(kind:Job['kind'],x:number):Job=>({id:f.world.nextId++,kind,x,z:4,orientation:0,footprint:'standard',status:'pending',reservedBy:null,progress:0,escrow:{wood:0,food:0}});
  const mine=job('mine',4),chop=job('chop',5);f.world.jobs.push(mine,chop);
  const palette=buildNativeToolPalette(f.state,f.actions,'orders');
  await f.control(palette,'tool-mine-select').onSecondary!();
  expect(f.shown.rows[0]!.label).toBe('Retirer toutes les désignations de ce type (1)');
  await f.control(f.shown,'orders-all-mine-accept').onActivate();
  expect(f.world.jobs.map(row=>row.id)).toEqual([chop.id]);
 });
 it('counts actual ground things and applies the current permission set in one real area command',async()=>{
  const f=fixture(),a=f.pile('wood'),b=f.pile('steel',25,3,2),held=f.pile('wood',25,4,2);a.forbidden=true;b.forbidden=true;held.forbidden=true;held.owner={type:'pawn',pawnId:f.world.pawns[0]!.id};
  const palette=buildNativeToolPalette(f.state,f.actions,'orders');await f.control(palette,'tool-allow-select').onSecondary!({shift:false,x:22,y:44});expect(f.shown.rows[0]!.label).toBe('Tout autoriser (2)');
  delete b.forbidden;await f.control(f.shown,'orders-all-allow-accept').onActivate();expect(a.forbidden).toBeUndefined();expect(held.forbidden).toBe(true);
  expect(f.actions.command).toHaveBeenCalledExactlyOnceWith({type:'area',action:'allow',from:{x:0,z:0},to:{x:15,z:15}});
 });
 it('cancels explicit intentions while preserving automatic work and all delivered material',async()=>{
  const f=fixture(),job=(kind:Job['kind'],x:number):Job=>({id:f.world.nextId++,kind,x,z:4,orientation:0,footprint:'standard',status:'pending',reservedBy:null,progress:0,escrow:{wood:0,food:0}}),wall=job('wall',4),repair=job('repair',4),roof=job('build-roof',5),sow=job('sow',6);
  wall.material='wood';wall.construction='frame';f.world.jobs.push(wall,repair,roof,sow);const wood=f.pile('wood',5,4,4,false);wood.owner={type:'job',jobId:wall.id};const chunk=f.pile('granite-blocks',1,7,4,false);chunk.kind='chunk';chunk.haulRequested=true;
  expect(nativeBulkOrderCommands(f.world,'cancel')).toEqual([{type:'cancel-job',jobId:wall.id},{type:'cancel-pile',pileId:chunk.id}]);
  const palette=buildNativeToolPalette(f.state,f.actions,'orders');await f.control(palette,'tool-cancel-select').onSecondary!();expect(f.shown.rows[0]!.label).toBe('Retirer toutes les désignations (2)');await f.control(f.shown,'orders-all-cancel-accept').onActivate();
  expect(f.world.jobs.map(job=>job.id)).toEqual([repair.id,roof.id,sow.id]);expect(wood.quantity).toBe(5);expect(wood.owner.type).toBe('ground');expect(chunk.haulRequested).toBeUndefined();
 });
});
