import {expect,it} from 'vitest';
import {emptyGeographicLandscape256} from '../src/sim/generation.ts';
import {SCHEMA_VERSION,type World} from '../src/sim/types.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {captureInfestationCells461,chooseInfestationCell461} from '../src/sim/infestation-cells-461.ts';
import {captureHomeInfestation461,createInfestationTunnel461,infestationHiveCount461,advanceInfestation461} from '../src/sim/infestation-461.ts';
import {infestationTunnelPresentation461,validInfestation461,type InfestationWorld461} from '../src/sim/infestation-state-461.ts';
import {spawnActualHive256} from '../src/sim/cave-hive-spawn-256.ts';
import {validCaveHiveBuilding256} from '../src/sim/cave-hive-save-256.ts';
import {planActualHiveRuntime256} from '../src/sim/cave-hive-runtime-256.ts';
import {CAVE_INSECT_DATA_256} from '../src/sim/cave-insect-data-256.ts';
import {initialMapGenerationRuntime256} from '../src/sim/map-generation-runtime-256.ts';
import {importRwsInfestationTunnel461} from '../src/import/rimworld/import-infestation-461.ts';
import {ImportContext} from '../src/import/rimworld/convert.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {readFileSync} from 'node:fs';
import {SnapshotDecoder,SnapshotEncoder} from '../src/bridge/snapshots.ts';
import {createWorld} from '../src/sim/index.ts';

/** Prepared event-only physical owner. Its partial Planet marker is an input
 * to native terrain/region readers, never a saved or generated planet claim. */
function fixture():InfestationWorld461 {
 const w=emptyGeographicLandscape256(74101,48,48) as InfestationWorld461;
 w.tiles=Array.from({length:48*48},()=>({terrain:'soil-natural'}));w.nextId=100;w.phaseCore297=0;
 w.site={revision:3,tileId:0,mapSeed:74101,biome:'temperate-forest',hilliness:'mountainous',river:'none',stones:['granite','slate'],coastAngle:null,mutatorCode:0};
 w.planet={revision:3} as World['planet'];
 w.worldFactions={revision:1,contentModel:'original-faction-content-v1',generatedAt:0,playerFactionId:1,nextFactionId:8,nextSettlementId:1,relations:[],settlements:[],leaders:[],factions:[{id:7,def:'Insect',hidden:true,name:'Insectes préparés',randomKey:7,colorFromSpectrum:0,leaderOwnerId:null}]};
 w.gameProfile={revision:1,storyteller:'cassandra-partial',difficulty:'adventure-story',saveMode:'reloadable'};
 w.structures=[{id:1,kind:'bed',x:24,z:24,orientation:0,footprint:'standard',quality:'normal'}];
 w.roofing={constructed:[],build:[],remove:[],cursor:0,natural:{thin:[],thick:[]}};
 for(let z=8;z<40;z++)for(let x=8;x<40;x++)w.roofing.natural!.thick.push(z*48+x);
 return w;
}
const context=(w:World)=>({adjacentPermutation:[0,1,2,3,4,5,6,7],adjacentUses:0,runtimeWildlifeRng:w.rng,enemyReproductionRateFactor:.5,lordIds:{nextId:0}});

it('uses the Core scaled point curve and real RoundRandom even for a fractional count below one',()=>{
 let draws=0;expect(infestationHiveCount461(400,()=>{draws++;return 0;})).toBe(2);expect(draws).toBe(1);
 expect(infestationHiveCount461(400,()=>.999)).toBe(1);
 expect(infestationHiveCount461(5000,()=>.999)).toBe(10);expect(infestationHiveCount461(10000,()=>.999)).toBe(20);
});

it('admits only a deep warm thick-roof candidate within thirty steps of a real colony building',()=>{
 const w=fixture(),capture=captureInfestationCells461(w),centre=24*48+24;
 expect(capture.score(centre)).toBeGreaterThan(7.5);expect(capture.score(0)).toBe(0);expect(capture.candidates.length).toBeGreaterThan(0);
 const selected=chooseInfestationCell461(w,()=>.5,capture)!;expect(capture.score(selected)).toBeGreaterThan(0);
 w.thermal={regions:[{cells:w.roofing!.natural!.thick,temperature:-17.1}]};expect(captureInfestationCells461(w).candidates).toEqual([]);
 delete w.thermal;w.structures=[];expect(captureInfestationCells461(w).candidates).toEqual([]);
});

it('retains the Core standable passage of the ordinary cultivated flowers, fruit and drug crops during event admission',()=>{
 const w=fixture();
 for(const [index,kind] of (['rose','daylily','strawberry','psychoid','smokeleaf'] as const).entries())w.resources.push({id:w.nextId++,kind,x:20+index,z:24,amount:kind==='rose'||kind==='daylily'?0:1});
 const capture=captureInfestationCells461(w);
 for(const plant of w.resources)expect(capture.physical.normalWalkable(plant.z*w.width+plant.x)).toBe(true);
 expect(capture.candidates.length).toBeGreaterThan(0);
});

