import {afterEach,expect,test,vi} from 'vitest';
import {nativeStageDouble} from './native-stage-double';
import type {NativePage} from '../src/ui3d/native-contract';

afterEach(()=>vi.unstubAllGlobals());

function detachedLayout(){
 const stage=nativeStageDouble(),fonts={status:'loaded',ready:Promise.resolve()};
 vi.stubGlobal('document',{fonts});
 const page:NativePage={id:'work',title:'Travail',layout:'table',rows:[{id:'one',label:'Construire'}]};
 Object.assign(stage,{
  stats:{rebuilds:0},width:1440,height:1000,displayScale:1,bottomDockHeight:100,options:{},
  frontVisible:false,composingStack:true,textFontRevision:0,
  measure:(text:string,size:number)=>text.length*size/2,
  prewarmSlice:{deadline:0,painted:false},
  prewarmPageMemo:{ready:fonts.ready,fontRevision:0,bySize:new Map(),boldBySize:new Map()},
 });
 Object.assign(stage.surface,{page,textEntityRevision:0,semanticInk:new Map()});
 const beforePaint=new Error('Before painting the detached layout');
 stage.surface.pageGroup.scale.setScalar=()=>{throw beforePaint;};
 const layout=()=>{
  expect(()=>stage.rebuildPage(true)).toThrow(beforePaint);
  return stage.surface.pageBox;
 };
 return {stage,fonts,page,layout};
}

test('a detached slice reuses its layout until the viewport or page ink changes',()=>{
 const {stage,page,layout}=detachedLayout(),first=layout();
 expect(layout()).toBe(first);
 stage.width=980;
 const resized=layout();
 expect(resized).not.toBe(first);
 expect(layout()).toBe(resized);
 page.rows[0]!.label='Travail de construction';
 expect(layout()).not.toBe(resized);
});

test('a pending or replaced font load and a visible rebuild bypass the detached layout',()=>{
 const {stage,fonts,layout}=detachedLayout(),first=layout();
 const ready=fonts.ready;
 fonts.status='loading';
 expect(layout()).not.toBe(first);
 fonts.status='loaded';
 fonts.ready=Promise.resolve();
 expect(layout()).not.toBe(first);
 fonts.ready=ready;
 expect(layout()).toBe(first);
 stage.textFontRevision++;
 expect(layout()).not.toBe(first);
 stage.textFontRevision--;
 stage.prewarmSlice=undefined;
 expect(layout()).not.toBe(first);
});
