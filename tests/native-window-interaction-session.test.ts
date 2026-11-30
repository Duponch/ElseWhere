import {nativeStageDouble} from './native-stage-double';
import {afterEach,expect,test,vi} from 'vitest';
import * as THREE from 'three/webgpu';
import {buildNativeInspector,resetNativeInspectorSession,setNativeInspectorTab} from '../src/ui3d/native-inspector';
import {createWorld,applyCommand} from '../src/sim/index';
import type {NativeControl,NativePage,NativeUiActions,NativeUiState} from '../src/ui3d/native-contract';
vi.mock('../src/ui/native-cardboard-cursors',()=>({setNativeCursor:vi.fn()}));
afterEach(()=>{resetNativeInspectorSession();vi.restoreAllMocks();});
const flush=async()=>{for(let i=0;i<5;i++)await Promise.resolve();};

// Actual event/session methods; the page painter and device are explicit
// boundaries. These tests do not grant a browser/native rendering result.
function stageHost(){
  const stage=Object.assign(nativeStageDouble(),{
    closed:false,frontVisible:false,worldVisible:true,activationSerial:0,focusIndex:-1,
    regionOffsets:{navigation:0,details:0,graph:0,toolbar:0},toolsDock:new THREE.Group(),
    options:{onEscape:vi.fn(),onError:vi.fn(),onCancelWorldInteraction:vi.fn(),onForcePause:vi.fn()},
    hover:vi.fn(),clearHint:vi.fn(),closeDropdown:vi.fn(),rebuildPage:vi.fn(),layoutToolsDock:vi.fn(),refreshWorldReadout:vi.fn(),updateWorldReadoutVisibility:vi.fn(),syncEnvironmentHover:vi.fn(),invalidate:vi.fn(),gesture:vi.fn(),pagePieces:[],pageControls:[],hits:new Map(),
  });
  return stage;
}
test('changing a window retires an activation waiting on an editor even when the same window ID is reopened',async()=>{
  const stage=stageHost(),page:NativePage={id:'work',title:'Travail',rows:[]},action=vi.fn();stage.showPage(page);
  const piece=new THREE.Group(),hit={piece,control:{id:'same-control',label:'Appliquer',onActivate:action}};stage.pagePieces=[piece];stage.pageControls=[hit];
  let finish!:(value:boolean)=>void;stage.editor={};stage.finishEdit=()=>{stage.editor=undefined;return new Promise<boolean>(resolve=>{finish=resolve;});};
  stage.activate(hit);stage.focusIndex=0;stage.showPage(null);stage.showPage({...page});
  expect(stage.focusIndex).toBe(-1);finish(true);await flush();expect(action).not.toHaveBeenCalled();
});
test('a live repaint of the same window preserves a valid action waiting on its editor',async()=>{
  const stage=stageHost(),page:NativePage={id:'work',title:'Travail',rows:[]},action=vi.fn();stage.showPage(page);
  const piece=new THREE.Group(),hit={piece,control:{id:'same-control',label:'Appliquer',onActivate:action}};stage.pagePieces=[piece];stage.pageControls=[hit];
  let finish!:(value:boolean)=>void;stage.editor={};stage.finishEdit=()=>{stage.editor=undefined;return new Promise<boolean>(resolve=>{finish=resolve;});};
  stage.activate(hit);stage.showPage({...page,title:'Travail vivant'});finish(true);await flush();expect(action).toHaveBeenCalledOnce();
});
test('holding Escape closes one layer and leaves the newly restored parent open',()=>{
  const stage=stageHost(),parentClose=vi.fn(),parent:NativePage={id:'parent',title:'Parent',rows:[],onClose:parentClose};
  const childClose=vi.fn(()=>stage.showPage(parent));stage.showPage({id:'child',title:'Enfant',rows:[],onClose:childClose});
  const key=(repeat:boolean)=>({key:'Escape',repeat,preventDefault:vi.fn(),stopImmediatePropagation:vi.fn()});
  stage.keyDown(key(false));stage.keyDown(key(true));expect(childClose).toHaveBeenCalledOnce();expect(parentClose).not.toHaveBeenCalled();expect(stage.page).toBe(parent);
});
test('a second pointer cannot release another pointer’s scrollbar, paint gesture or pressed control',()=>{
  const stage=stageHost(),event=(pointerId:number)=>({pointerId,clientX:0,clientY:0,preventDefault:vi.fn(),stopImmediatePropagation:vi.fn()});
  for(const name of ['regionDrag','scrollbarDrag','globeDrag']){const drag={pointerId:17};stage[name]=drag;stage.pointerUp(event(18));expect(stage[name]).toBe(drag);stage[name]=undefined;}
  const paint=vi.fn(),drag={pointerId:17,group:'schedule',value:'sleep',seen:new Set<string>()};stage.paintDrag=drag;
  stage.hit=()=>({piece:new THREE.Group(),control:{id:'hour-7-12',paint:{group:'schedule',value:'work',apply:paint}}});
  stage.moving=new Set();
  stage.pointerUp(event(18));expect(stage.paintDrag).toBe(drag);expect(paint).not.toHaveBeenCalled();
  stage.paintHit(stage.hit());stage.paintHit(stage.hit());stage.pointerUp(event(17));
  expect(stage.paintDrag).toBeUndefined();expect(paint).toHaveBeenCalledExactlyOnceWith('sleep');
  const down={pointerId:17};stage.down=down;stage.pointerUp(event(18));expect(stage.down).toBe(down);
  stage.cancelPointer(18);expect(stage.down).toBe(down);stage.cancelPointer(17);expect(stage.down).toBeNull();
});
test('Tab belongs to the Architect shortcut in game and traverses controls only in a modal',()=>{
  const stage=stageHost(),page:NativePage={id:'work',title:'Travail',rows:[]};
  const key=()=>({key:'Tab',preventDefault:vi.fn(),stopImmediatePropagation:vi.fn()});
  stage.showPage(page);const game=key();stage.keyDown(game);expect(game.preventDefault).not.toHaveBeenCalled();
  stage.showPage({...page,modal:true});const modal=key();stage.keyDown(modal);expect(modal.preventDefault).toHaveBeenCalledOnce();
});
test('successive painted cells wait for the previous confirmed write',async()=>{
  const stage=stageHost(),first=new THREE.Group(),second=new THREE.Group();
  let release!:()=>void;
  const write=vi.fn((id:string)=>id==='first'?new Promise<void>(resolve=>{release=resolve;}):Promise.resolve());
  const hit=(piece:THREE.Group,id:string)=>({piece,control:{id,paint:{group:'schedule',value:'sleep',apply:()=>write(id)}}});
  stage.moving=new Set();stage.paintDrag={pointerId:17,group:'schedule',value:'work',seen:new Set()};
  stage.paintHit(hit(first,'first'));stage.paintHit(hit(second,'second'));
  expect(write.mock.calls).toEqual([['first']]);release();await stage.paintPending;
  expect(write.mock.calls).toEqual([['first'],['second']]);
});
test('Enter uses the current page accept action and forcePause tracks transitions, not repaints',async()=>{
  const stage=stageHost(),accept=vi.fn(),page:NativePage={id:'rename',title:'Nom',rows:[],modal:true,forcePause:true,onAccept:accept};
  const key=(repeat=false)=>({key:'Enter',repeat,preventDefault:vi.fn(),stopImmediatePropagation:vi.fn()});
  stage.showPage(page);stage.showPage({...page,title:'Nouveau nom'});stage.keyDown(key());stage.keyDown(key(true));
  stage.showPage({...page,id:'confirm'});stage.showPage(null);await flush();
  expect(accept).toHaveBeenCalledOnce();expect(stage.options.onForcePause.mock.calls).toEqual([[true],[false]]);
});
test('the graph wheel uses vertical wheel deltas as horizontal research scroll',()=>{
  const stage=stageHost();
  Object.assign(stage,{pageBox:{layout:'research'},regionAt:()=> 'graph',cameraWorldPoint:()=>false,
    globeHit:()=>null,horizontalOffset:()=>20,setHorizontalOffset:vi.fn(),setRegionOffset:vi.fn(),clearHint:vi.fn()});
  const event={deltaMode:0,deltaX:0,deltaY:110,preventDefault:vi.fn(),stopImmediatePropagation:vi.fn()};
  stage.wheel(event);
  expect(event.preventDefault).toHaveBeenCalledOnce();
  expect(stage.setHorizontalOffset).toHaveBeenCalledExactlyOnceWith('graph',130);
  expect(stage.setRegionOffset).not.toHaveBeenCalled();
});
test('messages stack on the left and each message has its own target and dismissal',()=>{
  vi.useFakeTimers();
  try{
    const stage=stageHost(),target=vi.fn(),register=vi.fn(),unregister=vi.fn();
    class Paper extends THREE.Group {
      setBaseTransform(x:number,y:number,z:number){this.position.set(x,y,z);}
    }
    Object.assign(stage,{hudRoot:new THREE.Group(),notices:[],noticeSerial:0,width:1200,height:800,uiScale:1,
      register,unregister,measure:(value:string)=>value.length*8,
      art:{createPiece:({w,h}:{w:number;h:number})=>Object.assign(new Paper(),{userData:{w,h}})}});
    stage.showNotice('Premier');
    stage.showNotice('Second',false,target);
    expect(stage.hudRoot.children).toHaveLength(2);
    expect(stage.hudRoot.children[1].position.y).toBeGreaterThan(stage.hudRoot.children[0].position.y);
    const [piece,control]=register.mock.lastCall!;
    control.onActivate();expect(target).toHaveBeenCalledOnce();control.onSecondary();expect(unregister).toHaveBeenCalledExactlyOnceWith(piece);
    vi.advanceTimersByTime(4000);expect(unregister).toHaveBeenCalledTimes(2);
  }finally{vi.useRealTimers();}
});

