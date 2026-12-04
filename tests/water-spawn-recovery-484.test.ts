import {expect,test} from 'vitest';
import {deconstructionCamp,fixtureBuilding} from './scenarios/deconstruction.ts';
import {mechanoidCombatCamp} from './scenarios/mechanoid-combat-v213.ts';
import {advanceWaterSpawns481,enqueueWaterRequests481,promoteWaterOriginal481,type WaterSpawnRequest481} from '../src/sim/raid-water-spawn-481.ts';
import {markWaterSpawnRecovery484,recoverWaterSpawnOnPath484,waterRecoveryDestination484,waterRecoveryCellAllowed484} from '../src/sim/water-spawn-recovery-484.ts';
import {validMechanoidShape} from '../src/sim/mechanoid-save.ts';
import {blockedCells} from '../src/sim/pathfinding.ts';
import {LightEnvironmentCache} from '../src/sim/light-environment.ts';
import {processMechanoidCombat} from '../src/sim/mechanoid-combat.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {cleanMapRemovedMechanical259} from '../src/sim/world-pawn-mechanical-259.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import type {World} from '../src/sim/types.ts';
import type {Mechanoid} from '../src/sim/mechanoid-state.ts';

function original(w:World,x=8,z=8):Mechanoid{return {id:w.nextId++,mechKind:'scyther',x,z,state:'idle',path:[],heading:0,moveCooldown:0,planCooldown:0};}
function request(w:World,m:Mechanoid):WaterSpawnRequest481{return {owner:{raidId:1},large:false,mapUniqueId:0,startedAtCore:0,intervalCore:480,nextCore:effectiveCore297(w),pending:[{actor:m,thingId:`Mech_Scyther${m.id}`,stunCore:197}]};}

test('a destination blocked after preparation still receives its original at484, preserving the obstacle and stun',()=>{
 const w=deconstructionCamp(1,32);const m=original(w),r=request(w,m);
 w.tiles[m.z*w.width+m.x]={terrain:'river-shallow'};
 const wall=fixtureBuilding(w,'wall',m.x,m.z);w.raids={profile:'camp-raids-v1',rng:1,nextCheck:null,serial:1,completed:0,departed:[]};
 enqueueWaterRequests481(w,[r]);const core=effectiveCore297(w);
 expect(advanceWaterSpawns481(w,core)).toBe(true);
 expect(w.mechanoids).toEqual([m]);expect(w.mechanoids![0]).toBe(m);expect(w.structures).toContain(wall);
 expect(m).toMatchObject({x:8,z:8,raid:{group:1,goal:null},waterSpawnRecovery484:{spawnedAtCore:core},stun:{sinceCore:core,untilCore:core+197,water481:true}});
 expect(w.raids?.deferredWater481).toBeUndefined();expect(validMechanoidShape(m,484,w.tick,undefined,core)).toBe(true);
 const light=new LightEnvironmentCache();processMechanoidCombat(w,m,()=>blockedCells(w,true),{remaining:4,pairs:32768},()=>light.read(w));
 expect(m).toMatchObject({x:8,z:8,waterSpawnRecovery484:{spawnedAtCore:core}});
});

test('schema483 retains the old deferred wait and strictly rejects the future marker',()=>{
 const base=deconstructionCamp(1,32),w=JSON.parse(asOldSchema(serializeWorld(base),483)) as World;const m=original(w),r=request(w,m);fixtureBuilding(w,'wall',m.x,m.z);
 w.raids={profile:'camp-raids-v1',rng:1,nextCheck:null,serial:1,completed:0,departed:[]};enqueueWaterRequests481(w,[r]);
 advanceWaterSpawns481(w,effectiveCore297(w));expect(w.mechanoids??[]).not.toContain(m);expect(r.pending[0]!.actor).toBe(m);
 expect(m.waterSpawnRecovery484).toBeUndefined();m.waterSpawnRecovery484={spawnedAtCore:effectiveCore297(w)};
 expect(validMechanoidShape(m,483,w.tick,undefined,effectiveCore297(w))).toBe(false);
});

