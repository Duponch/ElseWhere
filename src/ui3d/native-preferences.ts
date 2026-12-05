export interface NativeDockPreferences {bottom:boolean;notifications:boolean}
export const NATIVE_DOCK_PREFERENCE_KEY='elsewhere.ui3d.auto-hide.v1';
export const NATIVE_UI_SCALE_PREFERENCE_KEY='elsewhere.ui3d.scale.v1';
export const NATIVE_UI_SCALE_LIMITS={min:.75,max:2,step:.05,default:1} as const;
/** One logical scale shared by scene layout and pointer conversion. This is a
 * display preference only; it never enters a colony or campaign save. */
export function normalizeNativeUiScale(value:number):number {
 if(!Number.isFinite(value))return NATIVE_UI_SCALE_LIMITS.default;
 return Math.round(Math.max(NATIVE_UI_SCALE_LIMITS.min,Math.min(NATIVE_UI_SCALE_LIMITS.max,value))*20)/20;
}
export function parseNativeUiScale(raw:string|null):number {
 try{const value:unknown=raw===null?undefined:JSON.parse(raw);if(typeof value==='number')return normalizeNativeUiScale(value);}catch{ /* Keep the default if browser storage is unreadable. */ }
 return NATIVE_UI_SCALE_LIMITS.default;
}
export function parseNativeDockPreferences(raw:string|null):NativeDockPreferences {
 try{const value:unknown=raw?JSON.parse(raw):undefined;if(value&&typeof value==='object')return {bottom:'bottom'in value&&value.bottom===true,notifications:'notifications'in value&&value.notifications===true};}catch{ /* Keep visible controls when storage is unreadable. */ }
 return {bottom:false,notifications:false};
}

