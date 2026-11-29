import {isDarkUiTheme,isDefaultUiTheme,mixUiColor,readableUiInk,uiInkWash,uiTintedSurface,type UiTheme} from './ui-theme';
/** One scale for the whole native interface, in RimWorld interface points
 * (`Text`, `GenUI`, `Window`, `Widgets`, `CharacterCardUtility`,
 * `InspectPaneUtility`). A point is a logical pixel; the player's interface
 * scale (`nativeUiScale`, Options) multiplies the whole stage once, as
 * RimWorld's `Prefs.UIScale` multiplies the whole screen. No window chooses its
 * own text size: every painter and layout reads a role from here, and
 * `tests/native-ui-scale-system.test.ts` fails on a literal font size in the
 * page builders, the layout or the stage painters.
 *
 * Measured against a capture of the real game (Bio card, 22-point lines):
 * Small ≈ Arial 14 px, cap height ≈ 10 points; Medium ≈ Arial 21 px. With
 * Elsewhere's default font (Comfortaa, wider and with a taller x-height), the
 * same x-height and cap height are reached at 13 and 20 px. */
export const NATIVE_TEXT={tiny:10,small:13,medium:20} as const;
/** The hand-drawn fonts need a stronger regular stroke at the real UI scale:
 * thin, antialiased glyphs on paper lose contrast when the native canvas is
 * filtered by the linear GPU compositor. Weight is shared by measurement and
 * paint, and changes neither the logical points nor the retained render pass. */
export const NATIVE_FONT_WEIGHT={regular:600,bold:700} as const;
export type NativeTextRole=keyof typeof NATIVE_TEXT;
/** Line heights reserved by RimWorld: `Text.SmallFontHeight` is 22; Tiny and
 * Medium are the rectangles the game reserves for them (18 and 30). */
export const NATIVE_LINE={tiny:18,small:22,medium:30} as const;
/** `GenUI` gaps. */
export const NATIVE_GAP={tiny:4,small:10,normal:17,wide:26,pad:10,label:22,list:28} as const;
/** The activity is the one changing headline in the inspect summary. Keep
 * its size and spacing shared by measurement, painting and the hit rect. */
export const NATIVE_INSPECT_ACTIVITY={size:NATIVE_TEXT.small+2,line:NATIVE_LINE.small+4,before:6,after:6} as const;
/** Elsewhere's breathing room, in interface points, shared by every window and
 * HUD card (RimWorld's structure, airier paper): `window` is the paper around
 * a window's content, `section` the gap between two sections, `row` between
 * two rows of a list, `button` between two buttons side by side or stacked,
 * `inset` the text margin inside a framed box or a record. */
export const NATIVE_SPACE={window:18,section:16,row:4,button:8,inset:8} as const;
/** Standard window frame, controls and close button in interface points. */
export const NATIVE_WINDOW={margin:NATIVE_SPACE.window,close:18,closeMargin:4,scrollbar:16,icon:24,button:30,tab:30} as const;
/** Scroll bars keep Core's 16-point lane beside the content (every layout
 * reserves `NATIVE_WINDOW.scrollbar`), but the bar painted in it is thinner and
 * set against the lane's outer side: `gap` points of paper always separate the
 * content from the bar. */
export const NATIVE_SCROLL={lane:NATIVE_WINDOW.scrollbar,bar:8,gap:NATIVE_WINDOW.scrollbar-8,edge:8} as const;
/** Every gauge of the interface (needs, skills, inspect pane, meters, research)
 * is the same hand-traced track with a pastel fill and no frame; one
 * thickness per context: `row` in a list row, `card` in a card or a node. */
export const NATIVE_GAUGE={row:16,card:12,secondary:5} as const;
/** Text fields: one inner margin for the resting and the editing text, and the
 * size of a field placed freely in a row (laid-out fields keep their rect). */
export const NATIVE_INPUT={padding:8,freeHeight:28,freeMaxWidth:360} as const;
/** `GenUI.DrawElementStack` chips: row height passed by the caller (22 for
 * text), 4 between rows, 5 between elements; label width + 10, text inset 5. */
export const NATIVE_CHIP={height:22,rowMargin:4,itemMargin:5,textPad:10,textInset:5} as const;
/** Colours by role. RimWorld's are drawn on a near-black window; Elsewhere keeps
 * its cream paper and brown ink, so each role keeps its meaning and contrast
 * rather than its RGB value (yellow section title → ochre ink, white 10 % chip
 * → a 10 % ink wash framed by a hand line, grey 0.5 « none » → faded ink). */
