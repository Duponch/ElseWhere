import {expect,test} from 'vitest';
import {stepWorld} from '../src/sim/engine.ts';
import {validateWorld} from '../src/sim/serialization.ts';
import {patientRestReviewDue} from '../src/sim/patient-rest-review.ts';
import {layDownReviewDue541} from '../src/sim/lay-down-541.ts';
import {medicalCamp,controlledInjury} from './scenarios/health.ts';
import {fixtureBuilding} from './scenarios/deconstruction.ts';
import type {Pawn,Structure,World} from '../src/sim/types.ts';

// Declared preparation: two colonists in a 32² camp, each lying in its own
// bed. The patient recuperates from a tended bruise (Bed rest); the other one
// waits for a doctor with a fresh cut. Everything after is the real engine.
function camp(){
 const w=medicalCamp(2),patient=w.pawns[0]!,wounded=w.pawns[1]!;
 Object.assign(patient,{x:10,z:16});Object.assign(wounded,{x:20,z:16});
 const lie=(p:Pawn,bed:Structure,medical:'patient'|'bedrest')=>{p.path=[];p.state='resting';p.need={kind:'sleep',phase:'sleep',bedId:bed.id,target:{x:bed.x,z:bed.z},medical};};
 const patientBed:Structure=fixtureBuilding(w,'bed',patient.x,patient.z),woundedBed:Structure=fixtureBuilding(w,'bed',wounded.x,wounded.z);patientBed.medical=true;woundedBed.medical=true;
 controlledInjury(w,patient,'left-arm',3000,'bruise');for(const i of patient.health!.injuries)i.tended=1000;
 controlledInjury(w,wounded,'right-arm',3000,'cut');
 patient.priorities.bedrest=3;patient.priorities.patient=3;patient.priorities.doctor=3;patient.rest=100;
 wounded.priorities.patient=3;wounded.priorities.bedrest=3;wounded.rest=100;
 lie(patient,patientBed,'bedrest');lie(wounded,woundedBed,'patient');
 return {w,patient,wounded,patientBed};
}
const valid=(w:World)=>expect(validateWorld(w),`tick ${w.tick}`).toEqual([]);
const resting=(p:Pawn,bed:Structure)=>p.need?.kind==='sleep'&&p.need.medical==='bedrest'&&p.need.bedId===bed.id;

test('an awake colonist on bed rest gets up at the 211-tick review for doctoring ranked ahead of it',()=>{
 const {w,patient,wounded,patientBed}=camp();
 expect(patientRestReviewDue(w,patient)).toBe(false);
 for(let i=0;i<60&&!patient.tend;i++){stepWorld(w,1);valid(w);}
 // The engine decides after advancing the tick: the change falls on a review tick.
 expect(layDownReviewDue541(w,patient)).toBe(true);
 // Doctor (natural priority 1300) is ahead of Bed rest (1200) at equal priority.
 expect(patient.tend?.patientId).toBe(wounded.id);
 expect(resting(patient,patientBed)).toBe(false);
});

test('the same bed is a continuation: no new lying down, and an asleep or lower-priority doctor keeps resting',()=>{
 for(const variant of ['lower-priority','asleep'] as const){
  const {w,patient,patientBed}=camp();
  if(variant==='lower-priority')patient.priorities.doctor=4;else{patient.rest=50;patient.medicalSleep=true;}
  const need=patient.need,before=w.events.length;let reviews=0;
  for(let i=0;i<120;i++){stepWorld(w,1);valid(w);if(layDownReviewDue541(w,patient))reviews++;if(variant==='asleep')patient.rest=Math.min(patient.rest,50);}
  expect(reviews,variant).toBeGreaterThan(3);
  expect(resting(patient,patientBed),variant).toBe(true);
  expect(patient.need,variant).toBe(need);
  expect(patient.tend,variant).toBeFalsy();
  expect(w.events.slice(before).some(e=>e.message.includes(patient.name)&&e.message.includes('s\'allonge')),variant).toBe(false);
 }
});
