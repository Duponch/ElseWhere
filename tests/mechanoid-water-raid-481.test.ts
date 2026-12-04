import {readFileSync} from 'node:fs';
import {expect,test} from 'vitest';
import {ImportContext} from '../src/import/rimworld/convert.ts';
import {importRwsMechanoids} from '../src/import/rimworld/convert-mechanoids.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {readRwsSave} from '../src/import/rimworld/rws-save.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {SnapshotEncoder,SnapshotDecoder} from '../src/bridge/snapshots.ts';
import {advanceWorldCore297,stepWorld} from '../src/sim/engine.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {generateGeographicWorldDraft256} from '../src/sim/world-geographic-draft.ts';
import {captureGeneratedGeography256} from '../src/sim/world-geography-owner-256.ts';
import {createGeographicNewGame256} from '../src/sim/geographic-new-game-256.ts';
import {ACTUAL_SHRINES_750_256} from '../src/sim/ancient-temple-orchestration-256.ts';
import {createStartingCandidateRoster} from '../src/sim/starting-candidates.ts';
import {startingOriginalRequestFromRoster256} from '../src/sim/starting-original-request-256.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {describeWorldSite} from '../src/sim/world-site-geography.ts';
import {canPlaceWorldSettlement} from '../src/sim/world-settlement-placement.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {asOldSchema,numberOnlyWorld} from './scenarios/old-schema.ts';
import {createWaterRaid481} from '../src/sim/mechanoid-raids.ts';
import {enqueueWaterRequests481,heldWaterOriginals481} from '../src/sim/raid-water-spawn-481.ts';
import {enableRaids} from '../src/sim/raids.ts';
import {actualMechanicalBirthFaction259} from '../src/sim/mechanoid-world-faction-259.ts';
import {flushRegisteredMap,registeredMap} from '../src/sim/world-map-context.ts';
import {abandonRegisteredMap} from '../src/sim/world-map-authority.ts';
import {readArchivedTestRun} from './test-output.ts';
import {canUseWaterArrival481,mapHashInterval481,mapHashOffset481,nextMapHashTick481,waterBodyCells481,waterSpawnIntervals481,waterStunCore481} from '../src/sim/raid-water-plan-481.ts';
import {markWaterSpawnRecovery484,recoverWaterSpawnOnPath484} from '../src/sim/water-spawn-recovery-484.ts';
import type {World} from '../src/sim/types.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';

const drain=<T,>(iter:Generator<unknown,T,void>):T=>{let s=iter.next();while(!s.done)s=iter.next();return s.value;};
let opening:string|undefined;
function coastalCheckpoint():string {
  if(opening)return opening;
  const settings={...defaultWorldGenerationSettings(),rainfall:4,temperature:2} as const;
  const draft=drain(generateGeographicWorldDraft256({seed:'Camp2274 preview 256 🌲',settings,tick:0,nextThingId:1,playerDef:'PlayerColony',playerName:'QA481'}));
  const settlementTiles=new Set(draft.factions.settlements.map(s=>s.tile));
  const tile=draft.surface.tiles.findIndex((t,i)=>t.biome==='temperate-forest'&&canPlaceWorldSettlement(draft.surface.tiles,i,{settlementTiles})&&
    describeWorldSite(draft.surface,draft.roads,i).rivers.some(r=>r.river!=='creek'));
  expect(tile).toBeGreaterThanOrEqual(0);
  const geography=captureGeneratedGeography256(draft),scenario='naked-brutality';
  const startingParty=startingOriginalRequestFromRoster256(343017,createStartingCandidateRoster(343017),scenario);
  const w=drain(createGeographicNewGame256({draft,geography,tile,size:200,scenario,startingParty},{shrines750:ACTUAL_SHRINES_750_256}));
  stepWorld(w,35);expect(canUseWaterArrival481(w)).toBe(true);return opening=serializeWorld(w);
}

function through(w:World,core:number):void {while(effectiveCore297(w)<core)advanceWorldCore297(w);}

test('a surfaced bridge is not a water destination and the phase is preserved across integer wrap',()=>{
  const w=deconstructionCamp(1,40),point={x:6,z:10};
  for(let z=10;z<13;z++)for(let x=6;x<23;x++)w.tiles[z*w.width+x]={terrain:'river-shallow'};
  expect(waterBodyCells481(w,point)).toHaveLength(51);
  const covered=12*w.width+22;
  w.tiles[covered]={...w.tiles[covered]!,bridge:true};
  expect(waterBodyCells481(w,point)).toHaveLength(50);
  const interval=163,id=8,offset=-40,start=(2147483645-mapHashOffset481(id)-offset)>>>0;
  const at=nextMapHashTick481(start,id,interval,offset);
  expect(at).toBeGreaterThan(start+2);
  expect(mapHashInterval481(at,id,interval,offset)).toBe(true);
  for(let earlier=start;earlier<at;earlier++)expect(mapHashInterval481(earlier,id,interval,offset)).toBe(false);
});

