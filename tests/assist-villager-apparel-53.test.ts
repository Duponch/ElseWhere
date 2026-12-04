import {expect,test} from 'vitest';
import {drawVillagerApparel53} from '../src/sim/assist-villager-apparel-53.ts';
import {startingPawn} from '../src/sim/starting-pawns.ts';
import {SCHEMA_VERSION} from '../src/sim/types.ts';

const pawn=()=>{
 const actor=startingPawn(18,'Solène',0,0,0,50,123);
 if(!actor.appearance)throw Error('Missing fixture appearance');
 actor.appearance.sex='female';delete actor.health;
 return actor;
};
function firstAffordable(){
 let fixedSeeds=0;
 return {value:()=>Math.fround(.5),float:(min:number)=>Math.fround(min),integerValue(){fixedSeeds++;return 4444;},get fixedSeeds(){return fixedSeeds;}};
}
test('the villager considers the expensive Human leather shirt without substituting its true maximum',()=>{
 const random=firstAffordable(),outfit=drawVillagerApparel53(pawn(),{},random,SCHEMA_VERSION);
 // At the minimum $200 budget, the $198.72 shirt leads the descending-price
 // candidates. The eighty-attempt fallback admits it without leg coverage.
 expect(outfit.map(row=>row.item)).toEqual(['humanleather-shirt']);
 expect(outfit[0]).toMatchObject({maximum:130,wearable:true,apparel:{quality:'poor',hitPoints:130,material:'humanleather'}});
 expect(random.fixedSeeds).toBe(1);
});

test('the free warmth branch performs three torso attempts then adds the cheap warm hat',()=>{
 const actor=pawn();actor.traits=['nudist'];
 const outfit=drawVillagerApparel53(actor,{twelfthTemperatures:[-50,-40]},firstAffordable(),SCHEMA_VERSION);
 // Nudist suppresses the initial set; it does not suppress Core's free warmth.
 // First the Synthread shirt, then the dog-leather parka. On the third
 // attempt the $180.72 Alpaca shirt outranks the cheaper cloth parka. It
 // replaces the shirt on the skin layer while leaving the shell in place.
 expect(outfit.map(row=>row.item)).toEqual(['dog-leather-parka','alpaca-wool-shirt','cloth-tuque']);
 expect(outfit.map(row=>row.maximum)).toEqual([235,100,80]);
 expect(outfit.slice(0,2).map(row=>row.apparel.activeColor383)).toEqual([undefined,undefined]);
 expect(outfit[2]!.apparel.activeColor383).toEqual({r:Math.fround(.65),g:Math.fround(.65),b:Math.fround(.65),a:1});
});

test('the next twelfth matters only after a neutral current twelfth',()=>{
 const actor=pawn();actor.traits=['nudist'];
 expect(drawVillagerApparel53(actor,{twelfthTemperatures:[16,-50]},firstAffordable(),SCHEMA_VERSION).map(row=>row.item))
  .toEqual(['synthread-shirt','cloth-tuque']);
 // The warm request still uses the CURRENT map temperature for its safety
 // check. At 16°C, a safe first shirt ends the free torso loop immediately,
 // then the minimum 52°C insulation requirement still requests the hat.
});