test('radial recovery ignores other actors and furniture, rejects closed doors, and converts Core north once',()=>{
 const w=deconstructionCamp(1,32);const m=original(w);w.mechanoids=[m];
 w.tiles=w.tiles.map(()=>({terrain:'water-deep'}));const north={x:m.x,z:m.z-2};w.tiles[north.z*w.width+north.x]={terrain:'grass'};
 fixtureBuilding(w,'bed',north.x,north.z);Object.assign(w.pawns[0]!,north);
 m.waterSpawnRecovery484={spawnedAtCore:effectiveCore297(w)};const grid=blockedCells(w,true);
 expect(waterRecoveryDestination484(w,m,grid)).toEqual(north);
 expect(recoverWaterSpawnOnPath484(w,m,grid)).toBe(true);expect(m).toMatchObject(north);expect(m.waterSpawnRecovery484).toBeUndefined();
 const door=Object.assign(fixtureBuilding(w,'door',north.x,north.z),{door:{open:false,holdOpen:false,forbidden:false,changedAt:w.tick,from:0,closeAt:null,lastTouch:w.tick}});
 expect(waterRecoveryCellAllowed484(w,north,blockedCells(w,true))).toBe(false);
 door.door!.open=true;expect(waterRecoveryCellAllowed484(w,north,blockedCells(w,true))).toBe(true);
});

test('a cleared origin consumes the pending recovery without moving or consuming randomness',()=>{
 const w=deconstructionCamp(1,32);const m=original(w);w.mechanoids=[m];m.waterSpawnRecovery484={spawnedAtCore:effectiveCore297(w)};
 const before=w.rng;expect(recoverWaterSpawnOnPath484(w,m,blockedCells(w,true))).toBe(false);
 expect(m).toMatchObject({x:8,z:8});expect(m.waterSpawnRecovery484).toBeUndefined();expect(w.rng).toBe(before);
});

test('blocked originals round trip exactly and recover only when the combat controller requests a route',()=>{
 const {w,m}=mechanoidCombatCamp(60,50);expect(validateWorld(w)).toEqual([]);
 const core=effectiveCore297(w),wall=fixtureBuilding(w,'wall',m.x,m.z),r=request(w,m);
 w.mechanoids=w.mechanoids!.filter(a=>a!==m);promoteWaterOriginal481(w,r,r.pending[0]!,core);
 expect(validateWorld(w)).toEqual([]);const saved=serializeWorld(w);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
 const prior={x:m.x,z:m.z},stun={...m.stun};
 const light=new LightEnvironmentCache();processMechanoidCombat(w,m,()=>blockedCells(w,true),{remaining:4,pairs:32768},()=>light.read(w));
 expect({x:m.x,z:m.z}).toEqual(prior);expect(m.stun).toEqual(stun);expect(w.structures).toContain(wall);
 // The pending path-recovery transaction itself does not advance physiology,
 // random draws or stun; the real macro controller above gates stunned calls.
 expect(recoverWaterSpawnOnPath484(w,m,blockedCells(w,true))).toBe(true);
 expect({x:m.x,z:m.z}).not.toEqual(prior);expect(m.stun).toEqual(stun);expect(m.id).toBe(r.pending[0]!.actor.id);
 expect(validateWorld(w)).toEqual([]);const recovered=serializeWorld(w);expect(serializeWorld(deserializeWorld(recovered))).toBe(recovered);
});

test('without WorldPawn authority an impossible recovery vanishes locally without clinical death or corpse',()=>{
 const {w,m}=mechanoidCombatCamp(60,50),g=w.raids!.mechActive!;
 g.phase='assault';g.stage.delayCore=0;g.water481={mapUniqueId:0,startedAtCore:g.startedAt*10};
 m.waterSpawnRecovery484={spawnedAtCore:effectiveCore297(w)};
 expect(recoverWaterSpawnOnPath484(w,m,new Uint8Array(w.width*w.height).fill(1))).toBe(true);
 expect(w.mechanoids).not.toContain(m);expect(g.lost).toContain(m.id);expect(g.vanished484).toEqual([m.id]);
 expect(m.health?.death).toBeUndefined();expect(m.waterSpawnRecovery484).toBeUndefined();expect(w.piles.some(p=>p.id===m.id)).toBe(false);
 expect(validateWorld(w)).toEqual([]);const saved=serializeWorld(w);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
});

test('pre-spawn originals reject a future recovery claim while MapRemoved preserves the spawned body proof',()=>{
 const w=deconstructionCamp(1,32),m=original(w),core=effectiveCore297(w);
 m.waterSpawnRecovery484={spawnedAtCore:core};expect(validMechanoidShape(m,w.schemaVersion,w.tick,undefined,core)).toBe(false);
 m.raid={group:1,goal:null};expect(validMechanoidShape(m,w.schemaVersion,w.tick,undefined,core)).toBe(true);
 cleanMapRemovedMechanical259(m,w.tick);expect(m.waterSpawnRecovery484).toEqual({spawnedAtCore:core});
 expect(validMechanoidShape(m,w.schemaVersion,w.tick,undefined,core)).toBe(true);
 expect(validMechanoidShape({...m,waterSpawnRecovery484:{spawnedAtCore:core+1}},w.schemaVersion,w.tick,undefined,core)).toBe(false);
});
