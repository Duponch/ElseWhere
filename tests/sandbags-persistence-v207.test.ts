import { expect,test } from 'vitest';
import { applyCommand,deserializeWorld,serializeWorld,stepWorld,validateWorld } from '../src/sim/index.ts';
import { barrierHp,barrierMaxHp } from '../src/sim/barriers.ts';
import { COMPLEX_FURNITURE_RESEARCH_COST } from '../src/sim/research.ts';
import { SCHEMA_VERSION,type Structure,type World } from '../src/sim/types.ts';
import { deconstructionCamp,fixtureBuilding } from './scenarios/deconstruction.ts';
import {numberOnlyWorld,readHistoricalSave} from './scenarios/old-schema.ts';

function sacks():World {
  const w=deconstructionCamp();
  // Prepared installed identity, distinct from the physical construction scenarios.
  const s:Structure=fixtureBuilding(w,'sandbags',17,16);s.material='cloth';
  expect(validateWorld(w)).toEqual([]);return w;
}
function armchair():World {
  const w=deconstructionCamp();
  // Prepared legacy upholstery, its required completed research and known old counters;
  // historical textile losses remain unknown.
  w.research={project:null,points:0,complexFurniture:{points:COMPLEX_FURNITURE_RESEARCH_COST,completedAt:0}};
  const s:Structure=fixtureBuilding(w,'armchair',17,16);s.material='cloth';
  w.deconstructed={count:7,lostWood:23,lostSteel:9,fuelTicks:600};
  expect(validateWorld(w)).toEqual([]);return w;
}
function until(w:World,done:()=>boolean):void {
  for(let i=0;i<1500&&!done();i++)stepWorld(w);
  expect(done()).toBe(true);expect(validateWorld(w)).toEqual([]);
}
const raw=(w:World)=>JSON.parse(serializeWorld(w));
const legacy188=()=>readHistoricalSave(new URL('./fixtures/legacy-upholstery-188.json.gz',import.meta.url));

test('strict 188 migration preserves the entire legacy world and does not invent textile losses',()=>{
  // Prepared upholstery saved by the original V188 engine (eb8cebb8).
  const retained=legacy188(),source=JSON.parse(retained),loaded=deserializeWorld(retained);
  expect(source.schemaVersion).toBe(188);
  expect(loaded.schemaVersion).toBe(SCHEMA_VERSION);expect(loaded).toEqual(numberOnlyWorld(source));
  expect(loaded.deconstructed.lostTextiles).toBeUndefined();
  expect(Object.hasOwn(loaded.deconstructed,'lostTextiles')).toBe(false);
  expect(loaded.rng).toBe(source.rng);expect(loaded.nextId).toBe(source.nextId);
  expect(source).toEqual(JSON.parse(retained));
  expect(deserializeWorld(serializeWorld(loaded))).toEqual(loaded);
});

test('188 refuses future sandbag structures, plans, removal targets, packages and textile ledger before migration',()=>{
  const bytes=legacy188();
  const testForgery=(label:string,change:(v:ReturnType<typeof raw>)=>void)=>{
    const value=JSON.parse(bytes);change(value);const retained=JSON.stringify(value);
    expect(()=>deserializeWorld(retained),label).toThrow(/version 188/);
    expect(JSON.stringify(value),label).toBe(retained);
  };
  const sandbag=sacks().structures[0]!;
  testForgery('installed sandbags',v=>v.structures.push({...sandbag,id:v.nextId++,x:22,z:20}));
  const planned=deconstructionCamp();
  expect(applyCommand(planned,{type:'designate',kind:'sandbags',x:22,z:20}).ok).toBe(true);
  testForgery('sandbag blueprint',v=>v.jobs.push({...planned.jobs[0],id:v.nextId++}));
  for(const kind of ['deconstruct','uninstall'] as const){
    const current=deserializeWorld(bytes);
    expect(applyCommand(current,{type:'designate',kind,x:17,z:16}).ok).toBe(true);
    const job=raw(current).jobs[0];
    testForgery(`isolated future ${kind} target`,v=>{
      (job.deconstruction??job.furniture).kind='sandbags';
      v.jobs.push({...job,id:v.nextId++});
    });
  }
  testForgery('forbidden sandbag package',v=>v.packed.push({
    building:{...sandbag,id:v.nextId++},owner:{type:'ground',x:17,z:16},
  }));
  for(const lostTextiles of [{cloth:3},{'light-leather':4},{}]){
    testForgery(`future textile ledger ${JSON.stringify(lostTextiles)}`,v=>{v.deconstructed.lostTextiles=lostTextiles;});
  }
  testForgery('invalid preexisting 188 pawn',v=>{v.pawns[0].id=0;});
});

