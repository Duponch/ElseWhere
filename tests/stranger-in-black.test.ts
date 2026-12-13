import {expect,it} from 'vitest';
import type {World} from '../src/sim/types.ts';
import {
  STRANGER_DELAY_TICKS,STRANGER_IN_BLACK_SCHEMA,STRANGER_REFIRE_TICKS,adoptStrangerInBlack,fireStrangerInBlack,
  strangerInBlackCanFire,strangerInBlackWatch,validStrangerInBlack,
} from '../src/sim/stranger-in-black.ts';
import {malariaGeographicCamp454} from './scenarios/malaria-geography-v454.ts';
import {controlledInjury} from './scenarios/health.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {withHistoricalVersion} from './scenarios/old-schema.ts';
import {isColonist} from '../src/sim/affiliation.ts';

function camp():World {
  return malariaGeographicCamp454('temperate-forest',2).w;
}

it('reads a migrated colony as having had three colonists and keeps the Core gates',()=>{
  const w=camp();adoptStrangerInBlack(w);
  expect(w.strangerInBlack).toEqual({revision:1,rng:expect.any(Number),greatestPopulation:3,standing:true});
  expect(strangerInBlackWatch(w)).toEqual({colonists:2,standing:true});
  const state=w.strangerInBlack!;
  expect(strangerInBlackCanFire(w,state)).toBe(true);
  state.greatestPopulation=2;expect(strangerInBlackCanFire(w,state)).toBe(false);state.greatestPopulation=3;
  state.lastFiredTick=w.tick-STRANGER_REFIRE_TICKS+1;expect(strangerInBlackCanFire(w,state)).toBe(false);
  state.lastFiredTick=w.tick-STRANGER_REFIRE_TICKS;expect(strangerInBlackCanFire(w,state)).toBe(true);
});

it('sends the man in black 180 Core ticks after the last colonist falls, and he joins with his Core gear',()=>{
  const w=camp();adoptStrangerInBlack(w);
  const [a,b]=w.pawns;
  controlledInjury(w,a!,'left-leg',30000);controlledInjury(w,a!,'right-leg',30000);
  stepWorld(w,1);expect(w.strangerInBlack!.queuedFireTick).toBeUndefined();
  controlledInjury(w,b!,'left-leg',30000);controlledInjury(w,b!,'right-leg',30000);
  expect([a!.state,b!.state]).toEqual(['downed','downed']);
  // The fall is seen at the end of the next step.
  stepWorld(w,1);const fallTick=w.tick;
  expect(w.strangerInBlack!.queuedFireTick).toBe(fallTick+STRANGER_DELAY_TICKS);
  const text=serializeWorld(w),copy=deserializeWorld(text);expect(serializeWorld(copy)).toBe(text);
  expect(()=>deserializeWorld(withHistoricalVersion(JSON.parse(text),STRANGER_IN_BLACK_SCHEMA-1))).toThrow();
  const before=w.pawns.length;
  stepWorld(w,STRANGER_DELAY_TICKS-1);expect(w.pawns.length).toBe(before);
  stepWorld(w,1);stepWorld(copy,STRANGER_DELAY_TICKS);
  expect(serializeWorld(copy)).toBe(serializeWorld(w));
  expect(w.pawns.length).toBe(before+1);
  const man=w.pawns.at(-1)!;
  expect(man).toMatchObject({faction:'colony',state:expect.not.stringMatching(/downed|dead/)});
  expect(man.appearance?.sex).toBe('male');
  expect(man.skills.shooting!.level).toBeGreaterThanOrEqual(8);expect(man.skills.shooting!.level).toBeLessThanOrEqual(16);
  const years=man.age!.biologicalTicks/(60*6000);expect(years).toBeGreaterThanOrEqual(20);expect(years).toBeLessThan(56);
  const owned=w.piles.filter(i=>(i.owner.type==='apparel'||i.owner.type==='equipment'||i.owner.type==='inventory')&&i.owner.pawnId===man.id);
  const worn=owned.filter(i=>i.owner.type==='apparel');
  expect(worn.map(i=>i.item.replace(/^.*-(?=shirt$|pants$|duster$|cowboy-hat$)/,'')).sort()).toEqual(['cowboy-hat','duster','flak-vest','pants','shirt']);
  for(const piece of worn)expect(piece.apparel!.activeColor383).toEqual({r:Math.fround(.2),g:Math.fround(.2),b:Math.fround(.2),a:1});
  expect(owned.find(i=>i.owner.type==='equipment')).toMatchObject({item:'revolver'});
  expect(['normal','good','excellent']).toContain(owned.find(i=>i.owner.type==='equipment')!.weapon!.quality);
  expect(owned.find(i=>i.item==='medicine')?.quantity).toBe(5);
  const meals=owned.filter(i=>i.kind==='food');expect(new Set(meals.map(i=>i.item)).size).toBe(1);expect(['simple-meal','fine-meal','survival-meal']).toContain(meals[0]!.item);expect([11,12]).toContain(meals.reduce((n,i)=>n+i.quantity,0));
  expect(w.strangerInBlack).toMatchObject({lastFiredTick:fallTick+STRANGER_DELAY_TICKS});
  expect(w.strangerInBlack!.queuedFireTick).toBeUndefined();
  expect(w.pawns.filter(isColonist).length).toBe(3);
  expect(validateWorld(w)).toEqual([]);
  // Sixty days must pass before another one.
  expect(strangerInBlackCanFire(w,w.strangerInBlack!)).toBe(false);
});

it('never sends him while someone stands, nor to a colony that never had three colonists',()=>{
  const w=camp();adoptStrangerInBlack(w);w.strangerInBlack!.greatestPopulation=2;
  for(const p of w.pawns){controlledInjury(w,p,'left-leg',30000);controlledInjury(w,p,'right-leg',30000);}
  stepWorld(w,STRANGER_DELAY_TICKS+2);
  expect(w.strangerInBlack!.queuedFireTick).toBeUndefined();expect(w.pawns.length).toBe(2);
  const standing=camp();adoptStrangerInBlack(standing);const [a]=standing.pawns;
  controlledInjury(standing,a!,'left-leg',30000);controlledInjury(standing,a!,'right-leg',30000);
  stepWorld(standing,STRANGER_DELAY_TICKS+2);expect(standing.pawns.length).toBe(2);
  expect(fireStrangerInBlack(standing,standing.strangerInBlack!)).toBe(true);expect(validateWorld(standing)).toEqual([]);
});

it('validates the component strictly',()=>{
  const w=camp();adoptStrangerInBlack(w);const raw={strangerInBlack:w.strangerInBlack};
  expect(validStrangerInBlack(raw,w.schemaVersion,w)).toBe(true);
  expect(validStrangerInBlack(raw,STRANGER_IN_BLACK_SCHEMA-1,w)).toBe(false);
  w.strangerInBlack!.lastFiredTick=w.tick+1;expect(validStrangerInBlack(raw,w.schemaVersion,w)).toBe(false);delete w.strangerInBlack!.lastFiredTick;
  w.strangerInBlack!.queuedFireTick=w.tick+STRANGER_DELAY_TICKS+1;expect(validStrangerInBlack(raw,w.schemaVersion,w)).toBe(false);delete w.strangerInBlack!.queuedFireTick;
  (w.strangerInBlack as unknown as Record<string,unknown>).extra=1;expect(validStrangerInBlack(raw,w.schemaVersion,w)).toBe(false);
});
