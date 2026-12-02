import {adultAgeTicks} from '../src/sim/animal-life.ts';
import {readFileSync} from 'node:fs';
import {ImportContext} from '../src/import/rimworld/convert.ts';
import {importPodFlight421} from '../src/import/rimworld/import-pod-flights-421.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {readRwsSave} from '../src/import/rimworld/rws-save.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import type {WildAnimal} from '../src/sim/wildlife-state.ts';
import {describe,expect,it} from 'vitest';
import {createWorld,applyCommand,deserializeWorld,serializeWorld,stepWorld,validateWorld} from '../src/sim/index.ts';
import {constructionRecipe,constructionSkillRequired} from '../src/sim/construction-materials.ts';
import {footprintCells} from '../src/sim/definitions.ts';
import {newBuildingFuel,FUEL_UNIT_TICKS} from '../src/sim/fuel.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {generatePlanet,planetHomeInput} from '../src/sim/planet-generation.ts';
import {podLauncherPort409} from '../src/sim/transport-pod-content-409.ts';
import {podDistance409,podFuelCost409,podTravelMacroTicks409} from '../src/sim/transport-flight-409.ts';
import {roofKindAt} from '../src/sim/roof-rules.ts';
import {researchParentProjects} from '../src/sim/research-prerequisites.ts';
import {GroupCampaignRuntime256} from '../src/sim/group-campaign-runtime-256.ts';
import {GroupCaravanPhysical256} from '../src/sim/group-caravan-physical-256.ts';
import {createGroupCampaignGeometry256} from '../src/sim/group-campaign-geometry-256.ts';
import {initialWorldRegistry} from '../src/sim/world-map-context.ts';
import {SCHEMA_VERSION,type Structure} from '../src/sim/types.ts';
import {asOldSchema,numberOnlyWorld,withoutHumanLeather422} from './scenarios/old-schema.ts';

function camp(){
  const world=createWorld(438,20,20),pawn=world.pawns[0]!;
  world.structures=[];world.resources=[];world.jobs=[];
  world.tiles=world.tiles.map(()=>({terrain:'grass'}));
  world.planet=generatePlanet(438,planetHomeInput(world),world.tick);
  initialWorldRegistry(world);
  world.worldMaps!.sites[0]!.tile=world.planet.homeTile;
  Object.assign(pawn,{x:10,z:10,state:'idle',path:[],hunger:100,rest:100,bedId:null});
  const launcher:Structure={id:world.nextId++,kind:'pod-launcher',x:10,z:8,orientation:2,footprint:'standard',material:'steel',fuel:newBuildingFuel('pod-launcher')};
  const cell=podLauncherPort409(launcher);
  const pod:Structure={id:world.nextId++,kind:'transport-pod',...cell,orientation:0,footprint:'standard',material:'steel'};
  world.structures.push(launcher,pod);
  Object.assign(pawn,{x:pod.x,z:pod.z+1});
  return {world,pawn,launcher,pod,cell};
}

