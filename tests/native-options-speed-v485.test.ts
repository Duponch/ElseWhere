import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {describe,expect,it} from 'vitest';
import {parseAst} from 'rolldown/parseAst';
import {createNativeFrontMenu} from '../src/ui3d/native-front';
import {NativeDialogPause} from '../src/ui3d/native-dialog-pause';
import {NativeWindowStack,nativeWindowLayer} from '../src/ui3d/native-window-stack';
import {nativeStageDouble} from './native-stage-double';
import type {FrontMenu,FrontMenuOptions} from '../src/ui/front-menu';
import type {NativeControl,NativePage} from '../src/ui3d/native-contract';

// Execute the actual main integration functions without importing its browser
// bootstrap, renderer, simulation or workers. No copy of their guard logic.
const mainText=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8'),main=parseAst(mainText,{lang:'ts'},'src/main.ts');
function declaration(name:string){
 const node=main.body.find(node=>node.type==='FunctionDeclaration'&&node.id?.name===name);
 if(!node||node.type!=='FunctionDeclaration')throw Error('Missing main function '+name);return mainText.slice(node.start,node.end);
}
const variable=(name:string)=>main.body.flatMap(node=>node.type==='VariableDeclaration'?node.declarations:[]).find(node=>node.id.type==='Identifier'&&node.id.name===name)?.init;
const options=variable('frontOptions');
if(options?.type!=='ObjectExpression')throw Error('Missing actual frontOptions initializer');
const resume=options.properties.find(node=>node.type==='Property'&&node.key.type==='Identifier'&&node.key.name==='onResume');
if(resume?.type!=='Property')throw Error('Missing actual frontOptions.onResume');
const backToMenu=options.properties.find(node=>node.type==='Property'&&node.key.type==='Identifier'&&node.key.name==='onReturnToGameMenu');
if(backToMenu?.type!=='Property')throw Error('Missing actual frontOptions.onReturnToGameMenu');
const front=variable('frontMenu');
const showFront=front?.type==='ConditionalExpression'&&front.consequent.type==='CallExpression'&&front.consequent.arguments[1];
if(!showFront||showFront.type!=='ArrowFunctionExpression')throw Error('Missing actual native front presentation callback');
const selected=['pauseForMenu','openNativeOptions','openFront','setPanel','presentNativeWindows','changeSpeed'].map(declaration).join('\n');
const source=stripTypeScriptTypes(`(function(dependencies:any){
let frontMenu,currentPanel='menu',menuResumeSpeed,currentSpeed=dependencies.speed,lastSpeed=1;
let snapshot={},campaignOnly,simulationStopped=false,replacingWorld=false,graphicsFault=false,currentTool='select',nativeCustomPage,nativeToolPalette;
const waitingRequests=new Set(),speedRequests=[],panelChanges=[],cancelNativeOrderPage=()=>{},resetNativePanelSession=()=>{},applyTool=()=>{},syncStorageButtons=()=>{},prepareWorld=async()=>{};
let nativeGameOptions=false,nativeBaseTab;
const nativeBaseInspector=undefined,nativeHud=undefined,nativeGuidance=undefined,launchProgress=undefined,paintLaunch=()=>{},syncNativeGuidance=()=>{};
const stage=dependencies.stage;
const nativeUi={setPanel:value=>panelChanges.push(value),setFrontVisible:()=>{},showPage:page=>stage.showPage(page),showWindowStack:pages=>stage.showWindowStack(pages)};
const renderer={cancelDesignation:()=>{}},orderMenu={close:()=>{}},menuTransition=Promise.resolve(),campaignState=()=>snapshot;
const nativeWindows=dependencies.nativeWindows,nativeWindowLayer=dependencies.nativeWindowLayer;
const refreshNativeUi=()=>{
 nativeBaseTab=currentPanel==='menu'?dependencies.pausePage:undefined;
 presentNativeWindows(nativeBaseTab);
};
const session={hasWorld:true,busy:false,refreshSaves:async()=>{}},deferredResumeGuard={held:dependencies.held,capture:()=>0,allows:()=>!dependencies.held};
const client={cancelShipCountdown298:()=>{},setSpeed:async(speed,options)=>{currentSpeed=speed;speedRequests.push({speed,options});}},attempt=async action=>action();
const nativeDialogPause=new dependencies.NativeDialogPause({capture:()=>({speed:currentSpeed,canResume:()=>!dependencies.held}),setSpeed:client.setSpeed,onError:error=>{throw error;}});
stage.options={onForcePause:active=>nativeDialogPause.set(active)};
// The speed sound cue (audio coverage of 22 November) stays silent here.
const clockCue=()=>({kind:'clock',pitch:1}),audio={playInterface:()=>{}};
${selected}
const actualResume=${mainText.slice(resume.value.start,resume.value.end)};
const actualBack=${mainText.slice(backToMenu.value.start,backToMenu.value.end)};
const actualShowFront=${mainText.slice(showFront.start,showFront.end)};
const settled=()=>nativeDialogPause.whenSettled();
return {bind:menu=>{frontMenu=menu;refreshNativeUi();},open:async()=>{await openNativeOptions();await settled();},openFront:async page=>{await openFront(page);await settled();},showFront:actualShowFront,settled,backToMenu:actualBack,resumePause:async()=>{setPanel(null);await settled();},resume:actualResume,speed:changeSpeed,
 get state(){return {currentPanel,currentSpeed,menuResumeSpeed};},speedRequests,panelChanges,block:()=>waitingRequests.add(1)};
})`,{mode:'transform'});
interface Integration {bind(menu:FrontMenu):void;open():Promise<void>;openFront(page:'home'|'load'|'create'):Promise<void>;showFront(page:NativePage|null,origin:'game'|'home'):void;settled():Promise<void>;backToMenu():void;resumePause():Promise<void>;resume():Promise<void>;speed(value:number,token?:unknown):Promise<void>;state:{currentPanel:string|null;currentSpeed:number;menuResumeSpeed:number|undefined};speedRequests:{speed:number;options?:unknown}[];panelChanges:(string|null)[];block():void}
function fixture(speed=0,held=false){
 const noPaint=()=>{},stage=nativeStageDouble();
 Object.assign(stage,{forcePaused:false,cancelPress:noPaint,hover:noPaint,clearHint:noPaint,closeDropdown:noPaint,finishEdit:noPaint,closeFloatMenu:noPaint,retirePagePieces:noPaint,syncWindowPresentation:noPaint,
  paintPage:(page:NativePage)=>{stage.surface.page=page;}});
 const pausePage:NativePage={id:'menu',title:'Menu',forcePause:true,rows:[]};
 const runtime=Function('return (\n'+source.trim().replace(/;$/u,'')+'\n);')()({speed,held,stage,pausePage,nativeWindows:new NativeWindowStack(),nativeWindowLayer,NativeDialogPause}) as Integration;
 const yes=()=>true,no=()=>false,noop=async()=>{};
 const options:FrontMenuOptions={onStart:noop,onLoad:noop,onResume:runtime.resume,getTexturesEnabled:yes,onTexturesEnabledChange:yes,getGroundGrassEnabled:yes,onGroundGrassEnabledChange:yes,getDioramaEnabled:yes,onDioramaEnabledChange:yes,getRoomEnabled:yes,onRoomEnabledChange:yes,getLightingSettings:()=>({sun:1,moon:1,ambientEnabled:false,ambient:1,ambientNight:.5,ambientTint:0}),onLightingSettingsChange:yes,getSoundEnabled:no,onSoundEnabledChange:yes,getSoundVolume:()=>0,onSoundVolumeChange:yes,onTestSound:noop,getMusicEnabled:no,onMusicEnabledChange:yes,getMusicVolume:()=>0,onMusicVolumeChange:yes,getSaves:()=>[],getTestColonies:async()=>[],onLoadTest:noop,onImport:noop};
 options.onReturnToGameMenu=runtime.backToMenu;
 let page:NativePage|null=null;const menu=createNativeFrontMenu(options,(next,origin)=>{page=next;runtime.showFront(next,origin);});runtime.bind(menu);
 const click=async(id:string)=>{const control:NativeControl|undefined=[...(page?.actions??[]),...(page?.rows.flatMap(row=>row.controls??[])??[])].find(c=>c.id===id);if(!control)throw Error('Missing real front control '+id);expect(control.disabled).not.toBe(true);await control.onActivate();};
 return {runtime,menu,click,get page(){return page;}};
}

