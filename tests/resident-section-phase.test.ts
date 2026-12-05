import {expect,test} from 'vitest';
import {SnapshotEncoder,SnapshotDecoder} from '../src/bridge/snapshots';
import {ResidentSectionPhaseEncoder,type ResidentGraphicRetention} from '../src/bridge/resident-section-phase';
import {captureSectionValues,prepareSectionEdits,ResidentSectionValues,restorePreparedSectionValue,restoreSectionEdits,trustResidentSectionSource} from '../src/bridge/resident-section-journal';
import {ResidentAuxiliaryEncoder} from '../src/bridge/resident-auxiliary-sections';
import {captureNativeMessageForDeferred297} from '../src/bridge/native-message-capture';
import {ResidentMotionRecorder} from '../src/bridge/resident-motion';
import {ResidentVegetationAssembler} from '../src/bridge/resident-vegetation-assembler';
import {readResidentWorkerMessage,residentPublication,residentSectionPhase,type ResidentAuxiliaryEnvelope,type ResidentSectionPhaseEnvelope} from '../src/bridge/resident-protocol';
import {WorkerNaturalAppearance} from '../src/bridge/worker-natural-appearance';
import {applyCommand,stepWorld} from '../src/sim/index';
import {withJournalTerrainReadScope} from '../src/sim/terrain-read-scope';
import {fixture} from './resident-presentation-fixtures-v427';

function harness(){
 const world=fixture(),sourceOwner={},snapshots=new SnapshotEncoder({structureDelta:true}),sections=new ResidentSectionPhaseEncoder();
 const auxiliary=new ResidentAuxiliaryEncoder(true,true,false,sourceOwner),natural=new WorkerNaturalAppearance(),resident=new ResidentVegetationAssembler(),literal=new SnapshotDecoder(),motion=new ResidentMotionRecorder();
 const capture=(calm=false,speed=6,graphics:ResidentGraphicRetention=false)=>{
  motion.capture(world);
  const packet={...snapshots.encode(world,0,speed),motion:motion.snapshot()},appearance=natural.capture(world,packet);
  const encoded=withJournalTerrainReadScope(sourceOwner,()=>auxiliary.capture(packet,world));
  const base=residentPublication(encoded.publication,appearance,encoded.auxiliary);
  const staged=sections.prepare(packet,calm,base,graphics);
  const wire=structuredClone(staged.phase?residentSectionPhase(base,staged.phase):base);
  staged.commit();return {wire,packet:structuredClone(packet)};
 };
 const decode=(wire:ResidentAuxiliaryEnvelope|ResidentSectionPhaseEnvelope)=>{
  const packet=readResidentWorkerMessage(wire);
  if(packet.type!=='snapshot')throw Error('Missing resident snapshot');
  return packet;
 };
 const adopt=(wire:ResidentAuxiliaryEnvelope|ResidentSectionPhaseEnvelope,accept?:()=>boolean)=>resident.adopt(decode(wire),accept);
 const expectSame=(entry:ReturnType<typeof capture>)=>{
  const packet=decode(structuredClone(entry.wire)),expected=literal.adopt(entry.packet),actual=resident.adopt(packet);
  if(actual.status!=='applied'||expected.status!=='applied')throw Error(JSON.stringify({actual,expected:expected.status}));
  expect(actual.world).toStrictEqual(expected.world);expect(Object.keys(actual.world)).toEqual(Object.keys(expected.world));
  expect(resident.readMotion(packet)).toStrictEqual(entry.packet.motion);
  return actual.world;
 };
 return {world,capture,adopt,decode,expectSame,resident};
}

test.each([1,3,6])('an actor section at speed %s keeps the exact World and refuses a different predecessor speed',speed=>{
 const h=harness();h.expectSame(h.capture(false,speed));
 stepWorld(h.world,1);
 h.world.pawns[0]!.hunger-=.025;
 const next=h.capture(false,speed,'actors');
 if(next.wire.type!=='resident-section-phase')throw Error('Missing actor section');
 expect(next.wire.phase.retainGraphics).toBe('actors');
 const otherSpeed=structuredClone(next.wire);
 otherSpeed.publication.speed=speed===1?3:1;
 expect(h.adopt(otherSpeed).status).toBe('resync');
 expect(h.expectSame(next).pawns[0]!.hunger).toBe(h.world.pawns[0]!.hunger);
});

