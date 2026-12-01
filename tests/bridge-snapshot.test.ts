import {campaignPresentation} from '../src/sim/secondary-site-presentation.ts';
import { expect, test } from 'vitest';
import { SnapshotDecoder, SnapshotEncoder, type SnapshotMessage } from '../src/bridge/snapshots.ts';
import { applyCommand, createWorld, deserializeWorld, serializeWorld, stepWorld } from '../src/sim/index.ts';
import type { World } from '../src/sim/types.ts';
import { PresentationChanges } from '../src/bridge/presentation-changes';
import { MotionRecorder } from '../src/bridge/motion-tracks';
import { MotionTimeline } from '../src/render/MotionTimeline';
import { PresentationQueue } from '../src/render/PresentationQueue';
import { PawnLayer } from '../src/render/PawnLayer';
import { miningCamp } from './scenarios/mining';
import {newCorePathBudget297} from '../src/sim/core-path-budget-297';
import {WORK_TOOL} from '../src/render/origami/work-tools';
import {WORK_POSE} from '../src/render/work-presentation';

function setFixtureTick(world:World,tick:number):void {
  world.tick=tick;
  world.corePathBudget297=newCorePathBudget297(tick);
  world.deterioration!.lastTick=tick;
}

// A projection can append campaign metadata before a newly adopted domain.
// Normalize only root key order; every nested value/order stays exact.
const rootOrderedJson=(world:World):string=>JSON.stringify(Object.fromEntries(Object.keys(world).sort().map(key=>[key,world[key as keyof World]])));

test('flak and sculpture works transmit incremental progress without resync or mutation of old snapshots',()=>{
  const w=createWorld(109,32,32),encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder();
  const send=()=>structuredClone(encoder.encode(w,0,6));
  expect(decoder.adopt(send()).status).toBe('applied');
  w.piles.push({id:w.nextId++,kind:'unfinished',item:'unfinished-flak-vest',quantity:1,owner:{type:'ground',x:1,z:1},flakWork:{recipe:'make-flak-vest',authorId:w.pawns[0]!.id,progress:0,parts:[{item:'cloth',quantity:30},{item:'steel',quantity:60},{item:'component',quantity:1}]}},
    {id:w.nextId++,kind:'unfinished',item:'unfinished-sculpture',quantity:1,owner:{type:'ground',x:2,z:1},artWork:{recipe:'small-sculpture',material:'wood',authorId:w.pawns[0]!.id,progress:0,parts:[50]}});
  const first=decoder.adopt(send());expect(first.status).toBe('applied');if(first.status!=='applied')throw Error('works rejected');
  const before=structuredClone(first.world);
  w.piles.at(-2)!.flakWork!.progress=25;w.piles.at(-1)!.artWork!.progress=50;setFixtureTick(w,w.tick+1);
  const delta=send();expect(delta.kind).toBe('delta');
  const corrupt=structuredClone(delta);if(corrupt.kind!=='delta')throw Error('missing delta');
  corrupt.piles!.upserted[0]!.flakWork!.parts[0]!.quantity=29;
  expect(decoder.adopt(corrupt).status).toBe('resync');
  const next=decoder.adopt(delta);expect(next.status).toBe('applied');if(next.status!=='applied')throw Error('progress rejected');
  expect(next.world).toEqual(campaignPresentation(w));expect(first.world).toEqual(before);
});

