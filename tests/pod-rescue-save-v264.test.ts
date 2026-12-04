import {readFileSync} from 'node:fs';
import {expect,test} from 'vitest';
import {SnapshotDecoder,SnapshotEncoder} from '../src/bridge/snapshots.ts';
import {resolveSelectedPodRescue} from '../src/sim/pod-rescue.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {validPodRescueShape} from '../src/sim/pod-rescue-save.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {SCHEMA_VERSION,type World} from '../src/sim/types.ts';
import {decodeStoredSave} from '../src/ui/save-storage-codec.ts';
import {medicalCamp} from './scenarios/health.ts';
import {historicalPodRescues198} from './helpers/pod-rescue-v264-fixtures.ts';
import {numberOnlyWorld} from './scenarios/old-schema.ts';
function staged():World {
  const w=medicalCamp();expect(resolveSelectedPodRescue(w,264)).toBe(true);return w;
}
function opened():World {
  const w=staged(),openAt=w.podRescues!.pending!.openAt;stepWorld(w,openAt-w.tick);
  expect(w.podRescues!.pending).toBeUndefined();expect(w.podRescues!.incidents).toHaveLength(1);
  expect(validateWorld(w)).toEqual([]);return w;
}

test('schema198 is checked before neutral migration, including pending and already opened capsules',()=>{
  for(const source of historicalPodRescues198()){
    expect(source.schemaVersion).toBe(198);const before=structuredClone(source);
    const migrated=deserializeWorld(JSON.stringify(source));
    expect(migrated).toEqual(numberOnlyWorld(JSON.parse(JSON.stringify(source))));
    expect(migrated.podRescues).toEqual(source.podRescues);expect(source).toEqual(before);
    // Only the meal-only policy still matches the untouched 216 defaults.
    expect(before.foodPolicies.some(policy=>policy.allowed.includes('nutrient-paste-meal'))).toBe(false);
    expect(migrated.foodPolicies.filter(policy=>policy.allowed.includes('nutrient-paste-meal')).map(policy=>policy.id)).toEqual([2]);
    const futureFodder=structuredClone(source);futureFodder.foodPolicies[0]!.allowed.push('kibble');
    expect(()=>deserializeWorld(JSON.stringify(futureFodder))).toThrow('Future fodder content');
    expect(migrated.podRescues!.pending?.origin).toBeUndefined();
    expect(migrated.podRescues!.incidents.every(i=>i.origin===undefined)).toBe(true);
    const futureOrigin=structuredClone(source);
    const record=futureOrigin.podRescues!.pending??futureOrigin.podRescues!.incidents[0]!;
    record.origin='independent';
    expect(()=>deserializeWorld(JSON.stringify(futureOrigin))).toThrow('Invalid version 198 save');
  }
});

test('origin and decision shape is strict, versioned and clock bounded',()=>{
  const w=opened(),i=w.podRescues!.incidents[0]!,p=w.pawns.find(p=>p.id===i.pawnId)!;
  i.origin='independent';p.podRescue!.admittedAt=w.tick;
  i.decision={at:w.tick,outcome:'left',admittedAt:w.tick};
  expect(validPodRescueShape(w.podRescues,SCHEMA_VERSION,w)).toBe(true);
  const corruptions:Array<(c:World)=>void>=[
    c=>{Object.assign(c.podRescues!.incidents[0]!,{origin:{toString:()=> 'independent'}});},
    c=>{c.podRescues!.incidents[0]!.origin='outlander';},
    c=>{c.podRescues!.incidents[0]!.decision!.admittedAt=w.tick+1;},
    c=>{c.podRescues!.incidents[0]!.decision!.at=w.tick+1;},
    c=>{Object.assign(c.podRescues!.incidents[0]!.decision!,{outcome:{toString:()=> 'left'}});},
    c=>{Object.assign(c.podRescues!.incidents[0]!.decision!,{extra:true});},
    c=>{c.podRescues!.incidents[0]!.result='joined';c.podRescues!.incidents[0]!.resolvedAt=w.tick;},
    c=>{c.pawns.find(p=>p.podRescue)!.podRescue!.admittedAt=w.tick-1;},
  ];
  for(const corrupt of corruptions){const c=structuredClone(w);corrupt(c);expect(validateWorld(c).length).toBeGreaterThan(0);}
  const pending=staged();Object.assign(pending.podRescues!.pending!,{origin:17});expect(validateWorld(pending).length).toBeGreaterThan(0);
});

test('decoder refuses invalid joining metadata atomically and preserves the previous view',()=>{
  const w=opened(),encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder();
  const first=decoder.adopt(structuredClone(encoder.encode(w,0,6)));expect(first.status).toBe('applied');
  if(first.status!=='applied')throw Error('checkpoint');const before=structuredClone(first.world);
  stepWorld(w);const i=w.podRescues!.incidents[0]!;i.origin='independent';
  i.decision={at:w.tick,outcome:'joined',admittedAt:i.openedAt};i.result='joined';i.resolvedAt=w.tick;
  // A joined record cannot retain the active guest marker.
  expect(decoder.adopt(structuredClone(encoder.encode(w,0,6))).status).toBe('resync');
  expect(first.world).toEqual(before);
  const p=w.pawns.find(p=>p.id===i.pawnId)!;delete p.podRescue;p.faction='colony';
  expect(decoder.adopt(structuredClone(encoder.encode(w,0,6,true))).status).toBe('applied');
  expect(first.world).toEqual(before);
});

const manifest=JSON.parse(readFileSync('public/test-saves/manifest.json','utf8')) as {saves:Array<{release:string;filename:string}>};
const archives=manifest.saves.map(({release,filename})=>`public/test-saves/${release}/${filename}`);
// Strict intermediate validation can dominate a large archive's load. Give
// each archive its own bound and let the report identify the exact input.
const archiveTimeouts=new Map([
  ['public/test-saves/v223/les-aulnes-250.json',360_000],
  ['public/test-saves/v224/les-aulnes-sieges.json',360_000],
  ['public/test-saves/v284/les-aulnes-integrees.json',360_000],
  ['public/test-saves/v381/les-aulnes-integrees.json',360_000],
  ['public/test-saves/v419/les-eclaircies.json',360_000],
  ['public/test-saves/v432/les-forges-crash-test.json',600_000],
]);
for(const path of archives)test(`immutable public save ${path} remains loadable and valid after schema199 migration`,async()=>{
  const w=deserializeWorld(await decodeStoredSave(readFileSync(path,'utf8')));
  expect(w.schemaVersion).toBe(SCHEMA_VERSION);expect(validateWorld(w)).toEqual([]);
},archiveTimeouts.get(path)??240_000);
