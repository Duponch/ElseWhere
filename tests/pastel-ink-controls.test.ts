import {expect,test,vi} from 'vitest';
import {stubReferenceBakeToSink,stubResidentPaintToSink,stubCheckpointPaintToSink,stubReplayCheckpointMaskR8} from './fixtures/reference-paint-bake-stub';
vi.mock('../src/render/origami/reference-paint-library',async importOriginal=>({...await importOriginal<typeof import('../src/render/origami/reference-paint-library')>(),bakeReferencePaintLayersToSink:stubReferenceBakeToSink}));
vi.mock('../src/render/origami/reference-resident-paint-library',async importOriginal=>({...await importOriginal<typeof import('../src/render/origami/reference-resident-paint-library')>(),bakeResidentPaintToSink:stubResidentPaintToSink}));
vi.mock('../src/render/origami/checkpoint-paint-baker',async importOriginal=>({...await importOriginal<typeof import('../src/render/origami/checkpoint-paint-baker')>(),bakeCheckpointPaintToSink:stubCheckpointPaintToSink,replayCheckpointMaskR8:stubReplayCheckpointMaskR8}));
import * as THREE from 'three/webgpu';
import {GraphicsStyleContext} from '../src/render/graphics-style';
import {referenceEdgeVisuals} from '../src/render/origami/reference-edges';
import {
 DEFAULT_GRAPHICS_STYLE_PREFERENCES as defaults,DEFAULT_PASTEL_STYLE_CONTROLS,ORIGAMI_STYLE_CONTROLS,PASTEL_STYLE_CONTROL_KEYS,activeStyleControls,effectiveGraphicsStylePreferences,graphicsStylePipelineKey,normalizeGraphicsStylePreferences,
 pastelEffectsActive,pastelInkActive,pastelPaperActive,pastelReliefActive,pastelWearActive,requiresGraphicsStyleRebuild,strokeTableControls,styleLineAlpha,type GraphicsStylePreferences,
} from '../src/ui3d/native-preferences';

const pastel=(controls:Partial<typeof DEFAULT_PASTEL_STYLE_CONTROLS>={}):GraphicsStylePreferences=>normalizeGraphicsStylePreferences({...defaults,style:'default',pastel:{...DEFAULT_PASTEL_STYLE_CONTROLS,...controls}});
const gouache=(extra:Partial<GraphicsStylePreferences>={}):GraphicsStylePreferences=>normalizeGraphicsStylePreferences({...defaults,style:'origami',...extra});

test('Pastel keeps its own contour values, clamped, and starts with no ink',()=>{
 const plain=normalizeGraphicsStylePreferences({...defaults});
 expect(plain.pastel).toBeUndefined();
 expect(activeStyleControls(plain)).toEqual(DEFAULT_PASTEL_STYLE_CONTROLS);
 expect(pastelInkActive(plain)).toBe(false);
 const raised=normalizeGraphicsStylePreferences({...defaults,pastel:{blackEdges:5,edgeWidth:'large',strokeImperfection:-1}});
 expect(raised.pastel).toEqual({...DEFAULT_PASTEL_STYLE_CONTROLS,blackEdges:1,strokeImperfection:0});
 // Gouache keeps reading its flat fields even when Pastel has its own set.
 expect(activeStyleControls({...raised,style:'origami'}).blackEdges).toBe(defaults.blackEdges);
 expect(pastelInkActive({...raised,style:'origami'})).toBe(false);
 expect(pastelInkActive(raised)).toBe(true);
 // Gouache without base paint borrows the Pastel graph, never Pastel's ink.
 const borrowed=effectiveGraphicsStylePreferences({...raised,style:'origami'},false);
 expect(borrowed.style).toBe('default');expect(borrowed).not.toHaveProperty('pastel');expect(pastelInkActive(borrowed)).toBe(false);
 expect(effectiveGraphicsStylePreferences(raised,false)).toBe(raised);
});

test('the ink opacity of a control set matches the renderer edge visuals',()=>{
 for(const [edges,wear,contourImperfection,blackEdges] of [[0,0,0,0],[.65,.75,.6,0],[.65,.75,.6,.45],[0,0,0,.79],[.015,0,0,0],[.03,0,0,0],[1,1,1,.2]] as const){
  const visuals=referenceEdgeVisuals(edges,wear,contourImperfection);
  expect(styleLineAlpha({edges,wear,contourImperfection,blackEdges})).toBe(Math.max(visuals.showLines?visuals.lineOpacity:0,blackEdges));
 }
});