test('one state phase adopts allocated jobs and another resident section with the same predecessor',()=>{
 const h=harness(),before=h.expectSame(h.capture());
 const world=h.world,x=6,z=7;world.tiles[z*world.width+x]={terrain:'soil'};
 expect(applyCommand(world,{type:'designate',kind:'wall',material:'wood',x,z}).ok).toBe(true);
 world.pawns[0]!.hunger-=.025;
 const next=h.capture(true);
 expect(next.wire.type).toBe('resident-section-phase');
 if(next.wire.type!=='resident-section-phase')throw Error('Missing phase');
 expect(next.wire.publication.world.nextId).toBe(0);
 expect(next.wire.phase.allocator).toBe(world.nextId);
 expect(next.wire.auxiliary.retained379?.jobs).toMatchObject({mode:'rows',upserted:[expect.objectContaining({id:world.nextId-1})]});
 expect(next.wire.phase.revision).toBe(next.wire.auxiliary.revision);
 expect(next.wire.phase.baseRevision).toBe(next.wire.auxiliary.baseRevision);
 const missingAllocation=structuredClone(next.wire);
 Reflect.deleteProperty(missingAllocation.phase,'allocator');
 expect(h.adopt(missingAllocation).status).toBe('resync');
 expect(h.expectSame(next).jobs.at(-1)?.id).toBe(world.nextId-1);
 expect(before.nextId).toBeLessThan(world.nextId);
 const unchanged=h.capture(true);
 expect(unchanged.wire.type==='resident-section-phase'&&Object.hasOwn(unchanged.wire.phase,'allocator')).toBe(false);
 h.expectSame(unchanged);
});

test('ordered records preserve nested jobs, world owner changes and property presence',()=>{
 const previous={jobs:[{id:2,clearance:{progress:-0}},{id:4,escrow:{wood:2}}],worldPawns:{atCore:0,owners:[{actor:{id:5,rest:1}},{actor:{id:7,rest:2}}],last:undefined}};
 const held=captureSectionValues(previous);
 const world=structuredClone(previous);
 world.jobs[0]!.clearance!.progress=0;
 world.worldPawns.atCore=10;
 world.worldPawns.owners.splice(0,1);
 const edits=prepareSectionEdits({world},world,held);
 expect(edits).toStrictEqual({jobs:{length:2,rows:[[0,world.jobs[0]]]},worldPawns:{fields:[['atCore',10]],owners:{length:1,rows:[[0,world.worldPawns.owners[0]]]}}});
 const reconstructed={jobs:0,worldPawns:0};
 expect(restoreSectionEdits(reconstructed,structuredClone(edits),held)).toBeDefined();
 expect(reconstructed).toStrictEqual(world);
 expect(Object.is(previous.jobs[0]!.clearance!.progress,-0)).toBe(true);
 expect(restoreSectionEdits({jobs:0},{jobs:{length:2,rows:[[1,{}],[1,{}]]}},held)).toBeUndefined();
});

test('the resident predecessor retains sealed rows and owns only the changed data of the next phase',()=>{
 const values=new ResidentSectionValues();
 const literal={jobs:[{id:2,escrow:{wood:2}},{id:4,escrow:{wood:3}}],flora:{scan:4}};
 const first=values.capture(literal);
 expect(values.capture({jobs:first.jobs,flora:first.flora},undefined,first).jobs).toBe(first.jobs);
 const row={id:4,escrow:{wood:5}},changes={jobs:{length:2,rows:[[1,row]]},flora:{fields:[]}};
 const packet={jobs:0,flora:0};
 const restored=values.restore(packet,changes,first);
 expect(restored).toBeDefined();
 const second=values.capture(packet,restored);
 literal.jobs[0]!.escrow.wood=9;row.escrow.wood=9;
 const jobs=second.jobs as typeof literal.jobs;
 expect(jobs).toStrictEqual([{id:2,escrow:{wood:2}},{id:4,escrow:{wood:5}}]);
 expect(jobs[0]).toBe((first.jobs as typeof literal.jobs)[0]);
 expect(Object.isFrozen(jobs[1]!.escrow)).toBe(true);
 expect(second.flora).toBe(first.flora);
 const external=Object.freeze([{id:7,escrow:{wood:1}}]);
 expect(values.capture({jobs:external}).jobs).not.toBe(external);
 const malformed={jobs:0,flora:0};
 expect(values.restore(malformed,{jobs:changes.jobs,flora:{fields:[['other',1]]}},second)).toBeUndefined();
 expect(malformed).toEqual({jobs:0,flora:0});
});