test('sandbag persistence requires cloth, orientation zero, standard footprint and damage strictly below 300 without quality',()=>{
  const w=sacks(),s=w.structures[0]!;s.damage=299;
  expect(barrierMaxHp(s)).toBe(300);expect(barrierHp(s)).toBe(1);
  const saved=serializeWorld(w);expect(deserializeWorld(saved)).toEqual(w);
  const corruptions:Array<{label:string;change:(v:ReturnType<typeof raw>)=>void}>=[
    {label:'missing cloth',change:v=>delete v.structures[0].material},
    {label:'wood substitute',change:v=>v.structures[0].material='wood'},
    {label:'rotation',change:v=>v.structures[0].orientation=1},
    {label:'legacy footprint',change:v=>v.structures[0].footprint='legacy-single'},
    {label:'quality',change:v=>v.structures[0].quality='normal'},
    {label:'medical role',change:v=>v.structures[0].medical=true},
    {label:'unknown future attribute',change:v=>v.structures[0].paint='red'},
    ...[0,-1,.5,300,301].map(damage=>({label:`damage ${damage}`,change:(v:ReturnType<typeof raw>)=>{v.structures[0].damage=damage;}})),
  ];
  for(const {label,change} of corruptions){const v=JSON.parse(saved);change(v);expect(()=>deserializeWorld(JSON.stringify(v)),label).toThrow();}
  expect(serializeWorld(w)).toBe(saved);
});

test('sandbag plans and removal payloads reject incompatible orientation/material, and packages or transfer payloads are always forbidden',()=>{
  const plan=deconstructionCamp();expect(applyCommand(plan,{type:'designate',kind:'sandbags',x:22,z:20}).ok).toBe(true);
  const removal=sacks();expect(applyCommand(removal,{type:'designate',kind:'deconstruct',x:17,z:16}).ok).toBe(true);
  for(const [label,w] of [['plan',plan],['removal',removal]] as const){
    const saved=serializeWorld(w);expect(deserializeWorld(saved)).toEqual(w);
    const changes:Array<(v:ReturnType<typeof raw>)=>void>=[
      v=>v.jobs[0].orientation=1,v=>v.jobs[0].footprint='legacy-single',
      v=>{const target=label==='plan'?v.jobs[0]:v.jobs[0].deconstruction;target.material='wood';},
      v=>{const target=label==='plan'?v.jobs[0]:v.jobs[0].deconstruction;delete target.material;},
    ];
    for(const change of changes){const v=JSON.parse(saved);change(v);expect(()=>deserializeWorld(JSON.stringify(v)),label).toThrow();}
  }
  const packed=raw(sacks());packed.packed=[{building:packed.structures.pop(),owner:{type:'ground',x:17,z:16}}];
  expect(()=>deserializeWorld(JSON.stringify(packed))).toThrow();
  const transfer=armchair();expect(applyCommand(transfer,{type:'designate',kind:'uninstall',x:17,z:16}).ok).toBe(true);
  const forged=raw(transfer);forged.jobs[0].furniture.kind='sandbags';
  expect(()=>deserializeWorld(JSON.stringify(forged))).toThrow();
});

test('only prospective physical deconstruction of migrated upholstery adds known cloth losses, with deterministic saved continuation',()=>{
  const w=deserializeWorld(legacy188()),historical=structuredClone(w.deconstructed);
  expect(applyCommand(w,{type:'designate',kind:'deconstruct',x:17,z:16}).ok).toBe(true);
  expect(w.deconstructed).toEqual(historical);expect(w.piles).toEqual([]);
  until(w,()=>(w.jobs[0]?.progress??0)>0);const saved=serializeWorld(w),copy=deserializeWorld(saved),start=w.tick;
  until(w,()=>!w.structures.length);stepWorld(copy,w.tick-start);
  expect(copy).toEqual(w);expect(w.deconstructed).toEqual({...historical,count:8,lostTextiles:{cloth:55}});
  expect(w.piles.filter(p=>p.item==='cloth').reduce((sum,p)=>sum+p.quantity,0)).toBe(55);
  expect(JSON.parse(saved).deconstructed).toEqual(historical);
  expect(deserializeWorld(serializeWorld(w))).toEqual(w);
});

test('known positive textile losses roundtrip without stock and remain independent from loaded clones; malformed ledgers are refused',()=>{
  const w=armchair();w.deconstructed.lostTextiles={cloth:3,'light-leather':7};
  const saved=serializeWorld(w),copy=deserializeWorld(saved);
  expect(copy).toEqual(w);expect(copy.piles).toEqual([]);
  expect(copy.deconstructed.lostTextiles).not.toBe(w.deconstructed.lostTextiles);
  w.deconstructed.lostTextiles.cloth=8;
  expect(copy.deconstructed.lostTextiles).toEqual({cloth:3,'light-leather':7});
  for(const ledger of [{},{cloth:0},{cloth:-1},{cloth:.5},{cloth:Number.MAX_SAFE_INTEGER+1},{wood:2},{cloth:3,unknown:1},[],null]){
    const v=JSON.parse(saved);v.deconstructed.lostTextiles=ledger;
    expect(()=>deserializeWorld(JSON.stringify(v)),JSON.stringify(ledger)).toThrow();
  }
});
