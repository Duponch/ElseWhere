import {afterEach,expect,test,vi} from 'vitest';
import * as THREE from 'three/webgpu';
import {createWorld} from '../src/sim/engine';
import type {Structure} from '../src/sim/types';
import {DEFAULT_GRAPHICS_STYLE_PREFERENCES,effectiveGraphicsStylePreferences,normalizeGraphicsStylePreferences,parseGraphicsStylePreferences,type GraphicsStylePreferences} from '../src/ui3d/native-preferences';
import {FACE_MASK_MIDDLE_AMPLITUDE,physicalFaceMaskAxis} from '../src/render/surfaces/PhysicalFaceMask';
import {paintedSurfaceAtlasPixels} from '../src/render/painted-surface-atlas';
import {humanTailoringPixels} from '../src/render/human-tailoring';
import {mechanicalSurfacePixels} from '../src/render/mechanical-surface-art';
import {naturalSurfaceArtworkPixels} from '../src/render/natural-surface-art';
import {createAnimalCoatPixels} from '../src/render/animal-surface-paint';
import {bindPersonalizedTexture,personalizedPixelMode} from '../src/render/texture-personalization';
import {GraphicsStyleContext} from '../src/render/graphics-style';
import {readWallGrid,emitWallFaces,WALL_PAPER_REFERENCE} from '../src/render/wall-network';
import {WALL_APPLIANCE_BOTTOM,WALL_APPLIANCE_TOP} from '../src/render/wall-appliance';
import {createNativeFrontMenu} from '../src/ui3d/native-front';
import type {FrontMenuOptions} from '../src/ui/front-menu';
import type {NativeControl,NativePage} from '../src/ui3d/native-contract';

afterEach(()=>{vi.unstubAllGlobals();});

test('the two paint layers are independent: base off keeps the drawings over flat colours through the Pastel graph',()=>{
  const gouache:GraphicsStylePreferences={...DEFAULT_GRAPHICS_STYLE_PREFERENCES,style:'origami'};
  expect(effectiveGraphicsStylePreferences(gouache,true)).toBe(gouache);
  expect(effectiveGraphicsStylePreferences({...gouache,personalizedTextures:false},false).style).toBe('default');
  expect(effectiveGraphicsStylePreferences(gouache,false)).toEqual({...gouache,style:'default'});
  expect(effectiveGraphicsStylePreferences(DEFAULT_GRAPHICS_STYLE_PREFERENCES,false)).toBe(DEFAULT_GRAPHICS_STYLE_PREFERENCES);
  expect([[true,true],[false,true],[true,false],[false,false]].map(([drawings,base])=>personalizedPixelMode(drawings!,base!))).toEqual(['full','neutral','drawings','neutral']);
});

test('tree fill imperfection is a persisted independent preference, on by default and for older records',()=>{
  expect(DEFAULT_GRAPHICS_STYLE_PREFERENCES.treeFillImperfection).toBe(true);
  expect(parseGraphicsStylePreferences(JSON.stringify({style:'origami',contourImperfection:.4})).treeFillImperfection).toBe(true);
  const off=normalizeGraphicsStylePreferences({style:'origami',contourImperfection:.4,treeFillImperfection:false});
  expect(off).toMatchObject({treeFillImperfection:false,contourImperfection:.4});
  expect(parseGraphicsStylePreferences(JSON.stringify(off))).toEqual(off);
  const context=new GraphicsStyleContext();
  context.update(off);expect(context.treeContourImperfection).toBe(0);expect(context.treeContour.value).toBe(0);expect(context.contour.value).toBeCloseTo(.4,10);
  context.update({...off,treeFillImperfection:true});expect(context.treeContourImperfection).toBeCloseTo(.4,10);expect(context.treeContour.value).toBeCloseTo(.4,10);
});