test('packed growth deltas preserve exact doubles, absent fields, order and atomic rejection',()=>{
  const w=createWorld(911,16,16);setFixtureTick(w,2000);w.resources=[
    {id:w.nextId++,kind:'berries',x:2,z:2,amount:10,growth:.3,growthTick:1900,growthThermalFactor:.9},
    {id:w.nextId++,kind:'berries',x:3,z:2,amount:10,growth:.4,growthTick:1900},
  ];
  const encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder(),initial=decoder.adopt(structuredClone(encoder.encode(w,0,6)));
  expect(initial.status).toBe('applied');if(initial.status!=='applied')throw Error('checkpoint');const old=structuredClone(initial.world);
  w.resources[0]!.growth=.3123456789012345;w.resources[0]!.growthTick=1999;delete w.resources[0]!.growthThermalFactor;
  w.resources[1]!.growthThermalFactor=.7123456789012345;w.resources.reverse();
  const delta=structuredClone(encoder.encode(w,0,6));expect(delta.kind).toBe('delta');if(delta.kind!=='delta')throw Error('delta');
  expect(delta.resources!.upserted).toEqual([]);expect(delta.resources!.growth).toBeInstanceOf(Float64Array);expect(delta.resources!.growth).toHaveLength(8);
  for(const [index,value] of [[0,-1],[1,Infinity],[2,2001],[3,-.1],[4,delta.resources!.growth![0]!]] as const){
    const invalid=structuredClone(delta);invalid.resources!.growth![index]=value;expect(decoder.adopt(invalid).status).toBe('resync');
  }
  const malformed=structuredClone(delta);malformed.resources!.growth=new Float64Array(3);expect(decoder.adopt(malformed).status).toBe('resync');
  const result=decoder.adopt(delta);expect(result.status).toBe('applied');if(result.status==='applied')expect(result.world).toEqual(campaignPresentation(w));
  expect(initial.world).toEqual(old);
  const unchanged=encoder.encode(w,0,6);if(unchanged.kind==='delta')expect(unchanged.resources).toBeUndefined();
});

test('floor placement, burning and removal cross worker deltas without mutating older frames',()=>{
  const source=createWorld(42,32,32),encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder(),index=100;
  source.tiles[index]={terrain:'soil'};
  const send=()=>{const m=structuredClone(encoder.encode(source,.2,6));const r=decoder.adopt(m);expect(r.status).toBe('applied');if(r.status!=='applied')throw Error('snapshot');expect(r.world).toEqual(campaignPresentation(source));return r.world;};
  const initial=send();source.tiles[index]!.floor='wood-planks';const built=send();
  expect(initial.tiles[index]!.floor).toBeUndefined();source.tiles[index]!.floor='burned-wood';send();expect(built.tiles[index]!.floor).toBe('wood-planks');
  delete source.tiles[index]!.floor;const message=structuredClone(encoder.encode(source,.2,6));expect(message.kind).toBe('delta');
  if(message.kind!=='delta')throw Error('delta');const invalid=structuredClone(message);invalid.tiles![0]![5]='bogus' as never;expect(decoder.adopt(invalid).status).toBe('resync');
  const result=decoder.adopt(message);expect(result.status).toBe('applied');if(result.status==='applied')expect(result.world).toEqual(campaignPresentation(source));
});

test('same-tick tile edits preserve all five fields across delta and checkpoint resets', () => {
  const source = createWorld(177, 16, 16), encoder = new SnapshotEncoder(), decoder = new SnapshotDecoder();
  source.tiles[0] = { terrain: 'soil' };
  source.tiles[1] = { terrain: 'rock', stone: 'granite' };
  const frames: Array<{ world: World; frozen: World }> = [];
  const send = (checkpoint = false): SnapshotMessage => {
    const packet = structuredClone(encoder.encode(source, 0, 6, checkpoint));
    const result = decoder.adopt(packet);
    expect(result.status).toBe('applied');
    if (result.status !== 'applied') throw Error(result.status);
    expect(result.world).toEqual(campaignPresentation(source));
    for (const frame of frames) expect(frame.world).toEqual(frame.frozen);
    frames.push({ world: result.world, frozen: structuredClone(result.world) });
    return packet;
  };
  send();
  source.tiles[0]!.floor = 'wood-planks';
  source.tiles[1]!.stone = 'marble';
  source.tiles[1]!.miningDamage = 80;
  source.tiles[1]!.ore = 'steel';
  const changed = send();
  expect(changed.kind).toBe('delta');
  if (changed.kind !== 'delta') throw Error('delta expected');
  expect(changed.tiles).toEqual([[0, 'soil', undefined, undefined, undefined, 'wood-planks'], [1, 'rock', 'marble', 80, 'steel']]);
  send(true);
  const repeated = send();
  expect(repeated.kind === 'delta' && repeated.tiles).toBeUndefined();
  source.tiles[0]!.terrain = 'grass';
  delete source.tiles[0]!.floor;
  source.tiles[1] = { terrain: 'rough-stone', stone: 'marble' };
  const removed = send();
  expect(removed.kind).toBe('delta');
  if (removed.kind !== 'delta') throw Error('delta expected');
  expect(removed.tiles).toEqual([[0, 'grass'], [1, 'rough-stone', 'marble']]);
  expect(source.tick).toBe(0);
});

