import {expect,test} from 'vitest';
import {activeApparelColorHex383,drawManufacturedApparelColor383,parseActiveApparelColor383,validActiveApparelColor383} from '../src/sim/apparel-active-color-383';
import {newApparelState} from '../src/sim/apparel-rules';
import {validApparelShape} from '../src/sim/apparel-save';
import {apparelAppearance} from '../src/render/character-apparel';
import {ScenePilePresentation} from '../src/render/ScenePilePresentation';
import {SnapshotChangeJournal} from '../src/bridge/snapshots';
import {pileParts} from '../src/render/pile-parts';
import type {MaterialPile,World} from '../src/sim/types';

const red={r:1,g:0,b:0,a:1},blue={r:0,g:0,b:1,a:1},green={r:0,g:1,b:0,a:1};
const pile=(id:number,item:'cloth-shirt'|'cloth-pants'|'cloth-parka'|'cloth-cowboy-hat',activeColor383=red):MaterialPile=>({id,kind:'apparel',item,quantity:1,owner:{type:'ground',x:4,z:4},apparel:{...newApparelState(item),activeColor383}});

test('Core pigment is a strict single-precision RGBA record, not a birth palette or a historical field',()=>{
 const c=parseActiveApparelColor383('RGBA(0.635, 0.616, 0.596, 0.900)')!;
 expect(c).toEqual({r:Math.fround(.635),g:Math.fround(.616),b:Math.fround(.596),a:Math.fround(.9)});
 expect(parseActiveApparelColor383('RGBA(NaN, 0, 0, 1)')).toBeUndefined();
 expect(parseActiveApparelColor383('RGBA(1.1, 0, 0, 1)')).toBeUndefined();
 expect(validActiveApparelColor383({activeColor383:c},383)).toBe(true);
 expect(validActiveApparelColor383({activeColor383:{...c,r:.635}},383)).toBe(false);
 expect(validActiveApparelColor383({activeColor383:{...c,extra:1}},383)).toBe(false);
 expect(validActiveApparelColor383({activeColor383:undefined},383)).toBe(false);
 const p=pile(1,'cloth-shirt',c);
 const raw=p as unknown as Record<string,unknown>;
 expect(validApparelShape(raw,383)).toBe(true);expect(validApparelShape(raw,382)).toBe(false);
 expect(activeApparelColorHex383(red)).toBe(0xff0000);expect(activeApparelColorHex383(blue)).toBe(0x0000ff);
});

test('manufacturing uses only the real cloth/no-stuff generators and consumes their exact local draws',()=>{
 const draws=(values:number[])=>{let n=0;return {rand:()=>{if(n>=values.length)throw Error('unexpected extra draw');return values[n++]!;},calls:()=>n};};
 const no=draws([]);expect(drawManufacturedApparelColor383('plainleather-pants',no.rand)).toBeUndefined();expect(no.calls()).toBe(0);
 const white=draws([.05]);expect(drawManufacturedApparelColor383('cloth-shirt',white.rand)).toBeUndefined();expect(white.calls()).toBe(1);
 const gray=draws([.9,.05]);expect(drawManufacturedApparelColor383('cloth-pants',gray.rand)).toEqual({r:Math.fround(.4),g:Math.fround(.4),b:Math.fround(.4),a:1});expect(gray.calls()).toBe(2);
 const parka=draws([0]);expect(drawManufacturedApparelColor383('cloth-parka',parka.rand)).toMatchObject({r:Math.fround(.33),g:Math.fround(.33),b:Math.fround(.33),a:1});
 const flak=draws([.9]);expect(drawManufacturedApparelColor383('flak-pants',flak.rand)).toMatchObject({r:Math.fround(.62),a:1});
});

test('individual worn layers keep their saved pigment and the same-cell loose items do not merge visually',()=>{
 const shirt=pile(1,'cloth-shirt',red),pants=pile(2,'cloth-pants',blue),parka=pile(3,'cloth-parka',green),hat=pile(4,'cloth-cowboy-hat',blue);
 const look=apparelAppearance([shirt,pants,parka,hat]);
 expect(look).toMatchObject({color:0x00ff00,shirtColor383:0xff0000,outerColor383:0x00ff00,pantsColor383:0x0000ff,hatColor383:0x0000ff});
 const second=pile(5,'cloth-shirt',blue);
 const world={seed:912,width:16,height:16,tick:0,schemaVersion:383,piles:[shirt,second],structures:[],jobs:[]} as unknown as World;
 const journal=new SnapshotChangeJournal();journal.reset(world,1,1);const owner=new ScenePilePresentation();
 const read=(w:World)=>{owner.prepareSupports(w);const frame=owner.read(w,new Map());if(!frame)throw Error('expected a resident projection');return frame;};
 const before=read(world);const bundles=owner.inspect().flatMap(c=>c.bundles);
 expect(bundles.map(b=>b.activeColor383)).toEqual([0xff0000,0x0000ff]);
 expect(pileParts(bundles).map(p=>p.color)).toEqual(expect.arrayContaining([0xff0000,0x0000ff]));expect(owner.acknowledge(before)).toBe(true);
 const changed={...shirt,apparel:{...shirt.apparel!,activeColor383:green}};
 const next={...world,piles:[changed,second]};journal.append(world,next,1,2,[],[]);
 const after=read(next);expect(after.changedChunks).toHaveLength(1);
 expect(owner.inspect().flatMap(c=>c.bundles).map(b=>b.activeColor383)).toEqual([0x00ff00,0x0000ff]);
});
