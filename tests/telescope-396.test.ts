import {expect,test} from 'vitest';
import {BUILDING_MAP} from '../src/import/rimworld/map-buildings.ts';
import {lookup} from '../src/import/rimworld/mapping.ts';
import {applyCommand,deserializeWorld,serializeWorld,stepWorld,validateWorld} from '../src/sim/index.ts';
import {addGroundMaterial} from '../src/sim/materials.ts';
import {recreationKind,RECREATION_KINDS} from '../src/sim/recreation-rules.ts';
import {roofIndex} from '../src/sim/roof-rules.ts';
import {structureRoomMarketValue} from '../src/sim/room-market-value.ts';
import {telescopeSpot396} from '../src/sim/telescope-396.ts';
import {tradingAtContact} from '../src/sim/trade-contact.ts';
import {quoteTrade} from '../src/sim/trade-goods.ts';
import {CARAVAN_STAY_MIN_CORE_332} from '../src/sim/trader-caravans-332.ts';
import type {Structure,World} from '../src/sim/types.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {initializeDeclaredFixtureTick297} from './scenarios/initial-core-clock-v492.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {visitorTradeFixture} from './scenarios/visitors.ts';

function fixture(tick=2000):{w:World;telescope:Structure} {
  const w=deconstructionCamp();
  initializeDeclaredFixtureTick297(w,tick);
  w.deterioration!.lastTick=tick;
  const telescope:Structure={id:w.nextId++,kind:'telescope',x:15,z:16,orientation:1,footprint:'standard'};
  return {w,telescope};
}

test('installs a portable telescope only outdoors and keeps the original identity',()=>{
  const {w,telescope}=fixture();
  w.packed.push({building:telescope,owner:{type:'ground',x:14,z:16}});
  const install={type:'install' as const,structureId:telescope.id,x:15,z:16,orientation:1 as const};
  const roof=roofIndex(w,install);
  w.roofing={build:[],remove:[],constructed:[],cursor:0,natural:{thin:[roof],thick:[]}};
  expect(applyCommand(w,install).ok).toBe(false);
  w.roofing.natural!.thin=[];
  expect(lookup(BUILDING_MAP,'Telescope')).toMatchObject({to:{kind:'telescope'}});
  expect(structureRoomMarketValue(telescope)).toBe(350);
  expect(applyCommand(w,install)).toMatchObject({ok:true});
  for(let i=0;i<400&&!w.structures.some(s=>s.id===telescope.id);i++)stepWorld(w);
  expect(w.structures.find(s=>s.id===telescope.id)).toMatchObject({kind:'telescope',x:15,z:16,orientation:1});
  expect(validateWorld(w)).toEqual([]);
  expect(()=>deserializeWorld(asOldSchema(serializeWorld(w),395))).toThrow(/historical|version395/i);
});

test.each([2000,5000])('offers a distinct outdoor activity and Intellectual XP at tick %s',tick=>{
  const {w,telescope}=fixture(tick),p=w.pawns[0]!;
  w.structures.push(telescope);
  p.schedule.fill('recreation');p.recreation.level=5;
  for(const kind of RECREATION_KINDS){p.recreation.tolerance[kind]=85;p.recreation.bored[kind]=true;}
  const before=p.skills.intellectual?.dailyXp??0;
  for(let i=0;i<100&&p.recreation.task?.phase!=='active';i++)stepWorld(w);
  expect(p.recreation.task).toMatchObject({activity:'use-telescope',phase:'active',buildingId:telescope.id,target:telescopeSpot396(telescope)});
  expect(recreationKind('use-telescope')).toBe('telescope');
  expect(p.skills.intellectual!.dailyXp).toBeGreaterThan(before);
  expect(p.recreation.tolerance.telescope).toBeGreaterThan(0);
  expect(deserializeWorld(serializeWorld(w))).toEqual(w);
  w.roofing={build:[],remove:[],constructed:[],cursor:0,natural:{thin:[roofIndex(w,telescope)],thick:[]}};
  stepWorld(w);
  expect(p.recreation.task).toBeNull();
});

test('buying a telescope from an exotic caravan transfers the actual packed building',()=>{
  const {world:w,pawnId,traderId}=visitorTradeFixture(),p=w.pawns.find(p=>p.id===pawnId)!,t=w.pawns.find(t=>t.id===traderId)!;
  const group=w.visitors!.groups.find(g=>g.id===t.visitor!.group)!;
  group.caravan332={traderKind:'outlander-exotic',factionId:null};
  group.durationCore=CARAVAN_STAY_MIN_CORE_332;
  expect(applyCommand(w,{type:'area',action:'home',from:{x:0,z:0},to:{x:w.width-1,z:w.height-1}}).ok).toBe(true);
  addGroundMaterial(w,'silver',500,{x:2,z:3},'silver');
  const id=w.nextId++;
  w.packed.push({building:{id,kind:'telescope',x:t.x,z:t.z,orientation:0,footprint:'standard'},owner:{type:'inventory',pawnId:traderId}});
  expect(applyCommand(w,{type:'order-trade',pawnId,traderId}).ok).toBe(true);
  for(let i=0;i<1200&&!tradingAtContact(w,p,t);i++)stepWorld(w);
  const lines=[{packedId:id,quantity:1}],quote=quoteTrade(w,pawnId,traderId,lines);
  if(!quote.ok)throw Error(quote.reason);
  expect(applyCommand(w,{type:'trade-execute',pawnId,traderId,lines,quote:quote.signature,acceptShortfall:false})).toMatchObject({ok:true});
  expect(w.packed.find(x=>x.building.id===id)?.owner.type).toBe('ground');
  expect(w.trade).toMatchObject({artBought:{telescope:1},recent:[{lines:[{kind:'telescope',packedId:id,quantity:1}]}]});
  expect(deserializeWorld(serializeWorld(w))).toEqual(w);
});
