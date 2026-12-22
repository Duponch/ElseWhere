import {expect,test} from 'vitest';
import {medicalCamp} from './scenarios/health.ts';
import {affordanceOverlayColor657,fertilityOverlayColor657,mapDataOverlayPixels657,MAP_DATA_OPACITY_657,temperatureOverlayColor657} from '../src/ui/map-data-overlay-657.ts';
import type {Tile,World} from '../src/sim/types.ts';

const off={fertility:false,affordance:false,temperature:false};
const texel=(w:World,pixels:Uint8Array,x:number,z:number)=>[...pixels.slice((z*w.width+x)*4,(z*w.width+x)*4+4)];
const alpha=Math.round(MAP_DATA_OPACITY_657*255);

test('the fertility scale is Core’s: clear at 69 % and below, then yellow, pale green and green',()=>{
  expect([0,.69,.7,.95,1,1.1,1.4,2.8].map(fertilityOverlayColor657)).toEqual([undefined,undefined,[255,235,4],[255,235,4],[150,250,150],[150,250,150],[0,255,0],[0,255,0]]);
});
test('terrain support: heavy ground is clear, a bridge is light, marsh and deep water take nothing',()=>{
  const world=medicalCamp(1,32,2000),color=(tile:Partial<Tile>)=>affordanceOverlayColor657({terrain:'grass',moisture:0,...tile} as Tile,world);
  expect(color({terrain:'grass'})).toBeUndefined();
  expect(color({terrain:'water-shallow',bridge:true})).toEqual([255,130,0]);
  expect(color({terrain:'water'})).toEqual([255,0,0]);
});
test('temperature runs from dark blue at −25 °C to red at 100 °C, linear between two marks',()=>{
  expect(temperatureOverlayColor657(-40)).toEqual([0,3,0x5b]);expect(temperatureOverlayColor657(25)).toEqual([0x15,0xb0,0x1a]);expect(temperatureOverlayColor657(200)).toEqual([0xe5,0,0]);
  const middle=temperatureOverlayColor657(37.5);expect(middle[0]).toBeCloseTo((0x15+0xff)/2);expect(middle[2]).toBeCloseTo((0x1a+0x14)/2);
});
test('one texel per cell: rock and walls stay clear, a room shows its own air, overlays stack',()=>{
  const w=medicalCamp(1,32,2000);
  w.tiles[5]!.terrain='rock';w.structures.push({id:w.nextId++,kind:'wall',material:'wood',x:6,z:0,orientation:0,footprint:'standard'});
  w.tiles[7]!.terrain='rich-soil';w.tiles[8]!.terrain='grass';w.thermal={regions:[{cells:[8],temperature:100}]};
  expect(mapDataOverlayPixels657(w,off).every(v=>v===0)).toBe(true);
  const fertility=mapDataOverlayPixels657(w,{...off,fertility:true});
  expect(texel(w,fertility,5,0)[3]).toBe(0);expect(texel(w,fertility,6,0)[3]).toBe(0);
  expect(texel(w,fertility,7,0)).toEqual([0,255,0,alpha]);expect(texel(w,fertility,8,0)).toEqual([150,250,150,alpha]);
  const heat=mapDataOverlayPixels657(w,{...off,temperature:true});
  expect(texel(w,heat,8,0)).toEqual([0xe5,0,0,alpha]);expect(texel(w,heat,6,0)[3]).toBe(0);expect(texel(w,heat,9,0)[3]).toBe(alpha);
  const both=mapDataOverlayPixels657(w,{...off,fertility:true,temperature:true});
  expect(texel(w,both,8,0)[3]).toBe(Math.round((1-(1-MAP_DATA_OPACITY_657)**2)*255));
});