test('only raised Pastel ink adds a feature boundary, and stroke tables follow it',()=>{
 expect(graphicsStylePipelineKey(pastel())).toBe(graphicsStylePipelineKey({...defaults,style:'default'}));
 expect(graphicsStylePipelineKey(pastel({blackEdges:.3}))).toBe('surface:relief:wear:pastel-ink');
 expect(graphicsStylePipelineKey(pastel({edges:.5}))).toBe('surface:relief:wear:pastel-ink');
 expect(graphicsStylePipelineKey({...pastel({blackEdges:.3}),style:'origami'})).toBe('surface:relief:wear');
 expect(requiresGraphicsStyleRebuild(pastel(),pastel({blackEdges:.3}))).toBe(true);
 expect(requiresGraphicsStyleRebuild(pastel({blackEdges:.3}),pastel({blackEdges:.9,edgeWidth:3}))).toBe(false);
 // Without Pastel ink, a style switch never restages the prepared stroke tables.
 const wide={...pastel({edgeWidth:4,strokeImperfection:.9}),edgeWidth:2,strokeImperfection:.3};
 expect(strokeTableControls(wide)).toEqual({edgeWidth:2,strokeImperfection:.3});
 expect(strokeTableControls({...wide,style:'origami'})).toEqual({edgeWidth:2,strokeImperfection:.3});
 expect(strokeTableControls({...wide,pastel:{...wide.pastel!,blackEdges:.5}})).toEqual({edgeWidth:4,strokeImperfection:.9});
});

test('the shared ink uniforms follow the active style and leave Gouache unchanged',()=>{
 const context=new GraphicsStyleContext(gouache());
 const read=()=>({stroke:context.strokeEncoding.value,line:context.lineOpacity.value,black:context.blackEdges.value,width:context.edgeWidth.value,irregularity:context.strokeImperfection.value,brush:context.brushColor.value.getHex(),lineColor:context.lineColor.value.getHex(),span:context.contourSpan.value,wear:context.wearOpacity.value});
 const original=read();
 expect(original).toMatchObject({stroke:1,line:defaults.blackEdges,black:defaults.blackEdges,width:defaults.edgeWidth,irregularity:defaults.strokeImperfection,brush:0x241c18});
 // A Pastel set stored next to Gouache never changes the Gouache picture.
 context.update({...gouache(),pastel:{...DEFAULT_PASTEL_STYLE_CONTROLS,blackEdges:.2,edgeWidth:4}});
 expect(read()).toEqual(original);
 expect(context.pastelInk).toBe(false);
 // Pastel at zero: no stroke executes anywhere.
 context.update(pastel());
 expect(context.strokeEncoding.value).toBe(0);expect(context.lineOpacity.value).toBe(0);expect(context.pastelInk).toBe(false);
 expect(context.surfaceEncoding.value).toBe(0);
 // Raised Pastel ink: its own width, irregularity and black brush.
 context.update(pastel({blackEdges:.8,edgeWidth:2.5,strokeImperfection:.4}));
 expect(read()).toMatchObject({stroke:1,line:.8,black:.8,width:2.5,irregularity:.4,brush:0x241c18});
 expect(context.pastelInk).toBe(true);
 // The carton contours keep their kraft brush colour.
 context.update(pastel({edges:.6}));
 expect(context.lineOpacity.value).toBeCloseTo(.6,12);expect(context.brushColor.value.getHex()).toBe(new THREE.Color(0xd7b384).getHex());
 // Back to Gouache: its own values are intact.
 context.update(gouache());
 expect(read()).toEqual(original);
});

