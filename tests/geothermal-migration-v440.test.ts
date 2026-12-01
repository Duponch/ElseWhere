import {expect,test} from 'vitest';
import {stepWorld} from '../src/sim/engine.ts';
import {deserializeCampaign,deserializeWorld,serializeCampaign,serializeWorld} from '../src/sim/serialization.ts';
import {GEOTHERMAL_POWER_RESEARCH_COST} from '../src/sim/research.ts';
import {validGeothermalResearchTransport} from '../src/sim/research-save.ts';
import {createGeothermalState264,validGeothermalWorld264} from '../src/sim/geothermal-state-264.ts';
import {reconcilePower} from '../src/sim/power.ts';
import {footprintCells} from '../src/sim/definitions.ts';
import {SnapshotEncoder,SnapshotDecoder} from '../src/bridge/snapshots.ts';
import {historicalMapArchiveAt,historicalMapArchives,historicalSmallMapsAt} from './helpers/historical-map-archive.ts';
import {numberOnlyWorld,readHistoricalSave} from './scenarios/old-schema.ts';
import {SCHEMA_VERSION,type World,type Structure,type Job} from '../src/sim/types.ts';

const eclaircies='v419/les-eclaircies.json';
const legacy263=(path=eclaircies)=>historicalMapArchiveAt(path,263);
const terminalSave=()=>readHistoricalSave(new URL('./fixtures/legacy-terminal-package-263.json.gz',import.meta.url));

test.each(historicalMapArchives)('%s preserves the entire campaign through strict263 →264, changing only its number',(label,path)=>{
  const witness=legacy263(path),oldBytes=JSON.stringify(witness);
  expect(witness.schemaVersion).toBe(263);
  const migrated=deserializeCampaign(oldBytes);
  expect(migrated.schemaVersion).toBe(SCHEMA_VERSION);
  const expected=numberOnlyWorld(JSON.parse(oldBytes));
  expect(JSON.parse(serializeCampaign(migrated)),label).toEqual(expected);
  expect(JSON.stringify(witness)).toBe(oldBytes);
  expect(migrated.research).not.toHaveProperty('geothermalPower');
  // Equality includes every loaded/inactive map, personal/terminal owner,
  // timer, PRNG, geological object and history; no selected-field digest.
},660_000);

test('same code advances the actual Éclaircies263 witness and its264 migration identically for three ticks',()=>{
  const bytes=JSON.stringify(legacy263()),expected=numberOnlyWorld(JSON.parse(bytes)),migrated=deserializeWorld(bytes),tick=migrated.tick;
  for(let i=0;i<3;i++){stepWorld(expected);stepWorld(migrated);}
  expect(migrated.tick).toBe(tick+3);
  expect(JSON.parse(serializeWorld(migrated))).toEqual(expected);
},660_000);

const fakePhase=(w:Pick<World,'tick'>)=>({geyserId:1,atTick:w.tick,ticksUntilSpray:500,sprayTicksLeft:0});
/** A small archive from the schema-263 engine is the legality control.
 * Mutants change only one new boundary, without replaying a colony scenario. */
test('strict263 rejects geothermal fields or content before neutral migration, preserving its caller witness',()=>{
  const control=terminalSave();expect(deserializeCampaign(control).schemaVersion).toBe(SCHEMA_VERSION);
  const trials:Array<[string,(w:World)=>void]>=[
    ['natural phase on ordinary structure',w=>w.structures.push({id:w.nextId++,kind:'wall',x:2,z:2,orientation:0,footprint:'standard',material:'wood',geothermal:fakePhase(w)})],
    ['new generator kind',w=>w.structures.push({id:w.nextId++,kind:'geothermal-generator',x:2,z:2,orientation:0,footprint:'standard',material:'steel',power:{on:true,parentId:null},geothermal:fakePhase(w)})],
    ['phase on ordinary construction job',w=>{const j:Job={id:w.nextId++,kind:'wall',x:2,z:2,orientation:0,footprint:'standard',material:'wood',status:'pending',reservedBy:null,progress:0,escrow:{wood:0,food:0},construction:'blueprint'};Object.assign(j,{geothermal:fakePhase(w)});w.jobs.push(j);}],
    ['new research progress',w=>{w.research??={points:0,project:null};w.research.geothermalPower={points:0};}],
    ['new selected project',w=>{w.research??={points:0,project:null};w.research.project='geothermal-power';}],
  ];
  for(const [label,mutate] of trials){
    const candidate:World=JSON.parse(control);mutate(candidate);const before=JSON.stringify(candidate);
    expect(()=>deserializeCampaign(before),label).toThrow(/263|future|geothermal/i);
    expect(JSON.stringify(candidate),label).toBe(before);
  }
});

test('strict263 validates the actual inactive map before rejecting its future geothermal field',()=>{
  const old=historicalSmallMapsAt(263);
  expect(deserializeCampaign(JSON.stringify(old)).schemaVersion).toBe(SCHEMA_VERSION);
  const map=old.worldMaps!.sites.find(s=>s.map)!.map!;
  map.structures.push({id:old.nextId++,kind:'wall',x:2,z:2,orientation:0,footprint:'standard',material:'wood',geothermal:fakePhase(old)});
  const before=JSON.stringify(old);expect(()=>deserializeCampaign(before)).toThrow(/263|future|geothermal/i);expect(JSON.stringify(old)).toBe(before);
});

test('strict263 rejects a geothermal phase hidden in the original terminal package owner',()=>{
  const control=terminalSave(),old:World=JSON.parse(control);
  expect(deserializeCampaign(control).schemaVersion).toBe(SCHEMA_VERSION);
  old.worldGroups!.animalLosses![0]!.packed![0]!.building.geothermal=fakePhase(old);
  const before=JSON.stringify(old);expect(()=>deserializeCampaign(before)).toThrow(/263|future|geothermal/i);expect(JSON.stringify(old)).toBe(before);
});

