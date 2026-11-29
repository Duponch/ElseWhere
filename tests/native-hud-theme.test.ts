import {expect,test,vi} from 'vitest';
import {applyCardboardUiTheme,PALETTE,seededRandom} from '../src/ui3d/prototype-art';
import {applyNativeInkTheme,NATIVE_INK} from '../src/ui3d/native-ui-scale';
import {drawNativeColonistBand379} from '../src/ui3d/native-colonist-card-379';
import {NativeLetterStack} from '../src/ui3d/native-letter-stack';
import {LETTER_CLASSES_352} from '../src/sim/letters-352';
import {DEFAULT_UI_THEME,UI_THEME_PRESETS,readableUiInk,uiContrast} from '../src/ui3d/ui-theme';

test('the persisted dark preset supplies readable inks for each reading surface and restores the paper palette',()=>{
  const paper={...PALETTE},ink={...NATIVE_INK},dark=UI_THEME_PRESETS[1]!.theme;
  try{
    applyNativeInkTheme(dark);applyCardboardUiTheme(dark);
    const surfaces=[PALETTE.sheetPaper,NATIVE_INK.recordFill,NATIVE_INK.summaryFill,NATIVE_INK.menuPaper,NATIVE_INK.tooltipPaper,PALETTE.inputPaper];
    for(const surface of surfaces){
      for(const color of [NATIVE_INK.text,NATIVE_INK.subtle,NATIVE_INK.richValue,NATIVE_INK.richItem,NATIVE_INK.richWarning,NATIVE_INK.sectionTitle]){
        expect(uiContrast(color,surface)).toBeGreaterThanOrEqual(4.5);
      }
    }
    for(const surface of [NATIVE_INK.buttonFill,NATIVE_INK.buttonActive,NATIVE_INK.researchDone,NATIVE_INK.researchActive,NATIVE_INK.researchLocked,NATIVE_INK.gaugeBack]){
      expect(uiContrast(NATIVE_INK.text,surface)).toBeGreaterThanOrEqual(4.5);
    }
    expect(uiContrast(NATIVE_INK.disabled,PALETTE.kraftLight)).toBeGreaterThanOrEqual(4.5);
    expect(new Set(surfaces).size).toBe(surfaces.length);
  }finally{applyNativeInkTheme(DEFAULT_UI_THEME);applyCardboardUiTheme(DEFAULT_UI_THEME);}
  expect(PALETTE).toEqual(paper);expect(NATIVE_INK).toEqual(ink);
});

test('colonist card surfaces read the current theme while portrait pigments and mood colours keep their meaning',()=>{
  const previous={...PALETTE},gaugeBack=NATIVE_INK.gaugeBack,styles:string[]=[];
  const ctx=new Proxy({},{get:()=>()=>undefined,set:(_target,_key,value)=>{if(typeof value==='string')styles.push(value);return true;}}) as CanvasRenderingContext2D;
  const col={name:'Ada',mood:80,selected:false,skin:'#c28e68',shirt:'#6a8f85',loaded:false};
  try{
    Object.assign(PALETTE,{inkDark:'#fafafa',creamPaper:'#20242a',kraftBase:'#30343a',kraftLight:'#383d43'});NATIVE_INK.gaugeBack='#40464f';
    drawNativeColonistBand379(col,ctx,seededRandom(42),0);expect(styles).toContain('#30343a');expect(styles).toContain('#fafafa');styles.length=0;
    drawNativeColonistBand379(col,ctx,seededRandom(42),1);expect(styles).toContain('#383d43');expect(styles).toContain(col.skin);expect(styles).toContain(col.shirt);styles.length=0;
    drawNativeColonistBand379(col,ctx,seededRandom(42),4);expect(styles).toContain('#fafafa');styles.length=0;
    // The colonist strip uses the same themed track and pastel fill as the windows.
    drawNativeColonistBand379(col,ctx,seededRandom(42),5);expect(styles).toContain('#40464f');expect(styles).toContain('#a9bf86');
  }finally{Object.assign(PALETTE,previous);NATIVE_INK.gaugeBack=gaugeBack;}
});

test('letters leave paper around the envelope and label and keep readable ink in the dark UI',()=>{
  const previous={...PALETTE},classes=JSON.stringify(LETTER_CLASSES_352),styles:string[]=[],rects:number[][]=[];
  const fillText=vi.fn();
  const ctx=new Proxy({},{get:(_target,key)=>key==='fillText'?fillText:key==='strokeRect'?(...args:number[])=>rects.push(args):()=>undefined,set:(_target,_key,value)=>{if(typeof value==='string')styles.push(value);return true;}}) as CanvasRenderingContext2D;
  try{
    Object.assign(PALETTE,{inkDark:'#fafafa',creamPaper:'#20242a'});
    const stack=Object.create(NativeLetterStack.prototype),background=LETTER_CLASSES_352['threat-big'].color;
    stack.drawCard(ctx,200,32,seededRandom(42),{letter:{cls:'threat-big'},width:200,flashing:false},'Menace');
    const ink=readableUiInk(PALETTE.inkDark,background);expect(uiContrast(ink,background)).toBeGreaterThanOrEqual(4.5);
    expect(styles).toContain(ink);expect(styles).toContain(PALETTE.creamPaper);expect(JSON.stringify(LETTER_CLASSES_352)).toBe(classes);
    expect(fillText).toHaveBeenCalledWith('Menace',12,20,144);
    expect(rects).toContainEqual([166,8,22,14]);
  }finally{Object.assign(PALETTE,previous);}
});
