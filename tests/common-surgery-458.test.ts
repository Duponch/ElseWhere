import {expect,it} from 'vitest';
import {surgeryCamp} from './helpers/surgery-v192.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {surgeryProposal} from '../src/sim/surgery.ts';
import {validSurgeryRequestShape,validSurgeryTaskShape} from '../src/sim/surgery-save.ts';
import {surgeryRequestReason,surgeryWorkFor405} from '../src/sim/surgery-rules.ts';
import {blockedCells,reachableCells} from '../src/sim/pathfinding.ts';
import {lyingPatient,patientClaimed} from '../src/sim/care-access.ts';
import {reservedSource} from '../src/sim/materials.ts';
import {validDeathThoughtsShape} from '../src/sim/death-thoughts-save.ts';
import {healthSurgeryView,requestInspectedCommonSurgery458} from '../src/ui/health-inspection.ts';
import {SnapshotEncoder,SnapshotDecoder} from '../src/bridge/snapshots.ts';
import {SCHEMA_VERSION,type World} from '../src/sim/types.ts';
import type {CommonSurgery458} from '../src/sim/common-surgery-458.ts';

const units=(w:World)=>w.piles.reduce((n,p)=>n+(p.kind==='medicine'?p.quantity:0),0);
function fixture(operation:CommonSurgery458='anesthetize',item:'medicine'|'herbal-medicine'='medicine'){
 const c=surgeryCamp(item),w=c.world,doctor=w.pawns.find(p=>p.id===c.doctorId)!,patient=w.pawns.find(p=>p.id===c.patientId)!,observer=w.pawns.find(p=>p.id===c.helperId)!;
 delete patient.health!.infections;
 for(const p of w.pawns){delete p.traits;delete p.background;}
 const result=applyCommand(w,{type:'surgery-common',pawnId:patient.id,part:'torso',operation});expect(result.ok,result.reason).toBe(true);
 return {...c,w,doctor,patient,observer,operation};
}
function check(w:World){expect(validateWorld(w),`tick ${w.tick}`).toEqual([]);}
function until(w:World,done:()=>boolean,limit=900){for(let i=0;i<limit&&!done();i++){stepWorld(w);check(w);}expect(done(),`missing transition at tick ${w.tick}`).toBe(true);}
function checkpoint(w:World){check(w);const saved=serializeWorld(w),copy=deserializeWorld(saved);expect(serializeWorld(copy)).toBe(saved);return copy;}
function enable(f:ReturnType<typeof fixture>){expect(applyCommand(f.w,{type:'priority',pawnId:f.doctor.id,work:'doctor',value:1}).ok).toBe(true);}

it('retains a healthy patient request, real bed admission, single source reservation and owned transport before anesthesia',()=>{
 const f=fixture(),{w,doctor,patient,observer}=f;
 expect(patient.surgeryRequest).toMatchObject({part:'torso',common458:'anesthetize'});expect(patient.health!.anesthetic).toBeUndefined();expect(units(w)).toBe(3);checkpoint(w);
 until(w,()=>lyingPatient(patient));enable(f);until(w,()=>doctor.surgery?.phase==='pickup');
 expect(doctor.surgery).toMatchObject({common458:'anesthetize',progress:0,workCore:0,medicine:{sourcePileId:f.sourceId,quantity:1,carryPileId:null}});
 expect(reservedSource(w,f.sourceId)).toBe(1);expect(patientClaimed(w,patient.id,observer)).toBe(true);checkpoint(w);
 until(w,()=>doctor.surgery?.phase==='approach');expect(doctor.surgery!.medicine!.carryPileId).not.toBeNull();
 expect(w.piles.find(p=>p.id===doctor.surgery!.medicine!.carryPileId)).toMatchObject({owner:{type:'pawn',pawnId:doctor.id},quantity:1});
 expect(patient.health!.anesthetic).toBeUndefined();expect(units(w)).toBe(3);expect(doctor.skills.medicine.xp).toBe(0);
 // The second doctor cannot acquire the same real patient.
 expect(applyCommand(w,{type:'priority',pawnId:observer.id,work:'doctor',value:1}).ok).toBe(true);
 expect(surgeryProposal(w,observer,patient,reachableCells(w,observer,blockedCells(w),new Set()))).toBeUndefined();
 const copy=checkpoint(w);stepWorld(w,3);stepWorld(copy,3);expect(copy).toEqual(w);
 until(w,()=>patient.health!.anesthetic!==undefined);
 expect(doctor.surgery).toBeUndefined();expect(patient.surgeryRequest).toBeUndefined();expect(units(w)).toBe(2);expect(doctor.skills.medicine.xp).toBeGreaterThan(0);
 expect(patient.health!.injuries).toEqual([]);expect(patient.health!.missing).toEqual([]);expect(patient.health!.death).toBeUndefined();checkpoint(w);
});

it('uses an allowed herbal dose for zero-work anesthesia and preserves it when ordinary care resumes',()=>{
 const f=fixture('anesthetize','herbal-medicine'),{w,patient,doctor}=f;patient.medicalCare='herbal';
 until(w,()=>lyingPatient(patient));enable(f);until(w,()=>patient.health!.anesthetic!==undefined);
 expect(surgeryWorkFor405(undefined,false,'anesthetize')).toBe(0);expect(units(w)).toBe(2);expect(doctor.surgery).toBeUndefined();
 const before=structuredClone(patient.health!.anesthetic!);stepWorld(w,2);expect(patient.health!.anesthetic?.bornAt).toBe(before.bornAt);expect(patient.health!.anesthetic?.expiresAtCore).toBe(before.expiresAtCore);checkpoint(w);
});

