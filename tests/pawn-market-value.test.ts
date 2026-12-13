import {expect,test} from 'vitest';
import {averageSkillFactor,humanLifeStagePriceFactor,humanMarketValue,humanPriceFactor,livingAnimalMarketValue,HUMAN_BASE_MARKET_VALUE} from '../src/sim/pawn-market-value.ts';
import {PAWN_WEALTH_SCHEMA} from '../src/sim/pawn-wealth-schema.ts';
import {colonyWealth} from '../src/sim/colony-wealth.ts';
import {adoptColonyEconomy} from '../src/sim/colony-economy.ts';
import {validateColonyEconomy} from '../src/sim/colony-economy-save.ts';
import {caravanWealthForStoryteller592} from '../src/sim/caravan-threat-points-592.ts';
import {pileMarketValue} from '../src/sim/trade-prices.ts';
import {BACKGROUND_SKILL_IDS} from '../src/sim/colonist-backgrounds.ts';
import {HUMAN_YEAR_TICKS} from '../src/sim/human-age.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {SCHEMA_VERSION,type Pawn,type World} from '../src/sim/types.ts';
import type {AwayGroup} from '../src/sim/group-capture.ts';
import {medicalCamp,controlledInjury} from './scenarios/health.ts';
import {domesticColony} from './scenarios/domestic-colony.ts';

const f=Math.fround;
/** Declared preparation: every skill at one level, no background refusal. */
function plain(p:Pawn,level:number):Pawn {
 delete p.background;p.traits=[];delete p.health;
 p.age={biologicalTicks:30*HUMAN_YEAR_TICKS,chronologicalTicks:30*HUMAN_YEAR_TICKS};
 for(const id of BACKGROUND_SKILL_IDS)(p.skills as unknown as Record<string,unknown>)[id]={level,xp:0,dailyXp:0,passion:0};
 return p;
}

test('a healthy adult with average skills is worth the human base value, like Core',()=>{
 const p=plain(medicalCamp(1).pawns[0]!,0);
 // AverageSkillCurve (0, 0.2), (5.5, 1), (20, 3).
 expect(averageSkillFactor(0)).toBeCloseTo(.2,6);expect(averageSkillFactor(5.5)).toBe(1);expect(averageSkillFactor(20)).toBe(3);
 expect(averageSkillFactor(12.75)).toBeCloseTo(2,5);
 for(const id of BACKGROUND_SKILL_IDS)(p.skills as unknown as Record<string,{level:number}>)[id]!.level=id==='shooting'?0:6;
 // Mean 66/12 = 5.5.
 expect(humanPriceFactor(p)).toBeCloseTo(1,5);
 expect(humanMarketValue(p)).toBe(HUMAN_BASE_MARKET_VALUE);
 // A mean of 0 skills: 1750 x 0.2 = 350.
 for(const id of BACKGROUND_SKILL_IDS)(p.skills as unknown as Record<string,{level:number}>)[id]!.level=0;
 expect(humanMarketValue(p)).toBe(350);
});

test('age, traits and beauty move the factor as Core does',()=>{
 expect(humanLifeStagePriceFactor(1)).toBe(.5);expect(humanLifeStagePriceFactor(5)).toBe(.9);expect(humanLifeStagePriceFactor(12)).toBe(1);expect(humanLifeStagePriceFactor(40)).toBe(1);
 const p=plain(medicalCamp(1).pawns[0]!,0);
 for(const id of BACKGROUND_SKILL_IDS)(p.skills as unknown as Record<string,{level:number}>)[id]!.level=id==='shooting'?0:6;
 p.traits=['beautiful'];expect(humanPriceFactor(p)).toBeCloseTo(1.4,5);
 p.traits=['abrasive','staggeringly-ugly'];expect(humanPriceFactor(p)).toBeCloseTo(1-.15-.4,5);
 p.traits=['pyromaniac','annoying-voice','creepy-breathing','wimp','staggeringly-ugly'];
 // 1 - 0.2 - 0.2 - 0.1 - 0.15 - 0.4 is under the 0.1 floor.
 expect(humanPriceFactor(p)).toBeCloseTo(.1,6);expect(humanMarketValue(p)).toBe(175);
 p.traits=[];p.age={biologicalTicks:5*HUMAN_YEAR_TICKS,chronologicalTicks:5*HUMAN_YEAR_TICKS};
 expect(humanMarketValue(p)).toBe(1575);
});

