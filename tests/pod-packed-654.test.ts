import {expect,test} from 'vitest';
import {createWorld,applyCommand,deserializeWorld,serializeWorld,stepWorld,validateWorld} from '../src/sim/index.ts';
import {newBuildingFuel,FUEL_UNIT_TICKS} from '../src/sim/fuel.ts';
import {generatePlanet,planetHomeInput} from '../src/sim/planet-generation.ts';
import {podLauncherPort409} from '../src/sim/transport-pod-content-409.ts';
import {podMass409} from '../src/sim/transport-pods-409.ts';
import {groupPackedMassGrams258} from '../src/sim/group-freight-mass-258.ts';
import {packedGiftValue654} from '../src/sim/transport-packed-654.ts';
import {GroupCampaignRuntime256} from '../src/sim/group-campaign-runtime-256.ts';
import {GroupCaravanPhysical256} from '../src/sim/group-caravan-physical-256.ts';
import {createGroupCampaignGeometry256} from '../src/sim/group-campaign-geometry-256.ts';
import {initialWorldRegistry} from '../src/sim/world-map-context.ts';
import {SCHEMA_VERSION,type Structure} from '../src/sim/types.ts';
import type {PackedFurniture} from '../src/sim/furniture-rules.ts';
import {asOldSchema} from './scenarios/old-schema.ts';

function camp(){
 const world=createWorld(438,20,20),pawn=world.pawns[0]!;
 world.structures=[];world.resources=[];world.jobs=[];world.pawns=[pawn];world.tiles=world.tiles.map(()=>({terrain:'grass'}));
 world.planet=generatePlanet(438,planetHomeInput(world),world.tick);initialWorldRegistry(world);world.worldMaps!.sites[0]!.tile=world.planet.homeTile;
 Object.assign(pawn,{x:7,z:5,state:'idle',path:[],hunger:100,rest:100,bedId:null});pawn.priorities.haul=1;
 const launcher:Structure={id:world.nextId++,kind:'pod-launcher',x:10,z:8,orientation:2,footprint:'standard',material:'steel',fuel:newBuildingFuel('pod-launcher')};
 const pod:Structure={id:world.nextId++,kind:'transport-pod',...podLauncherPort409(launcher),orientation:0,footprint:'standard',material:'steel'};
 world.structures.push(launcher,pod);
 const pack=(record:Partial<Structure>,x:number,z:number):PackedFurniture=>{const p={building:{id:world.nextId++,x,z,orientation:0,footprint:'standard',...record} as Structure,owner:{type:'ground' as const,x,z}};world.packed.push(p);return p;};
 const bed=pack({kind:'bed',material:'wood',quality:'excellent',damage:3} as never,3,4),art=pack({kind:'small-sculpture',material:'steel',quality:'masterwork',art:{authorId:pawn.id,createdAt:0}} as never,4,6);
 return {world,pawn,launcher,pod,bed,art};
}
const order=(w:ReturnType<typeof camp>['world'],podId:number,id:number)=>applyCommand(w,{type:'pod-queue410',podId,target:{kind:'packed654',id}});