test('map replacement resets tile caches when dimensions shrink and grow', () => {
  const encoder = new SnapshotEncoder(), decoder = new SnapshotDecoder();
  const frames: Array<{ world: World; frozen: World }> = [];
  for (const [sequence, size] of [32, 16, 48, 16].entries()) {
    const source = createWorld(177 + sequence, size, size);
    source.tiles[0] = { terrain: 'soil', floor: 'wood-planks' };
    const checkpoint = structuredClone(encoder.encode(source, 0, 6));
    expect(checkpoint.kind).toBe('checkpoint');
    expect(checkpoint.epoch).toBe(sequence + 1);
    const initial = decoder.adopt(checkpoint);
    expect(initial.status).toBe('applied');
    if (initial.status !== 'applied') throw Error(initial.status);
    expect(initial.world).toEqual(campaignPresentation(source));
    frames.push({ world: initial.world, frozen: structuredClone(initial.world) });
    delete source.tiles[0]!.floor;
    const delta = structuredClone(encoder.encode(source, 0, 6));
    expect(delta.kind === 'delta' && delta.tiles).toEqual([[0, 'soil']]);
    const updated = decoder.adopt(delta);
    expect(updated.status).toBe('applied');
    if (updated.status !== 'applied') throw Error(updated.status);
    expect(updated.world).toEqual(campaignPresentation(source));
    for (const frame of frames) expect(frame.world).toEqual(frame.frozen);
  }
});

