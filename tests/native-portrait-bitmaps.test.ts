import {afterEach,expect,test,vi} from 'vitest';
import {clearPortraitBitmaps,portraitBitmapCount,preparePortraitBitmap,preparedPortraitBitmap} from '../src/ui3d/native-portrait-bitmaps';

// Portrait bitmaps of the colonist bar: one raster per appearance and size.
class Bitmap {constructor(readonly width:number,readonly height:number){}}
function platform(fail=false){
 const draws:unknown[][]=[];
 vi.stubGlobal('ImageBitmap',Bitmap);
 vi.stubGlobal('OffscreenCanvas',class {constructor(readonly width:number,readonly height:number){}
  getContext(){return {drawImage:(...args:unknown[])=>{if(fail)throw Error('tainted');draws.push(args);}};}
  transferToImageBitmap(){return new Bitmap(this.width,this.height);}});
 return draws;
}
const source={} as CanvasImageSource;
afterEach(()=>{vi.unstubAllGlobals();clearPortraitBitmaps();});

test('a portrait is rasterized once at the requested size and found again by its key',()=>{
 const draws=platform(),bitmap=preparePortraitBitmap(source,116,108,'a')!;
 expect(bitmap).toBeInstanceOf(Bitmap);expect([bitmap.width,bitmap.height]).toEqual([116,108]);expect(draws).toEqual([[source,0,0,116,108]]);
 expect(preparedPortraitBitmap('a')).toBe(bitmap);expect(preparedPortraitBitmap('b')).toBeUndefined();expect(portraitBitmapCount()).toBe(1);
});

test('without the platform, or on a refused size or draw, the caller keeps the image',()=>{
 expect(preparePortraitBitmap(source,116,108,'a')).toBeUndefined();
 platform();
 for(const [w,h] of [[0,10],[10,0],[1.5,10],[10,NaN],[-1,4]] as const)expect(preparePortraitBitmap(source,w,h,'a')).toBeUndefined();
 platform(true);expect(preparePortraitBitmap(source,116,108,'a')).toBeUndefined();
 expect(portraitBitmapCount()).toBe(0);expect(preparedPortraitBitmap('a')).toBeUndefined();
});

test('the least recently used bitmap leaves first',()=>{
 platform();
 for(let i=0;i<128;i++)preparePortraitBitmap(source,8,8,`k${i}`);
 expect(portraitBitmapCount()).toBe(128);
 const kept=preparedPortraitBitmap('k0')!;
 preparePortraitBitmap(source,8,8,'next');
 expect(portraitBitmapCount()).toBe(128);expect(preparedPortraitBitmap('k0')).toBe(kept);expect(preparedPortraitBitmap('k1')).toBeUndefined();expect(preparedPortraitBitmap('k2')).toBeDefined();
});
