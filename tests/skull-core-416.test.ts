import {UTILITY_APPAREL_SCHEMA_416} from '../src/sim/utility-apparel-content-416.ts';
import {readFileSync} from 'node:fs';
import {expect,test} from 'vitest';
import {convertRwsSave} from '../src/import/rimworld/convert.ts';
import {readRwsSave} from '../src/import/rimworld/rws-save.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {SCHEMA_VERSION} from '../src/sim/types.ts';
import {commercialItemMassGrams} from '../src/sim/commercial-mass.ts';
import {tradeCatalogueEntry} from '../src/sim/trade-catalogue.ts';
import {pictoSvg} from '../src/ui/picto-artwork.ts';
import {asOldSchema} from './scenarios/old-schema.ts';

test('preserves a Core skull stack and uses an authored item icon',()=>{
  const base=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
  const xml='<thing Class="ThingWithComps"><def>Skull</def><id>Skull10</id><map>0</map><pos>(13,0,5)</pos><health>73</health><stackCount>3</stackCount></thing>';
  const {world}=convertRwsSave(readRwsSave(base.replace('</things>',xml+'</things>')),{planet:false});
  expect(world.piles.find(p=>p.item==='skull')).toMatchObject({quantity:3,damage:27});
  expect(validateWorld(world)).toEqual([]);
  expect(deserializeWorld(serializeWorld(world)).piles.find(p=>p.item==='skull')).toEqual(world.piles.find(p=>p.item==='skull'));
  expect(JSON.parse(asOldSchema(serializeWorld(world),UTILITY_APPAREL_SCHEMA_416-1)).piles.some((p:{item:string})=>p.item==='skull')).toBe(false);
  expect(commercialItemMassGrams('skull',SCHEMA_VERSION)).toBe(1500);
  expect(tradeCatalogueEntry('skull')?.baseMarketValue).toBe(5);
  expect(readFileSync('public/assets/ui/elsewhere/pictograms-20261107/item-skull.svg','utf8')).toBe(pictoSvg('item-skull')+'\n');
});
