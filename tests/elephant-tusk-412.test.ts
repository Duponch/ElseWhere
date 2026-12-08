import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {convertRwsSave} from '../src/import/rimworld/convert.ts';
import {readRwsSave} from '../src/import/rimworld/rws-save.ts';
import {adultAgeTicks} from '../src/sim/animal-life.ts';
import {animalToolParts256} from '../src/sim/animal-anatomy-v256.ts';
import {nativeAnimalAnatomy256} from '../src/sim/native-animal-anatomy-256.ts';
import {elephantTusksFromCorpse412,type CorpseState} from '../src/sim/corpses.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {equippedWeapon} from '../src/sim/equipment-rules.ts';
import {groupCaravanUnitMass256} from '../src/sim/group-caravan-mass-256.ts';
import {createMedicalRecord} from '../src/sim/injury-state.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {meleeTools} from '../src/sim/melee-statistics.ts';
import {orbitalItemRefusal338} from '../src/sim/orbital-trade-338.ts';
import {orbitalTake} from '../src/sim/orbital-transfer.ts';
import {deserializeWorld,serializeWorld} from '../src/sim/serialization.ts';
import {exoticStock400} from '../src/sim/textile-stock-383.ts';
import {NEUROTRAINER_ITEMS_400} from '../src/sim/neurotrainers-400.ts';
import {pileMarketValue} from '../src/sim/trade-prices.ts';
import {SCHEMA_VERSION} from '../src/sim/types.ts';
import {weaponVisual} from '../src/render/weapon-shape.ts';
import {equipmentCamp} from './scenarios/equipment';
import {asOldSchema,withoutSleepClamor545} from './scenarios/old-schema';

it('butchers only intact tusks from an adult elephant',()=>{
  const ageTicks=adultAgeTicks('elephant')+1;
  const health={...createMedicalRecord(ageTicks),body:'elephant' as const,animalBirthTick:0};
  const corpse:CorpseState={species:'elephant',animalId:1,ageTicks,sex:'male',health};
  expect(elephantTusksFromCorpse412(corpse)).toBe(2);
  expect(elephantTusksFromCorpse412({...corpse,ageTicks:1})).toBe(0);
  const part=animalToolParts256(nativeAnimalAnatomy256('elephant').body,'TuskAttackTool')[0]!;
  health.missing=[{part,bornAt:0} as typeof health.missing[number]];
  expect(elephantTusksFromCorpse412(corpse)).toBe(1);
});

it('equips a single tusk, retains the rest of the damaged stack, and replays',()=>{
  const w=equipmentCamp(),pawn=w.pawns[0]!;
  addMaterial(w,'weapon',3,{type:'ground',x:8,z:6},'elephant-tusk');
  const stack=w.piles.at(-1)!;
  stack.weapon!.hitPoints=107;
  expect(applyCommand(w,{type:'order-equipment',pawnId:pawn.id,itemId:stack.id,action:'equip',queue:false}).ok).toBe(true);
  const copy=deserializeWorld(serializeWorld(w));
  for(let i=0;i<120&&!equippedWeapon(w,pawn);i++){stepWorld(w);stepWorld(copy);}
  expect(copy).toEqual(w);
  expect(w.piles.find(p=>p.id===stack.id)).toMatchObject({quantity:2,owner:{type:'ground'},weapon:{hitPoints:107}});
  expect(equippedWeapon(w,pawn)).toMatchObject({item:'elephant-tusk',quantity:1,owner:{type:'equipment'},weapon:{hitPoints:107}});
  expect(meleeTools(w,pawn)).toEqual(expect.arrayContaining([
    expect.objectContaining({id:'tusk-stab',damage:18.2,penetration:expect.closeTo(.273),cooldownCore:156}),
    expect.objectContaining({id:'tusk-base',damage:9,penetration:.135,cooldownCore:120}),
  ]));
  expect(deserializeWorld(serializeWorld(w)).piles).toEqual(w.piles);
  for(const old of [409,410,411])expect(deserializeWorld(asOldSchema(withoutSleepClamor545(serializeWorld(w)),old)).piles.some(p=>p.item==='elephant-tusk')).toBe(false);
  expect(weaponVisual('elephant-tusk')?.parts).not.toEqual(weaponVisual('thrumbo-horn')?.parts);
});

it('imports quality-free Core stacks and keeps exotic stock draws stable',()=>{
  const base=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
  const slot='<thing Class="ThingWithComps"><def>ElephantTusk</def><id>ElephantTusk850</id><map>0</map><pos>(17,0,9)</pos><health>101</health><stackCount>4</stackCount></thing>';
  const w=convertRwsSave(readRwsSave(base.replace('</things>',slot+'</things>')),{planet:false}).world;
  const stack=w.piles.find(p=>p.item==='elephant-tusk')!;
  expect(stack).toMatchObject({quantity:4,weapon:{hitPoints:101,quality:'normal'}});
  expect(pileMarketValue({...stack,weapon:{hitPoints:150,quality:'normal'}},SCHEMA_VERSION)).toBe(80);
  const sample=(version:number)=>{let calls=0;const pick=2.5/(6+NEUROTRAINER_ITEMS_400.length);return {stock:exoticStock400(()=>calls++===0?pick:0,false,version),calls};};
  const old=sample(411),current=sample(SCHEMA_VERSION);
  expect(current.calls).toBe(old.calls);
  expect(current.stock.tusks).toBe(1);
  expect(old.stock.tusks).toBeUndefined();
  expect(orbitalItemRefusal338(stack,'sell',w.tick,'exotic',SCHEMA_VERSION)).toBeUndefined();
  expect(orbitalItemRefusal338(stack,'buy',w.tick,'exotic',411)).toBeDefined();
  expect(groupCaravanUnitMass256('elephant-tusk',true,SCHEMA_VERSION)).toBe(1800);
  expect(groupCaravanUnitMass256('reinforced-barrel',true,SCHEMA_VERSION)).toBe(10000);
  expect(groupCaravanUnitMass256('reinforced-barrel',true,411)).toBeUndefined();
});

it('splits a sold or landed quantity without sharing its condition',()=>{
  const w=equipmentCamp();
  addMaterial(w,'weapon',4,{type:'ground',x:8,z:6},'elephant-tusk');
  const source=w.piles.at(-1)!;
  source.weapon!.hitPoints=107;
  expect(orbitalTake(w,source.id,2,{type:'ground',x:9,z:6})).toBe(true);
  const destination=w.piles.at(-1)!;
  expect([source.quantity,destination.quantity]).toEqual([2,2]);
  expect(destination.weapon).toEqual(source.weapon);
  expect(destination.weapon).not.toBe(source.weapon);
  const draft={...w,piles:w.piles.map(p=>({...p,owner:{...p.owner}}))};
  addMaterial(draft,'weapon',2,{type:'ground',x:8,z:6},'elephant-tusk');
  expect(source.weapon!.hitPoints).toBe(107);
  expect(draft.piles.find(p=>p.id===source.id)).toMatchObject({quantity:4,weapon:{hitPoints:129}});
});