test('empty producer edits reuse the predecessor but still go through ordinary admission on receipt',()=>{
 const owned=new ResidentSectionValues();
 const world={jobs:[{id:2}],flora:{scan:4},worldPawns:{owners:[{actor:{id:5}}]}};
 const before=owned.capture(world),edits=prepareSectionEdits({world},world,before)!;
 expect(edits).toStrictEqual({jobs:{length:1,rows:[]},flora:{fields:[]},worldPawns:{fields:[],owners:{length:1,rows:[]}}});
 expect(restorePreparedSectionValue('jobs',edits.jobs!,before)).toBe(before.jobs);
 expect(restorePreparedSectionValue('flora',edits.flora!,before)).toBe(before.flora);
 expect(restorePreparedSectionValue('worldPawns',edits.worldPawns!,before)).toBe(before.worldPawns);
 const destination={jobs:0,flora:0,worldPawns:0};
 expect(owned.restore(destination,edits,before)).toStrictEqual(world);
 const shortened=restorePreparedSectionValue('jobs',{length:0,rows:[]},before);
 expect(shortened).toStrictEqual([]);expect(shortened).not.toBe(before.jobs);
});

test('a deferred section reuses only its own detached rows and still validates ordered edits',()=>{
 const sections={jobs:{length:2,rows:[[1,{id:5,cost:-0,escrow:{wood:2}}]]}};
 const original={type:'resident-section-phase',publication:{},phase:{sections}};
 const captured=captureNativeMessageForDeferred297(original) as typeof original;
 const values=new ResidentSectionValues(),before=values.capture({jobs:[{id:2},{id:4}]}),target={jobs:0};
 const restored=values.restore(target,captured.phase.sections,before);
 const jobs=restored?.jobs as {id:number;cost?:number;escrow?:{wood:number}}[];
 expect(jobs[1]).toBe(captured.phase.sections.jobs.rows[0]![1]);
 expect(jobs[1]?.cost).toBe(-0);
 expect(Object.isFrozen(jobs[1]?.escrow)).toBe(true);
 const malformed=captureNativeMessageForDeferred297({...original,phase:{sections:{jobs:{length:2,rows:[[1,{id:5}],[1,{id:6}]]}}}}) as typeof original;
 expect(values.restore({jobs:0},malformed.phase.sections,before)).toBeUndefined();
});

test('a live reference outside an edited section keeps the literal clone graph',()=>{
 const world={jobs:[{id:2,escrow:{wood:2}}],flora:{scan:4}},held=captureSectionValues(world);
 const packet={world,control:{item:world.jobs[0]!.escrow}};
 expect(prepareSectionEdits(packet,world,held)).toStrictEqual({flora:{fields:[]}});
});

test('a complete graphic anchor can carry only the changed rows of campaign history',()=>{
 const h=harness();
 h.world.history407={startAbsCore:0,tales:[],playLog:[],series:[{def:'Wealth_Total',values:[1]}]};
 h.expectSame(h.capture());
 h.world.history407.series[0]!.values.push(2);
 const next=h.capture();
 if(next.wire.type!=='resident-section-phase')throw Error('Missing history phase on complete graphic anchor');
 expect(next.wire.phase.retainGraphics).toBeUndefined();
 expect(next.wire.phase.sections).toStrictEqual({history407:{fields:[],history:[['series',{length:1,rows:[[0,{def:'Wealth_Total',values:[1,2]}]]}]]}});
 expect(h.expectSame(next).history407).toStrictEqual(h.world.history407);
 const unchanged=h.capture();
 if(unchanged.wire.type!=='resident-section-phase')throw Error('Missing stable history phase');
 expect(unchanged.wire.phase.sections).toStrictEqual({history407:{fields:[]}});
 h.expectSame(unchanged);
});