test('snapshots preserve exact state and previous frames through harvest, patches, replacement and recovery', () => {
  const encoder = new SnapshotEncoder(); const decoder = new SnapshotDecoder();
  let source = createWorld(42, 32, 32);
  // Saves retain the complete authority; snapshots below retain its projected
  // read model. Preserve both initial values for their separate contracts.
  const initialSave = serializeWorld(source);
  const transfer = (checkpoint = false): SnapshotMessage => structuredClone(encoder.encode(source, 0.2, 1, checkpoint));
  const apply = (message: SnapshotMessage, replaced = false): World => {
    const result = decoder.adopt(message);
    if (result.status !== 'applied') throw new Error(`Snapshot refused: ${JSON.stringify(result)}`);
    expect(result.replaced).toBe(replaced);
    expect(result.world).toEqual(campaignPresentation(source));
    expect(rootOrderedJson(result.world)).toBe(rootOrderedJson(campaignPresentation(source)));
    return result.world;
  };
  const initialPacket = transfer(); const initial = apply(initialPacket, true);
  const initialValue = structuredClone(initial);
  expect(initialPacket.kind).toBe('checkpoint');
  // Metadata-only changes must propagate, including in-place producer edits,
  // while the previous frame keeps its original tile/resource identity.
  const rockIndex = source.tiles.findIndex(t => t.terrain === 'rock');
  source.tiles[rockIndex]!.stone = source.tiles[rockIndex]!.stone === 'marble' ? 'slate' : 'marble';
  // Decoder compatibility: old snapshots may still carry decorative rock metadata.
  const looseRock:World['resources'][number] = {id:source.nextId++,kind:'rock',x:5,z:5,amount:1,stone:'limestone'};
  source.resources.push(looseRock);
  looseRock.stone = looseRock.stone === 'marble' ? 'slate' : 'marble';
  const stonePacket = transfer(); apply(stonePacket);
  expect(initial).toEqual(initialValue);
  delete source.tiles[rockIndex]!.stone; delete looseRock.stone;
  const afterStone = apply(transfer());
  expect(applyCommand(source, { type: 'designate', kind: 'chop', x: 14, z: 14 }).ok).toBe(true);
  let last = afterStone; let gathered = false;
  for (let tick = 0; tick < 250; tick += 5) {
    const previousValue = structuredClone(last);
    stepWorld(source, 5);
    const packet = transfer(); const next = apply(packet);
    expect(packet.kind).toBe('delta');
    expect(next.tiles).toBe(last.tiles);
    if (next.resources.length === last.resources.length) expect(next.resources).toBe(last.resources);
    else {
      gathered = true;
      expect(packet.kind === 'delta' && packet.resources?.removed).toHaveLength(1);
      expect(packet.kind === 'delta' && packet.resources?.order).toBeUndefined();
      expect(next.resources).not.toBe(last.resources);
    }
    expect(last).toEqual(previousValue);
    last = next;
  }
  expect(gathered).toBe(true);
  expect(initial).toEqual(initialValue);
  expect(initial.tiles).not.toBe(source.tiles);
  expect(initial.resources[0]).not.toBe(source.resources[0]);

  // Future terrain edits and resource additions/changes/reordering retain exact array order.
  const beforePatch = structuredClone(last);
  source.tiles[0] = { terrain: source.tiles[0]!.terrain === 'soil' ? 'grass' : 'soil' };
  source.resources[0]!.amount += 1;
  source.resources.unshift({ id: source.nextId++, x: 15, z: 15, kind: 'berries', amount: 7 });
  source.resources.reverse();
  const patch = transfer();
  if (patch.kind !== 'delta') throw new Error('Expected a delta.');
  expect(patch.tiles).toHaveLength(1); expect(patch.resources?.upserted).toHaveLength(2);
  expect(patch.resources?.order).toHaveLength(source.resources.length);
  const wrongSize = structuredClone(patch); wrongSize.world.width++;
  expect(decoder.adopt(wrongSize).status).toBe('resync');
  const outsideTerrain = structuredClone(patch); outsideTerrain.tiles![0]![0] = source.tiles.length;
  expect(decoder.adopt(outsideTerrain).status).toBe('resync');
  const wrongStone = structuredClone(patch); wrongStone.tiles![0]![2] = 'marble';
  expect(decoder.adopt(wrongStone).status).toBe('resync'); // ordinary soil/grass cannot carry a rock identity
  const invalid = structuredClone(patch);
  invalid.resources!.order![0] = -1;
  expect(decoder.adopt(invalid).status).toBe('resync');
  // Reusing the same revision after refusal proves rejection was atomic.
  const changed = apply(patch);
  expect(last).toEqual(beforePatch);
  expect(changed.tiles).not.toBe(last.tiles); expect(changed.tiles[1]).toBe(last.tiles[1]);
  expect(decoder.adopt(patch).status).toBe('stale');

  // Same-tick edits cannot be hidden behind array/object identity. Exercise the
  // ordered fast path followed by membership changes, including retained refs.
  const retained=source.resources[0]!,oldFrames:Array<{world:World;value:World}>=[];
  const edits:Array<()=>void>=[
    ()=>{retained.amount++;},
    ()=>{source.resources.reverse();retained.amount++;},
    ()=>{source.resources[1]={...source.resources[1]!,id:source.nextId++};},
    ()=>{source.resources.splice(1,1);source.resources.push({id:source.nextId++,x:3,z:3,kind:'berries',amount:2,growth:.4,growthTick:source.tick,growthThermalFactor:.8});},
    ()=>{const r=source.resources.at(-1)!;delete r.growthThermalFactor;r.growth=.5;},
    ()=>{const r=source.resources.pop()!;source.resources.unshift(r);retained.amount++;},
    ()=>{source.resources=source.resources.map(r=>({...r}));},
    ()=>{source.resources.length=0;},
    ()=>{source.resources.push({...retained,amount:3});},
    ()=>{source.resources[0]!.amount=4;},
  ];
  for(const edit of edits){
    edit();const frame=apply(transfer());oldFrames.push({world:frame,value:structuredClone(frame)});
    const unchanged=transfer();expect(unchanged.kind==='delta'&&unchanged.resources).toBeUndefined();apply(unchanged);
    for(const old of oldFrames)expect(old.world).toEqual(old.value);
  }

  // A missing delta cannot quietly corrupt the baseline. A same-epoch checkpoint repairs it.
  setFixtureTick(source,source.tick+1); const missed = transfer();
  setFixtureTick(source,source.tick+1); const ahead = transfer();
  expect(decoder.adopt(ahead).status).toBe('resync');
  const recovery = transfer(true); const recovered = apply(recovery);
  expect(recovery.epoch).toBe(patch.epoch);
  expect(decoder.adopt(missed).status).toBe('stale');
  expect(recovered.tiles).not.toBe(changed.tiles);

  // Same-size/same-seed saves commonly reuse all IDs; a new epoch must replace their contents.
  source = deserializeWorld(initialSave);
  source.tiles[0] = { terrain: 'soil' }; source.resources[0]!.amount += 3;
  const loadedPacket = transfer(); const loaded = apply(loadedPacket, true);
  expect(loadedPacket.kind).toBe('checkpoint'); expect(loadedPacket.epoch).toBe(recovery.epoch + 1);
  expect(loaded.resources[0]!.id).toBe(initial.resources[0]!.id);
  expect(loaded.resources[0]!.amount).toBe(initial.resources[0]!.amount + 3);
  expect(decoder.adopt(recovery).status).toBe('stale');
  const beforeInvalidCommand = serializeWorld(source);
  expect(applyCommand(source, { type: 'designate', kind: 'wall', x: -1, z: 0 }).ok).toBe(false);
  expect(serializeWorld(source)).toBe(beforeInvalidCommand);
  expect(apply(transfer()).resources).toBe(loaded.resources);

  // A newly connected consumer requests a checkpoint instead of interpreting a partial world.
  const fresh = new SnapshotDecoder();
  expect(fresh.adopt(transfer()).status).toBe('resync');
  const restored = fresh.adopt(transfer(true));
  expect(restored.status).toBe('applied');
  if (restored.status === 'applied') {
    expect(restored.world).toEqual(campaignPresentation(source));
    expect(restored.replaced).toBe(true);
  }
});

