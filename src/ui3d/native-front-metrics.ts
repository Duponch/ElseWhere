/** RimWorld 1.6: MainMenuDrawer, Dialog_FileList and Page with its creation
 * subclasses. These are logical interface points, independent of UI scale. */
export const NATIVE_HOME={width:450,height:550,gameWidth:170,extraWidth:145,columnGap:17,offsetY:50,buttonHeight:45,buttonGap:7} as const;
export const NATIVE_FILE_LIST={width:620,height:700,rowHeight:40,actionWidth:100,actionHeight:36,infoWidth:94,nameInset:8,nameGap:4,manageWidth:36,nameFieldWidth:400,nameFieldHeight:35,nameFieldGap:20} as const;
export const NATIVE_CREATION={width:1020,height:764,titleHeight:45,buttonWidth:150,buttonHeight:38,footerGap:17,
  columnGap:17,scenarioFraction:.35,scenarioHeight:68,storytellerWidth:138,storytellerHeight:130,storytellerGap:10,radioHeight:22,radioGap:3,worldLabelWidth:200,worldFieldHeight:30,worldRowPitch:40,
  rosterWidth:140,rosterHeight:60,rosterHeadingHeight:22,portraitWidth:92,portraitHeight:128,selectorPortraitWidth:70,summaryHeight:127} as const;

/** Elsewhere's own spacing of the pregame pages, around the Core rectangles
 * above: a list never touches its scroll bar or the next column, sections
 * breathe, rows of one role share one height. Layout only. */
export const NATIVE_FRONT_SPACING={
  /** Between a scrollable column and the next one: its 16-point bar and air. */
  scrollGap:32,
  /** Free space kept on the right of the rows of a scrollable column. */
  rowInset:14,
  /** Extra space above a section heading that follows other rows. */
  headingBefore:14,
  /** A navigation column of one-button rows: one width, one height. */
  navigationHeight:34,navigationGap:6,
  /** A list entry: name on the left, its actions on the right, one line. */
  entryHeight:36,entryGap:6,entryActionGap:6,
  /** Narrator and adventure choices. */
  storyRadioHeight:36,storyRadioGap:8,storyColumnGap:32,storyHeadingGap:8,
  /** World parameters: label, then the field after a clear gap. */
  worldLabelGap:14,worldButtonGap:6,worldRowPitch:44,worldFieldHeight:32,worldButtonWidth:132,
  /** Rows of a pregame dossier (factions, facts). */
  dossierGap:6,
  /** Inner padding of the starting site dossier panel. */
  sitePad:16,
} as const;

/** Loading screen drawn straight on the title illustration: the title, one
 * large bar and one line saying what loads. Sizes derive from the text roles. */
export const NATIVE_LAUNCH={titleScale:3.6,captionGap:4,barWidth:760,barHeight:34,barMargin:48,barGap:26,lineGap:14,messageWidth:620,stopWidth:240,stopHeight:38,tipWidth:720,tipBottom:44} as const;

/** The whole record remains selectable on very narrow interfaces. The date
 * and kind are always available in the dossier and the tooltip. */
export function nativeFileColumns(width:number,managed=false){
  const m=NATIVE_FILE_LIST,gap=Math.min(m.nameGap,width/20),inset=Math.min(m.nameInset,width/12);
  const manage=managed?Math.min(m.manageWidth,width*.16):0,manageX=width-manage;
  const action=Math.min(m.actionWidth,Math.max(1,(manageX-inset-gap)*.36));
  const info=manageX>=280?m.infoWidth:0;
  const actionX=manageX-action,infoX=actionX-info;
  return{inset,gap,action,actionX,info,infoX,manage,manageX,name:Math.max(1,infoX-inset-gap)};
}