const DEFAULT_NATIVE_INK={
  text:'#3a2c1d',
  /** `ColoredText.TipSectionTitleColor` (0.9, 0.9, 0.3): ochre ink, darkened so
   * that it reads on the cream paper (every text role below keeps at least
   * 4.5:1 there, WCAG AA; `tests/native-tab-cards.test.ts`). */
  sectionTitle:'#5a3a00',
  /** `ColoredText.SubtleGrayColor` (0.6): help and secondary lines. */
  subtle:'#54493a',
  /** Grey 0.5: the « Aucun » of an empty section. */
  none:'#5a5040',
  /** Grey at 50 % (`SkillUI.DisabledSkillColor`) and disabled labels. */
  disabled:'#5f5545',
  /** Royal-title cause of an incapacity (0.67, 0.84, 0.9), unused in Core alone. */
  royal:'#2c5a72',
  /** Thoughts and moods (green 0.1, 1, 0.1 / pink 0.8, 0.4, 0.4). */
  positive:'#2a6326',
  negative:'#963529',
  /** Pain: medium (0.9, 0.9, 0) and severe (0.9, 0.5, 0). */
  painMedium:'#625600',
  painSevere:'#86470a',
  /** Health colours (`HealthUtility.GoodConditionColor`, `ColorLibrary.RedReadable`)
   * and the capacity estimates of `HealthCardUtility.efficiencyToColor`. */
  good:'#2a6326',
  red:'#963529',
  enhanced:'#38468f',
  /** The social tab's grey relation label (0.6) and opinion colours. */
  relation:'#54493a',
  /** `WidgetsWork` lines: separator labels (0.8 grey) and rules (0.3 grey). */
  line:'rgba(82,58,31,.45)',
  separator:'#54493a',
  /** `Widgets.FillableBar`: frame, track and the teal fill (0.2, 0.8, 0.85),
   * ticks, the instant marker and the change arrows (`Need.DrawOnGUI`). */
  barFrame:'#3a2c1d',barBack:'#d9ccb0',barFill:'#52a09e',tickPassed:'#2a2018',tickAhead:'#8f8369',marker:'#3a2c1d',arrow:'#3a2c1d',
  /** `Widgets.DrawMenuSection` and buttons. */
  panelFill:'rgba(82,58,31,.06)',panelEdge:'rgba(82,58,31,.5)',buttonFill:'#eadcb9',buttonActive:'#d6c496',buttonEdge:'rgba(82,58,31,.7)',
  /** Scroll bar track and thumb (`Widgets.BeginScrollView`). */
  scrollTrack:'rgba(82,58,31,.14)',scrollThumb:'rgba(82,58,31,.5)',
  /** Alternate row bands of lists (`TexUI.HighlightTex` at low alpha). */
  rowAlt:'rgba(82,58,31,.07)',
  /** `StackElementBackground` (white 10 %) and its frame on paper. */
  chipFill:'rgba(82,58,31,.10)',
  chipEdge:'rgba(82,58,31,.42)',
  /** `TexUI.HighlightTex` (white 10 %): hover over a row or chip. */
  highlight:'rgba(176,122,40,.16)',
  highlightPlane:'#b07a28',
  /** `SkillUI` bar fill (white 10 %, no frame, no background). */
  skillFill:'rgba(82,58,31,.16)',
  /** Inspect pane gauges (`InspectPaneFiller`): fills on a dark background. */
  gaugeBack:'#d8c7a6',
  gaugeHealth:'#bdb39c',
  gaugeMood:'#9fc4bc',
  gaugeHunger:'#b89c5a',
  richPerson:'#795121',richItem:'#456444',richAction:'#86532f',richValue:'#754e76',richWarning:'#9b3e32',
  activity:'#a54500',
  recordFill:'rgba(255,251,235,.38)',summaryFill:'rgba(217,153,62,.12)',recordEdge:'rgba(122,95,58,.28)',
  recordMark:'#92a287',summaryMark:'#bd8b45',titleLine:'#b58b4a',rowRule:'rgba(103,76,38,.17)',
  sectionRule:'rgba(103,76,38,.35)',tableRule:'rgba(58,44,29,.3)',inputSelection:'#d9ae68',
  researchLink:'#7b7259',researchLinkSelected:'#986b2e',
  researchDone:'#a9bf86',researchActive:'#e0bb6a',researchLocked:'#9fb6c2',
  menuPaper:'#f3ead6',tooltipPaper:'#f3ead6',
} as const;
/** Charcoal paper, cool slate recesses and warm pastel ink. Solid reading
 * surfaces keep their contrast over the paper grain and over the map. */
