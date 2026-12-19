/** Schema 643: from the arms of a drafted colonist into a transport pod
 * (FloatMenuOptionProvider_CarryingPawn CarryToTransporter). Prepared camp:
 * a launcher and its pod; the walk and the load are real transitions. */
import {expect,test} from 'vitest';
import {createWorld,applyCommand,stepWorld} from '../src/sim/engine.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {newBuildingFuel} from '../src/sim/fuel.ts';
import {refreshStock} from '../src/sim/materials.ts';
import {generatePlanet,planetHomeInput} from '../src/sim/planet-generation.ts';
import {podLauncherPort409} from '../src/sim/transport-pod-content-409.ts';
import {initialWorldRegistry} from '../src/sim/world-map-context.ts';
import {heldPatient633} from '../src/sim/carry-state-633.ts';
import {queryOrderOptions} from '../src/sim/player-orders.ts';
import {controlledInjury} from './scenarios/health.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import type {Command,Structure,World} from '../src/sim/types.ts';

const command=(w:World,c:Command)=>{const result=applyCommand(w,c);expect(result.ok,result.reason??JSON.stringify(c)).toBe(true);};
function until(w:World,done:()=>boolean,limit=600){
  for(let i=0;i<limit&&!done();i++)stepWorld(w);
  expect(done(),JSON.stringify({tick:w.tick,pawns:w.pawns.map(p=>({id:p.id,x:p.x,z:p.z,state:p.state,rescue:p.rescue,orders:p.orders.active}))})).toBe(true);
}
function camp(){
  const world=createWorld(643,24,24);
  world.structures=[];world.resources=[];world.jobs=[];world.piles=[];world.stockpiles=[];delete world.wildlife;
  world.tiles=world.tiles.map(()=>({terrain:'grass'}));
  world.planet=generatePlanet(643,planetHomeInput(world),world.tick);
  initialWorldRegistry(world);
  world.worldMaps!.sites[0]!.tile=world.planet.homeTile;
  const [actor,patient]=world.pawns as [typeof world.pawns[0],typeof world.pawns[0]];
  world.pawns=world.pawns.slice(0,3);
  for(const p of world.pawns){p.hunger=100;p.rest=100;p.bedId=null;p.path=[];p.state='idle';for(const key of Object.keys(p.priorities) as (keyof typeof p.priorities)[])p.priorities[key]=0;}
  Object.assign(actor,{x:4,z:16});Object.assign(patient,{x:6,z:16});Object.assign(world.pawns[2]!,{x:20,z:20});
  const launcher:Structure={id:world.nextId++,kind:'pod-launcher',x:12,z:6,orientation:2,footprint:'standard',material:'steel',fuel:newBuildingFuel('pod-launcher')};
  const pod:Structure={id:world.nextId++,kind:'transport-pod',...podLauncherPort409(launcher),orientation:0,footprint:'standard',material:'steel'};
  world.structures.push(launcher,pod);
  refreshStock(world);
  controlledInjury(world,patient,'left-leg',30000);controlledInjury(world,patient,'right-leg',30000);expect(patient.state).toBe('downed');
  expect(validateWorld(world)).toEqual([]);
  command(world,{type:'draft',pawnIds:[actor.id],enabled:true});
  command(world,{type:'order-carry633',pawnId:actor.id,patientId:patient.id});
  until(world,()=>heldPatient633(world,actor)===patient);
  return {world,actor,patient,pod};
}

test('a drafted carrier walks the held person to the pod and loads them, still downed',()=>{
  const {world,actor,patient,pod}=camp();
  const option=queryOrderOptions(world,actor.id,{x:pod.x,z:pod.z}).find(o=>o.gesture633?.type==='order-carried-to-pod643');
  expect(option).toMatchObject({enabled:true,label:`Charger ${patient.name} dans la capsule de transport`});
  command(world,{type:'order-carried-to-pod643',pawnId:actor.id,podId:pod.id});
  expect(actor.rescue).toMatchObject({hold633:true,phase:'carry',pod643:pod.id});
  expect(actor.orders.active).toBe('rescue');
  stepWorld(world,3);
  expect(validateWorld(world)).toEqual([]);
  const copy=deserializeWorld(serializeWorld(world));
  until(world,()=>!world.pawns.includes(patient));
  while(copy.tick<world.tick)stepWorld(copy);
  expect(serializeWorld(copy)).toBe(serializeWorld(world));
  expect(pod.podContents409?.people.map(p=>p.id)).toEqual([patient.id]);
  expect(pod.podContents409!.people[0]!.state).toBe('downed');
  expect(actor.rescue).toBeUndefined();expect(actor.orders.active).toBeNull();expect(actor.draft).toBeDefined();
  expect(Math.max(Math.abs(actor.x-pod.x),Math.abs(actor.z-pod.z))).toBeLessThanOrEqual(1);
  expect(validateWorld(world)).toEqual([]);
  // The pod's downed passenger is refused below schema 643.
  const raw=JSON.parse(serializeWorld(world)) as Record<string,unknown>;raw.schemaVersion=642;
  expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
});

test('a drafted move during the walk keeps the person in the arms and forgets the pod',()=>{
  const {world,actor,patient,pod}=camp();
  command(world,{type:'order-carried-to-pod643',pawnId:actor.id,podId:pod.id});
  stepWorld(world,4);
  command(world,{type:'draft-move',pawnIds:[actor.id],target:{x:2,z:20},queue:false});
  expect(heldPatient633(world,actor)).toBe(patient);expect(actor.rescue!.pod643).toBeUndefined();
  until(world,()=>actor.x===2&&actor.z===20&&actor.moveCooldown===0);
  expect(heldPatient633(world,actor)).toBe(patient);expect(pod.podContents409).toBeUndefined();
  expect(validateWorld(world)).toEqual([]);
});

test('below schema 643 the walk to a pod is refused and removed by asOldSchema',()=>{
  const {world,actor,pod}=camp();
  command(world,{type:'order-carried-to-pod643',pawnId:actor.id,podId:pod.id});
  stepWorld(world,2);
  const raw=JSON.parse(serializeWorld(world)) as Record<string,unknown>;raw.schemaVersion=642;
  expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
  const old=deserializeWorld(asOldSchema(serializeWorld(world),642));
  expect(old.pawns.find(p=>p.id===actor.id)!.rescue?.pod643).toBeUndefined();
  old.schemaVersion=642 as World['schemaVersion'];
  expect(applyCommand(old,{type:'order-carried-to-pod643',pawnId:actor.id,podId:pod.id}).ok).toBe(false);
});