it('euthanizes only after the actual dose and 500 surgical work, then saves the humane consequences',()=>{
 const f=fixture('euthanize'),{w,doctor,patient,observer}=f;
 until(w,()=>lyingPatient(patient));enable(f);until(w,()=>doctor.surgery?.phase==='work');
 const task=doctor.surgery!;expect(task).toMatchObject({common458:'euthanize',consumedMedicine:'medicine'});expect(task.progress).toBeGreaterThan(0);expect(task.progress).toBeLessThan(500);expect(units(w)).toBe(2);expect(patient.health!.death).toBeUndefined();
 const encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder();expect(decoder.adopt(structuredClone(encoder.encode(w,0,1))).status).toBe('applied');
 const copy=checkpoint(w);stepWorld(w,2);stepWorld(copy,2);expect(copy).toEqual(w);
 const started=w.tick;until(w,()=>patient.state==='dead');expect(w.tick).toBeGreaterThan(started);
 expect(patient.health!.death?.cause).toBe('execution');expect(units(w)).toBe(2);
 expect(patient.health!.injuries.some(i=>i.kind==='execution-cut')).toBe(true);expect(doctor.surgery).toBeUndefined();expect(patient.surgeryRequest).toBeUndefined();expect(doctor.skills.medicine.xp).toBeGreaterThan(0);
 expect(observer.deathThoughts).toContainEqual({kind:'colonist-euthanized458',otherId:patient.id,at:w.tick});expect(observer.deathThoughts?.some(m=>m.kind==='guest-executed')).toBe(false);checkpoint(w);
 expect(decoder.adopt(structuredClone(encoder.encode(w,0,1))).status).toBe('applied');
});

it('cancels a prepared euthanasia without killing or refunding its already administered dose and anesthesia',()=>{
 const f=fixture('euthanize'),{w,doctor,patient}=f;until(w,()=>lyingPatient(patient));enable(f);until(w,()=>doctor.surgery?.phase==='work');
 const state=structuredClone(patient.health!.anesthetic),rng=w.rng;expect(applyCommand(w,{type:'surgery-cancel',pawnId:patient.id}).ok).toBe(true);
 expect(doctor.surgery).toBeUndefined();expect(patient.surgeryRequest).toBeUndefined();expect(patient.health!.anesthetic).toEqual(state);expect(patient.health!.death).toBeUndefined();expect(units(w)).toBe(2);expect(w.rng).toBe(rng);checkpoint(w);
});

it('rejects future or mixed discriminators and a transplanted active task without its matching patient intent',()=>{
 const f=fixture('euthanize'),{w,patient,doctor}=f;expect(validSurgeryRequestShape(patient.surgeryRequest,457,w.tick)).toBe(false);expect(validSurgeryRequestShape(patient.surgeryRequest,SCHEMA_VERSION,w.tick)).toBe(true);
 expect(validSurgeryRequestShape({...patient.surgeryRequest,harvest405:true},SCHEMA_VERSION,w.tick)).toBe(false);expect(validSurgeryRequestShape({...patient.surgeryRequest,common458:'other'},SCHEMA_VERSION,w.tick)).toBe(false);
 until(w,()=>lyingPatient(patient));enable(f);until(w,()=>doctor.surgery?.phase==='work');expect(validSurgeryTaskShape(doctor.surgery,457,w)).toBe(false);expect(validSurgeryTaskShape(doctor.surgery,SCHEMA_VERSION,w)).toBe(true);
 const saved=serializeWorld(w);patient.surgeryRequest!.common458='anesthetize';expect(validateWorld(w)).toContain('Surgical task lacks an eligible matching patient.');Object.assign(w,deserializeWorld(saved));
 const memory=[{kind:'colonist-euthanized458',otherId:patient.id,at:w.tick}];expect(validDeathThoughtsShape(memory,457,w.tick)).toBe(false);expect(validDeathThoughtsShape(memory,SCHEMA_VERSION,w.tick)).toBe(true);
});

it('projects both current health commands and re-reads version/request state before dispatching a click',()=>{
 const f=fixture(),{w,patient}=f;delete patient.surgeryRequest;
 expect(healthSurgeryView(patient,w).common.map(c=>c.operation)).toEqual(['anesthetize','euthanize']);
 expect(surgeryRequestReason(patient,'torso',{version:457,common458:'anesthetize'})).toBeDefined();
 const calls:unknown[]=[];let version=457;
 const actions={version:()=>version,request(){},cancel(){},common:(id:number,op:CommonSurgery458)=>calls.push({id,op})};
 expect(requestInspectedCommonSurgery458(patient,'anesthetize',actions)).toBeDefined();expect(calls).toEqual([]);version=SCHEMA_VERSION;
 expect(requestInspectedCommonSurgery458(patient,'anesthetize',actions)).toBeUndefined();expect(calls).toEqual([{id:patient.id,op:'anesthetize'}]);
 patient.surgeryRequest={part:'torso',requestedAt:w.tick,common458:'euthanize'};expect(requestInspectedCommonSurgery458(patient,'anesthetize',actions)).toBeDefined();expect(calls).toHaveLength(1);
});