describe('Core transport pods',()=>{
  it('imports a Core flight with a referenced passenger and deep cargo, atomically',()=>{
    const {world}=camp(),planet=world.planet!,tile=planet.homeTile,faction='Faction_1';
    const fixture=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8'));
    const map={...fixture.maps[0]!,width:world.width,height:world.height,parent:'WorldObject_3'};
    const game=parseXml(`<game><world><worldPawns><pawnsAlive><li>
      <def>Human</def><id>Human54</id><faction>${faction}</faction>
      <name><first>Lou</first><last>Dupin</last></name>
      <ageTracker><ageBiologicalTicks>90000000</ageBiologicalTicks></ageTracker>
    </li></pawnsAlive></worldPawns></world></game>`);
    const context=new ImportContext({...fixture,playerFaction:faction,game,maps:[map]},map,world,new ImportNotes(),true);
    const flightSource=(def:string)=>parseXml(`<li Class="TravellingTransporters">
      <def>TravellingTransporters</def><faction>${faction}</faction><initialTile>${tile},0</initialTile>
      <destinationTile>${tile},0</destinationTile><traveledPct>0.625</traveledPct>
      <arrivalAction Class="TransportersArrivalAction_LandInSpecificCell">
        <mapParent>WorldObject_3</mapParent><cell>(14,0,5)</cell>
      </arrivalAction><pods><li><innerContainer><innerList>
        <li><def>${def}</def><id>Cargo54</id><stackCount>17</stackCount></li>
      </innerList></innerContainer><savePawnsWithReferenceMode>True</savePawnsWithReferenceMode>
      <tmpSavedPawns><li>Thing_Human54</li></tmpSavedPawns></li></pods>
    </li>`);
    const next=world.nextId;
    expect(importPodFlight421(context,flightSource('UnknownSyntheticDef'))).toMatch(/fret/);
    expect(world.nextId).toBe(next);
    expect(context.thingIds.size).toBe(0);
    expect(importPodFlight421(context,flightSource('Gold'))).toBeUndefined();
    const flight=world.podFlights409![0]!,id=context.thingIds.get('Human54');
    expect(flight.arrival).toEqual({kind:'land',tile,cell:{x:14,z:14}});
    expect(flight.arrivesAt-world.tick).toBe(podTravelMacroTicks409(planet,tile,tile,0.625)+11);
    expect(flight.contents.people[0]).toMatchObject({id});
    expect(world.pawns.some(p=>p.id===id)).toBe(false);
    const save=serializeWorld(world),restored=deserializeWorld(save);
    expect(serializeWorld(restored)).toBe(save);
    stepWorld(restored,flight.arrivesAt-world.tick);
    expect(restored.podFlights409).toBeUndefined();
    expect(restored.pawns.find(p=>p.id===id)).toBeDefined();
    expect(restored.piles.find(p=>p.id===context.thingIds.get('Cargo54'))).toMatchObject({item:'gold',quantity:17});
    expect(validateWorld(restored)).toEqual([]);
  });

  it('resumes an animal carried by a hauler before boarding a linked pod',()=>{
    const {world,pod,pawn}=camp();
    world.pawns=[pawn];pawn.x=7;pawn.z=5;pawn.priorities.haul=1;
    const goat:WildAnimal={id:world.nextId++,species:'goat',sex:'male',ageTicks:adultAgeTicks('goat'),x:3,z:4,
      food:.5,rest:1,nextDecision:world.tick+100,path:[],state:'idle',
      domestic:{since:world.tick,care:'herbal',tameness:5,nextDecay:world.tick+4500}};
    world.wildlife={profile:'temperate-hares-v1',rng:1,animals:[goat],eatenPlants:0,eatenNutrition:0,eatenItems:0};
    expect(validateWorld(world)).toEqual([]);
    expect(applyCommand(world,{type:'pod-queue410',podId:pod.id,target:{kind:'animal',id:goat.id}}).ok).toBe(true);
    for(let i=0;i<240&&pawn.animalRescue?.phase!=='carry';i++)stepWorld(world);
    expect(pawn.animalRescue).toMatchObject({phase:'carry',animalId:goat.id,spotId:pod.id,transportPod421:true});
    expect(goat).toMatchObject({x:pawn.x,z:pawn.z});
    const save=serializeWorld(world),restored=deserializeWorld(save);
    expect(serializeWorld(restored)).toBe(save);
    expect(()=>deserializeWorld(save.replace(`"schemaVersion":${SCHEMA_VERSION}`,'"schemaVersion":420'))).toThrow();
    for(let i=0;i<280&&restored.podLoadOrders410;i++)stepWorld(restored);
    expect(restored.podLoadOrders410).toBeUndefined();
    expect(restored.wildlife?.animals).toEqual([]);
    expect(restored.structures.find(s=>s.id===pod.id)?.podContents409?.animals).toMatchObject([{id:goat.id,species:'goat'}]);
    expect(validateWorld(restored)).toEqual([]);
  });

  it('resumes a real pickup and delivery after loading the queued order from disk',()=>{
    const {world,pod,pawn}=camp();
    world.pawns=[pawn];pawn.x=6;pawn.z=5;pawn.priorities.haul=1;
    addMaterial(world,'steel',5,{type:'ground',x:3,z:4},'steel');
    const stack=world.piles.find(p=>p.item==='steel'&&p.owner.type==='ground'&&p.owner.x===3)!;
    expect(applyCommand(world,{type:'pod-queue410',podId:pod.id,target:{kind:'item',id:stack.id},quantity:3}).ok).toBe(true);
    for(let i=0;i<240&&pawn.haul?.phase!=='deliver';i++)stepWorld(world);
    expect(pawn.haul).toMatchObject({phase:'deliver',quantity:3,destination:{type:'transport-pod410',structureId:pod.id}});
    const actual=serializeWorld(world),restored=deserializeWorld(actual);
    expect(()=>deserializeWorld(withoutHumanLeather422(actual).replace(`"schemaVersion":${SCHEMA_VERSION}`,'"schemaVersion":409'))).toThrow(/version409/);
    for(let i=0;i<240&&restored.podLoadOrders410;i++)stepWorld(restored);
    expect(restored.podLoadOrders410).toBeUndefined();
    expect(restored.structures.find(s=>s.id===pod.id)?.podContents409?.piles).toMatchObject([{item:'steel',quantity:3}]);
    expect(restored.piles.find(p=>p.id===stack.id)?.quantity).toBe(2);
    expect(validateWorld(restored)).toEqual([]);
  });

  it('walks an ordered passenger to the capsule from outside touch range',()=>{
    const {world,pod,pawn}=camp();
    pawn.x=5;pawn.z=5;
    expect(applyCommand(world,{type:'pod-queue410',podId:pod.id,target:{kind:'human',id:pawn.id}}).ok).toBe(true);
    for(let i=0;i<240&&world.podLoadOrders410;i++)stepWorld(world);
    expect(world.podLoadOrders410).toBeUndefined();
    expect(world.pawns.some(p=>p.id===pawn.id)).toBe(false);
    expect(world.structures.find(s=>s.id===pod.id)?.podContents409?.people.map(p=>p.id)).toEqual([pawn.id]);
    expect(serializeWorld(deserializeWorld(serializeWorld(world)))).toBe(serializeWorld(world));
  });

  it.each([407,408,409])('normalizes old schema %s explicitly and keeps the base payload',version=>{
    const {world,pod,pawn}=camp();
    expect(applyCommand(world,{type:'pod-queue410',podId:pod.id,target:{kind:'human',id:pawn.id}}).ok).toBe(true);
    const fixture=asOldSchema(serializeWorld(world),version);
    const restored=deserializeWorld(fixture);
    expect(restored.schemaVersion).toBe(SCHEMA_VERSION);
    expect(restored.podLoadOrders410).toBeUndefined();
    expect(restored.structures.some(s=>s.id===pod.id)).toBe(version>=409);
  });

  it('uses the reflected port, Core recipes and research and a number-only 408 migration',()=>{
    const world=createWorld(438,20,20);
    const old=asOldSchema(serializeWorld(world),408);
    expect(serializeWorld(deserializeWorld(old))).toBe(serializeWorld(numberOnlyWorld(JSON.parse(old))));
    const {launcher,pod,cell}=camp();
    expect(cell).toEqual({x:11,z:8});
    expect(footprintCells(launcher)).toEqual([{x:10,z:8},{x:10,z:7}]);
    expect(constructionRecipe(launcher)).toMatchObject({coreWork:3000,ingredients:[{item:'steel',quantity:50},{item:'component',quantity:1}]});
    expect(constructionRecipe(pod)).toMatchObject({coreWork:1600,ingredients:[{item:'steel',quantity:60},{item:'component',quantity:1}]});
    expect(constructionSkillRequired(pod.kind)).toBe(6);
    expect(researchParentProjects('transport-pods',409)).toEqual(['microelectronics','biofuel-refining','machining']);
    expect(()=>deserializeWorld(withoutHumanLeather422(serializeWorld(camp().world)).replace(`"schemaVersion":${SCHEMA_VERSION}`,'"schemaVersion":408'))).toThrow(/version408/);
  });

  it('preserves a partial stack and a passenger with his original clothes through launch, reload and arrival',()=>{
    const {world,pawn,pod,launcher}=camp(),home=world.planet!.homeTile;
    const ground={type:'ground' as const,x:pawn.x+1,z:pawn.z};
    addMaterial(world,'steel',5,ground,'steel');
    const stack=world.piles.find(p=>p.item==='steel'&&p.owner.type==='ground'&&p.owner.x===ground.x)!;
    addMaterial(world,'apparel',1,{type:'apparel',pawnId:pawn.id},'cloth-tuque');
    const hat=world.piles.find(p=>p.item==='cloth-tuque')!;
    const load=(target:{kind:'item'|'human';id:number},quantity?:number)=>applyCommand(world,{type:'pod-load409',podId:pod.id,pawnId:pawn.id,target,...quantity?{quantity}:{}});
    expect(load({kind:'item',id:stack.id},2).ok).toBe(true);
    expect(stack.quantity).toBe(3);
    const originalId=pod.podContents409!.piles[0]!.id;
    expect(load({kind:'human',id:pawn.id}).ok).toBe(true);
    expect(world.pawns.some(p=>p.id===pawn.id)).toBe(false);
    expect(world.piles.some(p=>p.id===hat.id)).toBe(false);
    expect(validateWorld(world)).toEqual([]);
    const choice={type:'pod-launch409' as const,podIds:[pod.id],arrival:{kind:'land' as const,tile:home,cell:{x:14,z:14}}};
    expect(applyCommand(world,choice).ok).toBe(false);
    launcher.fuel!.ticks=150*FUEL_UNIT_TICKS;
    expect(applyCommand(world,choice).ok).toBe(true);
    expect(launcher.fuel!.ticks).toBe(149*FUEL_UNIT_TICKS);
    expect(world.structures.some(s=>s.id===pod.id)).toBe(false);
    const loaded=deserializeWorld(serializeWorld(world));
    const flight=loaded.podFlights409![0]!;
    expect(flight.contents.people.map(p=>p.id)).toEqual([pawn.id]);
    stepWorld(loaded,flight.arrivesAt-loaded.tick);
    expect(loaded.podFlights409).toBeUndefined();
    const passenger=loaded.pawns.find(p=>p.id===pawn.id)!;
    expect(Math.hypot(passenger.x-14,passenger.z-14)).toBeLessThanOrEqual(5);
    expect(loaded.piles.find(p=>p.id===hat.id)?.owner).toEqual({type:'apparel',pawnId:pawn.id});
    expect(loaded.piles.find(p=>p.id===originalId)).toMatchObject({quantity:2,owner:{type:'ground'}});
    expect(validateWorld(loaded)).toEqual([]);
  });

  it('counts air distance in traversed Core tiles and spends exactly 2.25 units per tile',()=>{
    const {world}=camp(),planet=world.planet!,home=planet.homeTile;
    if(planet.revision===3)throw Error('Expected small fixture planet');
    const nearby=planet.tiles[home]!.neighbours[0]!;
    expect(podDistance409(planet,home,nearby)).toBe(1);
    expect(podFuelCost409(1)).toBe(2.25);
    expect(podFuelCost409(66)).toBe(148.5);
  });

  it('lands in the selected room through thin roof while avoiding thick roof',()=>{
    const {world,pod,launcher,pawn}=camp(),tile=world.planet!.homeTile;
    const inside={x:15,z:14},thick={x:14,z:14};
    for(let z=13;z<=15;z++)for(let x=13;x<=16;x++){
      if(z===14&&(x===14||x===15))continue;
      world.structures.push({id:world.nextId++,kind:'wall',x,z,material:'wood',orientation:0,footprint:'standard'});
    }
    const index=(c:{x:number;z:number})=>c.z*world.width+c.x;
    world.roofing={constructed:[],build:[],remove:[],cursor:0,natural:{thin:[index(inside)],thick:[index(thick)]}};
    expect(applyCommand(world,{type:'pod-load409',podId:pod.id,pawnId:pawn.id,target:{kind:'human',id:pawn.id}}).ok).toBe(true);
    launcher.fuel!.ticks=150*FUEL_UNIT_TICKS;
    expect(applyCommand(world,{type:'pod-launch409',podIds:[pod.id],arrival:{kind:'land',tile,cell:thick}}).ok).toBe(true);
    const flight=world.podFlights409![0]!;
    stepWorld(world,flight.arrivesAt-world.tick);
    expect(world.podFlights409).toBeUndefined();
    expect(world.pawns.find(p=>p.id===pawn.id)).toMatchObject(inside);
    expect(roofKindAt(world,index(inside))).toBeUndefined();
  });

  it('creates a registered caravan with the original carried owner at the destination',()=>{
    const {world,pawn,pod,launcher}=camp(),planet=world.planet!;
    if(planet.revision===3)throw Error('Expected small fixture planet');
    const tile=planet.tiles[planet.homeTile]!.neighbours.find(id=>planet.tiles[id]!.biome!=='ocean')!;
    expect(tile).toBeDefined();
    expect(applyCommand(world,{type:'pod-load409',podId:pod.id,pawnId:pawn.id,target:{kind:'human',id:pawn.id}}).ok).toBe(true);
    launcher.fuel!.ticks=150*FUEL_UNIT_TICKS;
    expect(applyCommand(world,{type:'pod-launch409',podIds:[pod.id],arrival:{kind:'caravan',tile}}).ok).toBe(true);
    expect(launcher.fuel!.ticks).toBe(150*FUEL_UNIT_TICKS-1350);
    const flight=world.podFlights409![0]!,priorAge=pawn.age!.biologicalTicks;
    const runtime=new GroupCampaignRuntime256(createGroupCampaignGeometry256(world),new GroupCaravanPhysical256());
    runtime.bootstrap(world);
    stepWorld(world,flight.arrivesAt-world.tick,undefined,runtime);
    expect(world.podFlights409).toBeUndefined();
    const caravan=world.worldGroups!.groups[0]!.state;
    expect(caravan).toMatchObject({tile,phase:'at-site',members:[{id:pawn.id}]});
    if('members' in caravan){
      expect(caravan.members[0]!.age!.biologicalTicks).toBe(priorAge+flight.arrivesAt-flight.launchedAt);
      expect(caravan.members[0]!.hunger).toBeLessThan(100);
      expect(caravan.members[0]!.rest).toBeLessThan(100);
    }
    expect(deserializeWorld(serializeWorld(world)).worldGroups!.groups[0]!.state).toEqual(caravan);
  });
});
