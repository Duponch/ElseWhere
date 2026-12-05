import {expect,test} from 'vitest';
import {councilmanPackAvailable54,drawCouncilmanApparel54,drawTownGuardApparel54,drawMercenaryGunnerApparel54,drawTownApparelGearState54,ASSIST_TOWN_APPAREL_SCHEMA_504} from '../src/sim/assist-villager-apparel-53.ts';
import {startingPawn} from '../src/sim/starting-pawns.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {APPAREL} from '../src/sim/apparel-rules.ts';
import {apparelCompatible} from '../src/sim/armor.ts';

const version=ASSIST_TOWN_APPAREL_SCHEMA_504;
function original(){const pawn=startingPawn(8,'Camille',0,0,0,50,123);pawn.appearance!.sex='male';delete pawn.health;return pawn;}

test('Core pack definition gates are independent and stable at the actual short hashes',()=>{
 expect(['smokepop-belt','firefoam-pack'].map(item=>councilmanPackAvailable54(item as 'smokepop-belt'|'firefoam-pack',0))).toEqual([false,false]);
 expect(councilmanPackAvailable54('smokepop-belt',2)).toBe(false);expect(councilmanPackAvailable54('firefoam-pack',2)).toBe(true);
 expect(councilmanPackAvailable54('smokepop-belt',11)).toBe(true);expect(councilmanPackAvailable54('firefoam-pack',11)).toBe(false);
 for(let repeat=0;repeat<3;repeat++)expect(councilmanPackAvailable54('firefoam-pack',2)).toBe(true);
});

test('a Nudist councilman still regenerates the required bowler on each rejected set',()=>{
 const pawn=original();pawn.traits=['nudist'];let draws=0,seeds=0,hatSelections=0;
 const random={value(){draws++;return 0;},float(min:number){if(min===0)hatSelections++;return Math.fround(min);},integerValue(){seeds++;return 0;}};
 const result=drawCouncilmanApparel54(pawn,{},random,version);
 expect(result.map(row=>row.item)).toEqual(['thrumbofur-bowler-hat']);
 expect(result[0]!.apparel).toMatchObject({quality:'normal',hitPoints:160,material:'thrumbofur'});
 // 29 material pairs, 28 reservoir comparisons, freshly sampled 81 times.
 expect(hatSelections).toBe(28*81);
 // Headgear 1; spend/torso/coat 10 each; one final quality, no wear draw.
 expect(draws).toBe(32);expect(seeds).toBe(1);
});

test('the guard has no required hat and the NonPlayer Nudist stage consumes no assembly draws',()=>{
 const pawn=original();pawn.traits=['nudist'];let draws=0,seeds=0;
 const random={value(){draws++;return 0;},float:(min:number)=>min,integerValue(){seeds++;return 0;}};
 expect(drawTownGuardApparel54(pawn,{},random,version)).toEqual([]);
 expect(draws).toBe(31);expect(seeds).toBe(1);
});

test('the two kinds distinguish quality-bearing apparel from the no-quality firefoam pack',()=>{
 let calls=0;
 const draw=()=>{calls++;return 0;};
 expect(drawTownApparelGearState54('town-councilman','firefoam-pack',100,draw)).toEqual({quality:'normal',hitPoints:100});
 expect(calls).toBe(0);
 expect(drawTownApparelGearState54('town-councilman','cloth-bowler-hat',80,draw)).toEqual({quality:'normal',hitPoints:80});
 expect(calls).toBe(1);
 expect(drawTownApparelGearState54('town-guard','firefoam-pack',100,draw)).toEqual({quality:'normal',hitPoints:60});
 expect(calls).toBe(2);
 expect(drawTownApparelGearState54('town-guard','smokepop-belt',100,draw)).toEqual({quality:'poor',hitPoints:60});
 expect(calls).toBe(4);
 expect(drawTownApparelGearState54('mercenary-gunner','firefoam-pack',100,draw)).toEqual({quality:'normal',hitPoints:70});
 expect(calls).toBe(5);
 expect(drawTownApparelGearState54('mercenary-gunner','silver-flak-helmet',84,draw)).toEqual({quality:'poor',hitPoints:59});
 expect(calls).toBe(7);
});

test.each([drawCouncilmanApparel54,drawTownGuardApparel54,drawMercenaryGunnerApparel54])('closed allied apparel replay preserves originals, layers and the ongoing stream',draw=>{
 for(const environment of [{},{twelfthTemperatures:[-25,-35] as const}]){
  const pawn=original(),before=structuredClone(pawn),a=new WorldGenerationRandom(343017),b=new WorldGenerationRandom(343017);
  const left=draw(pawn,environment,a,version),right=draw(pawn,environment,b,version);
  expect(left).toEqual(right);expect(a.state).toEqual(b.state);expect(pawn).toEqual(before);
  for(const [index,row] of left.entries()){
   expect(APPAREL[row.item]).toBeDefined();expect(row.wearable).toBe(true);
   expect(row.apparel.hitPoints).toBeGreaterThan(0);expect(row.apparel.hitPoints).toBeLessThanOrEqual(row.maximum);
   expect(['poor','normal','good','excellent']).toContain(row.apparel.quality);
   expect(left.slice(index+1).every(other=>apparelCompatible(APPAREL[row.item].coverage,APPAREL[other.item].coverage))).toBe(true);
   if(row.item==='firefoam-pack')expect(row.apparel).toMatchObject({quality:'normal',charges416:1});
   if(row.item==='smokepop-belt')expect(row.apparel).toMatchObject({charges416:3});
  }
 }
});

test('mercenary selection requires the complete helmet schema before reading the generator',()=>{
 const random={value:()=>{throw Error('Early random draw');},float:()=>{throw Error('Early random draw');},integerValue:()=>{throw Error('Early random draw');}};
 expect(()=>drawMercenaryGunnerApparel54(original(),{},random,502)).toThrow('complete Core metal flak-helmet catalogue');
});

test('the mercenary NonPlayer Nudist branch retains no forced helmet or artificial armor',()=>{
 const pawn=original();pawn.traits=['nudist'];let draws=0,seeds=0;
 const random={value(){draws++;return 0;},float:(min:number)=>min,integerValue(){seeds++;return 0;}};
 expect(drawMercenaryGunnerApparel54(pawn,{},random,version)).toEqual([]);
 expect(draws).toBe(31);expect(seeds).toBe(1);
});
