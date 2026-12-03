import {expect,test} from 'vitest';
import {SnapshotDecoder,SnapshotEncoder} from '../src/bridge/snapshots.ts';
import {adoptMiscIncidents,adoptWeatherIncidents,advanceMiscIncidents,MISC_FIRST_CHECK} from '../src/sim/cassandra-misc.ts';
import {adoptWorldIncidents,advanceWorldIncidents,WORLD_FIRST_CHECK} from '../src/sim/cassandra-world.ts';
import {validMiscIncidents} from '../src/sim/cassandra-misc-save.ts';
import {crashlandedProfile} from '../src/sim/game-profile.ts';
import {enableCassandraRaids} from '../src/sim/cassandra-raids.ts';
import {createWorld,refreshStock,stepWorld} from '../src/sim/index.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {adoptSiteClimate} from '../src/sim/site-climate.ts';
import {resolveSite} from '../src/sim/site.ts';
import {initializeWildFlora} from '../src/sim/wild-flora.ts';
import {adoptFluIncidents} from '../src/sim/flu-incidents.ts';
import {SCHEMA_VERSION,type World} from '../src/sim/types.ts';
import {asOldSchema,numberOnlyWorld,readHistoricalSave} from './scenarios/old-schema';
import {setDeclaredSubsystemTick297} from './scenarios/initial-core-clock-v492';

function colony(tick=MISC_FIRST_CHECK-1):World {
  const w=createWorld(265,32,32);w.pawns=[];w.resources=[];w.piles=[];w.jobs=[];w.structures=[];
  w.stockpiles=[];w.growingZones=[];refreshStock(w);w.gameProfile=crashlandedProfile();setDeclaredSubsystemTick297(w,tick);
  w.scenario={id:'crashlanded',revision:8,landing:{x:4,z:4}};
  w.site=resolveSite(w.seed,{hilliness:'flat',biome:'boreal-forest'});
  if(w.site.revision===2)initializeWildFlora(w,w.site);
  enableCassandraRaids(w);adoptFluIncidents(w);adoptSiteClimate(w);adoptMiscIncidents(w);return w;
}
/** A world where an ordinary ticket selected the incident. Schema 329: the
 * cold snap comes from the Core Misc lottery and the eclipse from the World
 * component, so the private calendar seed is searched rather than fixed. */
const selectedCache=new Map<string,World>();
function selected(kind:'coldSnap'|'eclipse'):World {
  const cached=selectedCache.get(kind);if(cached)return structuredClone(cached);
  const at=kind==='coldSnap'?MISC_FIRST_CHECK:WORLD_FIRST_CHECK;
  const base=colony(at-1);adoptWeatherIncidents(base);if(kind==='eclipse')adoptWorldIncidents(base);
  for(let seed=1;seed<200000;seed++){
    const w=structuredClone(base);
    if(kind==='coldSnap')w.miscIncidents!.rng=seed;
    else {w.worldIncidents!.rng=seed;w.miscIncidents!.rng=0x40000000;}
    const probe=structuredClone(w);setDeclaredSubsystemTick297(probe,at);
    if(kind==='coldSnap')advanceMiscIncidents(probe);else advanceWorldIncidents(probe);
    if(!probe.miscIncidents!.weather![kind])continue;
    stepWorld(w);
    if(w.miscIncidents!.weather![kind]){selectedCache.set(kind,w);return structuredClone(w);}
  }
  throw Error('No calendar seed selects '+kind);
}

test('ordinary tickets select each incident once in its own calendar',()=>{
  for(const kind of ['coldSnap','eclipse'] as const){
    const w=selected(kind),rng=w.rng,before=structuredClone(w);
    expect(kind==='coldSnap'?w.miscIncidents!.opportunities:w.worldIncidents!.opportunities).toBe(1);
    if(kind==='eclipse'){
      expect(w.miscIncidents!.opportunities).toBe(0);
      expect(w.miscIncidents!.weather!.worldEclipses451).toBe(1);
    }
    expect(validateWorld(w)).toEqual([]);
    if(kind==='coldSnap')advanceMiscIncidents(w);else advanceWorldIncidents(w);
    expect(w).toEqual(before);expect(w.rng).toBe(rng);
  }
  // A selected flashstorm ticket that cannot run never becomes a cold snap.
  const w=colony();adoptWeatherIncidents(w);w.miscIncidents!.rng=4;
  setDeclaredSubsystemTick297(w,MISC_FIRST_CHECK);advanceMiscIncidents(w);
  expect(w.miscIncidents!.weather).toEqual({adoptedAt:MISC_FIRST_CHECK-1,coldSnaps:0,eclipses:0});
});

