/** Colonist portraits prepared for the bar. A portrait is an SVG of a few
 * thousand polygons (one clip path per painted face): drawing the SVG image
 * rasterizes all of it again at every repaint of its card, 4 to 20 ms each.
 * The bar draws an immutable bitmap instead, rasterized once per appearance
 * and size from that same SVG, so a repaint is a copy. */
const LIMIT=128;
const bitmaps=new Map<string,ImageBitmap>();

/** Bitmap already prepared for this key, most recently used last. */
export function preparedPortraitBitmap(key:string):ImageBitmap|undefined {
  const hit=bitmaps.get(key);
  if(hit){bitmaps.delete(key);bitmaps.set(key,hit);}
  return hit;
}

/** Rasterizes a loaded portrait image once at `width`×`height` pixels.
 * Returns undefined where the platform cannot (the caller then draws the
 * image itself, as before). An evicted bitmap is not closed: a card may still
 * show it. */
export function preparePortraitBitmap(image:CanvasImageSource,width:number,height:number,key:string):ImageBitmap|undefined {
  if(typeof OffscreenCanvas!=='function'||typeof ImageBitmap==='undefined'||!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<=0||height<=0)return;
  try{
    // A software canvas: its bitmap holds pixels in memory. A bitmap kept on
    // the GPU does not draw the same pixels the first time and the next ones
    // on the bar's software sheet, which repaints cards one at a time.
    const canvas=new OffscreenCanvas(width,height),ctx=canvas.getContext('2d',{willReadFrequently:true});
    if(!ctx)return;
    ctx.drawImage(image,0,0,width,height);
    const bitmap=canvas.transferToImageBitmap();
    if(bitmaps.size>=LIMIT)bitmaps.delete(bitmaps.keys().next().value!);
    bitmaps.set(key,bitmap);
    return bitmap;
  }catch{return;}
}

export function portraitBitmapCount():number {return bitmaps.size;}
/** Tests only. */
export function clearPortraitBitmaps():void {bitmaps.clear();}