test('buffered scene preserves arrival, work, excavation, tree removal and cargo across sparse publications',()=>{
  const source=miningCamp(),pawn=source.pawns[0]!;source.deterioration!.lastTick=source.tick;pawn.priorities.gather=2;
  for(const x of [12,13,14]){source.tiles[12*32+x]={terrain:'rock',stone:'sandstone'};expect(applyCommand(source,{type:'designate',kind:'mine',x,z:12}).ok).toBe(true);}
  source.resources.push({id:source.nextId++,x:15,z:11,kind:'tree',amount:12});expect(applyCommand(source,{type:'designate',kind:'chop',x:15,z:11}).ok).toBe(true);
  const initial=source.tick,encoder=new SnapshotEncoder(),changes=new PresentationChanges(),motion=new MotionRecorder();
  const packets:Array<{at:number;message:SnapshotMessage}>=[];
  const publish=()=>{changes.capture(source);motion.capture(source);packets.push({at:(source.tick-initial)*1000/36+30,message:structuredClone({...encoder.encode(source,0,6),motion:motion.snapshot()})});};
  publish();
  for(let i=0;i<500;i++) {
    const previousState=pawn.state,previousJobs=source.jobs.length;stepWorld(source);motion.capture(source);
    const boundary=changes.capture(source);
    if(pawn.state!==previousState||source.jobs.length<previousJobs)expect(boundary).toBe(true);
    if(boundary||i%12===0)publish();
  }
  publish();
  expect(source.jobs).toEqual([]);expect(source.resources).toEqual([]);expect(source.stock.wood).toBe(12);
  expect(packets.length).toBeLessThan(110); // no publication for each movement/work tick
  const timeline=new MotionTimeline(),queue=new PresentationQueue(),decoder=new SnapshotDecoder(),layer=new PawnLayer();
  let world:World|undefined,index=0,previousPosition:{x:number;z:number}|undefined;const worked=new Set<number>();
  for(let now=0;now<=15000;now+=2) {
    while(packets[index]&&packets[index]!.at<=now) {
      const message=packets[index++]!.message,result=decoder.adopt(message);if(result.status!=='applied')throw Error(result.status);
      timeline.adopt(result.world.tick,6,message.motion!,now,result.replaced);
      if(result.replaced){queue.clear();world=result.world;layer.update(world,1,true);}else queue.push(result.world);
      expect(decoder.adopt(message).status).toBe('stale');
    }
    if(!world)continue;
    timeline.advance(now);const due=queue.take(timeline.tick,now);
    if(due){for(const job of world.jobs)if(!due.jobs.some(j=>j.id===job.id))expect(worked.has(job.id),`removed before displayed work: ${job.id}`).toBe(true);world=due;layer.update(world,1,false);}
    expect(world.tick).toBeLessThanOrEqual(timeline.tick);layer.blend.value=1;layer.updateTravel(world,timeline,.002,6);
    const g=(layer as any).pawnMesh.geometry,f=g.getAttribute('aFrom'),t=g.getAttribute('aTo'),travel=g.getAttribute('aTravel'),m=g.getAttribute('aMotion');
    const duration=travel.getY(0)-travel.getX(0),alpha=duration>0?Math.max(0,Math.min(1,(layer.travelTime.value-travel.getX(0))/duration)):1;
    const x=f.getX(0)+(t.getX(0)-f.getX(0))*alpha,z=f.getZ(0)+(t.getZ(0)-f.getZ(0))*alpha;
    if(previousPosition)expect(Math.hypot(x-previousPosition.x,z-previousPosition.z),`jump at ${now}`).toBeLessThanOrEqual(.101);
    previousPosition={x,z};expect(world.tiles[Math.round(z)*32+Math.round(x)]!.terrain,`inside rendered rock at ${now}`).not.toBe('rock');
    const p=world.pawns[0]!,job=world.jobs.find(j=>j.id===p.jobId);
    if(job&&m.getY(0)===(job.kind==='mine'?WORK_TOOL.pickaxe:WORK_TOOL.axe)
      &&m.getZ(0)===(job.kind==='mine'?WORK_POSE.mine:WORK_POSE.chop)){
      expect(Math.max(Math.abs(job.x-x),Math.abs(job.z-z))).toBeLessThanOrEqual(1.001);
      worked.add(job.id);
    }
  }
  expect(worked.size).toBe(4);expect(queue.size).toBe(0);expect(world).toEqual(campaignPresentation(source));
  // An unchanged phase survives structured cloning. Its final continuous
  // update is retained even when no further worker snapshot arrives in pause.
  const phase=new PresentationChanges();expect(phase.capture(source)).toBe(true);expect(phase.capture(structuredClone(source))).toBe(false);
  const continuous=structuredClone(source);continuous.tick++;
  queue.clear();queue.push(source);expect(queue.take(source.tick,0)).toBe(source);
  queue.push(continuous);expect(queue.take(continuous.tick,10)).toBeUndefined();expect(queue.size).toBe(1);
  expect(queue.take(continuous.tick,199)).toBeUndefined();expect(queue.take(continuous.tick,200)).toBe(continuous);
  const replacement=structuredClone(source);replacement.tick=2000;queue.push(replacement);queue.clear();expect(queue.take(Infinity)).toBeUndefined();
});