test('World eclipse provenance is counted against a real World opportunity and rejected by the old reader',()=>{
  const eclipse=selected('eclipse'),raw=serializeWorld(eclipse);
  expect(deserializeWorld(raw)).toEqual(eclipse);
  expect(()=>deserializeWorld(asOldSchema(raw,450))).toThrow('Invalid version450 save');
  const cold=selected('coldSnap'),older=asOldSchema(serializeWorld(cold),450);
  expect(deserializeWorld(older)).toEqual(numberOnlyWorld(JSON.parse(older)));
  const corruptions:Array<(c:World)=>void>=[
    w=>{delete w.miscIncidents!.weather!.worldEclipses451;},
    w=>{w.miscIncidents!.weather!.worldEclipses451=2;},
    w=>{Object.defineProperty(w.miscIncidents!.weather!,'worldEclipses451',{enumerable:false});},
    w=>{w.worldIncidents!.opportunities=0;},
    w=>{w.worldIncidents!.auroras=1;},
    w=>{w.worldIncidents!.adoptedAt=w.tick;},
  ];
  for(const corrupt of corruptions){
    const forged=structuredClone(eclipse);corrupt(forged);
    expect(validMiscIncidents(forged.miscIncidents,SCHEMA_VERSION,forged)).toBe(false);
  }
});

test('schema199 validates first and migrates neutrally; adoption waits for an ordinary played step',()=>{
  const raw=readHistoricalSave(new URL('./fixtures/legacy-misc-weather-199.json.gz',import.meta.url)),w=JSON.parse(raw) as World;
  const before=structuredClone(w),restored=deserializeWorld(raw);
  expect(restored).toEqual(numberOnlyWorld(JSON.parse(raw)));expect(w).toEqual(before);
  stepWorld(restored,0);expect(restored.miscIncidents!.weather).toBeUndefined();
  const rng=restored.rng;stepWorld(restored,1);
  expect(restored.miscIncidents!.weather?.adoptedAt).toBe(before.tick+1);expect(restored.rng).toBe(rng);
  const forged=structuredClone(w);
  forged.miscIncidents!.weather={adoptedAt:forged.tick,coldSnaps:0,eclipses:0};
  expect(()=>deserializeWorld(JSON.stringify(forged))).toThrow('Invalid version 199 save');
});

test('weather histories reject impossible counts, clocks, durations, overlap and future fields',()=>{
  const w=selected('coldSnap');
  const corruptions:Array<(c:World)=>void>=[
    c=>{c.miscIncidents!.weather!.adoptedAt=c.tick+1;},
    c=>{c.miscIncidents!.weather!.coldSnaps=2;},
    c=>{c.miscIncidents!.weather!.lastColdSnapStart!++;},
    c=>{c.miscIncidents!.weather!.coldSnap!.end=c.tick;},
    c=>{c.miscIncidents!.weather!.coldSnap!.end=c.tick+21000;},
    c=>{c.miscIncidents!.weather!.coldSnap!.end=c.tick+8999;},
    c=>{Object.assign(c.miscIncidents!.weather!,{future:true});},
    c=>{c.miscIncidents!.weather!.coldSnaps=0;},
    c=>{c.miscIncidents!.heatwaves=1;c.miscIncidents!.lastHeatwaveStart=c.tick;
      c.miscIncidents!.active={start:c.tick,end:c.tick+9000};c.miscIncidents!.opportunities=2;},
  ];
  for(const corrupt of corruptions){const c=structuredClone(w);corrupt(c);expect(validMiscIncidents(c.miscIncidents,SCHEMA_VERSION,c)).toBe(false);}
  const e=selected('eclipse');e.miscIncidents!.weather!.eclipse!.end=e.tick+7500;
  expect(validateWorld(e).length).toBeGreaterThan(0);
});

test('strict snapshot rejection is atomic and a repaired checkpoint preserves old views',()=>{
  const w=selected('eclipse'),encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder();
  const first=decoder.adopt(structuredClone(encoder.encode(w,0,6)));expect(first.status,first.status==='resync'?first.reason:undefined).toBe('applied');
  if(first.status!=='applied')throw Error('initial checkpoint');const before=structuredClone(first.world);
  stepWorld(w);w.miscIncidents!.weather!.eclipse!.end=w.tick+7500;
  expect(decoder.adopt(structuredClone(encoder.encode(w,0,6))).status).toBe('resync');
  expect(first.world).toEqual(before);w.miscIncidents!.weather!.eclipse!.end=before.miscIncidents!.weather!.eclipse!.end;
  expect(decoder.adopt(structuredClone(encoder.encode(w,0,6,true))).status).toBe('applied');expect(first.world).toEqual(before);
});

test('both incidents resume and expire through real simulation steps with one end notification',()=>{
  for(const kind of ['coldSnap','eclipse'] as const){
    const w=selected(kind),end=w.miscIncidents!.weather![kind]!.end;
    stepWorld(w,end-w.tick-2);const resumed=deserializeWorld(serializeWorld(w));
    stepWorld(w,3);stepWorld(resumed,3);expect(resumed).toEqual(w);expect(validateWorld(w)).toEqual([]);
    expect(w.miscIncidents!.weather![kind]).toBeUndefined();
    expect(w.events.filter(e=>e.message.startsWith(kind==='coldSnap'?'La vague de froid se termine':'L’éclipse se termine'))).toHaveLength(1);
  }
},120_000);