it('creates actual delayed tunnels and keeps the twenty-day repeat gate separate from their emergence',()=>{
 const w=fixture(),before=JSON.stringify(w);expect(captureHomeInfestation461(w,399,()=>.5)).toBeUndefined();expect(JSON.stringify(w)).toBe(before);
 const admission=captureHomeInfestation461(w,400,()=>.5)!;expect(admission).toBeDefined();expect(admission.fire()).toBe(true);expect(admission.fire()).toBe(false);
 expect(w.infestation461!.tunnels.length).toBeGreaterThan(0);expect(w.wildlife?.animals.length??0).toBe(0);
 for(const t of w.infestation461!.tunnels){expect(t.spawnAtCore-t.madeAtCore).toBeGreaterThanOrEqual(1560);expect(t.spawnAtCore-t.madeAtCore).toBeLessThanOrEqual(1800);}
 expect(captureHomeInfestation461(w,400,()=>.5)).toBeUndefined();expect(validInfestation461(w,SCHEMA_VERSION,w)).toBe(true);
 expect(infestationTunnelPresentation461(w)[0]).toMatchObject({kind:'infestation-tunnel',label:'Tunnel d’insectes'});
});

it('has a closed physical deadline shape, rejects future state and exposes real remaining Core time at interior phases',()=>{
 const w=fixture();w.tick=1;w.phaseCore297=7;
 const tunnel=createInfestationTunnel461(w,24*48+24,new WorldGenerationRandom(73));w.infestation461={revision:1,tunnels:[tunnel]};
 expect(tunnel.madeAtCore).toBe(17);expect(validInfestation461(w,SCHEMA_VERSION,w)).toBe(true);expect(validInfestation461(w,460,w)).toBe(false);
 expect(infestationTunnelPresentation461(w)[0]!.remainingCore).toBe(tunnel.spawnAtCore-17);
 for(const invalid of [{...tunnel,id:w.nextId},{...tunnel,lastCore:16},{...tunnel,spawnAtCore:17},{...tunnel,spawnHive:undefined}])expect(validInfestation461({...w,infestation461:{revision:1,tunnels:[invalid]}},SCHEMA_VERSION,w)).toBe(false);
 const absent=fixture(),rng=absent.rng;expect(advanceInfestation461(absent)).toEqual({tunnelsChanged:false,structuresChanged:false,actorsChanged:false,plantsChanged:false});expect(absent.rng).toBe(rng);
});

it('retains the local-boundary receipt of an existing glowing pod during a physical phase',()=>{
 const w=fixture();w.tick=1;w.phaseCore297=6;
 const pod={kind:'glow-pod',id:10,x:18,z:18,orientation:0,footprint:'standard',factionId:7,
   glowPod:{revision:1,madeAtCore:0,ageCore:-1,lastCore:10}};
 expect(validCaveHiveBuilding256(pod,w.schemaVersion,w)).toBe(true);
 expect(validCaveHiveBuilding256({...pod,glowPod:{...pod.glowPod,lastCore:16}},w.schemaVersion,w)).toBe(false);
});

it('rejects a tunnel sharing an identity with a settler on a map without other reserved owners',()=>{
 const w=createWorld(461,32,32) as InfestationWorld461;
 const tunnel=createInfestationTunnel461(w,18*32+18,new WorldGenerationRandom(73));
 w.infestation461={revision:1,tunnels:[tunnel]};
 const checkpoint=structuredClone(new SnapshotEncoder().encode(w,0,1,true));
 expect(checkpoint.kind).toBe('checkpoint');if(checkpoint.kind!=='checkpoint')throw Error('Missing checkpoint');
 expect(new SnapshotDecoder().adopt(checkpoint).status).toBe('applied');
 const corrupt=structuredClone(checkpoint);
 corrupt.world.infestation461!.tunnels[0]!.id=corrupt.world.pawns[0]!.id;
 expect(new SnapshotDecoder().adopt(corrupt)).toMatchObject({status:'resync',reason:'Identité de tunnel déjà utilisée.'});
});

it('emerges into a distinct enabled Hive with real forbidden jelly, then wakes and generates insects on its native ticks',()=>{
 const w=fixture();w.structures=[];w.tick=1;w.phaseCore297=7;
 const ctx={...context(w),atCore:17},random=new WorldGenerationRandom(17);
 const result=spawnActualHive256(w,24*48+24,random,ctx,{spawnInsectsImmediately:false,canSpawnHives:true,canSpawnInsects:true,dormant:false,aggressive:true,spawnJellyImmediately:true,runtime:true,infestation461:true});
 expect(result.status).toBe('ready');if(result.status!=='ready')throw Error(result.reason);
 const hive=result.hive;expect(hive.caveHive.infestation461).toBe(true);expect(hive.caveHive.temple).toBeUndefined();expect(hive.caveHive.awakeAtCore).toBeNull();
 expect(w.wildlife!.animals).toEqual([]);expect(w.piles.some(p=>p.item==='insect-jelly'&&p.quantity===20&&p.forbidden===true)).toBe(true);
 expect(validCaveHiveBuilding256(hive,SCHEMA_VERSION,w)).toBe(true);expect(validCaveHiveBuilding256(hive,460,w)).toBe(false);
 w.tick=2;w.phaseCore297=0;const plan=planActualHiveRuntime256(w,ctx);expect(plan.status,plan.status==='blocked'?plan.reason:undefined).toBe('ready');if(plan.status==='ready')expect(plan.commit()).toBe(true);
 expect(hive.caveHive.lastCore).toBe(20);expect(hive.caveHive.awakeAtCore).toBe(18);
 expect(w.wildlife!.animals.reduce((n,a)=>n+CAVE_INSECT_DATA_256[a.species as keyof typeof CAVE_INSECT_DATA_256].kind.combatPower,0)).toBeGreaterThanOrEqual(200);
 expect(w.wildlife!.hiveLords![0]).toMatchObject({aggressive:true,phase:'defend-expand'});
});