function inspector(){
  resetNativeInspectorSession();const world=createWorld(7_271_127,16,16);
  const state:NativeUiState={world,epoch:7_271_127,panel:null,category:'orders',tool:'select',orientation:0,selectedPawnIds:[world.pawns[0]!.id],selectedObjects:[],constructionMaterial:'wood',creationStorage:{priority:2,filters:{wood:true,food:true}},speed:0,hasGame:true,busy:false,saves:[]};
  let page:NativePage|null=null;
  const refresh=()=>{page=buildNativeInspector(state,actions);},noop=()=>{};
  const actions:NativeUiActions={command:vi.fn(async command=>applyCommand(world,command)),panel:noop,category:noop,tool:noop,selectPawn:noop,speed:noop,rotate:noop,material:noop,creationStorage:noop,front:noop,save:noop,exportSave:noop,showPage:next=>{page=next;},refresh,readState:()=>state,clearSelection:()=>{state.selectedPawnIds=[];refresh();},closePage:refresh};
  refresh();return {world,state,actions,refresh,get page(){if(!page)throw Error('Missing inspector');return page;}};
}
const control=(page:NativePage,id:string):NativeControl=>{
  const item=[...page.actions??[],...page.rows.flatMap(row=>row.controls??[])].find(item=>item.id===id);if(!item)throw Error('Missing control '+id);return item;
};
const health=(page:NativePage)=>{const card=page.rows.find(row=>row.card?.type==='health')?.card;if(card?.type!=='health')throw Error('Missing health card');return card;};
test('a retained health card rebinds each medical icon after an unchanged publication',()=>{
  const f=inspector();setNativeInspectorTab('health');f.refresh();
  const control=health(f.page).settings!.find(setting=>setting.id==='care')!.control!.cells![2]!;
  const stage=stageHost(),record={piece:{userData:{nativeId:'card:'+control.id}},hit:{control:undefined}};
  Object.assign(stage,{retainedPagePieces:new Map([['card:'+control.id,record]]),closeControl:()=>({id:'page:close'})});
  stage.rebindPage(f.page);
  expect(record.hit.control).toBe(control);
});
test('closing/reopening Health resets Operations, and direct selection keeps Health with fresh overview',async()=>{
  const f=inspector();setNativeInspectorTab('health');f.refresh();await health(f.page).tabs.operations!.onActivate();expect(health(f.page).tab).toBe('operations');
  await control(f.page,'inspect-tab-close').onActivate();await control(f.page,'pawn-tab-health').onActivate();expect(health(f.page).tab).toBe('overview');
  await health(f.page).tabs.operations!.onActivate();f.state.selectedPawnIds=[f.world.pawns[1]!.id];f.refresh();expect(f.page.inspectTab?.id).toBe('health');expect(health(f.page).tab).toBe('overview');
});
test('a closed inspector starts without its previous tab and a saved control cannot command a different selection',async()=>{
  const f=inspector(),oldDraft=control(f.page,'draft-pawn');setNativeInspectorTab('health');f.refresh();await health(f.page).tabs.operations!.onActivate();
  f.page.onClose!();f.state.selectedPawnIds=[f.world.pawns[0]!.id];f.refresh();expect(f.page.inspectTab).toBeUndefined();
  const before=JSON.stringify(f.world);f.state.selectedPawnIds=[f.world.pawns[1]!.id];await oldDraft.onActivate();expect(f.actions.command).not.toHaveBeenCalled();expect(JSON.stringify(f.world)).toBe(before);
});
test('empty selection by another input path closes the primary tab too',()=>{
  const f=inspector();setNativeInspectorTab('bio');f.refresh();expect(f.page.inspectTab?.id).toBe('bio');
  f.state.selectedPawnIds=[];f.refresh();f.state.selectedPawnIds=[f.world.pawns[0]!.id];f.refresh();expect(f.page.inspectTab).toBeUndefined();
});

test('a covered window retains its scroll and pause until it is removed',()=>{
  const stage=stageHost();
  const main:NativePage={id:'menu',title:'Menu',rows:[],forcePause:true};
  const child:NativePage={id:'info',title:'Information',rows:[],modal:true,
    onClose:()=>stage.showWindowStack([main])};
  stage.showWindowStack([main]);stage.scroll=32;
  stage.showWindowStack([main,child]);stage.scroll=64;
  expect(stage.options.onForcePause.mock.calls).toEqual([[true]]);
  stage.keyDown({key:'Escape',preventDefault:vi.fn(),stopImmediatePropagation:vi.fn()});
  expect(stage.page).toBe(main);expect(stage.scroll).toBe(32);
  expect(stage.options.onForcePause.mock.calls).toEqual([[true]]);
  stage.showWindowStack([]);
  expect(stage.options.onForcePause.mock.calls).toEqual([[true],[false]]);
});
