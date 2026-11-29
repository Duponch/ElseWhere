import {describe,expect,it} from 'vitest';
import {fitCanvasText} from '../src/ui3d/native-readable-text';
import {photoImageRect,photoPrintRect,photoTilt} from '../src/ui3d/native-photo';

// One glyph = 10 units: enough to check the policy without a canvas.
const measure=(text:string)=>Array.from(text).length*10;

describe('readable text on the cardboard (no unreadable squeeze)',()=>{
  it('keeps a fitting or lightly squeezed text as is',()=>{
    expect(fitCanvasText(measure,'Bonjour',100)).toEqual({kind:'plain'});
    expect(fitCanvasText(measure,'Bonjourno',80)).toEqual({kind:'plain'}); // 90 / 80: a 11 % squeeze
  });
  it('reduces a short label uniformly instead of distorting it',()=>{
    const fit=fitCanvasText(measure,'600 / 600',70);
    expect(fit.kind).toBe('scale');if(fit.kind==='scale')expect(fit.scale).toBeCloseTo(70/90,6);
  });
  it('cuts a long sentence with an ellipsis that fits at most an 88 % squeeze',()=>{
    const text='Aucun travail actuellement admissible : priorités, matériaux ou accès à vérifier.',fit=fitCanvasText(measure,text,200);
    expect(fit.kind).toBe('cut');
    if(fit.kind==='cut'){expect(fit.text.endsWith('…')).toBe(true);expect(measure(fit.text)).toBeLessThanOrEqual(200/.88);expect(text.startsWith(fit.text.slice(0,-1).trimEnd())).toBe(true);}
  });
});

describe('portraits taped on the windows are never stretched',()=>{
  // Second pass (29 Nov 2026): the print is square and its four borders equal.
  it('keeps the 96 × 96 portrait square in a square print with four equal borders',()=>{
    for(const [w,h] of [[92,128],[128,92],[100,100],[43,47]]){
      const print=photoPrintRect(w!,h!);
      expect(print.size).toBe(Math.min(w!,h!));expect(print.x).toBeCloseTo((w!-print.size)/2,9);expect(print.y).toBeCloseTo((h!-print.size)/2,9);
      const r=photoImageRect(print.size,print.size);
      expect(r.size).toBeGreaterThan(0);expect(r.x).toBeGreaterThan(0);
      const borders=[r.x,r.y,print.size-r.x-r.size,print.size-r.y-r.size];
      for(const border of borders)expect(border).toBeCloseTo(borders[0]!,9);
    }
  });
  it('tilts each photo slightly and stably',()=>{
    for(const seed of [0,1,999,123456789])expect(Math.abs(photoTilt(seed))).toBeLessThanOrEqual(.025);
    expect(photoTilt(42)).toBe(photoTilt(42));
  });
});