test('Pastel offers all seven controls, and its relief, fill and wear are its own features',()=>{
 expect(PASTEL_STYLE_CONTROL_KEYS).toEqual(ORIGAMI_STYLE_CONTROLS.map(control=>control.key));
 // At zero (and in Gouache, whatever Pastel stores) nothing is raised.
 for(const preferences of [pastel(),gouache(),{...pastel({impasto:1,wear:1,contourImperfection:1}),style:'origami'} as GraphicsStylePreferences]){
  expect(pastelEffectsActive(preferences)).toBe(false);expect(pastelPaperActive(preferences)).toBe(false);expect(pastelReliefActive(preferences)).toBe(false);expect(pastelWearActive(preferences)).toBe(false);
 }
 expect(pastelPaperActive(pastel({contourImperfection:.4}))).toBe(true);expect(pastelReliefActive(pastel({contourImperfection:.4}))).toBe(false);
 expect(pastelPaperActive(pastel({impasto:.8}))).toBe(true);expect(pastelReliefActive(pastel({impasto:.8}))).toBe(true);
 expect(pastelWearActive(pastel({wear:.5}))).toBe(true);expect(pastelEffectsActive(pastel({wear:.5}))).toBe(true);
 // Pipeline: Pastel's fill and relief are boundaries; its wear joins the shared wear segment.
 expect(graphicsStylePipelineKey(pastel({contourImperfection:.4}))).toBe('surface:relief:wear:pastel-paper');
 expect(graphicsStylePipelineKey(pastel({impasto:.8}))).toBe('surface:relief:wear:pastel-paper:pastel-relief');
 expect(graphicsStylePipelineKey(pastel({wear:.5}))).toBe('surface:relief:wear');
 const flatGouache=normalizeGraphicsStylePreferences({...defaults,style:'default',impasto:0,wear:0,pastel:{...DEFAULT_PASTEL_STYLE_CONTROLS}});
 expect(graphicsStylePipelineKey(flatGouache)).toBe('surface:flat:no-wear');
 expect(graphicsStylePipelineKey({...flatGouache,pastel:{...DEFAULT_PASTEL_STYLE_CONTROLS,wear:.5}})).toBe('surface:flat:wear');
 expect(graphicsStylePipelineKey({...flatGouache,style:'origami',pastel:{...DEFAULT_PASTEL_STYLE_CONTROLS,wear:.5,impasto:1}})).toBe('surface:flat:no-wear');
 // Moving a raised value is not a boundary; raising or lowering one is.
 expect(requiresGraphicsStyleRebuild(pastel({contourImperfection:.4}),pastel({contourImperfection:.9}))).toBe(false);
 expect(requiresGraphicsStyleRebuild(pastel(),pastel({contourImperfection:.4}))).toBe(true);
});

test('Pastel wear and relief drive the shared wear shells and bump, Gouache keeps its own',()=>{
 const context=new GraphicsStyleContext(gouache());
 const read=()=>({impasto:context.impasto.value,span:context.contourSpan.value,wear:context.wearOpacity.value,relief:context.reliefEnabled,wearOn:context.wearEnabled});
 const original=read(),shell=new THREE.Object3D(),release=context.trackEdgeObject(shell,'wear');
 const gouacheShows=referenceEdgeVisuals(defaults.edges,defaults.wear,defaults.contourImperfection).showWear;
 expect(shell.visible).toBe(gouacheShows);
 // Pastel at zero: the hidden shells keep Gouache's span, nothing re-expands.
 context.update(pastel());
 expect(read()).toEqual({...original,impasto:0});expect(shell.visible).toBe(false);expect(context.pastelEffects).toBe(false);
 // Pastel's own wear, shown on the carton edges it reveals.
 context.update(pastel({edges:.5,wear:.6,contourImperfection:.5}));
 const visuals=referenceEdgeVisuals(.5,.6,.5);
 expect(context.wearEnabled).toBe(true);expect(context.pastelWearEnabled).toBe(true);expect(context.pastelEffects).toBe(true);
 expect(context.contourSpan.value).toBeCloseTo(visuals.contourSpan,6);expect(context.wearOpacity.value).toBeCloseTo(visuals.wearOpacity,6);
 expect(shell.visible).toBe(visuals.showWear);expect(visuals.showWear).toBe(true);
 // Pastel relief: its own strength and a relief LOD, Gouache's height graph untouched.
 context.update(pastel({impasto:.8}));
 expect(context.impasto.value).toBe(.8);expect(context.pastelReliefEnabled).toBe(true);expect(context.reliefLod).toBeDefined();expect(shell.visible).toBe(false);
 // Back to Gouache: its own values are intact.
 context.update(gouache());
 expect(read()).toEqual(original);expect(shell.visible).toBe(gouacheShows);expect(context.pastelPaperEnabled).toBe(false);
 release();context.dispose();
});

test('Pastel paper is baked only while its fill or relief is raised, and a fill change replays the mask',()=>{
 vi.useFakeTimers();
 try{
  const context=new GraphicsStyleContext(pastel());
  expect(context.pastelPaper.state).toBeUndefined();
  context.update(pastel({contourImperfection:.4}));
  expect(context.pastelPaperEnabled).toBe(true);expect(context.pastelPaper.state).toEqual({fill:.4,relief:false});
  // The fill slider waits for a short pause, like Gouache's.
  context.update(pastel({contourImperfection:.7}));
  expect(context.pastelPaper.state).toEqual({fill:.4,relief:false});
  vi.advanceTimersByTime(80);
  expect(context.pastelPaper.state).toEqual({fill:.7,relief:false});
  // Relief needs the heights: a fresh bake.
  context.update(pastel({contourImperfection:.7,impasto:.5}));
  expect(context.pastelPaper.state).toEqual({fill:.7,relief:true});
  // Gouache and Pastel at zero own no paper.
  context.update(gouache());expect(context.pastelPaper.state).toBeUndefined();
  context.update(pastel());expect(context.pastelPaper.state).toBeUndefined();
  context.dispose();
 }finally{vi.useRealTimers();}
});