describe('native Options close → actual main speed integration V485',()=>{
 it('releases the hidden menu owner so a subsequent HUD speed callback is accepted',async()=>{
  const f=fixture();await f.runtime.open();expect(f.page?.id).toBe('front-options');
  expect(f.menu.isGameOverlay()).toBe(true);await f.click('front-back');expect(f.runtime.state.currentPanel).toBe('menu');await f.runtime.resumePause();
  expect(f.menu.isOpen()).toBe(false);expect(f.page).toBeNull();
  await f.runtime.speed(1);expect(f.runtime.state.currentPanel).toBeNull();expect(f.runtime.state.currentSpeed).toBe(1);
  expect(f.runtime.speedRequests.at(-1)?.speed).toBe(1);
 });
 it('restores the captured speed once after Options instead of retaining a hidden pause lock',async()=>{
  const f=fixture(3);await f.runtime.open();expect(f.runtime.state.currentSpeed).toBe(0);
  await f.click('front-back');expect(f.runtime.speedRequests.map(r=>r.speed)).toEqual([0]);expect(f.runtime.state.currentPanel).toBe('menu');await f.runtime.resumePause();
  expect(f.runtime.speedRequests.map(r=>r.speed)).toEqual([0,3]);expect(f.runtime.state.menuResumeSpeed).toBeUndefined();expect(f.runtime.state.currentPanel).toBeNull();
 });
 it('keeps the deferred pause guard on resume and retains the explicit speed token afterward',async()=>{
  const f=fixture(3,true);await f.runtime.open();await f.click('front-back');await f.runtime.resumePause();
  expect(f.runtime.state.currentSpeed).toBe(0);expect(f.runtime.speedRequests.every(r=>r.speed===0)).toBe(true);
  const token={fixture:'actual-explicit-threat-token'};await f.runtime.speed(6,token);
  expect(f.runtime.speedRequests.at(-1)).toEqual({speed:6,options:{explicit:true,token}});
 });
 it('does not weaken pending-request admission while closing the native front menu',async()=>{
  const f=fixture();await f.runtime.open();await f.click('front-back');await f.runtime.openFront('home');expect(f.menu.isGameOverlay()).toBe(false);f.runtime.block();const before=f.runtime.speedRequests.length;
  await f.click('resume');expect(f.menu.isOpen()).toBe(true);expect(f.runtime.speedRequests).toHaveLength(before);
  expect(f.page?.rows.find(row=>row.id==='front-error')?.label).toContain('Chargez une colonie validée');
 });
 it('opening Load from the pause menu keeps the map origin and the original pause through its close',async()=>{
  const f=fixture(6);await f.runtime.openFront('load');expect(f.page?.id).toBe('front-load');expect(f.menu.isGameOverlay()).toBe(true);
  expect(f.runtime.state.currentSpeed).toBe(0);expect(f.runtime.state.menuResumeSpeed).toBeUndefined();
  f.page?.onClose?.();expect(f.menu.isOpen()).toBe(false);expect(f.runtime.state.currentPanel).toBe('menu');expect(f.runtime.speedRequests.map(r=>r.speed)).toEqual([0]);
  await f.runtime.resumePause();expect(f.runtime.speedRequests.map(r=>r.speed)).toEqual([0,6]);
 });
});
