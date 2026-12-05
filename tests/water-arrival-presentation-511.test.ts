import {expect,test} from 'vitest';
import {uniform} from 'three/tsl';
import {ActionParticleLayer} from '../src/render/ActionParticleLayer.ts';
import {ACTION_PARTICLES} from '../src/render/action-particle-catalogue.ts';
import {enableRaids} from '../src/sim/raids.ts';
import {advanceWaterSpawns481,enqueueWaterRequests481,type WaterSpawnRequest481} from '../src/sim/raid-water-spawn-481.ts';
import {mapHashInterval481,nextMapHashTick481} from '../src/sim/raid-water-plan-481.ts';
import {emitWaterArrival511,nextWaterPresentationFrontier511,validWaterArrivalEvent511,WATER_ARRIVAL_PRESENTATION_SCHEMA_511} from '../src/sim/water-arrival-presentation-511.ts';
import {deserializeWorld,serializeWorld} from '../src/sim/serialization.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import type {World} from '../src/sim/types.ts';

/** Focused DeferredSpawner input with two real mechanical originals. The
 * combat Lord's behavior is covered by mechanoid-water-raid-481. */
function pending(version:number=WATER_ARRIVAL_PRESENTATION_SCHEMA_511){
 const w=deconstructionCamp(1,32);Object.assign(w,{schemaVersion:version});enableRaids(w);
 const request:WaterSpawnRequest481={owner:{raidId:1},large:false,mapUniqueId:8,startedAtCore:0,intervalCore:160,
  nextCore:nextMapHashTick481(40,8,160),pending:Array.from({length:2},(_,i)=>({
   actor:{id:w.nextId++,mechKind:'scyther' as const,x:6+i,z:7,state:'idle' as const,path:[],heading:0,moveCooldown:0,planCooldown:0},
   thingId:`Mech_Scyther${w.nextId-1}`,stunCore:180,
  }))};
 enqueueWaterRequests481(w,[request]);
 return {w,request};
}
function at(w:World,core:number):boolean {
 Object.assign(w,{tick:Math.floor(core/10),phaseCore297:core%10});
 return advanceWaterSpawns481(w,core);
}

test('pre-effects have their own -40 map-hash phase and never consume the spawn original',()=>{
 const {w,request}=pending(),queue=w.raids!.deferredWater481!,first=request.pending[0]!;
 expect(queue.presentation511).toBe(true);
 const pre=nextMapHashTick481(1,8,160,-40),spawn=request.nextCore;
 expect(queue.nextCore).toBe(Math.min(pre,spawn));
 expect(nextWaterPresentationFrontier511([request],1)).toBe(Math.min(pre,spawn));
 const events=[];
 for(let core=1;core<=spawn;core++){
  const before=w.events.length,wasPending=request.pending[0];
  const physical=at(w,core);
  if(core<Math.min(pre,spawn))expect(w.events).toHaveLength(before);
  for(const event of w.events.slice(before)){
   const effect=event.waterArrival511!;events.push(effect);
   if(effect.kind==='mist'&&core!==spawn)expect(physical).toBe(false);
   expect(effect).toMatchObject({pawnId:wasPending!.actor.id,x:wasPending!.actor.x,z:wasPending!.actor.z,core,large:false});
   expect(mapHashInterval481(core,8,160,effect.kind==='mist'?-40:0)).toBe(true);
  }
  if(core<spawn)expect(request.pending[0]).toBe(first);
 }
 expect(w.mechanoids).toContain(first.actor);
 expect(events.filter(event=>event.kind==='emerge')).toHaveLength(1);
 expect(request.pending).toHaveLength(1);
});

test('a new incident can emit at its current hash phase while import never replays that effect',()=>{
 const {w,request}=pending(),core=nextMapHashTick481(0,8,160,-40);
 delete w.raids!.deferredWater481;w.events=[];
 Object.assign(w,{tick:Math.floor(core/10),phaseCore297:core%10});
 request.startedAtCore=core;request.nextCore=nextMapHashTick481(core+40,8,160);
 const imported=structuredClone(w),retained=structuredClone(request);
 enqueueWaterRequests481(w,[request],true);
 expect(w.events.map(event=>event.waterArrival511?.kind)).toEqual(['mist']);
 enqueueWaterRequests481(imported,[retained]);
 expect(imported.events).toEqual([]);
 expect(imported.raids!.deferredWater481).toEqual(w.raids!.deferredWater481);
});