test('seasonal plant state and damage travel by delta without mutating earlier snapshots',()=>{
  const source=createWorld(42,32,32),encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder();
  expect(applyCommand(source,{type:'climate-adopt'}).ok).toBe(true);
  const transfer=()=>structuredClone(encoder.encode(source,.2,1));
  let result=decoder.adopt(transfer());expect(result.status).toBe('applied');
  if(result.status!=='applied')throw new Error('Initial snapshot refused');
  const initial=result.world,initialValue=structuredClone(initial);
  const plant=source.resources.find(r=>r.kind==='berries')!;plant.damage=3;
  for(let i=0;i<12;i++){
    stepWorld(source,20);const packet=transfer();
    if(i===0&&packet.kind==='delta'){
      const corrupt=structuredClone(packet);corrupt.resources!.upserted.find(r=>r.id===plant.id)!.plantLife!.age=-1;
      expect(decoder.adopt(corrupt).status).toBe('resync');
    }
    result=decoder.adopt(packet);expect(result.status).toBe('applied');
    if(result.status==='applied'){
      expect(result.world).toEqual(campaignPresentation(source));
      expect(rootOrderedJson(result.world)).toBe(rootOrderedJson(campaignPresentation(source)));
    }
    expect(initial).toEqual(initialValue);
  }
  expect(plant.plantLife!.age).toBeGreaterThan(0);
});

