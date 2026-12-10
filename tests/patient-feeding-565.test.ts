import { expect,test } from 'vitest';
import { careCamp } from './scenarios/care.ts';
import { createMedicalRecord } from '../src/sim/injury-state.ts';
import { acquireImmuneDisease,tendImmuneDisease } from '../src/sim/immune-diseases-state.ts';
import { needsAssistedFeeding } from '../src/sim/feeding-rules.ts';
import { medicalRestNeeded,treatmentTarget } from '../src/sim/care-rules.ts';
import { stepWorld } from '../src/sim/engine.ts';
import { freshRot } from '../src/sim/food-preservation.ts';
import type { World } from '../src/sim/types.ts';
import {validateWorld as validateCurrent567,validateCampaignSchema566 as validate566,validateCampaignSchema565 as validate565} from '../src/sim/serialization.ts';
import {SCHEMA_VERSION as CURRENT567} from '../src/sim/types.ts';
// Worlds pinned to an earlier schema are checked against that schema's own contract.
const validAt567=(w:{schemaVersion:number}):string[]=>w.schemaVersion===CURRENT567?validateCurrent567(w as never):w.schemaVersion===566?validate566(w):w.schemaVersion===565?validate565(w):validateCurrent567(w as never);

// Schema 565, Core FeedPatientUtility.ShouldBeFed and JobGiver_GetFood: a
// colonist resting in bed with malaria is fed by a doctor while hungry and
// gets up by itself only once Starving, at the LayDown override review.
function malariaPatient(version:number){
 const w=careCamp();(w as {schemaVersion:number}).schemaVersion=version;const d=w.pawns[0]!,p=w.pawns[1]!;
 p.health=createMedicalRecord(w.tick);p.medicalCare='best';
 expect(acquireImmuneDisease(p.health,'malaria',1_000_000)).toBe(true);expect(tendImmuneDisease(p.health,'malaria',800)).toBe(true);
 expect(treatmentTarget(p)).toBeUndefined();expect(medicalRestNeeded(p)).toBe(true);
 const bed=w.structures.find(s=>s.kind==='bed')!;
 w.piles.push({id:w.nextId++,item:'rice',kind:'food',quantity:20,owner:{type:'ground',x:bed.x+3,z:bed.z},...freshRot('rice',w.tick)} as World['piles'][number]);
 for(let i=0;i<600&&!(p.state==='resting'&&p.need?.kind==='sleep'&&p.need.medical==='bedrest');i++)stepWorld(w);
 expect(p.need).toMatchObject({kind:'sleep',phase:'sleep',medical:'bedrest',bedId:bed.id});
 return {w,d,p};
}

test('a malaria patient in bed is one a doctor feeds; earlier worlds keep the narrower list',()=>{
 for(const version of [564,565]){
  const {w,d,p}=malariaPatient(version);
  expect(needsAssistedFeeding(p,w.schemaVersion)).toBe(version>=565);
  p.hunger=20;
  for(let i=0;i<300&&!d.feed;i++)stepWorld(w);
  if(version>=565)expect(d.feed?.patientId).toBe(p.id);else expect(d.feed).toBeFalsy();
  if(version>=565)expect(validAt567(w)).toEqual([]);
 }
});

test('without a doctor, a hungry patient waits in bed and a starving one gets up to eat',()=>{
 for(const version of [564,565]){
  const {w,d,p}=malariaPatient(version);d.priorities.doctor=0;
  p.hunger=20;
  for(let i=0;i<120;i++){stepWorld(w);expect(p.need?.kind).toBe('sleep');}
  p.hunger=0;
  for(let i=0;i<120&&p.need?.kind!=='eat';i++)stepWorld(w);
  expect(p.need?.kind).toBe(version>=565?'eat':'sleep');
  if(version>=565)expect(validAt567(w)).toEqual([]);
 }
});
