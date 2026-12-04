/** Readable text on the cardboard canvases. `fillText(text, x, y, maxWidth)`
 * squeezes the glyphs horizontally without limit: a long activity or a number
 * in a narrow bar became an unreadable smear. Installed once per canvas
 * context, this keeps the same call sites and draws instead:
 * - the text as is when it fits, or with a light squeeze (down to 88 %);
 * - a short label uniformly reduced (down to 72 %), never distorted;
 * - otherwise the longest prefix that fits, ended by an ellipsis.
 * Strokes and fills of the same label get the same treatment. Painting only
 * happens when a piece is (re)drawn, never per frame; results are cached. */
const SQUEEZE=.88,SHRINK=.72,SHORT=16,CACHE=768;
type Fit={kind:'plain'}|{kind:'scale';scale:number}|{kind:'cut';text:string};
const installed=new WeakSet<CanvasRenderingContext2D>();

export const hasReadableCanvasText=(ctx:CanvasRenderingContext2D)=>installed.has(ctx);

export function fitCanvasText(measure:(text:string)=>number,text:string,maxWidth:number):Fit{
  const width=measure(text);
  if(width<=maxWidth/SQUEEZE)return {kind:'plain'};
  const scale=maxWidth/width;
  if(Array.from(text).length<=SHORT&&scale>=SHRINK)return {kind:'scale',scale};
  const chars=Array.from(text),limit=maxWidth/SQUEEZE;
  let low=0,high=chars.length;
  while(low<high){const mid=(low+high+1)>>1;if(measure(chars.slice(0,mid).join('').trimEnd()+'…')<=limit)low=mid;else high=mid-1;}
  return {kind:'cut',text:low?chars.slice(0,low).join('').trimEnd()+'…':'…'};
}

export function installReadableText(ctx:CanvasRenderingContext2D):void{
  if(installed.has(ctx))return;installed.add(ctx);
  const fill=ctx.fillText.bind(ctx),stroke=ctx.strokeText.bind(ctx),cache=new Map<string,Fit>();
  const fitFor=(text:string,maxWidth:number):Fit=>{
    const key=ctx.font+'\u0001'+maxWidth+'\u0001'+text;let fit=cache.get(key);
    if(!fit){fit=fitCanvasText(value=>ctx.measureText(value).width,text,maxWidth);if(cache.size>=CACHE)cache.clear();cache.set(key,fit);}
    return fit;
  };
  const draw=(native:(text:string,x:number,y:number,maxWidth?:number)=>void,text:string,x:number,y:number,maxWidth?:number)=>{
    if(maxWidth===undefined||!(maxWidth>0)||!text){if(maxWidth===undefined)native(text,x,y);else native(text,x,y,maxWidth);return;}
    const fit=fitFor(text,maxWidth);
    if(fit.kind==='plain')native(text,x,y,maxWidth);
    else if(fit.kind==='cut')native(fit.text,x,y,maxWidth);
    else{ctx.save();ctx.translate(x,y);ctx.scale(fit.scale,fit.scale);native(text,0,0);ctx.restore();}
  };
  ctx.fillText=(text:string,x:number,y:number,maxWidth?:number)=>draw(fill,String(text),x,y,maxWidth);
  ctx.strokeText=(text:string,x:number,y:number,maxWidth?:number)=>draw(stroke,String(text),x,y,maxWidth);
}