test('a water raid reserves its original machines and promotes one at each map-hashed frontier',()=>{
  const opening=coastalCheckpoint();
  const w=deserializeWorld(opening),before=new Set(w.mechanoids?.map(m=>m.id));
  const old=asOldSchema(opening,480);expect(deserializeWorld(old)).toEqual(numberOnlyWorld(JSON.parse(old)));
  const g=createWaterRaid481(w,{budget:450,roster:['scyther','scyther','scyther']},{rng:87363},false);
  expect(g).toMatchObject({phase:'assault',water481:{startedAtCore:350},stage:{delayCore:0}});
  const originals=heldWaterOriginals481(w);
  expect(originals.map(row=>row.actor.id)).toEqual(g!.members.slice(1));
  const newMechs=()=>w.mechanoids!.filter(m=>!before.has(m.id));
  expect(newMechs()).toHaveLength(1);
  const request=w.raids!.deferredWater481!.requests[0]!;
  expect(request.intervalCore).toBe(waterSpawnIntervals481(3).smallIntervalCore);expect(request.intervalCore).toBe(160);
  expect(request.nextCore).toBe(nextMapHashTick481(390,request.mapUniqueId,160));
  expect(mapHashInterval481(request.nextCore,request.mapUniqueId,160)).toBe(true);
  const saved=serializeWorld(w);expect(validateWorld(w)).toEqual([]);
  expect(()=>deserializeWorld(asOldSchema(saved,480))).toThrow(/Invalid version480 save/);
  const copy=deserializeWorld(saved);expect(serializeWorld(copy)===saved).toBe(true);
  const enc=new SnapshotEncoder(),dec=new SnapshotDecoder();
  expect(dec.adopt(structuredClone(enc.encode(w,0,0))).status).toBe('applied');
  const at=request.nextCore;through(w,at-1);expect(newMechs()).toHaveLength(1);
  through(w,at);through(copy,at);
  expect(newMechs()).toContain(originals[0]!.actor);
  expect(originals[0]!.actor.stun).toMatchObject({sinceCore:at,untilCore:at+waterStunCore481(originals[0]!.thingId)});
  expect(heldWaterOriginals481(w)).toEqual([originals[1]]);
  expect(serializeWorld(w)===serializeWorld(copy)).toBe(true);
  expect(dec.adopt(structuredClone(enc.encode(w,0,0))).status).toBe('applied');
  through(w,request.nextCore);expect(w.raids?.deferredWater481).toBeUndefined();
  expect(newMechs().map(m=>m.id)).toEqual(g!.members);
  const finished=serializeWorld(w);expect(serializeWorld(deserializeWorld(finished))===finished).toBe(true);
},180000);

test('geographic terminal recovery transfers the destroyed original once without a corpse',()=>{
  const w=deserializeWorld(coastalCheckpoint());
  const before=asOldSchema(serializeWorld(w),483);
  expect(deserializeWorld(before)).toEqual(numberOnlyWorld(JSON.parse(before)));
  const group=createWaterRaid481(w,{budget:450,roster:['scyther','scyther','scyther']},{rng:87363},false)!;
  const original=w.mechanoids!.find(m=>m.id===group.members[0])!;
  expect(original.worldFaction259).toBeDefined();
  // Prepared all-blocked navigation verdict. The actual geographic owner,
  // member record, clinical state and possessions are used for the transfer.
  const closed=new Uint8Array(w.width*w.height).fill(1);
  markWaterSpawnRecovery484(w,original,effectiveCore297(w),closed);
  expect(()=>deserializeWorld(asOldSchema(serializeWorld(w),483))).toThrow(/Invalid version483 save/);
  expect(recoverWaterSpawnOnPath484(w,original,closed)).toBe(true);
  const owner=w.worldPawns!.owners.find(row=>row.actor===original);
  expect(owner).toMatchObject({kind:'mechanical',destroyed:true,mode:'dead'});
  expect(w.mechanoids).not.toContain(original);
  expect(group.vanished484).toEqual([original.id]);
  expect(w.piles.some(p=>p.mechCorpse&&p.id===original.id)).toBe(false);
  expect(validateWorld(w)).toEqual([]);
  const saved=serializeWorld(w);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
},120000);

