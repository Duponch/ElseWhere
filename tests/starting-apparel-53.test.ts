import {expect,test} from 'vitest';
import {drawStartingApparel53} from '../src/sim/starting-apparel-53.ts';
import {startingPawn} from '../src/sim/starting-pawns.ts';
import {SCHEMA_VERSION} from '../src/sim/types.ts';

function scripted(values:readonly number[]){
 let at=0,ints=0;
 const next=()=>{const result=values[at++];if(result===undefined)throw Error('Unexpected starter apparel draw');return Math.fround(result);};
 return {
  value:next,
  float(min:number,max:number){min=Math.fround(min);max=Math.fround(max);return max<=min?min:Math.fround(Math.fround(next()*Math.fround(max-min))+min);},
  integerValue(){ints++;return 11223;},
  get consumed(){return at;},get fixedSeeds(){return ints;},
 };
}
const male=()=>{const pawn=startingPawn(8,'Camille',0,0,0,50,123);if(!pawn.appearance)throw Error('Missing fixture appearance');pawn.appearance.sex='male';delete pawn.health;return pawn;};

test('the industrial starter spends from the complete Synthread-only pool in stable price order',()=>{
 // One reservoir result chooses pants, then the remaining affordable T-shirt.
 // The required spend target and both covering checks all execute afterward.
 const random=scripted([0,.9,.5,0,.99,0,.5,.5,0,0,0,0]);
 const clothes=drawStartingApparel53('crashlanded',male(),random,SCHEMA_VERSION);
 expect(clothes.map(row=>row.item)).toEqual(['synthread-pants','synthread-tshirt']);
 expect(clothes.map(row=>row.apparel)).toEqual([
  {quality:'normal',hitPoints:130,material:'synthread',corpseWear284:false},
  {quality:'normal',hitPoints:130,material:'synthread',corpseWear284:false},
 ]);
 expect(clothes.every(row=>row.wearable)).toBe(true);
 expect(random.consumed).toBe(12);expect(random.fixedSeeds).toBe(1);
});

test('the tribal constant budget consumes no money draw and MakeThing draws its actual Cloth pigment last',()=>{
 const random=scripted([.5,.5,.99,.5,.99,.99,.99,0]);
 const clothes=drawStartingApparel53('lost-tribe',male(),random,SCHEMA_VERSION);
 expect(clothes.map(row=>row.item)).toEqual(['cloth-tribalwear']);
 expect(clothes[0]!.apparel).toEqual({quality:'normal',hitPoints:100,material:'cloth',corpseWear284:false,
  activeColor383:{r:Math.fround(.4),g:Math.fround(.3),b:Math.fround(.15),a:1}});
 expect(random.consumed).toBe(8);expect(random.fixedSeeds).toBe(1);
});

test('all industrial scenarios generate the same gear before the naked scenario modifier',()=>{
 const values=[0,.9,.5,0,.99,0,.5,.5,0,0,0,0],pawn=male();
 pawn.traits=['nudist'];
 const ordinary=drawStartingApparel53('crashlanded',pawn,scripted(values),SCHEMA_VERSION);
 for(const scenario of ['rich-explorer','naked-brutality'] as const){
  const random=scripted(values);
  expect(drawStartingApparel53(scenario,pawn,random,SCHEMA_VERSION)).toEqual(ordinary);
  expect(random.consumed).toBe(values.length);
 }
});

test('Core accepts the naked fallback only after eighty rejected sets',()=>{
 let valueCalls=0,fixedSeeds=0;
 const random={
  value(){valueCalls++;return 0;},
  float(min:number){return Math.fround(min);},
  integerValue(){fixedSeeds++;return 1;},
 };
 const clothes=drawStartingApparel53('lost-tribe',male(),random,SCHEMA_VERSION);
 expect(clothes).toEqual([]);
 // Headgear 1; assemblies 81; failed spending rolls 10; failed torso rolls
 // 10; empty-set coat rolls 10. The naked fallback itself consumes no value.
 expect(valueCalls).toBe(112);expect(fixedSeeds).toBe(1);
});