test('current264 resumes a real geyser generator and rejects another owner, invalid phase, or fixed-building parcel',()=>{
  const world=deserializeWorld(JSON.stringify(legacy263()));
  const geyser=world.geysers!.items.find(g=>{
    const occupied=new Set(Array.from({length:36},(_,i)=>(g.z-2+Math.floor(i/6))*world.width+g.x-2+i%6));
    return ![...world.structures,...world.jobs].some(s=>footprintCells(s).some(c=>occupied.has(c.z*world.width+c.x)))
      &&!world.piles.some(p=>p.owner.type==='ground'&&occupied.has(p.owner.z*world.width+p.owner.x))
      &&!world.pawns.some(p=>occupied.has(p.z*world.width+p.x));
  });
  if(!geyser)throw Error('Public geographic reference has no unoccupied real geyser');
  // Prepared construction/research are declared here. Preserve the actual
  // geological owner and phase; remove only vegetation inside this fixture's
  // machine footprint, without pretending it was harvested or built by play.
  const generator:Structure={id:world.nextId++,kind:'geothermal-generator',x:geyser.x-2,z:geyser.z-2,orientation:0,footprint:'standard',material:'steel',power:{on:true,parentId:null}};
  const cells=new Set(footprintCells(generator).map(c=>c.z*world.width+c.x));world.resources=world.resources.filter(r=>!cells.has(r.z*world.width+r.x));
  world.research??={points:0,project:null};world.research.geothermalPower={points:GEOTHERMAL_POWER_RESEARCH_COST,completedAt:world.tick};
  world.structures.push(generator);generator.geothermal=createGeothermalState264(world,generator);reconcilePower(world);
  const saved=serializeWorld(world);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
  const phase={...generator.geothermal};
  const encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder();
  const checkpoint=structuredClone(encoder.encode(world,0,0)),first=decoder.adopt(checkpoint);
  expect(first.status).toBe('applied');if(first.status!=='applied')throw Error('Valid geothermal checkpoint was refused');
  const retained=JSON.stringify(first.world);
  expect(first.world.structures.find(s=>s.id===generator.id)!.geothermal).toEqual(phase);
  const powerless=structuredClone(checkpoint);
  delete powerless.world.structures.find(s=>s.id===generator.id)!.power;
  expect(new SnapshotDecoder().adopt(powerless).status).toBe('resync');
  generator.geothermal!.ticksUntilSpray--;
  const delta=structuredClone(encoder.encode(world,0,0));expect(delta.kind).toBe('delta');
  if(delta.kind!=='delta')throw Error('Expected confirmed same-tick geothermal delta');
  expect(delta.world.structures.find(s=>s.id===generator.id)!.geothermal).toEqual(generator.geothermal);
  const brokenPhase=structuredClone(delta);brokenPhase.world.structures.find(s=>s.id===generator.id)!.geothermal!.atTick++;
  expect(decoder.adopt(brokenPhase).status).toBe('resync');
  const research={...world.research};delete research.geothermalPower;
  expect(validGeothermalResearchTransport({...world,research},387)).toBe(false);
  expect(validGeothermalResearchTransport({...world,research},SCHEMA_VERSION)).toBe(true);
  const adopted=decoder.adopt(delta);expect(adopted.status).toBe('applied');
  if(adopted.status==='applied')expect(adopted.world.structures.find(s=>s.id===generator.id)!.geothermal).toEqual(generator.geothermal);
  expect(JSON.stringify(first.world)).toBe(retained);
  const completedResearch=world.research;world.research=research;
  // Since 388 a finished structure may come from an existing map or import.
  // Construction still has its own research gate before a blueprint.
  const existing=decoder.adopt(structuredClone(encoder.encode(world,0,0)));
  expect(existing.status).toBe('applied');
  if(existing.status==='applied'){
    expect(existing.world.research).not.toHaveProperty('geothermalPower');
    expect(existing.world.structures.find(s=>s.id===generator.id)?.geothermal).toEqual(generator.geothermal);
  }
  world.research=completedResearch;
  for(const [label,mutate] of [
    ['another geyser identity',()=>{generator.geothermal!.geyserId=world.geysers!.items.find(g=>g.id!==geyser.id)!.id;}],
    ['phase at another tick',()=>{generator.geothermal!.atTick++;}],
    ['simultaneous wait and spray',()=>{generator.geothermal!.sprayTicksLeft=10;}],
  ] as const){
    generator.geothermal={...phase};mutate();expect(validGeothermalWorld264(world),label).toBe(false);
    expect(()=>deserializeWorld(JSON.stringify(world)),label).toThrow(/geothermal/i);
  }
  generator.geothermal={...phase};world.structures=world.structures.filter(s=>s!==generator);generator.power!.on=false;
  world.packed.push({building:generator,owner:{type:'ground',x:generator.x,z:generator.z}});
  expect(validGeothermalWorld264(world)).toBe(false);expect(()=>deserializeWorld(JSON.stringify(world))).toThrow(/geothermal|packed|furniture/i);
  world.packed.pop();
  const retainedOwner=world.worldPawns!.owners.find(p=>p.kind==='human')!;
  retainedOwner.heldAtCore259=world.tick*10;
  retainedOwner.packed.push({building:generator,owner:{type:'inventory',pawnId:retainedOwner.actor.id}});
  expect(validGeothermalWorld264(world)).toBe(false);expect(()=>deserializeWorld(JSON.stringify(world))).toThrow(/geothermal|packed|furniture/i);
},660_000);