test('a hauler carries an ordered package to the pod, across a reload, with its whole record',()=>{
 const {world,pawn,pod,bed}=camp(),building=structuredClone(bed.building),grams=groupPackedMassGrams258(bed,SCHEMA_VERSION)!;
 expect(validateWorld(world)).toEqual([]);
 expect(order(world,pod.id,bed.building.id)).toMatchObject({ok:true});
 expect(order(world,pod.id,bed.building.id).ok).toBe(false);
 expect(order(world,pod.id,999).ok).toBe(false);
 for(let i=0;i<240&&pawn.haul?.phase!=='deliver';i++)stepWorld(world);
 expect(pawn.haul).toMatchObject({whole:true,phase:'deliver',destination:{type:'transport-pod410',structureId:pod.id,loadSourceId:building.id}});
 const save=serializeWorld(world),restored=deserializeWorld(save);expect(serializeWorld(restored)).toBe(save);
 const old=JSON.parse(save);old.schemaVersion=653;expect(()=>deserializeWorld(JSON.stringify(old))).toThrow();
 for(let i=0;i<240&&restored.podLoadOrders410;i++){stepWorld(restored);stepWorld(world);}
 expect(serializeWorld(restored)).toBe(serializeWorld(world));
 const held=restored.structures.find(s=>s.id===pod.id)!.podContents409!;
 expect(held.packed654).toHaveLength(1);expect({...held.packed654![0]!.building,x:0,z:0}).toEqual({...building,x:0,z:0});
 expect(podMass409(held,SCHEMA_VERSION)).toBe(grams);expect(restored.packed.some(p=>p.building.id===building.id)).toBe(false);
 expect(validateWorld(restored)).toEqual([]);
 const reloaded=deserializeWorld(serializeWorld(restored));expect(serializeWorld(reloaded)).toBe(serializeWorld(restored));
 const loaded=JSON.parse(serializeWorld(restored));loaded.schemaVersion=653;expect(()=>deserializeWorld(JSON.stringify(loaded))).toThrow();
 const before=deserializeWorld(asOldSchema(serializeWorld(restored),653));expect(before.structures.find(s=>s.id===pod.id)?.podContents409?.packed654).toBeUndefined();
 expect(applyCommand(reloaded,{type:'pod-unload409',podId:pod.id})).toMatchObject({ok:true});
 expect(reloaded.packed.find(p=>p.building.id===building.id)?.owner.type).toBe('ground');expect(validateWorld(reloaded)).toEqual([]);
});
test('cancelling the list before the pickup leaves the package on the ground',()=>{
 const {world,pawn,pod,bed}=camp();expect(order(world,pod.id,bed.building.id).ok).toBe(true);
 expect(applyCommand(world,{type:'pod-cancel-load410',podId:pod.id}).ok).toBe(true);stepWorld(world,2);
 expect(world.packed.map(p=>p.building.id).sort()).toContain(bed.building.id);expect(pawn.haul?.destination.type).not.toBe('transport-pod410');expect(validateWorld(world)).toEqual([]);
});
test('packages land with the pod, and join the caravan it forms',()=>{
 for(const kind of ['land','caravan'] as const){
  const {world,pawn,pod,launcher,bed,art}=camp(),planet=world.planet!;if(planet.revision===3)throw Error('Expected small fixture planet');
  const ids=[bed.building.id,art.building.id];for(const id of ids)expect(order(world,pod.id,id).ok).toBe(true);
  for(let i=0;i<600&&world.podLoadOrders410;i++)stepWorld(world);
  expect(world.podLoadOrders410).toBeUndefined();expect(world.structures.find(s=>s.id===pod.id)!.podContents409!.packed654).toHaveLength(2);
  Object.assign(pawn,{x:pod.x,z:pod.z+1,path:[]});delete pawn.motion;pawn.moveCooldown=0;
  if(kind==='caravan')expect(applyCommand(world,{type:'pod-load409',podId:pod.id,pawnId:pawn.id,target:{kind:'human',id:pawn.id}})).toMatchObject({ok:true});
  launcher.fuel!.ticks=150*FUEL_UNIT_TICKS;
  const tile=kind==='land'?planet.homeTile:planet.tiles[planet.homeTile]!.neighbours.find(id=>planet.tiles[id]!.biome!=='ocean')!;
  expect(applyCommand(world,{type:'pod-launch409',podIds:[pod.id],arrival:kind==='land'?{kind,tile,cell:{x:14,z:14}}:{kind,tile}})).toMatchObject({ok:true});
  const loaded=deserializeWorld(serializeWorld(world)),flight=loaded.podFlights409![0]!;expect(flight.contents.packed654!.map(p=>p.building.id)).toEqual(ids);
  let runtime:GroupCampaignRuntime256|undefined;if(kind==='caravan'){runtime=new GroupCampaignRuntime256(createGroupCampaignGeometry256(loaded),new GroupCaravanPhysical256());runtime.bootstrap(loaded);}
  stepWorld(loaded,flight.arrivesAt-loaded.tick,undefined,runtime);expect(loaded.podFlights409).toBeUndefined();
  if(kind==='land'){expect(loaded.packed.map(p=>[p.building.id,p.owner.type])).toEqual(ids.map(id=>[id,'ground']));expect(loaded.packed.every(p=>Math.hypot((p.owner as {x:number}).x-14,(p.owner as {z:number}).z-14)<=6)).toBe(true);}
  else{const g=loaded.worldGroups!.groups[0]!.state;if(!('members'in g))throw Error('No caravan');expect(g.packed!.map(p=>[p.building.id,p.building.quality,p.owner])).toEqual([[ids[0],'excellent',{type:'inventory',pawnId:pawn.id}],[ids[1],'masterwork',{type:'inventory',pawnId:pawn.id}]]);}
  const text=serializeWorld(loaded);expect(serializeWorld(deserializeWorld(text))).toBe(text);
 }
});
test('a gift of a package is worth the player selling price',()=>{
 const {bed,art}=camp();expect(packedGiftValue654(bed)).toBeGreaterThan(0);expect(packedGiftValue654(art)!).toBeGreaterThan(packedGiftValue654(bed)!);
});