test('terrain refusals retain bridge before marsh before snow and leave the confirmed snapshot untouched',()=>{
 const world=createWorld(423,16,16),encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder();
 const checkpoint=structuredClone(encoder.encode(world,0,1)),initial=decoder.adopt(checkpoint);
 expect(initial.status).toBe('applied');if(initial.status!=='applied')throw Error('Expected checkpoint');
 const predecessor=structuredClone(initial.world),source=serializeWorld(world),good=structuredClone(encoder.encode(world,0,1));
 expect(good.kind).toBe('delta');if(good.kind!=='delta')throw Error('Expected delta');
 const plant=world.resources.find(r=>r.kind!=='rock')!;expect(plant).toBeDefined();const index=plant.z*world.width+plant.x;
 const marsh=structuredClone(good);marsh.tiles=[[index,'marsh']];Object.assign(marsh.world,{snow:{revision:-1}});
 const both=structuredClone(marsh);
 both.world.jobs.push(Object.assign({id:both.world.nextId++,kind:'wall' as const,material:'wood' as const,x:1,z:1,orientation:0 as const,footprint:'standard' as const,status:'pending' as const,reservedBy:null,progress:0,escrow:{wood:0,food:0}},{bridge:true}));
 const marshCopy=structuredClone(marsh),bothCopy=structuredClone(both),goodCopy=structuredClone(good);
 expect(decoder.adopt(both)).toEqual({status:'resync',reason:'Fondation future, chantier ou support invalide.'});
 expect(decoder.adopt(marsh)).toEqual({status:'resync',reason:'Marais futur, sans support ou fertile invalide.'});
 const full=structuredClone(checkpoint);if(full.kind!=='checkpoint')throw Error('Expected full checkpoint');full.world.tiles[index]={terrain:'marsh'};Object.assign(full.world,{snow:{revision:-1}});
 const fullCopy=structuredClone(full);expect(new SnapshotDecoder().adopt(full)).toEqual({status:'resync',reason:'Marais futur, sans support ou fertile invalide.'});
 const snow=structuredClone(good);Object.assign(snow.world,{snow:{revision:-1}});const snowCopy=structuredClone(snow);
 expect(decoder.adopt(snow)).toEqual({status:'resync',reason:'Snow surface clock, depth or owner invalid.'});expect(snow).toEqual(snowCopy);
 expect(initial.world).toEqual(predecessor);expect(marsh).toEqual(marshCopy);expect(both).toEqual(bothCopy);expect(full).toEqual(fullCopy);
 const adopted=decoder.adopt(good);expect(adopted.status).toBe('applied');if(adopted.status!=='applied')throw Error('Expected unchanged valid delta');
 expect(adopted.world).toEqual(campaignPresentation(world));expect(initial.world).toEqual(predecessor);expect(good).toEqual(goodCopy);expect(serializeWorld(world)).toBe(source);
});
