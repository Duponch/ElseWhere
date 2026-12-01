import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {convertRwsSave} from '../src/import/rimworld/convert.ts';
import {at,parseXml} from '../src/import/rimworld/xml.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {carrierOf} from '../src/sim/rescue-state.ts';
import {animalCarrier} from '../src/sim/animal-rest-state.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';

const fixture=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');

it.each([false,true])('reprises a Core TakeToBed rescue from its actual custody (carried = %s)',carried=>{
  const save=readRwsSave(fixture),map=save.maps[0]!,rescuer=map.things.find(t=>t.id==='Human1')!,patient=map.things.find(t=>t.id==='Human2')!;
  const bed=readThing(parseXml('<thing Class="Building_Bed"><def>Bed</def><id>Bed900</id><pos>(13,0,13)</pos><stuff>WoodLog</stuff><medical>True</medical></thing>'));
  map.things.push(bed);
  const tracker=at(patient.node,'healthTracker')!;
  tracker.children.push(parseXml('<healthState>Down</healthState>'));
  at(tracker,'hediffSet/hediffs')!.children.push(parseXml('<li Class="HediffWithComps"><def>BloodLoss</def><severity>0.92</severity></li>'));
  rescuer.node.children.push(parseXml(`<jobs><curJob><def>Rescue</def><loadID>990</loadID><targetA>Thing_Human2</targetA><targetB>Thing_Bed900</targetB><playerForced>True</playerForced></curJob><curDriver Class="JobDriver_TakeToBed"><curToilIndex>${carried?6:2}</curToilIndex></curDriver></jobs>`));
  map.node.children.push(parseXml(`<reservationManager><reservations>${['Human2','Bed900'].map(target=>
    `<li><claimant>Thing_Human1</claimant><target>Thing_${target}</target><job>Job_990</job><maxPawns>1</maxPawns><stackCount>-1</stackCount></li>`).join('')}</reservations></reservationManager>`));
  if(carried){
    const cargo=parseXml('<carryTracker><innerContainer><innerList/></innerContainer></carryTracker>');
    at(cargo,'innerContainer/innerList')!.children.push({...patient.node,name:'li'});
    rescuer.node.children.push(cargo);
    map.things.splice(map.things.indexOf(patient),1);
  }
  const {world,thingIds,notes}=convertRwsSave(save,{planet:false}),rescuerId=thingIds.get('Human1'),patientId=thingIds.get('Human2'),bedId=thingIds.get('Bed900');
  const worker=world.pawns.find(p=>p.id===rescuerId)!,subject=world.pawns.find(p=>p.id===patientId)!;
  expect([...notes.tallies.get('active-jobs')!.values()]).toContainEqual(expect.objectContaining({def:'Rescue',status:'adapted'}));
  expect(notes.summary('reservations')).toMatchObject({adapted:2,dropped:0});
  expect(worker.rescue).toMatchObject({patientId,bedId,phase:carried?'carry':'approach'});
  expect(carrierOf(world,subject.id)?.id).toBe(carried?worker.id:undefined);
  expect(world.pawns.filter(p=>p.id===subject.id)).toHaveLength(1);
  const loaded=deserializeWorld(serializeWorld(world)),runtimeWorker=loaded.pawns.find(p=>p.id===worker.id)!,runtimePatient=loaded.pawns.find(p=>p.id===subject.id)!;
  for(let i=0;i<200&&runtimeWorker.rescue;i++)stepWorld(loaded);
  expect(runtimeWorker.rescue).toBeUndefined();
  expect(runtimePatient.need).toMatchObject({kind:'sleep',bedId});
  expect(validateWorld(loaded)).toEqual([]);
});

it('reprises a nested downed animal with its original handler and medical sleeping spot',()=>{
  const save=readRwsSave(fixture),map=save.maps[0]!,worker=map.things.find(t=>t.id==='Human1')!;
  map.things.push(readThing(parseXml('<thing Class="Building_Bed"><def>AnimalSleepingSpot</def><id>AnimalSleepingSpot901</id><pos>(13,0,13)</pos><medical>True</medical></thing>')));
  worker.node.children.push(parseXml(`<jobs><curJob><def>Rescue</def><targetA>Thing_Hare900</targetA><targetB>Thing_AnimalSleepingSpot901</targetB><playerForced>True</playerForced></curJob><curDriver Class="JobDriver_TakeToBed"><curToilIndex>6</curToilIndex></curDriver></jobs>`));
  worker.node.children.push(parseXml(`<carryTracker><innerContainer><innerList><li Class="Pawn"><def>Hare</def><id>Hare900</id><faction>${save.playerFaction}</faction><healthTracker><healthState>Down</healthState><hediffSet><hediffs><li Class="HediffWithComps"><def>BloodLoss</def><severity>0.92</severity></li></hediffs></hediffSet></healthTracker></li></innerList></innerContainer></carryTracker>`));
  const {world,thingIds,notes}=convertRwsSave(save,{planet:false}),doctor=world.pawns.find(p=>p.id===thingIds.get('Human1'))!;
  const animalId=thingIds.get('Hare900')!,spotId=thingIds.get('AnimalSleepingSpot901')!;
  expect([...notes.tallies.get('active-jobs')!.values()]).toContainEqual(expect.objectContaining({def:'Rescue',status:'adapted'}));
  expect(doctor.animalRescue).toMatchObject({animalId,spotId,phase:'carry'});
  expect(animalCarrier(world,animalId)?.id).toBe(doctor.id);
  const copy=deserializeWorld(serializeWorld(world)),carrier=copy.pawns.find(p=>p.id===doctor.id)!;
  for(let i=0;i<200&&carrier.animalRescue;i++)stepWorld(copy);
  expect(copy.wildlife?.animals.find(a=>a.id===animalId)?.animalRest).toMatchObject({spotId,phase:'sleep'});
  expect(validateWorld(copy)).toEqual([]);
});