const DARK_NATIVE_INK:Record<keyof typeof DEFAULT_NATIVE_INK,string>={
  text:'#f2ead9',subtle:'#cbc4b6',none:'#bfb8ab',disabled:'#b1ac9f',
  sectionTitle:'#efca8b',royal:'#acd1e1',positive:'#bbd9a7',negative:'#f5aaa2',
  painMedium:'#edcf86',painSevere:'#f2b985',good:'#bbd9a7',red:'#f5aaa2',enhanced:'#babdf1',
  relation:'#cbc4b6',separator:'#cbc4b6',line:'#687475',
  barFrame:'#c3bcae',barBack:'#171e24',barFill:'#8fc4b8',tickPassed:'#172524',tickAhead:'#b8c4c5',
  marker:'#efca8b',arrow:'#c1d5d1',
  panelFill:'#20292f',panelEdge:'#596568',buttonFill:'#34464c',buttonActive:'#53452f',buttonEdge:'#718184',
  scrollTrack:'#344148',scrollThumb:'#839694',rowAlt:'#303b41',
  chipFill:'#354249',chipEdge:'#627476',highlight:'#465452',highlightPlane:'#8cc9bd',skillFill:'#3b5555',
  gaugeBack:'#171e24',gaugeHealth:'#bdc0aa',gaugeMood:'#8fc4b8',gaugeHunger:'#d1ab72',
  richPerson:'#efca8b',richItem:'#bbd9a7',richAction:'#f2bc91',richValue:'#d9c1ea',richWarning:'#f5aaa2',
  activity:'#f2bc91',
  recordFill:'#303b41',summaryFill:'#39382e',recordEdge:'#596568',
  recordMark:'#81ada3',summaryMark:'#c8a770',titleLine:'#c8a770',rowRule:'#455359',
  sectionRule:'#596568',tableRule:'#58676b',inputSelection:'#526759',
  researchLink:'#6f8686',researchLinkSelected:'#e1b776',
  researchDone:'#536747',researchActive:'#755b35',researchLocked:'#475e68',
  menuPaper:'#222d33',tooltipPaper:'#20292f',
};
export const NATIVE_INK:{-readonly [K in keyof typeof DEFAULT_NATIVE_INK]:string}={...DEFAULT_NATIVE_INK};
let nativeInkDark=false;
export const nativeDarkInk=():boolean=>nativeInkDark;
export function applyNativeInkTheme(theme:UiTheme):void{
 nativeInkDark=isDarkUiTheme(theme);
 if(nativeInkDark){Object.assign(NATIVE_INK,DARK_NATIVE_INK);return;}
 Object.assign(NATIVE_INK,DEFAULT_NATIVE_INK);if(isDefaultUiTheme(theme))return;
 const bg=theme.background,ink=readableUiInk(theme.text,bg),subtle=readableUiInk(mixUiColor(ink,bg,.22),bg);
 const surface=(tint:string,t:number)=>uiTintedSurface(bg,ink,tint,t),wash=(alpha:number)=>uiInkWash(ink,alpha);
 const roles=['sectionTitle','royal','positive','negative','painMedium','painSevere','good','red','enhanced','richPerson','richItem','richAction','richValue','richWarning','activity'] as const;
 for(const role of roles)NATIVE_INK[role]=readableUiInk(DEFAULT_NATIVE_INK[role],bg);
 Object.assign(NATIVE_INK,{text:ink,subtle,none:subtle,disabled:subtle,relation:subtle,separator:subtle,line:wash(.45),barFrame:ink,barBack:surface(ink,.16),tickPassed:ink,tickAhead:subtle,marker:ink,arrow:ink,panelFill:wash(.06),panelEdge:wash(.5),buttonFill:surface(ink,.1),buttonActive:surface('#d9993e',.28),buttonEdge:wash(.7),scrollTrack:wash(.14),scrollThumb:wash(.5),rowAlt:wash(.07),chipFill:wash(.10),chipEdge:wash(.42),highlight:uiInkWash(readableUiInk('#b07a28',bg),.16),highlightPlane:readableUiInk('#b07a28',bg),skillFill:wash(.16),gaugeBack:surface(ink,.15),gaugeHealth:surface('#bdb39c',.55),gaugeMood:surface('#9fc4bc',.55),gaugeHunger:surface('#b89c5a',.55)});
 Object.assign(NATIVE_INK,{menuPaper:bg,tooltipPaper:bg});
}
/** The canvas font of a role in the current family. */
export function nativeFontPx(size:number,family:string,bold=false):string{return `${bold?NATIVE_FONT_WEIGHT.bold:NATIVE_FONT_WEIGHT.regular} ${size}px ${family}`;}
export function nativeFont(role:NativeTextRole,family:string,bold=false):string{return nativeFontPx(NATIVE_TEXT[role],family,bold);}