test('RWS deep waiting originals keep their destination and duration without rolling new ones',()=>{
  const w=deserializeWorld(coastalCheckpoint()),core=effectiveCore297(w),raw=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
  const save={...readRwsSave(raw),ticksGame:core},prior=save.maps[0]!;
  const cell=w.tiles.findIndex(t=>t.terrain==='river-shallow'),x=cell%w.width,z=Math.floor(cell/w.width);
  expect(cell).toBeGreaterThanOrEqual(0);
  const node=parseXml(`<li><uniqueID>41</uniqueID><lordManager><lords><li><loadID>15</loadID><faction>Faction_42</faction>
    <lordJob Class="LordJob_AssaultColony"><assaulterFaction>Faction_42</assaulterFaction></lordJob><curLordToilIdx>0</curLordToilIdx><ticksInToil>100</ticksInToil>
    <ownedPawns><li>Thing_Mech_Scyther8001</li></ownedPawns></li></lords></lordManager>
    <deferredSpawner><requests><li><batchSize>1</batchSize><intervalTicks>240</intervalTicks><initialDelay>40</initialDelay><startedTick>250</startedTick><effecterOffsetTicks>-40</effecterOffsetTicks>
    <unspawnedThings><li Class="Pawn"><def>Mech_Scyther</def><id>Mech_Scyther8001</id><faction>Faction_42</faction><stances><stunner><stunTicksLeft>197</stunTicksLeft></stunner></stances></li></unspawnedThings>
    <thingsToSpawn><li>Thing_Mech_Scyther8001</li></thingsToSpawn><spawnPositions><li>(${x},0,${w.height-1-z})</li></spawnPositions></li></requests></deferredSpawner></li>`);
  const faction=w.worldFactions!.factions.find(f=>f.def==='Mechanoid')!;
  const ctx=new ImportContext(save,{...prior,node,things:[{...prior.things.find(t=>t.def==='Human')!,cls:'Pawn'}],width:w.width,height:w.height},w,new ImportNotes(),true,new Map([['Faction_42',faction.id]]));
  importRwsMechanoids(ctx);
  expect(ctx.notes.messages.filter(n=>n.kind==='lost')).toEqual([]);
  const [row]=heldWaterOriginals481(w);expect(row).toMatchObject({thingId:'Mech_Scyther8001',stunCore:197,actor:{x,z,worldFaction259:{factionId:faction.id}}});
  const at=w.raids!.deferredWater481!.nextCore;expect(at).toBe(nextMapHashTick481(core+1,41,240));
  const saved=serializeWorld(w);const copy=deserializeWorld(saved);expect(serializeWorld(copy)===saved).toBe(true);
  through(w,at);through(copy,at);
  expect(w.mechanoids).toContain(row!.actor);expect(row!.actor.stun).toEqual({sinceCore:at,untilCore:at+197,water481:true});
  expect(serializeWorld(w)===serializeWorld(copy)).toBe(true);
},180000);

test('MapRemoved transfers the unspawned original with its entire frozen stun',()=>{
  const archive='tmp/test-runs/reform-v415-complete11-2026-10-17T22-21-45.321Z-20704/artifacts/reform-v415/07-existing-camp736-before-real-work-order-RAW-BEFORE-ADMISSION.json';
  const root=deserializeWorld(readArchivedTestRun(archive)),map=registeredMap(root,1)!,core=effectiveCore297(map);
  const faction=actualMechanicalBirthFaction259(root.worldFactions)!;expect(faction).toBeTruthy();
  if(!map.raids)enableRaids(map);
  const lordId=root.worldMaps!.nextLordId!;root.worldMaps!.nextLordId=lordId+1;
  const original={id:root.nextId++,mechKind:'scyther' as const,x:1,z:1,heading:0,worldFaction259:faction,state:'idle' as const,path:[],moveCooldown:0,planCooldown:0};
  enqueueWaterRequests481(map,[{owner:{lordId,madeAtCore:core,awakeAtCore:core},large:false,mapUniqueId:1,startedAtCore:core,intervalCore:240,
    nextCore:nextMapHashTick481(core+40,1,240),pending:[{actor:original,thingId:'Mech_Scyther8001',stunCore:197}]}]);
  flushRegisteredMap(map);
  expect(validateWorld(root)).toEqual([]);
  const result=abandonRegisteredMap(root,1,true);
  expect(result.ok,result.reason).toBe(true);
  const held=root.worldPawns!.owners.find(row=>row.actor===original);
  expect(held).toMatchObject({kind:'mechanical',originMapId:1,actor:{stun:{sinceCore:core,untilCore:core+197,water481:true}}});
  expect(registeredMap(root,1)).toBeUndefined();
  const saved=serializeWorld(root);expect(serializeWorld(deserializeWorld(saved))===saved).toBe(true);
},600000);