test('wounds lower the trade capacities and installed parts add their own value',()=>{
 const w=medicalCamp(1),p=plain(w.pawns[0]!,0);
 for(const id of BACKGROUND_SKILL_IDS)(p.skills as unknown as Record<string,{level:number}>)[id]!.level=id==='shooting'?0:6;
 const healthy=humanMarketValue(p);
 controlledInjury(w,p,'left-leg',8000,'cut');
 const wounded=humanMarketValue(p);
 expect(wounded).toBeLessThan(healthy);expect(wounded).toBeGreaterThan(0);
 expect(wounded%5).toBe(0);
 // A bionic arm adds the BaseMarketValue of the item it gives back.
 const arm=pileMarketValue({item:'bionic-arm'} as Parameters<typeof pileMarketValue>[0])!;
 expect(arm).toBeGreaterThan(1);
 p.health!.injuries=[];p.health!.missing=[{part:'left-shoulder',bornAt:w.tick,nonFresh:true}];
 const armless=humanMarketValue(p);
 p.health!.missing=[];p.health!.artificialParts=[{part:'left-shoulder',kind:'bionic-arm',installedAt:w.tick}];
 const bionic=humanMarketValue(p);
 expect(bionic).toBeGreaterThan(armless+arm*.9);
});

test('a wounded tame animal now has a price, lower than a healthy one',()=>{
 const w=domesticColony(),[wild,patient]=w.wildlife!.animals;
 const value=livingAnimalMarketValue(patient!);
 expect(value).toBeGreaterThan(0);
 const healthy=livingAnimalMarketValue(wild!)!;
 expect(value!).toBeLessThan(healthy);
});

test('colony wealth counts people and tame animals from the pawn wealth schema, and saves',()=>{
 const w=domesticColony();
 expect(SCHEMA_VERSION).toBeGreaterThanOrEqual(PAWN_WEALTH_SCHEMA);
 const wealth=colonyWealth(w);
 const person=humanMarketValue(w.pawns[0]!),hare=livingAnimalMarketValue(w.wildlife!.animals[1]!)!;
 expect(wealth.pawnsKnown).toBeCloseTo(person+hare,4);
 expect(wealth.unpricedPawnIds).toEqual([]);
 expect(wealth.knownStorytellerWealth).toBe(wealth.items+wealth.pawnsKnown+(wealth.structures+wealth.floors)*.5);
 expect(adoptColonyEconomy(w)).toBe(true);
 expect(w.economy!.wealth.pawnsKnown).toBeGreaterThan(0);
 expect(validateColonyEconomy(w,w.schemaVersion)).toEqual([]);
 const loaded=deserializeWorld(serializeWorld(w));
 expect(loaded.economy!.wealth.pawnsKnown).toBe(w.economy!.wealth.pawnsKnown);
 expect(validateWorld(loaded)).toEqual([]);
 // The previous format never priced people.
 expect(validateColonyEconomy(w,PAWN_WEALTH_SCHEMA-1)).toEqual(['Invalid colony economy.']);
});

test('before the pawn wealth schema the census keeps people unpriced',()=>{
 const w=domesticColony();(w as {schemaVersion:number}).schemaVersion=PAWN_WEALTH_SCHEMA-1;
 const wealth=colonyWealth(w);
 expect(wealth.pawnsKnown).toBe(0);
 expect(wealth.unpricedPawnIds).toEqual([w.pawns[0]!.id,w.wildlife!.animals[1]!.id]);
});

test('a caravan counts its people and animals at 0.7 of their value',()=>{
 const w:World=domesticColony(),p=w.pawns[0]!,hare=w.wildlife!.animals[1]!;
 const group={items:[],packed:[],members:[p],animalOwners:{members:[hare]}} as unknown as AwayGroup;
 expect(caravanWealthForStoryteller592(group,SCHEMA_VERSION)).toBeCloseTo(f(humanMarketValue(p)+livingAnimalMarketValue(hare)!)*.7,2);
});
