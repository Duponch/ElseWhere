import {expect,test} from 'vitest';
import {APPAREL,newApparelState,type ApparelItem} from '../src/sim/apparel-rules.ts';
import {APPAREL_MARKET_SCHEMA_509,apparelBaseValue509} from '../src/sim/apparel-market-509.ts';
import {colonyWealth} from '../src/sim/colony-wealth.ts';
import {createWorld} from '../src/sim/engine.ts';
import {refreshStock} from '../src/sim/materials.ts';
import {deserializeWorld,serializeWorld} from '../src/sim/serialization.ts';
import {pileMarketValue,settlementTradeUnitPrice} from '../src/sim/trade-prices.ts';
import type {MaterialPile} from '../src/sim/types.ts';
import {asOldSchema,numberOnlyWorld} from './scenarios/old-schema.ts';

const version=APPAREL_MARKET_SCHEMA_509;
const item=(id:number,kind:ApparelItem):MaterialPile=>({id,item:kind,kind:'apparel',quantity:1,owner:{type:'ground',x:1,z:1},apparel:newApparelState(kind)});

test('values the full admitted apparel catalogue and uses real costs for previously unpriced armor',()=>{
 for(const kind of Object.keys(APPAREL) as ApparelItem[])expect(apparelBaseValue509(kind),kind).toBeGreaterThan(0);
 const trousers=item(1,'flak-pants'),helmet=item(2,'plasteel-flak-helmet');
 expect(apparelBaseValue509(trousers.item)).toBe(Math.fround(223.4));
 expect(apparelBaseValue509(helmet.item)).toBe(Math.fround(577.36));
 expect(pileMarketValue(trousers,version-1)).toBeUndefined();
 expect(pileMarketValue(helmet,version-1)).toBeUndefined();
 expect(pileMarketValue(trousers,version)).toBe(225);
 expect(pileMarketValue(helmet,version)).toBe(575);
 expect(settlementTradeUnitPrice(helmet,'sell',0,0,version)).toBe(352);
});

test('applies quality, corpse wear and a full missing fuel reload before condition and final rounding',()=>{
 const vest=item(1,'flak-vest'),foam=item(2,'firefoam-pack'),smoke=item(3,'smokepop-belt');
 Object.assign(vest.apparel!,{quality:'excellent',corpseWear284:true,hitPoints:120});
 Object.assign(foam.apparel!,{quality:'good',charges416:0,hitPoints:50});
 Object.assign(smoke.apparel!,{quality:'masterwork',charges416:2,hitPoints:100});
 expect(pileMarketValue(vest,version)).toBeCloseTo(16.755,5);
 expect(pileMarketValue(foam,version)).toBeCloseTo(8.296,5);
 expect(pileMarketValue(smoke,version)).toBe(Math.fround(151.96));
 smoke.apparel!.charges416=1;
 expect(pileMarketValue(smoke,version)).toBe(Math.fround(151.96));
});

test('samples present apparel in colony wealth and migrates an older save by number alone',()=>{
 const world=createWorld(33,32,32),trousers=item(world.nextId++,'flak-pants');
 world.piles=[trousers];refreshStock(world);
 const old=asOldSchema(serializeWorld(world),version-1);
 const before=JSON.parse(old),after=deserializeWorld(old);
 expect(after).toEqual(numberOnlyWorld(before));
 expect(colonyWealth(before).unpricedPileIds).toContain(trousers.id);
 expect(colonyWealth(after)).toMatchObject({items:225,unpricedPileIds:[]});
});