test('a historical queue keeps its recorded frontier until its first genuine spawn',()=>{
 const {w,request}=pending(WATER_ARRIVAL_PRESENTATION_SCHEMA_511-1),spawn=request.nextCore;
 const historical=structuredClone(w.raids!.deferredWater481);
 expect(historical?.presentation511).toBeUndefined();
 Object.assign(w,{schemaVersion:WATER_ARRIVAL_PRESENTATION_SCHEMA_511});
 for(let core=1;core<spawn;core++)expect(at(w,core)).toBe(false);
 expect(w.raids!.deferredWater481).toEqual(historical);
 at(w,spawn);
 expect(w.raids!.deferredWater481!.presentation511).toBe(true);
 expect(w.events.at(-1)!.waterArrival511?.kind).toBe('emerge');
});

test('a saved scheduler and its originals produce identical effects through both deadlines',()=>{
 const {w,request}=pending(),copy=JSON.parse(JSON.stringify(w)) as World;
 const until=request.nextCore+request.intervalCore;
 for(let core=1;core<=until;core++){at(w,core);at(copy,core);}
 expect(copy).toEqual(w);
 expect(w.raids!.deferredWater481).toBeUndefined();
 expect(w.events.flatMap(event=>event.waterArrival511??[]).filter(event=>event.kind==='emerge')).toHaveLength(2);
});

test('effect receipts retain strict old-schema, shape, clock and position checks',()=>{
 const w=deconstructionCamp(1,32),id=w.pawns[0]!.id;
 const effect={pawnId:id,core:0,x:3,z:4,kind:'mist' as const,large:false};
 emitWaterArrival511(w,effect);
 expect(serializeWorld(deserializeWorld(serializeWorld(w)))).toBe(serializeWorld(w));
 expect(()=>deserializeWorld(asOldSchema(serializeWorld(w),WATER_ARRIVAL_PRESENTATION_SCHEMA_511-1))).toThrow(/Invalid.*510/);
 for(const bad of [{...effect,core:10},{...effect,x:32},{...effect,pawnId:w.nextId},{...effect,large:1},{...effect,extra:0}]){
  expect(validWaterArrivalEvent511(bad,WATER_ARRIVAL_PRESENTATION_SCHEMA_511,0,32,32,w.nextId)).toBe(false);
 }
 expect(validWaterArrivalEvent511(effect,WATER_ARRIVAL_PRESENTATION_SCHEMA_511-1,0,32,32,w.nextId)).toBe(false);
});

test('water effects occupy the existing particle pool and expire without growing its geometry',()=>{
 const w=deconstructionCamp(1,32),layer=new ActionParticleLayer({travelTime:uniform(0)});
 try{
  layer.setPresentation(false,1,40);layer.update(w,undefined);layer.present(0);
  const geometry=layer.mesh.geometry;
  emitWaterArrival511(w,{pawnId:w.pawns[0]!.id,core:0,x:3,z:4,kind:'mist',large:false});
  layer.update(w,undefined);layer.present(0);
  expect(layer.emitterCount).toBe(1);expect(layer.mesh.geometry).toBe(geometry);
  layer.update(w,undefined);layer.present(0);
  expect(layer.emitterCount).toBe(1);
  layer.present(20);expect(layer.emitterCount).toBe(0);
  expect(ACTION_PARTICLES.find(action=>action.id==='water-arrival-mist')!.channels[0]!.life).toBe(40/60);
  for(const id of ['water-arrival-small','water-arrival-large'])expect(Math.max(...ACTION_PARTICLES.find(action=>action.id===id)!.channels.map(channel=>channel.life))).toBe(1);
 }finally{layer.dispose();}
});
