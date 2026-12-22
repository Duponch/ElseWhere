import {expect,test} from 'vitest';
import {storagePreset} from '../src/ui/storage-presets';
import {STORAGE_FILTER_TREE,storageNodeLeaves,type StorageLeafId} from '../src/ui/storage-filter-tree';
import {storageAccepts} from '../src/sim/storage-filters';
import {newShelfStorage,shelfFixedAccepts} from '../src/sim/shelf-storage';
import {ITEM_DEFINITIONS,type ItemId} from '../src/sim/items';
import {SCHEMA_VERSION,type Command} from '../src/sim/types';
import {applyCommand} from '../src/sim/engine';
import {stockpileZoneId} from '../src/sim/stockpile-zones';
import {zoneLabel657} from '../src/sim/names-657';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization';
import {medicalCamp} from './scenarios/health';

const leaves=(id:string):readonly StorageLeafId[]=>storageNodeLeaves(STORAGE_FILTER_TREE.find(n=>n.id===id)!);
const accepts=(settings:ReturnType<typeof storagePreset>,id:StorageLeafId)=>id==='furniture'?settings.filters.furniture===true:storageAccepts(settings,id);

test('a new stockpile accepts what Core DefaultStockpile accepts, and nothing else',()=>{
  const stock=storagePreset('stockpile');expect(stock.priority).toBe(2);
  for(const id of ['beer','wort','dye','jade','book','psychic-soothe-pulser','ai-core','wood','steel','simple-meal'] as string[])if(Object.hasOwn(ITEM_DEFINITIONS,id))expect(accepts(stock,id as ItemId),id).toBe(true);
  for(const branch of STORAGE_FILTER_TREE)for(const id of storageNodeLeaves(branch))expect(accepts(stock,id),id).toBe(!['plants','chunks','corpses'].includes(branch.id));
});

test('a dumping stockpile accepts corpses and chunks only',()=>{
  const dump=storagePreset('dumping');
  for(const branch of STORAGE_FILTER_TREE)for(const id of storageNodeLeaves(branch))expect(accepts(dump,id),id).toBe(['chunks','corpses'].includes(branch.id));
});

test('a new shelf accepts the seven categories of StorageShelfBase, never plants nor chunks',()=>{
  const {settings}=newShelfStorage([1],SCHEMA_VERSION);expect(settings.priority).toBe(3);
  for(const id of ['foods','manufactured','raw-resources','objects','weapons','apparel'].flatMap(leaves))expect(storageAccepts(settings,id as ItemId),id).toBe(true);
  for(const id of ['plants','chunks','corpses'].flatMap(leaves))expect(storageAccepts(settings,id as ItemId),id).toBe(false);
  for(const id of ['plants','chunks'].flatMap(leaves))expect(shelfFixedAccepts(id as ItemId),id).toBe(false);
});

test('the dumping tool names its zones, keeps their settings when it extends a zone, and the save is exact',()=>{
  const w=medicalCamp(1,32);
  const area=(x0:number,x1:number,z:number,dumping:boolean,targetZoneId?:number)=>{
    const c={type:'area',action:'stockpile',from:{x:x0,z},to:{x:x1,z},...storagePreset(dumping?'dumping':'stockpile'),...(dumping?{dumping:true}:{}),...(targetZoneId===undefined?{}:{targetZoneId})} as Command;
    const r=applyCommand(w,c);expect(r).toMatchObject({ok:true});
    return stockpileZoneId(w.stockpiles.at(-1)!);
  };
  const stock=area(3,5,3,false),dump=area(3,5,6,true),second=area(3,5,9,true);
  expect(zoneLabel657(w,'stockpile',stock)).toBe('Zone de stockage 1');
  expect(zoneLabel657(w,'stockpile',dump)).toBe('Dépotoir 1');expect(zoneLabel657(w,'stockpile',second)).toBe('Dépotoir 2');
  expect(area(6,7,3,true,stock)).toBe(stock);
  expect(w.stockpiles.filter(c=>stockpileZoneId(c)===stock).every(c=>c.filters.wood&&!c.filters.chunk)).toBe(true);
  expect(zoneLabel657(w,'stockpile',stock)).toBe('Zone de stockage 1');
  expect(applyCommand(w,{type:'delete-zone',kind:'stockpile',zoneId:dump} as Command).ok).toBe(true);
  expect(zoneLabel657(w,'stockpile',area(3,5,12,true))).toBe('Dépotoir 1');expect(zoneLabel657(w,'stockpile',second)).toBe('Dépotoir 2');
  expect(validateWorld(w)).toEqual([]);const raw=serializeWorld(w);expect(raw).not.toContain('dumping');expect(serializeWorld(deserializeWorld(raw))).toBe(raw);
});