test('a complete graphic anchor retains unchanged letter rows and preserves archive ordering',()=>{
 const h=harness();
 h.world.letters352={revision:1,next:3,stack:[1,2],pinned:[],archive:[
  {id:1,tick:0,cls:'neutral',title:'Premier courrier',text:'Premier courrier',targets:[]},
  {id:2,tick:0,cls:'neutral',title:'Second courrier',text:'Second courrier',targets:[]},
 ]};
 const before=h.expectSame(h.capture());
 h.world.letters352.stack.shift();
 Object.assign(h.world.letters352.archive[1]!,{read:true});
 const next=h.capture();
 if(next.wire.type!=='resident-section-phase')throw Error('Missing letter journal on complete graphic anchor');
 expect(next.wire.phase.retainGraphics).toBeUndefined();
 expect(next.wire.phase.sections?.letters352).toStrictEqual({fields:[],history:[
  ['stack',{length:1,rows:[[0,2]]}],['archive',{length:2,rows:[[1,h.world.letters352.archive[1]]]}],
 ]});
 const after=h.expectSame(next);
 expect(after.letters352?.archive[0]).toStrictEqual(before.letters352?.archive[0]);
 const unchanged=h.capture();
 if(unchanged.wire.type!=='resident-section-phase')throw Error('Missing stable letter journal');
 expect(unchanged.wire.phase.sections?.letters352).toStrictEqual({fields:[]});
 expect(h.expectSame(unchanged).letters352).toBe(after.letters352);
});

test('a bad family or a late refusal never advances the common predecessor; retry stays exact',()=>{
 const h=harness();h.expectSame(h.capture());
 h.world.pawns[0]!.rest-=.01;
 const next=h.capture(true);
 if(next.wire.type!=='resident-section-phase')throw Error('Missing phase');
 const malformed=(edit:(wire:ResidentSectionPhaseEnvelope)=>void)=>{
  const wire=structuredClone(next.wire) as ResidentSectionPhaseEnvelope;edit(wire);
  expect(h.adopt(wire).status).toBe('resync');
 };
 malformed(w=>Object.assign(w.phase,{baseRevision:-1}));
 malformed(w=>Object.assign(w.phase,{allocator:h.world.nextId-1}));
 malformed(w=>Object.assign(w.auxiliary,{baseRevision:-1}));
 malformed(w=>Object.assign(w.natural,{revision:-1}));
 let reads=0;
 malformed(w=>Object.defineProperty(w.publication.world,'nextId',{enumerable:true,get(){reads++;return 0;}}));
 expect(reads).toBe(0);
 const refused=h.decode(structuredClone(next.wire));
 expect(h.resident.adopt(refused,()=>false).status).toBe('resync');
 expect(()=>h.resident.readMotion(refused)).toThrow('before successful admission');
 h.expectSame(next);
 expect(h.adopt(structuredClone(next.wire)).status).toBe('stale');
 h.expectSame(h.capture(true));
});

test('a trusted source sends every section of a hard publication as edits and the reader keeps the exact World',()=>{
 const sectionsOf=(trusted:boolean)=>{
  trustResidentSectionSource(trusted);
  try{
   const h=harness();h.expectSame(h.capture());
   stepWorld(h.world,1);h.world.pawns[0]!.hunger-=.025;
   const next=h.capture(false,6);
   const keys=next.wire.type==='resident-section-phase'?Object.keys(next.wire.phase.sections??{}):[];
   const sent=next.wire.publication.world as unknown as Record<string,unknown>;
   for(const key of keys)expect(sent[key]).toBe(0);
   h.expectSame(next);
   // A second hard publication borrows from the first one's restored values.
   stepWorld(h.world,1);h.expectSame(h.capture(false,6));
   return keys;
  }finally{trustResidentSectionSource(false);}
 };
 const cautious=sectionsOf(false),trusted=sectionsOf(true);
 expect(trusted.length).toBeGreaterThan(cautious.length);
 for(const key of cautious)expect(trusted).toContain(key);
});

test.each([0,1,3])('section edits travel at speed %s too: a calm publication omits its unchanged sections and the reader keeps the exact World',speed=>{
 trustResidentSectionSource(true);
 try{
  const h=harness();h.expectSame(h.capture(false,speed));
  stepWorld(h.world,1);h.world.pawns[0]!.hunger-=.025;
  const next=h.capture(true,speed);
  if(next.wire.type!=='resident-section-phase')throw Error('Missing section phase');
  expect(next.wire.phase.retainGraphics).toBeUndefined();
  const keys=Object.keys(next.wire.phase.sections??{}),sent=next.wire.publication.world as unknown as Record<string,unknown>;
  expect(keys.length).toBeGreaterThan(0);for(const key of keys)expect(sent[key]).toBe(0);
  h.expectSame(next);
  // The next one continues from the reader's restored values, at another speed as well.
  stepWorld(h.world,1);h.expectSame(h.capture(true,speed===3?1:3));
  // A complete graphic anchor is still a speed 6 contract.
  stepWorld(h.world,1);expect(()=>h.capture(true,speed,true)).toThrow('retained graphic anchor');
 }finally{trustResidentSectionSource(false);}
});
