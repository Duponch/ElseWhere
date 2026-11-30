import {Group} from 'three/webgpu';
import {NativeStage} from '../src/ui3d/NativeStage';
import {NativeHoverPreview} from '../src/ui3d/native-hover-preview';
import type {NativePage} from '../src/ui3d/native-contract';

/** Unit tests of input/ink deliberately bypass WebGPU initialization. */
export function nativeStageDouble() {
 const stage=Object.create(NativeStage.prototype);
 const surface={
  page:null as NativePage|null,z:.18,pageGroup:new Group(),pageControls:[],pagePieces:[],
  retainedPagePieces:new Map(),pagePieceIds:new Set(),scroll:0,graphX:0,paletteX:0,setupDetailsX:0,
  regionOffsets:{navigation:0,details:0,graph:0,toolbar:0},
 };
 Object.assign(stage,{
  hudRoot:new Group(),toolsDock:new Group(),moving:new Set(),hits:new Map(),
  hoverPreview:new NativeHoverPreview(message=>stage.options.onError(message)),
  emptySurface:surface,surface,topSurface:surface,windowSurfaces:new Map(),
  surfaceOwners:new WeakMap([[surface.pageGroup,surface]]),
 });
 for(const name of [
  'retainedPagePieces','pageSignature','pageContent','regionGroups','page','pageBox','pageGroup','pageControls','pagePieces','pageBackdrop','scroll','maxScroll',
  'regionOffsets','graphX','paletteX','setupDetailsX','focusIndex','globe','textEntityRevision','inkTextEntities','semanticInk','textLexicon',
 ]){
  Object.defineProperty(stage,name,{
   get(){return stage.surface[name];},
   set(value){
    const current=stage.surface;
    if(name==='page'){
     if(current.page)stage.windowSurfaces.delete(current.page.id);
     if(value)stage.windowSurfaces.set(value.id,current);
     stage.inputFloor=value?.modal?current:undefined;
     stage.cameraProtected=!!value?.modal;
    }
    if(name==='pageGroup')stage.surfaceOwners.set(value,current);
    current[name]=value;
   },
  });
 }
 return stage;
}
