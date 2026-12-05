import {readFileSync} from 'node:fs';
import {expect,test} from 'vitest';
import {convertRwsSave,resolveWeapon} from '../src/import/rimworld/convert.ts';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {filterItemIds} from '../src/import/rimworld/colony-filters.ts';
import {NEW_METAL_KNIFE_ITEMS_502} from '../src/sim/metal-knife-content-502.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {SnapshotEncoder,SnapshotDecoder} from '../src/bridge/snapshots.ts';
import {newWeaponState} from '../src/sim/equipment-rules.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {medicalCamp} from './scenarios/health.ts';
import {asOldSchema,numberOnlyWorld} from './scenarios/old-schema.ts';

const knife=(stuff:string,health=40)=>readThing(parseXml(`<thing Class="ThingWithComps"><def>MeleeWeapon_Knife</def><id>MeleeWeapon_Knife${stuff}9999</id><map>0</map><pos>(10, 0, 10)</pos><stackCount>1</stackCount><stuff>${stuff}</stuff><health>${health}</health><quality>Good</quality></thing>`));

test('RWS preserves the exact five metallic knife identities and the separate historical jade object',()=>{
 for(const [stuff,item] of [['Steel','steel-knife'],['Uranium','uranium-knife'],['Silver','silver-knife'],['Gold','gold-knife'],['Plasteel','plasteel-knife'],['Jade','jade-knife']] as const)
  expect(resolveWeapon(knife(stuff))).toEqual({item});
 expect(filterItemIds('MeleeWeapon_Knife').slice().sort()).toEqual([...NEW_METAL_KNIFE_ITEMS_502,'plasteel-knife','jade-knife'].sort());
 const save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8'));
 const source=knife('Uranium',137);save.maps[0]!.things.push(source);
 const converted=convertRwsSave(save,{planet:false}),pile=converted.world.piles.find(row=>row.item==='uranium-knife')!;
 expect(pile).toMatchObject({quantity:1,owner:{type:'ground',x:10,z:10},weapon:{quality:'good',hitPoints:137}});
 expect(source.stuff).toBe('Uranium');expect(validateWorld(converted.world)).toEqual([]);
 expect(deserializeWorld(serializeWorld(converted.world))).toEqual(converted.world);
});

test('new knives survive real file and checkpoint owners; forged old piles and loss entries stay future data',()=>{
 const base=medicalCamp(2),oldText=asOldSchema(serializeWorld(base),501),old=JSON.parse(oldText);
 expect(serializeWorld(deserializeWorld(oldText))).toBe(serializeWorld(numberOnlyWorld(old)));
 const w=medicalCamp(2);
 for(const [index,item] of NEW_METAL_KNIFE_ITEMS_502.entries())addMaterial(w,'weapon',1,{type:'ground',x:5+index,z:5},item);
 expect(validateWorld(w)).toEqual([]);expect(deserializeWorld(serializeWorld(w))).toEqual(w);
 const encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder();
 expect(decoder.adopt(structuredClone(encoder.encode(w,0,0))).status).toBe('applied');
 for(const item of NEW_METAL_KNIFE_ITEMS_502){
  const forged=structuredClone(old);forged.piles.push({id:forged.nextId++,kind:'weapon',item,quantity:1,owner:{type:'ground',x:5,z:5},weapon:newWeaponState(item)});
  expect(()=>deserializeWorld(JSON.stringify(forged))).toThrow();
  const loss=structuredClone(old);loss.destroyed={count:1,lost:{},items:{[item]:1}};
  expect(()=>deserializeWorld(JSON.stringify(loss))).toThrow();
 }
});
