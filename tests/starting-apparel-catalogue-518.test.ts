import {expect,test} from 'vitest';
import {CORE_STARTING_APPAREL_STUFFS_518,makeStartingApparelCatalogue518} from '../src/sim/starting-apparel-catalogue-518.ts';

test('Core pair normalization precedes the faction filter and preserves tied definition order',()=>{
 const pairs=makeStartingApparelCatalogue518([
  ['pants',40,1600,100,false,true,false,false],
  ['tshirt',40,1600,100,true,false,true,false],
 ]);
 const synthread=pairs.filter(row=>row.material==='synthread');
 expect(pairs).toHaveLength(58);
 expect(synthread.map(row=>[row.item,row.price,row.maximum])).toEqual([
  ['synthread-pants',Math.fround(165.75999450683594),130],
  ['synthread-tshirt',Math.fround(165.75999450683594),130],
 ]);
 // ThingStuffPair retains the full 29-stuff normalization even when the
 // final faction permits only Synthread. A normalized one-stuff pool is 1.
 expect(synthread[0]!.commonality).toBeLessThan(1);
 expect(synthread[0]!.commonality).toBe(synthread[1]!.commonality);
});

test('Tuque normalizes its nine Fabrics and its own half-commonality before faction filtering',()=>{
 const pairs=makeStartingApparelCatalogue518([
  ['tuque',20,1200,80,false,false,false,false,.5],
 ],CORE_STARTING_APPAREL_STUFFS_518.slice(0,9));
 expect(pairs.map(row=>row.material)).toEqual([
  'hyperweave','devilstrand','synthread','alpaca-wool','sheep-wool','megasloth-wool','muffalo-wool','bison-wool','cloth',
 ]);
 expect(pairs.find(row=>row.material==='synthread')).toMatchObject({item:'synthread-tuque',maximum:104});
 expect(pairs.reduce((sum,row)=>sum+row.commonality,0)).toBeCloseTo(.5,6);
 expect(pairs.some(row=>row.material==='plainleather')).toBe(false);
});

test('MaxHitPoints rounds to five only over two hundred, including the native parka maximum',()=>{
 const pairs=makeStartingApparelCatalogue518([['parka',80,8000,180,true,false,false,true]]);
 expect(pairs.find(row=>row.item==='devilstrand-parka')!.maximum).toBe(235);
 expect(pairs.find(row=>row.item==='hyperweave-parka')!.maximum).toBe(430);
 expect(pairs.find(row=>row.item==='guinea-pig-fur-parka')!.maximum).toBe(108);
});
