import {expect,test} from 'vitest';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {carrierOf} from '../src/sim/rescue-state.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {mirroredHumanPetMotion415} from '../src/sim/animal-rescue-ledger-415.ts';
import {SCHEMA_VERSION,type World} from '../src/sim/types.ts';
import {damageStructure} from '../src/sim/thing-damage.ts';
import {createAnimalMedicalRecord256} from '../src/sim/animal-clinical-age-v256.ts';
import {BLOOD_UNIT} from '../src/sim/injury-rules.ts';
import {reconcileAnimalHealth} from '../src/sim/wildlife-health.ts';
import {animalHaulingCamp459} from './scenarios/animal-hauling-v459.ts';
import {controlledInjury} from './scenarios/health.ts';
import {asNumberOnly,asOldSchema} from './scenarios/old-schema.ts';

function trainedCamp(){
  const f=animalHaulingCamp459(),{animal,handler,world}=f;
  animal.training={revision:1,sinceCore:0,lastLocalCore:0,nextDecayCore:720000,tamenessWanted:true,masterId:handler.id,
    followDrafted407:true,obedience:{steps:3,learned:true,wanted:true},release:{steps:2,learned:true,wanted:true},
    rescue:{steps:2,learned:true,wanted:true}};
  handler.priorities.handle=0;
  return f;
}
function until(w:World,condition:()=>boolean){
  for(let i=0;i<220&&!condition();i++)stepWorld(w);
  expect(condition(),JSON.stringify({tick:w.tick,patients:w.pawns.map(p=>[p.id,p.state,p.x,p.z,p.need?.kind]),
    pets:w.wildlife?.animals.map(a=>[a.id,a.state,a.x,a.z,a.nextDecision,a.path.length,a.training?.rescue]),rescues:w.wildlife?.petRescues415})).toBe(true);
}

test('releasing a trained animal widens the radius of actual defense, and recall leaves it domestic',()=>{
  const {world:w,animal:a,handler:p}=trainedCamp();
  const enemy={...structuredClone(p),id:w.nextId++,name:'Assaillant',x:22,z:12,bedId:null,faction:'outlaws' as const};
  w.pawns.push(enemy);
  expect(applyCommand(w,{type:'draft',pawnIds:[p.id],enabled:true}).ok).toBe(true);
  stepWorld(w);
  expect(a.defendMaster415).toBeUndefined();
  expect(applyCommand(w,{type:'release-trained-animals',pawnId:p.id,enabled:true}).ok).toBe(true);
  until(w,()=>a.defendMaster415===enemy.id);
  until(w,()=>!!enemy.health?.injuries.length||enemy.state==='downed');
  expect(a.domestic).toBeDefined();
  expect(applyCommand(w,{type:'release-trained-animals',pawnId:p.id,enabled:false}).ok).toBe(true);
  expect(a.defendMaster415).toBeUndefined();
  expect(p.animalsReleased415).toBeUndefined();
});

test('a trained rescuer carries the original person into a real bed and resumes an active carry from a save',()=>{
  const {world,handler:patient,animal,bedId}=trainedCamp();
  let w=world;
  const bed=w.structures.find(s=>s.id===bedId)!;
  bed.medical=true;patient.bedId=null;
  Object.assign(patient,{x:19,z:12});
  controlledInjury(w,patient,'left-leg',30000);
  controlledInjury(w,patient,'right-leg',30000);
  expect(patient.state).toBe('downed');
  until(w,()=>w.wildlife?.petRescues415?.[0]?.phase==='carry');
  expect(carrierOf(w,patient.id)?.id).toBe(animal.id);
  expect(validateWorld(w),JSON.stringify({tick:w.tick,phase:w.phaseCore297,delay:patient.moveCooldown,
    patient:patient.motion,animal:animal.motion,exact:mirroredHumanPetMotion415(w,patient.id,patient.motion)})).toEqual([]);
  const carried=serializeWorld(w);
  const historical=asOldSchema(carried,414);
  expect(serializeWorld(deserializeWorld(historical))).toBe(asNumberOnly(historical,414));
  const future=JSON.parse(historical);
  future.wildlife.petRescues415=structuredClone(w.wildlife!.petRescues415);
  expect(()=>deserializeWorld(JSON.stringify(future))).toThrow(/414/);
  const interrupted=deserializeWorld(carried),lostBed=interrupted.structures.find(s=>s.id===bedId)!;
  expect(damageStructure(interrupted,lostBed,100000,'bomb')).toBe(true);
  expect(interrupted.wildlife?.petRescues415).toBeUndefined();
  expect(interrupted.pawns.find(q=>q.id===patient.id)).toMatchObject({motion:null,moveCooldown:0});
  expect(validateWorld(interrupted)).toEqual([]);
  w=deserializeWorld(carried);
  expect(serializeWorld(w)).toBe(carried);
  const samePatient=w.pawns.find(p=>p.id===patient.id)!;
  until(w,()=>samePatient.need?.kind==='sleep'&&samePatient.need.bedId===bed.id);
  expect(w.wildlife?.petRescues415).toBeUndefined();
  expect(w.pawns.filter(p=>p.id===patient.id)).toHaveLength(1);
  expect(samePatient).toMatchObject({x:bed.x,z:bed.z,moveCooldown:0,need:{phase:'sleep',bedId:bed.id}});
  expect(deserializeWorld(serializeWorld(w)).schemaVersion).toBe(SCHEMA_VERSION);
});

test('a trained pet finishes its owned wander before looking for a nearby patient',()=>{
  const {world:w,handler:patient,animal,bedId}=trainedCamp();
  w.structures.find(s=>s.id===bedId)!.medical=true;patient.bedId=null;
  Object.assign(patient,{x:19,z:12});
  controlledInjury(w,patient,'left-leg',30000);controlledInjury(w,patient,'right-leg',30000);
  expect(patient.state).toBe('downed');
  const destination={x:animal.x+3,z:animal.z};
  animal.wander!.job={kind:'goto',destination};
  animal.path=Array.from({length:3},(_,i)=>({x:animal.x+i+1,z:animal.z}));
  animal.state='moving';animal.nextDecision=w.tick;
  stepWorld(w);
  expect(w.wildlife?.petRescues415).toBeUndefined();
  expect(animal.wander!.job).toEqual({kind:'goto',destination});
  until(w,()=>!!w.wildlife?.petRescues415?.[0]);
  expect(w.wildlife?.petRescues415?.[0]).toMatchObject({animalId:animal.id,patientId:patient.id});
});

test('a trained rescuer can take a downed colony animal to an animal bed',()=>{
  const {world:w,animal:rescuer,spotId}=trainedCamp();
  const spot=w.structures.find(s=>s.id===spotId)!;
  spot.medical=true;delete rescuer.domestic!.bedId;
  const patient={...structuredClone(rescuer),id:w.nextId++,x:19,z:12};
  delete patient.training;
  patient.health=createAnimalMedicalRecord256(w,patient);
  patient.health.bloodLoss=Math.round(BLOOD_UNIT*.7);
  w.wildlife!.animals.push(patient);
  reconcileAnimalHealth(w,patient);
  expect(patient.state).toBe('downed');
  until(w,()=>patient.animalRest?.phase==='sleep'&&patient.animalRest.spotId===spot.id);
  expect([patient.x,patient.z]).toEqual([spot.x,spot.z]);
  expect(w.wildlife?.petRescues415).toBeUndefined();
  expect(validateWorld(w)).toEqual([]);
});
