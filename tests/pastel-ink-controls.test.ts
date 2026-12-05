import {expect,test,vi} from 'vitest';
import {stubReferenceBakeToSink,stubResidentPaintToSink,stubCheckpointPaintToSink,stubReplayCheckpointMaskR8} from './fixtures/reference-paint-bake-stub';
vi.mock('../src/render/origami/reference-paint-library',async importOriginal=>({...await importOriginal<typeof import('../src/render/origami/reference-paint-library')>(),bakeReferencePaintLayersToSink:stubReferenceBakeToSink}));
vi.mock('../src/render/origami/reference-resident-paint-library',async importOriginal=>({...await importOriginal<typeof import('../src/render/origami/reference-resident-paint-library')>(),bakeResidentPaintToSink:stubResidentPaintToSink}));
vi.mock('../src/render/origami/checkpoint-paint-baker',async importOriginal=>({...await importOriginal<typeof import('../src/render/origami/checkpoint-paint-baker')>(),bakeCheckpointPaintToSink:stubCheckpointPaintToSink,replayCheckpointMaskR8:stubReplayCheckpointMaskR8}));
import * as THREE from 'three/webgpu';
import {GraphicsStyleContext} from '../src/render/graphics-style';
import {referenceEdgeVisuals} from '../src/render/origami/reference-edges';
import {
 DEFAULT_GRAPHICS_STYLE_PREFERENCES as defaults,DEFAULT_PASTEL_STYLE_CONTROLS,activeStyleControls,effectiveGraphicsStylePreferences,graphicsStylePipelineKey,normalizeGraphicsStylePreferences,
 pastelInkActive,requiresGraphicsStyleRebuild,strokeTableControls,styleLineAlpha,type GraphicsStylePreferences,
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
