import {expect,test} from 'vitest';
import {stepWorld} from '../src/sim/engine.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {createAnimalMedicalRecord256} from '../src/sim/animal-clinical-age-v256.ts';
import {BLOOD_UNIT} from '../src/sim/injury-rules.ts';
import {reconcileAnimalHealth} from '../src/sim/wildlife-health.ts';
import {animalSpotAvailable} from '../src/sim/animal-rest.ts';
import {MAX_INGEST_COUNT,ITEM_DEFINITIONS} from '../src/sim/items.ts';
import {animalFeedQuantity} from '../src/sim/animal-feeding-rules.ts';
import {animalHaulingCamp459} from './scenarios/animal-hauling-v459.ts';
import {constructFreshInitialWildAnimal256} from '../src/sim/initial-animal-constructor-256.ts';
import {INITIAL_ANIMAL_FACTS_256} from '../src/sim/initial-animal-data-256.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {TAMENESS_DECAY} from '../src/sim/animal-handling.ts';
import {carryStackLimit379} from '../src/sim/carry-quantity-379.ts';
import {addMaterial,refreshStock} from '../src/sim/materials.ts';
import {fixtureBuilding} from './scenarios/deconstruction.ts';
import {asNumberOnly,asOldSchema} from './scenarios/old-schema.ts';
import type {Structure,World} from '../src/sim/types.ts';
import type {WildAnimal} from '../src/sim/wildlife-state.ts';

/* Four states found by replaying the imported witness Yes (9 December 2026),
 * each of them impossible to save:
 * - a trained rescuer walking to its bed started a rescue and kept its rest;
 * - the animal it carried held a copy of the carrier's edge, refused as its own;
 * - an animal lying on its spot lost it whenever another animal crossed the cell,
 *   so a downed duck was rescued again and again;
 * - a doctor took 80 hay in hand for a starving thrumbo: the save refused more
 *   than 75, and Core's hands hold 75 (the job may ask for more). */

function trainedCamp(){
  const f=animalHaulingCamp459(),{animal,handler,world}=f;
  animal.training={revision:1,sinceCore:0,lastLocalCore:0,nextDecayCore:720000,tamenessWanted:true,masterId:handler.id,
    obedience:{steps:3,learned:true,wanted:true},release:{steps:2,learned:true,wanted:true},rescue:{steps:2,learned:true,wanted:true}};
  handler.priorities.handle=0;
  return f;
}
function downedCompanion(w:World,rescuer:WildAnimal,x:number,z:number):WildAnimal {
  const patient={...structuredClone(rescuer),id:w.nextId++,x,z};
  delete patient.training;delete patient.domestic!.bedId;delete patient.mapBed;delete patient.animalRest;delete patient.motion;patient.path=[];patient.state='idle';patient.rest=1;
  patient.health=createAnimalMedicalRecord256(w,patient);patient.health.bloodLoss=Math.round(BLOOD_UNIT*.7);
  w.wildlife!.animals.push(patient);reconcileAnimalHealth(w,patient);
  expect(patient.state).toBe('downed');
  return patient;
}
const valid=(w:World,label:string)=>{expect(validateWorld(w),`${label} tick ${w.tick}`).toEqual([]);const raw=serializeWorld(w);expect(serializeWorld(deserializeWorld(raw))).toBe(raw);};

test('every tick of an animal carried by a trained rescuer can be saved and reloaded',()=>{
  const {world:w,animal:rescuer,spotId}=trainedCamp();
  w.structures.find(s=>s.id===spotId)!.medical=true;delete rescuer.domestic!.bedId;
  const patient=downedCompanion(w,rescuer,19,12);
  let carried=0,moved=0;
  for(let n=0;n<260&&!patient.animalRest;n++){
    stepWorld(w);valid(w,'rescue');
    if(w.wildlife?.petRescues415?.[0]?.phase==='carry'){carried++;if(patient.motion)moved++;expect([patient.x,patient.z]).toEqual([rescuer.x,rescuer.z]);}
  }
  expect(patient.animalRest).toEqual({spotId,phase:'sleep'});
  expect(carried).toBeGreaterThan(3);expect(moved).toBeGreaterThan(0);
  expect(patient.motion).toBeUndefined();expect(w.wildlife?.petRescues415).toBeUndefined();
});

test('a rescuer walking to its bed starts no rescue; lying, it starts at its 211-tick review and its own rest ends',()=>{
  const {world:w,animal:rescuer,spotId}=trainedCamp();
  const own=w.structures.find(s=>s.id===spotId)!,clinic=fixtureBuilding(w,'animal-sleeping-spot',20,19) as Structure;clinic.medical=true;
  rescuer.rest=.1;
  for(let n=0;n<40&&rescuer.animalRest?.phase!=='travel';n++)stepWorld(w);
  expect(rescuer.animalRest).toEqual({spotId:own.id,phase:'travel'});
  const patient=downedCompanion(w,rescuer,19,12);
  let lyingSince:number|undefined;
  for(let n=0;n<400&&!w.wildlife?.petRescues415;n++){
    stepWorld(w);valid(w,'rest');
    if(rescuer.animalRest?.phase==='travel')expect(w.wildlife?.petRescues415).toBeUndefined();
    if(rescuer.animalRest?.phase==='sleep')lyingSince??=w.tick;
  }
  expect(lyingSince).toBeDefined();
  expect(w.wildlife?.petRescues415?.[0]).toMatchObject({animalId:rescuer.id,patientId:patient.id});
  // One review per 211 Core ticks: at most 22 local ticks after lying down.
  expect(w.tick-lyingSince!).toBeLessThanOrEqual(22);
  expect(rescuer.animalRest).toBeUndefined();expect(rescuer.state).not.toBe('sleeping');
  for(let n=0;n<300&&!patient.animalRest;n++){stepWorld(w);valid(w,'carry');}
  expect(patient.animalRest).toEqual({spotId:clinic.id,phase:'sleep'});
});

