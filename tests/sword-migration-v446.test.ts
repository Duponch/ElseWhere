import {expect,test} from 'vitest';
import {deserializeCampaign,deserializeWorld,serializeCampaign,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {SnapshotEncoder,SnapshotDecoder} from '../src/bridge/snapshots.ts';
import {ResidentPresentationAssembler} from '../src/bridge/resident-presentation-assembler.ts';
import {validLongswordHistoricalTransport270} from '../src/sim/catalogue-save-270.ts';
import {validSmithingWorkShape267} from '../src/sim/smithing-save-267.ts';
import {validWeaponShape} from '../src/sim/equipment-save.ts';
import {LONGSWORD_ITEMS_270} from '../src/sim/longsword-content-270.ts';
import {LONGSWORD_TOOL_IDS_270} from '../src/sim/longsword-combat-270.ts';
import {MACE_ITEMS_269} from '../src/sim/mace-content-269.ts';
import {newCookingBill,validBillSettings} from '../src/sim/cooking-bills.ts';
import {newWeaponState} from '../src/sim/equipment-rules.ts';
import {meleeRecoveryCore} from '../src/sim/melee-statistics.ts';
import {validSmeltingProduct} from '../src/sim/smelting-rules.ts';
import {fuelFillPerItem} from '../src/sim/fuel.ts';
import {ensureFireState} from '../src/sim/fire-rules.ts';
import {validCraftingFuelTransport269} from '../src/sim/fuel-purpose-save-269.ts';
import {researchCost} from '../src/sim/research.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {registryCamp} from './helpers/world-maps-v255.ts';
import {departHistoricalSmallMap,historicalMapArchiveAt,historicalMapArchives,historicalSmallMapsAt} from './helpers/historical-map-archive.ts';
import {asOldSchema,numberOnlyWorld,readHistoricalSave} from './scenarios/old-schema.ts';
import {SCHEMA_VERSION,type MaterialPile,type World,type HaulTask} from '../src/sim/types.ts';

const knifeWork=(w:World):MaterialPile=>({id:w.nextId++,item:'unfinished-knife',kind:'unfinished',quantity:1,owner:{type:'ground',x:6,z:5},smithingWork:{recipe:'make-plasteel-knife',material:'plasteel',authorId:w.pawns[0]!.id,progress:100,parts:[{item:'plasteel',quantity:30}]}});
const maceWork=(w:World):MaterialPile=>({id:w.nextId++,item:'unfinished-mace',kind:'unfinished',quantity:1,owner:{type:'ground',x:7,z:5},smithingWork:{recipe:'make-mace',material:'uranium',authorId:w.pawns[0]!.id,progress:100,parts:[{item:'uranium',quantity:50}]}});
const swordWork=(w:World):MaterialPile=>({id:w.nextId++,item:'unfinished-longsword',kind:'unfinished',quantity:1,owner:{type:'ground',x:5,z:5},smithingWork:{recipe:'make-longsword',material:'uranium',authorId:w.pawns[0]!.id,progress:100,parts:[{item:'uranium',quantity:75},{item:'uranium',quantity:25}]}});
function until(w:World,done:()=>boolean,limit=3000){for(let i=0;i<limit&&!done();i++)stepWorld(w);const p=w.pawns[0]!,context=JSON.stringify({tick:w.tick,state:p.state,active:p.orders.active,cooking:p.cooking,haul:p.haul,carry:w.piles.find(q=>q.id===p.haul?.carryPileId)});expect(done(),context).toBe(true);const errors=validateWorld(w);expect(errors,`${errors.join(' ')} ${context}`).toEqual([]);}

test.each(historicalMapArchives)('%s migrates a strict whole269 witness by number alone without creating research, goods, history or progress',(label,path)=>{
 const w=historicalMapArchiveAt(path,269),text=JSON.stringify(w),before=JSON.parse(text),copy=deserializeCampaign(text);
 expect(w.schemaVersion).toBe(269);expect(copy.schemaVersion).toBe(SCHEMA_VERSION);expect(validateWorld(copy)).toEqual([]);
 expect(serializeCampaign(copy),label).toBe(serializeCampaign(numberOnlyWorld(before)));expect(JSON.stringify(w)).toBe(text);
 expect(copy.research?.longBlades).toBeUndefined();
},660_000);

test('269 retains all old maces, knife, paid receipts and smelting limits without inserting new filter permissions',()=>{
 const w=historicalSmallMapsAt(269);addMaterial(w,'weapon',1,{type:'ground',x:4,z:4},'plasteel-knife');
 for(const [i,item] of MACE_ITEMS_269.entries())addMaterial(w,'weapon',1,{type:'ground',x:4+i,z:6},item);
 w.research??={project:null,points:0};w.research.smithing={points:researchCost('smithing'),completedAt:w.tick};w.piles.push(knifeWork(w),maceWork(w));
 const text=JSON.stringify(w),copy=deserializeWorld(text);expect(serializeCampaign(copy)).toBe(serializeCampaign(numberOnlyWorld(JSON.parse(text))));expect(copy.piles).toEqual(w.piles);
 for(const pile of w.piles.filter(q=>q.kind==='weapon'))expect(validWeaponShape(pile as unknown as Record<string,unknown>,269)).toBe(true);
 const bill=newCookingBill(500,'smelt-weapon',269),before=structuredClone(bill);
 expect(LONGSWORD_ITEMS_270.every(item=>!Object.hasOwn(bill.filters,item))).toBe(true);expect(MACE_ITEMS_269.filter(item=>item!=='wood-mace').every(item=>bill.filters[item]===false)).toBe(true);
 expect(validBillSettings(bill,bill.recipe,269)).toBe(true);expect(validBillSettings(bill,bill.recipe,SCHEMA_VERSION)).toBe(true);expect(bill).toEqual(before);
 for(const item of LONGSWORD_ITEMS_270)expect(validBillSettings({...bill,filters:{...bill.filters,[item]:false}},bill.recipe,269)).toBe(false);
 for(const [item,quantity] of [['steel',25],['plasteel',25],['uranium',25],['silver',250],['gold',250]] as const){expect(validSmeltingProduct(item,quantity,'smelt-weapon',269)).toBe(false);expect(validSmeltingProduct(item,quantity,'smelt-weapon',SCHEMA_VERSION)).toBe(true);}
 const raw=JSON.parse(text);raw.schemaVersion=SCHEMA_VERSION+1;expect(()=>deserializeCampaign(JSON.stringify(raw))).toThrow();expect(validLongswordHistoricalTransport270(raw,SCHEMA_VERSION+1)).toBe(false);
});

test('269 refuses all six swords,18 tools, work, recipe and false research/filter markers in real owning domains and public same-tick envelopes',()=>{
 const w=historicalSmallMapsAt(269),groupId=departHistoricalSmallMap(w);
 w.stockpiles.push({id:w.nextId++,x:4,z:4,filters:{wood:true,food:true},priority:2,capacity:500});
 ensureFireState(w).ledger.items.wood=1;const control=JSON.stringify(w);
 expect(serializeCampaign(deserializeCampaign(control))).toBe(serializeCampaign(numberOnlyWorld(JSON.parse(control))));
 type Mutation=(v:World)=>void;
 const cases:Array<readonly [string,Mutation]>=[
  ...LONGSWORD_ITEMS_270.map(item=>[item,(v:World)=>v.piles.push({id:v.nextId++,item,kind:'weapon',quantity:1,owner:{type:'ground',x:4,z:4},weapon:newWeaponState(item)})] as const),
  ...LONGSWORD_TOOL_IDS_270.map(tool=>[tool,(v:World)=>{v.pawns[0]!.melee={order:null,strike:{targetId:null,atCore:v.tick*10,untilCore:v.tick*10+meleeRecoveryCore(tool),tool,outcome:'miss'}};}] as const),
  ['new paid work',v=>v.piles.push(swordWork(v))],
  ['recipe on a real existing structure',v=>{v.structures[0]!.bills=[newCookingBill(v.nextId++,'make-longsword')];}],
  ['false steel sword input filter',v=>{v.structures[0]!.bills=[{...newCookingBill(v.nextId++,'smelt-weapon',269),filters:{'steel-longsword':false}}];}],
  ['false workpiece storage filter',v=>{const cell=v.stockpiles.find(q=>q.x===4&&q.z===4)!;(cell.items??={})['unfinished-longsword']=false;}],
  ['historical fire loss ledger',v=>{v.fires!.ledger.items['wood-longsword']=1;}],
  ['historical item ledger',v=>{v.destroyed={count:0,lost:{},items:{'gold-longsword':1}};}],
  ['false longBlades research marker',v=>{Object.assign(v.research??={project:null,points:0},{longBlades:false});}],
  ['false long-blades research marker',v=>{Object.assign(v.research??={project:null,points:0},{'long-blades':false});}],
  ['future selected project',v=>{v.research??={project:null,points:0};v.research.project='long-blades';}],
  ['away original possession',v=>{const row=(v.worldGroups?.groups??(v.campaignMap?.revision===2?v.campaignMap.groups:[])).find(r=>r.state.id===groupId)!.state;if(!('members'in row))throw Error('Missing actual away owner');row.items.push({id:v.nextId++,item:'silver-longsword',kind:'weapon',quantity:1,owner:{type:'inventory',pawnId:row.members[0]!.id},weapon:newWeaponState('silver-longsword')});}],
 ];
 for(const [label,mutate] of cases){
  const bad=JSON.parse(control) as World;mutate(bad);const text=JSON.stringify(bad);
  expect(validLongswordHistoricalTransport270(bad,269),label).toBe(false);expect(()=>deserializeCampaign(text),label).toThrow();expect(JSON.stringify(bad)).toBe(text);expect(JSON.stringify(w)).toBe(control);
  const old=JSON.parse(control) as World,encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder(),checkpoint=structuredClone(encoder.encode(old,0,0)),first=decoder.adopt(structuredClone(checkpoint));
  expect(first.status,label).toBe('applied');if(first.status!=='applied')throw Error(`Valid269 checkpoint refused: ${label}`);const retained=structuredClone(first.world);
  const forged=structuredClone(checkpoint);if(forged.kind!=='checkpoint')throw Error('Expected actual checkpoint');mutate(forged.world);
  expect(new SnapshotDecoder().adopt(forged).status,label).toBe('resync');expect(first.world).toEqual(retained);
  mutate(old);const delta=structuredClone(encoder.encode(old,0,0));expect(delta.kind,label).toBe('delta');expect(delta.world.tick).toBe(first.world.tick);
  expect(decoder.adopt(delta).status,label).toBe('resync');expect(first.world).toEqual(retained);
 }
 // A real queued intent is checked separately from the wire fixture above.
 const queued=JSON.parse(control) as World;queued.pawns[0]!.orders.queue.push({cooking:{recipe:'make-longsword'}} as never);
 expect(validLongswordHistoricalTransport270(queued,269)).toBe(false);expect(()=>deserializeCampaign(JSON.stringify(queued))).toThrow();
},120000);

test('269 rejects future goods and false markers inside an actual inactive temporary map, preserving its predecessor',()=>{
 const w=historicalSmallMapsAt(269);
 const map=w.worldMaps!.sites.find(s=>s.map)!.map!;
 const index=map.tiles.findIndex((tile,i)=>!['water','rock'].includes(tile.terrain)&&!map.resources.some(r=>r.x===i%map.width&&r.z===Math.floor(i/map.width))&&!map.structures.some(r=>r.x===i%map.width&&r.z===Math.floor(i/map.width)));
 if(index<0)throw Error('No valid prepared storage cell');
 map.stockpiles.push({id:w.nextId++,x:index%map.width,z:Math.floor(index/map.width),filters:{wood:true,food:true},priority:2,capacity:500});
 const control=JSON.stringify(w);
 expect(serializeCampaign(deserializeCampaign(control))).toBe(serializeCampaign(numberOnlyWorld(JSON.parse(control))));
 for(const mutate of [
  (map:NonNullable<NonNullable<World['worldMaps']>['sites'][number]['map']>,root:World)=>{map.piles.push({id:root.nextId++,item:'wood-longsword',kind:'weapon',quantity:1,owner:{type:'ground',x:4,z:4},weapon:newWeaponState('wood-longsword')});},
  (map:NonNullable<NonNullable<World['worldMaps']>['sites'][number]['map']>,root:World)=>{const cell=map.stockpiles.at(-1)!;(cell.items??={})['unfinished-longsword']=false;},
 ]){
  const bad=JSON.parse(control) as World,map=bad.worldMaps!.sites.find(s=>s.map)!.map!;mutate(map,bad);
  expect(validLongswordHistoricalTransport270(bad,269)).toBe(false);expect(()=>deserializeCampaign(JSON.stringify(bad))).toThrow();expect(JSON.stringify(w)).toBe(control);
 }
});

test('270 admits work and WeaponState in matching public/resident same-tick projections while malformed receipts stay transactional',()=>{
 // Prepared learned research and wire states only. Production is played by
 // the separate finite-stock pilot, not inferred from these projections.
 const w=registryCamp();w.research??={project:null,points:0};w.research.smithing={points:researchCost('smithing'),completedAt:w.tick};w.research.longBlades={points:researchCost('long-blades'),completedAt:w.tick};
 const encoder=new SnapshotEncoder({structureDelta:true,minimumStructures:0}),strict=new SnapshotDecoder(),resident=new ResidentPresentationAssembler();
 const send=(checkpoint=false)=>{const packet=structuredClone(encoder.encode(w,0,0,checkpoint)),a=strict.adopt(structuredClone(packet)),b=resident.adopt(packet);expect(a.status).toBe('applied');expect(b.status).toBe('applied');if(a.status!=='applied'||b.status!=='applied')throw Error('Valid270 projection refused');expect(b.world).toEqual(a.world);return {world:a.world,resident:b.world,packet};};
 const first=send(),original=structuredClone(first.world),residentOriginal=structuredClone(first.resident),q=swordWork(w);w.piles.push(q);
 const saved=serializeWorld(w),delta=structuredClone(encoder.encode(w,0,0));expect(delta.kind).toBe('delta');
 for(const [label,mutate] of [
  ['mixed material',(p:MaterialPile)=>{p.smithingWork!.parts[0]!.item='steel';}],
  ['wrong quota',(p:MaterialPile)=>{p.smithingWork!.parts[1]!.quantity=24;}],
  ['excess work',(p:MaterialPile)=>{p.smithingWork!.progress=34_200_001;}],
  ['wrong identity',(p:MaterialPile)=>{p.item='unfinished-mace';}],
  ['unexpected weapon state',(p:MaterialPile)=>{p.weapon=newWeaponState('uranium-longsword');}],
 ] as const){
  const bad=structuredClone(delta);if(bad.kind!=='delta'||!bad.piles)throw Error('Expected actual work delta');mutate(bad.piles.upserted.find(p=>p.id===q.id)!);
  expect(strict.adopt(bad).status,label).toBe('resync');expect(first.world,label).toEqual(original);
  const raw=JSON.parse(saved) as World;mutate(raw.piles.find(p=>p.id===q.id)!);expect(()=>deserializeCampaign(JSON.stringify(raw)),label).toThrow();
 }
 const accepted=strict.adopt(structuredClone(delta)),displayed=resident.adopt(delta);expect(accepted.status).toBe('applied');expect(displayed.status).toBe('applied');if(accepted.status!=='applied'||displayed.status!=='applied')throw Error('Valid work delta refused');expect(displayed.world).toEqual(accepted.world);
 expect(validSmithingWorkShape267(q as unknown as Record<string,unknown>,SCHEMA_VERSION)).toBe(true);expect(validSmithingWorkShape267(q as unknown as Record<string,unknown>,269)).toBe(false);
 const paid=structuredClone(accepted.world);w.piles=w.piles.filter(p=>p.id!==q.id);
 const product:MaterialPile={id:w.nextId++,item:'uranium-longsword',kind:'weapon',quantity:1,owner:{type:'ground',x:5,z:5},weapon:newWeaponState('uranium-longsword')};w.piles.push(product);
 const finished=send();expect(finished.packet.kind).toBe('delta');expect(finished.world.tick).toBe(first.world.tick);expect(finished.world.piles.find(p=>p.id===product.id)).toEqual(product);expect(finished.world.piles.some(p=>p.id===q.id)).toBe(false);
 expect(first.world).toEqual(original);expect(first.resident).toEqual(residentOriginal);expect(accepted.world).toEqual(paid);
 const bytes=serializeWorld(w),replacement=deserializeWorld(bytes);expect(serializeWorld(replacement)).toBe(bytes);const full=structuredClone(encoder.encode(replacement,0,0,true));expect(full.kind).toBe('checkpoint');expect(strict.adopt(structuredClone(full)).status).toBe('applied');expect(resident.adopt(full).status).toBe('applied');
});

test('paid269 knife work resumes through its physical pipeline after neutral270 migration',()=>{
 const oldReceipt=new URL('./fixtures/legacy-paid-knife-268.json.gz',import.meta.url);
 const text=asOldSchema(readHistoricalSave(oldReceipt),269),before=JSON.parse(text) as World;
 const w=deserializeWorld(text),p=w.pawns[0]!,copy=numberOnlyWorld(JSON.parse(text));
 const paid=before.piles.find(q=>q.item==='unfinished-knife')!;
 expect(paid.smithingWork?.progress).toBeGreaterThan(0);
 expect(serializeWorld(w)).toBe(serializeWorld(copy));expect(copy.piles.find(q=>q.id===paid.id)?.smithingWork).toEqual(paid.smithingWork);
 const start=w.tick;until(w,()=>p.cooking?.phase==='output',2000);stepWorld(copy,w.tick-start);
 expect(serializeWorld(copy)).toBe(serializeWorld(w));expect(w.piles.filter(q=>q.item==='plasteel-knife')).toHaveLength(1);expect(w.piles.some(q=>q.id===paid.id)).toBe(false);expect(w.research!.longBlades).toBeUndefined();
});

test('a true269 queued crafting-fuel reservation keeps its purpose and physically delivers the same wood after migration',()=>{
 // The original waiting reservation and its source come from the old forge.
 // The historical fixture explicitly selects the crafting purpose admitted in 269.
 const oldReceipt=new URL('./fixtures/legacy-forge-fuel-268.json.gz',import.meta.url);
 const before=JSON.parse(asOldSchema(readHistoricalSave(oldReceipt),269)) as World;
 const task=before.pawns[0]!.orders.queue[0] as HaulTask;
 if(task.destination.type!=='fuel')throw Error('Expected the original forge fuel destination');
 task.destination.forCrafting=true;
 expect(validCraftingFuelTransport269(before,269)).toBe(true);
 const text=JSON.stringify(before),w=deserializeWorld(text),copy=numberOnlyWorld(JSON.parse(text));
 const p=w.pawns[0]!,station=w.structures.find(s=>s.kind==='fueled-smithy')!;
 expect(serializeWorld(copy)).toBe(serializeWorld(w));expect(p.orders.queue).toEqual(before.pawns[0]!.orders.queue);
 expect(task.quantity).toBe(10);
 until(w,()=>!!p.haul?.haulOpportunity379);
 expect(p.haul).toMatchObject({phase:'pickup',quantity:20,haulOpportunity379:{quantity:10},destination:task.destination});
 const carried=w.piles.find(q=>q.id===p.haul!.carryPileId)!;
 expect(carried).toMatchObject({item:'wood',quantity:10,owner:{type:'pawn',pawnId:p.id}});
 const gathering=serializeWorld(w),gatheringCopy=deserializeWorld(gathering);
 expect(serializeWorld(gatheringCopy)).toBe(gathering);
 const encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder();
 const checkpoint=structuredClone(encoder.encode(w,0,0));expect(decoder.adopt(checkpoint).status).toBe('applied');
 const inconsistent=JSON.parse(gathering) as World;
 inconsistent.pawns[0]!.haul!.haulOpportunity379!.quantity++;
 expect(()=>deserializeWorld(JSON.stringify(inconsistent))).toThrow();
 expect(new SnapshotDecoder().adopt(new SnapshotEncoder().encode(inconsistent,0,0)).status).toBe('resync');
 until(w,()=>p.haul?.phase==='deliver');
 expect(p.haul?.destination).toEqual(task.destination);expect(p.haul?.carryPileId).toBe(carried.id);expect(carried.quantity).toBe(20);
 expect(p.haul?.pickupCell).toEqual({x:4,z:6});
 expect(decoder.adopt(structuredClone(encoder.encode(w,0,0))).status).toBe('applied');
 const pickupTick=w.tick;stepWorld(copy,pickupTick-copy.tick);expect(serializeWorld(copy)).toBe(serializeWorld(w));
 stepWorld(gatheringCopy,pickupTick-gatheringCopy.tick);expect(serializeWorld(gatheringCopy)).toBe(serializeWorld(w));
 const held=serializeWorld(w),heldCopy=deserializeWorld(held);expect(serializeWorld(heldCopy)).toBe(held);
 until(w,()=>station.fuel!.ticks>0);stepWorld(copy,w.tick-pickupTick);stepWorld(heldCopy,w.tick-pickupTick);
 expect(serializeWorld(copy)).toBe(serializeWorld(w));expect(serializeWorld(heldCopy)).toBe(serializeWorld(w));
 expect(station.fuel!.ticks).toBe(20*fuelFillPerItem(station.kind));expect(w.piles.some(q=>q.item==='wood')).toBe(false);
 expect(p.priorities.cook).toBe(0);expect(p.priorities.haul).toBe(0);expect(w.research?.longBlades).toBeUndefined();
});