test('drawings-only pixels: the same marks over a flat neutral pigment, no base grain, exact texture sizes',()=>{
  const full=paintedSurfaceAtlasPixels(true),neutral=paintedSurfaceAtlasPixels(false),drawn=paintedSurfaceAtlasPixels(true,'drawings');
  expect(drawn.length).toBe(full.length);expect(paintedSurfaceAtlasPixels(true,'drawings')).toBe(drawn);
  // Historical generic grain area becomes flat white; authored tiles keep their marks.
  for(let i=0;i<96*96;i+=97)expect(drawn[(Math.floor(i/96)*512+i%96)*4]).toBe(255);
  let marks=0;for(let i=0;i<drawn.length;i+=4){expect(drawn[i+3]).toBe(full[i+3]);if(drawn[i]!<250)marks++;expect(Math.abs(drawn[i]!-Math.round(255*Math.sqrt(drawn[i+3]!/255)))).toBeLessThanOrEqual(4);}
  expect(marks).toBeGreaterThan(1000);expect(neutral).not.toBe(drawn);
  const human=humanTailoringPixels(true,'drawings'),humanFull=humanTailoringPixels(true);
  let humanMarks=0;for(let i=0;i<human.length;i+=4){expect(human[i+1]).toBe(humanFull[i+1]);if(human[i]!<250)humanMarks++;}
  expect(humanMarks).toBeGreaterThan(100);
  const mechanical=mechanicalSurfacePixels(true,'drawings');expect(mechanical.length).toBe(mechanicalSurfacePixels(true).length);
  expect(new Set(Array.from({length:mechanical.length/4},(_,i)=>mechanical[i*4])).has(255)).toBe(true);
  const natural=naturalSurfaceArtworkPixels(undefined,true,'drawings');expect(natural.length).toBe(naturalSurfaceArtworkPixels(undefined,true).length);
  expect(Math.max(...natural.filter((_,i)=>i%4===0))).toBe(255);
  const coat=createAnimalCoatPixels('short',true,true),plain=createAnimalCoatPixels('short',false,true);
  // No ink: the flat coat factor is uniform, the panels keep their weights.
  expect(new Set(Array.from({length:plain.length/4},(_,i)=>plain[i*4+3])).size).toBe(1);
  expect(coat.some((value,i)=>i%4===3&&value!==plain[i])).toBe(true);
});

test('a personalized texture swaps to its drawings-only pixels when the base paint is switched off',()=>{
  const context=new GraphicsStyleContext(),map=new THREE.DataTexture(new Uint8Array(4),1,1,THREE.RGBAFormat);
  const full=new Uint8Array([1,1,1,1]),neutral=new Uint8Array([2,2,2,2]),drawn=new Uint8Array([3,3,3,3]);
  const release=bindPersonalizedTexture(context,map,(_enabled,mode)=>mode==='full'?full:mode==='neutral'?neutral:drawn);
  expect(map.image.data).toBe(full);
  context.setBasePaint(false);expect(context.basePaint).toBe(false);expect(map.image.data).toBe(drawn);
  context.update({...context.preferences,personalizedTextures:false});expect(map.image.data).toBe(neutral);
  context.update({...context.preferences,personalizedTextures:true});expect(map.image.data).toBe(drawn);
  context.setBasePaint(true);expect(map.image.data).toBe(full);
  release();map.dispose();
});

test('the paper mask keeps one world scale per axis: equal borders, square faces unchanged, continuous bands',()=>{
  const R=1;
  // Square face: identity.
  for(const x of [0,.1,.37,.5,.81,1])expect(physicalFaceMaskAxis(x,R,R)).toBeCloseTo(x,10);
  // Long face: both ends keep the square scale, so a border of b metres stays b metres.
  for(const L of [1.7,2,3.3,7.4]){
    for(const x of [0,.05,.2,.45])expect(physicalFaceMaskAxis(x,L,R)).toBeCloseTo(x/R,10);
    for(const x of [0,.05,.2,.45])expect(physicalFaceMaskAxis(L-x,L,R)).toBeCloseTo(1-x/R,10);
    let previous=physicalFaceMaskAxis(0,L,R);
    for(let i=1;i<=2000;i++){
      const x=L*i/2000,value=physicalFaceMaskAxis(x,L,R);
      expect(Math.abs(value-previous)).toBeLessThan(L/2000/R*1.6+1e-9);
      if(x>R/2+1e-9&&x<L-R/2-1e-9)expect(Math.abs(value-.5)).toBeLessThanOrEqual(FACE_MASK_MIDDLE_AMPLITUDE+1e-9);
      previous=value;
    }
  }
  for(const L of [.48,.72,1]){
    expect(physicalFaceMaskAxis(.1,L,1.6)).toBeCloseTo(.1/1.6,10);
    expect(physicalFaceMaskAxis(L/2,L,1.6)).toBeCloseTo(.5,10);
    expect(physicalFaceMaskAxis(L-.1,L,1.6)).toBeCloseTo(1-.1/1.6,10);
  }
});

function wallFixture(kind:'vent'|'door'){
  const world=createWorld(17,16,16),structures:Structure[]=[];
  for(let x=2;x<=12;x++)structures.push(x===7?{id:100,kind,x,z:7,orientation:0,footprint:'standard',material:kind==='door'?'wood':'steel',...(kind==='vent'?{vent:{open:true}}:{door:{open:false,holdOpen:false,forbidden:false,changedAt:0,from:0,closeAt:null}})} as Structure
    :{id:100+x,kind:'wall',x,z:7,orientation:0,footprint:'standard',material:'wood'});
  world.structures=structures;
  return readWallGrid(world,false);
}
function sideRuns(grid:ReturnType<typeof wallFixture>){
  const faces=emitWallFaces(grid,()=>true,0,0,16,16),runs:{y0:number;y1:number;s:number[];length:number}[]=[];
  for(let t=0;t<faces.triangles;t++){
    const n=t*9;if(faces.normal[n+2]!==1)continue;
    const corners=[0,1,2].map(c=>({y:faces.position[t*9+c*3+1]!,s:faces.paper[t*12+c*4]!,length:faces.paper[t*12+c*4+1]!}));
    runs.push({y0:Math.min(...corners.map(c=>c.y)),y1:Math.max(...corners.map(c=>c.y)),s:corners.map(c=>c.s),length:corners[0]!.length});
  }
  return runs;
}