test('an animal lying on its spot keeps it when another animal crosses the cell',()=>{
  const {world:w,animal:sleeper,spotId}=trainedCamp();
  const spot=w.structures.find(s=>s.id===spotId)!;delete sleeper.training;
  sleeper.rest=.1;
  for(let n=0;n<120&&sleeper.animalRest?.phase!=='sleep';n++)stepWorld(w);
  expect(sleeper.animalRest).toEqual({spotId,phase:'sleep'});
  const passer={...structuredClone(sleeper),id:w.nextId++,x:spot.x,z:spot.z,state:'idle' as const,rest:1};
  delete passer.animalRest;delete passer.domestic!.bedId;delete passer.mapBed;delete passer.motion;passer.path=[];
  w.wildlife!.animals.push(passer);
  expect(animalSpotAvailable(w,spot,sleeper)).toBe(true);
  expect(animalSpotAvailable(w,spot,passer)).toBe(false);
  for(let n=0;n<30;n++){stepWorld(w);passer.x=spot.x;passer.z=spot.z;passer.path=[];delete passer.motion;passer.state='idle';
    expect(sleeper.animalRest,`tick ${w.tick}`).toEqual({spotId,phase:'sleep'});expect(sleeper.state).toBe('sleeping');}
  // Before 563 the passer-by ended the rest: the rule is kept for older saves.
  const old=deserializeWorld(serializeWorld(w));(old as {schemaVersion:number}).schemaVersion=562;
  expect(animalSpotAvailable(old,old.structures.find(s=>s.id===spotId)!,old.wildlife!.animals.find(a=>a.id===sleeper.id)!)).toBe(false);
});

test('a doctor asked for more hay than hands can hold carries 75 of it, and every tick of the feeding saves',()=>{
  expect(ITEM_DEFINITIONS.hay.maxIngest).toBe(200);expect(MAX_INGEST_COUNT).toBeGreaterThanOrEqual(200);
  const {world:w,handler:doctor,animal:dog}=animalHaulingCamp459();
  doctor.priorities.handle=0;doctor.priorities.doctor=1;w.wildlife!.animals=w.wildlife!.animals.filter(a=>a!==dog);
  // One declared tame thrumbo from the ordinary constructor, starving and downed by blood loss.
  const made=constructFreshInitialWildAnimal256({fact:INITIAL_ANIMAL_FACTS_256.Thrumbo,id:w.nextId,cell:{x:16,z:12},tick:w.tick,random:new WorldGenerationRandom(w.seed+7)});
  if(made.status!=='ready')throw Error('Declared thrumbo construction blocked: '+made.reason);
  const patient=made.animal;w.nextId++;
  patient.domestic={since:w.tick,care:'herbal',tameness:5,nextDecay:w.tick+TAMENESS_DECAY};
  patient.health??=createAnimalMedicalRecord256(w,patient);patient.health.bloodLoss=Math.round(BLOOD_UNIT*.7);patient.food=0;
  w.wildlife!.animals.push(patient);reconcileAnimalHealth(w,patient);expect(patient.state).toBe('downed');
  w.piles=w.piles.filter(p=>p.kind!=='food'); // hay is the only ration of this camp
  addMaterial(w,'food',144,{type:'ground',x:9,z:12},'hay');refreshStock(w);
  const source=w.piles.find(p=>p.item==='hay')!;
  // Core WillIngestStackCountOf: the count for the wanted nutrition; hay sets no maxNumToIngestAtOnce.
  const asked=animalFeedQuantity(patient,{item:'hay'},144);
  expect(asked).toBeGreaterThan(75);expect(carryStackLimit379(w,doctor,'hay')).toBe(75);
  valid(w,'before');
  for(let n=0;n<600&&!doctor.animalFeed;n++){stepWorld(w);valid(w,'idle');}
  expect(doctor.animalFeed,JSON.stringify({state:doctor.state,rescue:doctor.animalRescue,care:doctor.animalCare,patient:[patient.state,patient.x,patient.z,patient.animalRest]})).toMatchObject({animalId:patient.id,sourcePileId:source.id,phase:'pickup'});
  expect(doctor.animalFeed!.quantity).toBeGreaterThan(75);
  for(let n=0;n<400&&doctor.animalFeed?.phase==='pickup';n++){stepWorld(w);valid(w,'pickup');}
  // Core Pawn_CarryTracker.TryStartCarry: the hands take MaxStackSpaceEver, the rest stays on the ground.
  expect(doctor.animalFeed).toMatchObject({quantity:75,phase:'deliver'});
  expect(w.piles.find(p=>p.id===doctor.animalFeed!.carryPileId)).toMatchObject({item:'hay',quantity:75,owner:{type:'pawn',pawnId:doctor.id}});
  expect(source.quantity).toBe(69);
  const before=patient.food;
  for(let n=0;n<600&&doctor.animalFeed;n++){stepWorld(w);valid(w,'feed');}
  expect(doctor.animalFeed).toBeUndefined();expect(w.wildlife!.eatenItems).toBe(75);
  expect(patient.food).toBeGreaterThan(before+75*.05*.8);
  const raw=serializeWorld(w);expect(serializeWorld(deserializeWorld(asOldSchema(raw,562)))).toBe(asNumberOnly(raw,562));
});
