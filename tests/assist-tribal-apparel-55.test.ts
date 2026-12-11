import {expect,test} from 'vitest';
import {drawClosedTribalApparel55,hasClosedTribalApparel55,ASSIST_TRIBAL_APPAREL_SCHEMA_505,type ClosedTribalApparelKind55} from '../src/sim/assist-villager-apparel-53.ts';
import {startingPawn} from '../src/sim/starting-pawns.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {APPAREL} from '../src/sim/apparel-rules.ts';
import {apparelCompatible} from '../src/sim/armor.ts';

const version=ASSIST_TRIBAL_APPAREL_SCHEMA_505;
const kinds:readonly ClosedTribalApparelKind55[]=['tribal-penitent','tribal-archer','tribal-warrior','tribal-hunter','tribal-heavy-archer','tribal-berserker','tribal-chief-ranged','tribal-chief-melee'];
function original(){const pawn=startingPawn(8,'Camille',0,0,0,50,123);pawn.appearance!.sex='male';delete pawn.health;return pawn;}

test('all eight fully covered original tribal kinds and, from schema 575, the tribal trader enter the closed producer',()=>{
 expect([...kinds,'tribal-trader'].every(hasClosedTribalApparel55)).toBe(true);
 for(const kind of ['villager','mercenary-gunner','unknown','__proto__'])expect(hasClosedTribalApparel55(kind)).toBe(false);
});

test('poverty does not invent an affordable item or bypass Core retries',()=>{
 let draws=0,seeds=0;
 const random={value(){draws++;return 0;},float:(min:number)=>min,integerValue(){seeds++;return 0;}};
 expect(drawClosedTribalApparel55('tribal-penitent',original(),{},random,version)).toEqual([]);
 // Headgear 1; optional assembly gate 81; failed spend/torso/coat 10 each.
 expect(draws).toBe(112);expect(seeds).toBe(1);
});

test.each(['tribal-penitent','tribal-archer'] as const)('the %s Nudist branch has no required apparel or extra quality draw',kind=>{
 const pawn=original();pawn.traits=['nudist'];let draws=0,seeds=0;
 const random={value(){draws++;return 0;},float:(min:number)=>min,integerValue(){seeds++;return 0;}};
 expect(drawClosedTribalApparel55(kind,pawn,{},random,version)).toEqual([]);
 expect(draws).toBe(31);expect(seeds).toBe(1);
});

test.each(kinds)('the %s set replays its own clothing, clinical projection and counter exactly',kind=>{
 for(const environment of [{},{twelfthTemperatures:[-25,-35] as const}]){
  const pawn=original(),before=structuredClone(pawn),a=new WorldGenerationRandom(343017),b=new WorldGenerationRandom(343017);
  const left=drawClosedTribalApparel55(kind,pawn,environment,a,version),right=drawClosedTribalApparel55(kind,pawn,environment,b,version);
  expect(left).toEqual(right);expect(a.state).toEqual(b.state);expect(pawn).toEqual(before);
  for(const [index,row] of left.entries()){
   expect(APPAREL[row.item]).toBeDefined();expect(row.wearable).toBe(true);
   expect(row.apparel.hitPoints).toBeGreaterThan(0);expect(row.apparel.hitPoints).toBeLessThanOrEqual(row.maximum);
   expect(['awful','poor','normal','good']).toContain(row.apparel.quality);
   expect(left.slice(index+1).every(other=>apparelCompatible(APPAREL[row.item].coverage,APPAREL[other.item].coverage))).toBe(true);
   if(!('twelfthTemperatures'in environment))expect(row.item.endsWith('-tribalwear')||row.item.endsWith('-parka')||row.item.endsWith('-war-veil')||row.item.endsWith('-tribal-headdress')||row.item.endsWith('-plate-armor')||row.item==='wood-war-mask').toBe(true);
  }
 }
});

test.each(['tribal-chief-ranged','tribal-chief-melee'] as const)('the Nudist %s draws Headdress then PlateArmor independently of the money limit',kind=>{
 const pawn=original();pawn.traits=['nudist'];let draws=0,seeds=0;
 const requiredDraws:number[]=[];
 const random={value(){draws++;return 0;},float(min:number,max:number){if(min===0)requiredDraws.push(max);return Math.fround(min);},integerValue(){seeds++;return 0;}};
 const result=drawClosedTribalApparel55(kind,pawn,{},random,version);
 // Highest abstract prices win when every reservoir comparison keeps its
 // first item. The required gold armor is far above the $450 birth budget.
 expect(result.map(row=>row.item)).toEqual(['hyperweave-tribal-headdress','gold-plate-armor']);
 expect(result.map(row=>[row.maximum,row.apparel.quality,row.apparel.hitPoints])).toEqual([[240,'poor',240],[174,'poor',174]]);
 // Covering succeeds, but a coat with no shirt fails the first 30 attempts.
 expect(requiredDraws).toHaveLength(31*(8+5));
 // Six stuff pairs normalize before the .01 wood penalty: not five metals,
 // not six unpenalized pairs, and not a budget-filtered required pool.
 expect(requiredDraws[12]).toBeCloseTo(.5437788,6);
 expect(draws).toBe(63);expect(seeds).toBe(1);
});

test.each([
 ['tribal-warrior','awful'],['tribal-hunter','poor'],
] as const)('the Nudist %s retains the true cloth-only WarVeil pool and its gear draws', (kind,quality)=>{
 const pawn=original();pawn.traits=['nudist'];let draws=0,seeds=0,comparisons=0;
 const random={value(){draws++;return 0;},float(min:number){if(min===0)comparisons++;return Math.fround(min);},integerValue(){seeds++;return 0;}};
 const result=drawClosedTribalApparel55(kind,pawn,{},random,version);
 expect(result.map(row=>row.item)).toEqual(['hyperweave-war-veil']);
 expect(result[0]!.apparel).toMatchObject({quality,hitPoints:96});
 expect(result[0]!.apparel.activeColor383).toBeUndefined();
 expect(comparisons).toBe(81*8);expect(draws).toBe(43);expect(seeds).toBe(1);
});

test.each(['tribal-heavy-archer','tribal-berserker'] as const)('the Nudist %s retains its singleton wooden WarMask without a reservoir draw',kind=>{
 const pawn=original();pawn.traits=['nudist'];let draws=0,seeds=0,reservoir=0;
 const random={value(){draws++;return 0;},float(min:number){if(min===0)reservoir++;return Math.fround(min);},integerValue(){seeds++;return 0;}};
 const result=drawClosedTribalApparel55(kind,pawn,{},random,version);
 expect(result.map(row=>row.item)).toEqual(['wood-war-mask']);
 expect(result[0]!.apparel).toMatchObject({quality:'poor',hitPoints:52});
 expect(result[0]!.apparel.activeColor383).toBeUndefined();
 expect(reservoir).toBe(0);expect(draws).toBe(32);expect(seeds).toBe(1);
});