test('a wall appliance keeps the wall paper continuous and only frames the visible opening',()=>{
  const runs=sideRuns(wallFixture('vent'));
  const below=runs.filter(r=>r.y1<=WALL_APPLIANCE_BOTTOM+1e-9),opening=runs.filter(r=>r.y0>=WALL_APPLIANCE_BOTTOM-1e-9&&r.y1<=WALL_APPLIANCE_TOP+1e-9),above=runs.filter(r=>r.y0>=WALL_APPLIANCE_TOP-1e-9);
  // One paper run of the whole 11-cell wall under and over the unit: no border at its cell.
  for(const band of [below,above]){expect(band.length).toBeGreaterThan(0);expect(band.every(r=>r.length===11)).toBe(true);}
  // In the opening band the wall stops at the unit: two runs of five cells, ending at the opening.
  expect(new Set(opening.map(r=>r.length))).toEqual(new Set([5]));
  expect(WALL_PAPER_REFERENCE).toBeGreaterThan(0);
});

test('a doorway lintel continues the wall paper above the opening; the jambs stay true edges',()=>{
  const runs=sideRuns(wallFixture('door')),lintel=runs.filter(r=>r.y0>=2.1),low=runs.filter(r=>r.y0<1e-9);
  expect(lintel.length).toBeGreaterThan(0);expect(lintel.every(r=>r.length===11)).toBe(true);
  expect(new Set(low.map(r=>r.length))).toEqual(new Set([5]));
});

function optionsFixture(){
  vi.stubGlobal('window',{});
  let settings:GraphicsStylePreferences={...DEFAULT_GRAPHICS_STYLE_PREFERENCES,style:'origami'},textures=true,page:NativePage|undefined;
  const yes=()=>true,no=()=>false,noop=async()=>{};
  const change=vi.fn((value:GraphicsStylePreferences)=>{settings=normalizeGraphicsStylePreferences(value);return true;});
  const texturesChange=vi.fn((value:boolean)=>{textures=value;return true;});
  const options:FrontMenuOptions={onStart:noop,onLoad:noop,onResume:noop,
    getGraphicsStylePreferences:()=>({...settings}),onGraphicsStylePreferencesChange:change,
    getTexturesEnabled:()=>textures,onTexturesEnabledChange:texturesChange,getGroundGrassEnabled:yes,onGroundGrassEnabledChange:yes,
    getDioramaEnabled:yes,onDioramaEnabledChange:yes,getRoomEnabled:yes,onRoomEnabledChange:yes,
    getLightingSettings:()=>({sun:1,moon:1,ambientEnabled:false,ambient:1,ambientNight:.5,ambientTint:0}),onLightingSettingsChange:yes,
    getSoundEnabled:no,onSoundEnabledChange:yes,getSoundVolume:()=>.5,onSoundVolumeChange:yes,onTestSound:noop,
    getMusicEnabled:yes,onMusicEnabledChange:yes,getMusicVolume:()=>.5,onMusicVolumeChange:yes,
    getSaves:()=>[],getTestColonies:async()=>[],onLoadTest:noop,onImport:noop};
  const menu=createNativeFrontMenu(options,next=>{page=next??undefined;});menu.showOptions!();
  const control=(id:string):NativeControl=>{const value=[...page!.rows.flatMap(row=>row.controls??[]),...(page!.actions??[])].find(value=>value.id===id);if(!value)throw Error('Missing '+id);return value;};
  return {control,click:async(id:string)=>control(id).onActivate(),get page(){return page!;},get settings(){return settings;},get textures(){return textures;},change,texturesChange};
}

test('Graphismes shows the two paint layers side by side and the tree fill switch under the fill imperfection',async()=>{
  const f=optionsFixture();await f.click('option-section-graphics');
  const ids=f.page.rows.map(row=>row.id),style=ids.indexOf('graphics-style');
  expect(ids.slice(style,style+3)).toEqual(['graphics-style','textures','graphics-personalized-textures']);
  expect(f.page.rows.find(row=>row.id==='textures')!.label).toBe('Peinture de base des modèles');
  expect(ids.indexOf('origami-tree-fill')).toBe(ids.indexOf('origami-contourImperfection')+1);
  await f.click('textures');expect(f.texturesChange).toHaveBeenCalledExactlyOnceWith(false);expect(f.settings.personalizedTextures).toBe(true);
  await f.click('origami-tree-fill');expect(f.settings).toEqual({...DEFAULT_GRAPHICS_STYLE_PREFERENCES,style:'origami',treeFillImperfection:false});
});