export type GraphicsStyle='default'|'origami';
export interface GraphicsStylePreferences {
 style:GraphicsStyle;
 personalizedTextures:boolean;
 /** Fill imperfection also on trees (all species). Off keeps tree surfaces
  * completely painted while other models keep the general value. */
 treeFillImperfection:boolean;
 impasto:number;
 blackEdges:number;
 edgeWidth:number;
 strokeImperfection:number;
 edges:number;
 wear:number;
 contourImperfection:number;
 /** Pastel's own values of the same controls. Absent until one of them is
  * changed: Pastel then keeps its historical look (no contours, no effect)
  * and its cost. The flat fields above are Gouache's. */
 pastel?:PastelStyleControls;
}
export type OrigamiControlKey='impasto'|'blackEdges'|'edges'|'edgeWidth'|'strokeImperfection'|'wear'|'contourImperfection';
export type PastelStyleControls=Record<OrigamiControlKey,number>;
/** Pastel starts with every effect at zero: the historical Pastel picture. */
export const DEFAULT_PASTEL_STYLE_CONTROLS:Readonly<PastelStyleControls>=Object.freeze({impasto:0,blackEdges:0,edges:0,edgeWidth:1.7,strokeImperfection:.15,wear:0,contourImperfection:0});
/** Browser display preference, deliberately separate from World and save data. */
export const GRAPHICS_STYLE_PREFERENCE_KEY='elsewhere.graphics-style.v1';
export const DEFAULT_GRAPHICS_STYLE_PREFERENCES:Readonly<GraphicsStylePreferences>=Object.freeze({style:'default',personalizedTextures:true,treeFillImperfection:true,impasto:1,blackEdges:.79,edgeWidth:1.7,strokeImperfection:.15,edges:0,wear:.75,contourImperfection:.60});
const LEGACY_PAPER_DEFAULTS=Object.freeze({edges:.65,wear:.75,contourImperfection:.60,blackEdges:.45475625});
export const ORIGAMI_STYLE_CONTROLS=[
 {key:'impasto',label:'Relief empâtement gouache',min:0,max:2.2,step:.01,unit:'%'},
 {key:'blackEdges',label:'Contours noirs',min:0,max:1,step:.01,unit:'%'},
 {key:'edges',label:'Contours carton d’origine',min:0,max:1,step:.01,unit:'%'},
 {key:'edgeWidth',label:'Épaisseur des contours',min:.5,max:5,step:.1,unit:'×'},
 {key:'strokeImperfection',label:'Irrégularité du trait',min:0,max:1,step:.01,unit:'%'},
 {key:'wear',label:'Usure et écaillage des arêtes',min:0,max:1,step:.01,unit:'%'},
 {key:'contourImperfection',label:'Imperfection du remplissage des contours',min:0,max:1,step:.01,unit:'%'},
] as const;
export type OrigamiStyleControl=typeof ORIGAMI_STYLE_CONTROLS[number];
export function origamiStyleDisplayScale(control:Pick<OrigamiStyleControl,'unit'>):number{return control.unit==='%'?100:1;}
/** All display surfaces use the same units; stored values remain renderer units. */
export function formatOrigamiStyleValue(control:Pick<OrigamiStyleControl,'unit'>,value:number):string {
 return `${control.unit==='%'?Math.round(value*100):Math.round(value*10)/10} ${control.unit}`;
}
export function normalizeGraphicsStylePreferences(value:unknown):GraphicsStylePreferences {
 const data=value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
 const result:GraphicsStylePreferences={...DEFAULT_GRAPHICS_STYLE_PREFERENCES,style:data.style==='origami'?'origami':'default',personalizedTextures:data.personalizedTextures!==false,treeFillImperfection:data.treeFillImperfection!==false};
 for(const {key,min,max} of ORIGAMI_STYLE_CONTROLS){
  const number=data[key];
  result[key]=typeof number==='number'&&Number.isFinite(number)?Math.max(min,Math.min(max,number)):DEFAULT_GRAPHICS_STYLE_PREFERENCES[key];
 }
 const legacyPaperKeys=['edges','wear','contourImperfection'] as const;
 const hasLegacyPaper=legacyPaperKeys.some(key=>typeof data[key]==='number'&&Number.isFinite(data[key]));
 if(!Object.hasOwn(data,'blackEdges')&&!Object.hasOwn(data,'edgeWidth')&&!Object.hasOwn(data,'strokeImperfection')&&hasLegacyPaper){
  // Old v1 preferences linked their visible contour intensity to three paper
  // controls. Preserve that intensity once; the newly stored field then stays
  // independent from subsequent paper/wear/fill edits. New or modern partial
  // records use today's defaults. Genuine pre-black v1 records retain the old
  // paper defaults in this derivation, even when a field was absent/invalid.
  const old=(key:typeof legacyPaperKeys[number]):number=>typeof data[key]==='number'&&Number.isFinite(data[key])?Math.max(0,Math.min(1,data[key] as number)):LEGACY_PAPER_DEFAULTS[key];
  const edges=old('edges'),wear=old('wear'),fill=old('contourImperfection');
  result.blackEdges=edges===LEGACY_PAPER_DEFAULTS.edges&&wear===LEGACY_PAPER_DEFAULTS.wear&&fill===LEGACY_PAPER_DEFAULTS.contourImperfection?LEGACY_PAPER_DEFAULTS.blackEdges:
   edges*(1-Math.min(1,wear*(.2+fill*1.15))*.45);
 }
 const pastel=data.pastel;
 if(pastel&&typeof pastel==='object'&&!Array.isArray(pastel)){
  const values={...DEFAULT_PASTEL_STYLE_CONTROLS};
  for(const {key,min,max} of ORIGAMI_STYLE_CONTROLS){const number=(pastel as Record<string,unknown>)[key];if(typeof number==='number'&&Number.isFinite(number))values[key]=Math.max(min,Math.min(max,number));}
  result.pastel=values;
 }
 return result;
}
/** Values of the controls for the active style: Gouache reads the flat
 * fields, Pastel its own set (zero effects unless the player raised them). */
export function activeStyleControls(preferences:GraphicsStylePreferences):PastelStyleControls {
 if(preferences.style==='origami'){const {impasto,blackEdges,edges,edgeWidth,strokeImperfection,wear,contourImperfection}=preferences;return {impasto,blackEdges,edges,edgeWidth,strokeImperfection,wear,contourImperfection};}
 return preferences.pastel??DEFAULT_PASTEL_STYLE_CONTROLS;
}
/** Pastel offers the same seven controls as Gouache, each with its own value. */
export const PASTEL_STYLE_CONTROL_KEYS:readonly OrigamiControlKey[]=ORIGAMI_STYLE_CONTROLS.map(control=>control.key);
/** Ink opacity of a set of controls, composed as the renderer's
 * referenceEdgeVisuals does: the carton lines (thinned by the wear span) or the
 * black ink, whichever is stronger. Zero draws no stroke at all. */