it('executes a prepared GroundSpawner deadline only at its real committed Core boundary',()=>{
 const w=fixture();w.structures=[];
 const tunnel=createInfestationTunnel461(w,24*48+24,new WorldGenerationRandom(73));
 w.infestation461={revision:1,tunnels:[tunnel]};
 // This subsystem fixture owns the actual two generation statics. It is not
 // an admitted campaign archive and grants no world-map validation claim.
 w.worldMaps={generationRuntime:initialMapGenerationRuntime256(),nextLordId:0} as World['worldMaps'];
 w.tick=Math.floor((tunnel.spawnAtCore-1)/10);w.phaseCore297=(tunnel.spawnAtCore-1)%10;tunnel.lastCore=tunnel.spawnAtCore-1;
 expect(advanceInfestation461(w)).toEqual({tunnelsChanged:false,structuresChanged:false,actorsChanged:false,plantsChanged:false});expect(w.structures).toEqual([]);
 const at=tunnel.spawnAtCore;w.tick=Math.floor(at/10);w.phaseCore297=at%10;
 expect(advanceInfestation461(w)).toMatchObject({tunnelsChanged:true,structuresChanged:true,actorsChanged:false});
 expect(w.infestation461.tunnels).toEqual([]);expect(w.structures.some(s=>s.kind==='insect-hive')).toBe(true);expect(w.worldMaps!.nextLordId).toBe(0);
});

it('imports the saved tunnel deadline and original content switches without running emergence or allocating a hive',()=>{
 const w=fixture(),save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),ctx=new ImportContext(save,{...save.maps[0]!,width:w.width,height:w.height},w,new ImportNotes(),false);
 const source=readThing(parseXml('<thing Class="TunnelHiveSpawner"><def>TunnelHiveSpawner</def><id>TunnelHiveSpawner731</id><pos>(24,0,23)</pos><secondarySpawnTick>1787</secondarySpawnTick><spawnHive>True</spawnHive><insectsPoints>100</insectsPoints></thing>'));
 const rng=w.rng;expect(importRwsInfestationTunnel461(ctx,source)).toBe(true);
 expect(w.infestation461!.tunnels).toEqual([expect.objectContaining({id:100,x:24,z:24,spawnAtCore:1787,spawnHive:true,insectsPoints:100})]);expect(w.rng).toBe(rng);expect(w.structures).toHaveLength(1);expect(ctx.thingIds.get(source.id)).toBe(100);
 const invalid=readThing(parseXml('<thing Class="TunnelHiveSpawner"><def>TunnelHiveSpawner</def><id>TunnelHiveSpawner732</id><pos>(20,0,20)</pos><secondarySpawnTick>1777</secondarySpawnTick><spawnHive>Unknown</spawnHive></thing>'));
 const before=JSON.stringify(w);expect(importRwsInfestationTunnel461(ctx,invalid)).toBe(true);expect(JSON.stringify(w)).toBe(before);
 const drill=readThing(parseXml('<thing Class="TunnelHiveSpawner"><def>TunnelHiveSpawner</def><id>TunnelHiveSpawner733</id><pos>(20,0,20)</pos><secondarySpawnTick>1777</secondarySpawnTick><spawnedByInfestationThingComp>True</spawnedByInfestationThingComp></thing>'));
 // Before schema 580 the drill's tunnel is refused; from 580 it is imported
 // with its flag (deep drill infestation, tests/deep-drill-infestation-580.test.ts).
 w.schemaVersion=579 as World['schemaVersion'];
 expect(importRwsInfestationTunnel461(ctx,drill)).toBe(true);expect(JSON.stringify({...w,schemaVersion:SCHEMA_VERSION})).toBe(before);expect([...ctx.notes.tallies.get('items')!.values()].some(row=>row.status==='dropped'&&row.note?.includes('foreuse'))).toBe(true);
 w.schemaVersion=SCHEMA_VERSION;
 expect(importRwsInfestationTunnel461(ctx,drill)).toBe(true);expect(w.infestation461!.tunnels.at(-1)).toMatchObject({x:20,z:27,spawnAtCore:1777,spawnedByInfestationThingComp:true});
});