export function styleLineAlpha(controls:Pick<PastelStyleControls,'edges'|'wear'|'contourImperfection'|'blackEdges'>):number{
 const span=controls.wear*(.2+controls.contourImperfection*1.15),line=controls.edges*(1-Math.min(1,span)*.45);
 return Math.max(controls.edges*100>1&&line>.02?line:0,controls.blackEdges);
}
/** Pastel draws ink only once the player raises one of its own contours. */
export function pastelInkActive(preferences:GraphicsStylePreferences):boolean{
 return preferences.style!=='origami'&&styleLineAlpha(activeStyleControls(preferences))>0;
}
/** Pastel's own relief: a bump from the generic Gouache paper and paint. */
export function pastelReliefActive(preferences:GraphicsStylePreferences):boolean{
 return preferences.style!=='origami'&&activeStyleControls(preferences).impasto>0;
}
/** Pastel needs the generic paper (colour, fill coverage, heights) once its
 * fill imperfection or its relief is raised. */
export function pastelPaperActive(preferences:GraphicsStylePreferences):boolean{
 const controls=activeStyleControls(preferences);
 return preferences.style!=='origami'&&(controls.impasto>0||controls.contourImperfection>0);
}
/** Pastel's own edge wear: the same wear shells as Gouache, shown in Pastel. */
export function pastelWearActive(preferences:GraphicsStylePreferences):boolean{
 return preferences.style!=='origami'&&activeStyleControls(preferences).wear>0;
}
/** Any raised Pastel effect: the opaque Pastel copies, which carry none of
 * them, give way to the Source graphs. */
export function pastelEffectsActive(preferences:GraphicsStylePreferences):boolean{
 return pastelInkActive(preferences)||pastelPaperActive(preferences)||pastelWearActive(preferences);
}
/** Width and irregularity baked into the prepared stroke tables. Pastel's own
 * values apply only while its ink shows: otherwise a style switch would
 * restage every table for strokes that are not drawn. */
export function strokeTableControls(preferences:GraphicsStylePreferences):Pick<PastelStyleControls,'edgeWidth'|'strokeImperfection'>{
 const controls=pastelInkActive(preferences)?activeStyleControls(preferences):preferences;
 return {edgeWidth:controls.edgeWidth,strokeImperfection:controls.strokeImperfection};
}
/** Without base paint, the Pastel graph can render the remaining drawings
 * over flat colours without preparing Gouache pigments. The saved style is
 * restored when the base paint comes back. */
export function effectiveGraphicsStylePreferences(preferences:GraphicsStylePreferences,basePaint:boolean):GraphicsStylePreferences {
 if(basePaint||preferences.style==='default')return preferences;
 // Gouache borrows the Pastel graph here, not Pastel's own ink: as before,
 // its flat colours carry no contour.
 const {pastel:_pastel,...gouache}=preferences;return {...gouache,style:'default'};
}
export function parseGraphicsStylePreferences(raw:string|null):GraphicsStylePreferences {
 try{return normalizeGraphicsStylePreferences(raw===null?undefined:JSON.parse(raw));}catch{return normalizeGraphicsStylePreferences(undefined);}
}

export type GraphicsStylePipelineKey=`surface:${'relief'|'flat'}:${'wear'|'no-wear'}${''|':pastel-ink'}${''|':pastel-paper'}${''|':pastel-relief'}`;
/** Material features alone determine shader structure. Choosing another set
 * of texture images never selects a renderer or a different model pipeline.
 * Raised Pastel effects are feature boundaries too: the opaque Pastel copies,
 * which carry none of them, give way to the Source graphs that draw them.
 * The relief segment stays Gouache's (it owns the Gouache height graph); the
 * wear segment covers both styles, since both draw the same wear shells. */
export function graphicsStylePipelineKey(value:unknown):GraphicsStylePipelineKey {
 const settings=normalizeGraphicsStylePreferences(value);
 const wear=settings.wear>0||pastelWearActive(settings);
 return `surface:${settings.impasto===0?'flat':'relief'}:${wear?'wear':'no-wear'}${pastelInkActive(settings)?':pastel-ink':''}${pastelPaperActive(settings)?':pastel-paper':''}${pastelReliefActive(settings)?':pastel-relief':''}`;
}
export function requiresGraphicsStyleRebuild(previous:unknown,next:unknown):boolean {
 return graphicsStylePipelineKey(previous)!==graphicsStylePipelineKey(next);
}
