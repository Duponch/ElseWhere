import {expect,it} from 'vitest';
import {surgeryCamp} from './helpers/surgery-v192.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {createMedicalRecord,partMissing} from '../src/sim/injury-state.ts';
import {installArtificialPart} from '../src/sim/artificial-parts.ts';
import {lyingPatient,patientClaimed} from '../src/sim/care-access.ts';
import {addMaterial,reservedSource} from '../src/sim/materials.ts';
import {nearbyGround,groundCapacity,groundPile} from '../src/sim/ground-placement.ts';
import {planSurgeryReturns459} from '../src/sim/prosthetic-surgery.ts';
import {surgeryProposal,surgeryReason} from '../src/sim/surgery.ts';
import {blockedCells,reachableCells} from '../src/sim/pathfinding.ts';
import {validSurgeryRequestShape,validSurgeryTaskShape} from '../src/sim/surgery-save.ts';
import {healthSurgeryView,requestInspectedRemoval459} from '../src/ui/health-inspection.ts';
import {SnapshotEncoder,SnapshotDecoder} from '../src/bridge/snapshots.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {SCHEMA_VERSION,type Command,type World} from '../src/sim/types.ts';
import type {BodyPartId} from '../src/sim/body-definition.ts';

const units=(w:World,item:string)=>w.piles.filter(p=>p.item===item).reduce((n,p)=>n+p.quantity,0);
const command=(w:World,c:Command)=>{const r=applyCommand(w,c);expect(r.ok,r.reason).toBe(true);};
const check=(w:World)=>expect(validateWorld(w),`tick ${w.tick}`).toEqual([]);
function until(w:World,done:()=>boolean,limit=1200){for(let i=0;i<limit&&!done();i++){stepWorld(w);check(w);}expect(done(),`missing transition at tick ${w.tick}`).toBe(true);}
function checkpoint(w:World){check(w);const text=serializeWorld(w),copy=deserializeWorld(text);expect(serializeWorld(copy)).toBe(text);return copy;}
function fixture(item:'medicine'|'herbal-medicine'='medicine'){
 const c=surgeryCamp(item),w=c.world,doctor=w.pawns.find(p=>p.id===c.doctorId)!,patient=w.pawns.find(p=>p.id===c.patientId)!,observer=w.pawns.find(p=>p.id===c.helperId)!;
 patient.health=createMedicalRecord(w.tick);doctor.skills.medicine.level=20;
 // Prepared initial stream, before any admission, collection or clinical RNG.
 w.rng=1;
 return {...c,w,doctor,patient,observer};
}
function request(f:ReturnType<typeof fixture>,part:BodyPartId){command(f.w,{type:'surgery-remove-part',pawnId:f.patient.id,part});}
function admitted(f:ReturnType<typeof fixture>){until(f.w,()=>lyingPatient(f.patient));command(f.w,{type:'priority',pawnId:f.doctor.id,work:'doctor',value:1});}

it('retains the exact target through real admission, exclusive one-dose transport, charged arrival and herbal anesthesia',()=>{
 const f=fixture('herbal-medicine'),{w,doctor,patient,observer}=f;patient.medicalCare='herbal';
 request(f,'tongue');expect(patient.surgeryRequest).toMatchObject({part:'tongue',removePart459:true});checkpoint(w);admitted(f);
 until(w,()=>doctor.surgery?.phase==='pickup');expect(reservedSource(w,f.sourceId)).toBe(1);expect(patientClaimed(w,patient.id,observer)).toBe(true);
 command(w,{type:'priority',pawnId:observer.id,work:'doctor',value:1});
 expect(surgeryProposal(w,observer,patient,reachableCells(w,observer,blockedCells(w),new Set()))).toBeUndefined();
 until(w,()=>doctor.surgery?.phase==='approach');expect(doctor.surgery).toMatchObject({part:'tongue',removePart459:true,medicine:{item:'herbal-medicine',quantity:1}});
 expect(patient.health!.anesthetic).toBeUndefined();expect(units(w,'herbal-medicine')).toBe(3);
 const copy=checkpoint(w);stepWorld(w,2);stepWorld(copy,2);expect(copy).toEqual(w);
 until(w,()=>doctor.surgery?.phase==='work');expect(units(w,'herbal-medicine')).toBe(2);expect(doctor.motion?.end??0).toBeLessThanOrEqual(w.tick);
 expect(doctor.moveCooldown).toBe(0);expect(doctor).toMatchObject({x:doctor.surgery!.spot!.x,z:doctor.surgery!.spot!.z,state:'working'});
 const anesthesia=structuredClone(patient.health!.anesthetic),rng=w.rng;command(w,{type:'surgery-cancel',pawnId:patient.id});
 expect(patient.health!.anesthetic).toEqual(anesthesia);expect(w.rng).toBe(rng);expect(patient.health!.missing).toEqual([]);expect(units(w,'herbal-medicine')).toBe(2);checkpoint(w);
});

it('successfully removes a directly diseased finger using ordinary surgery work, while preserving its hand and sibling',()=>{
 const f=fixture(),{w,patient,doctor}=f;
 patient.health!.infections={nextId:2,immunity:0,cases:[{id:1,part:'left-pinky',bornAt:w.tick,severity:100_000_000,luck:1_000_000,tend:{quality:1000,expiresAtCore:w.tick*10+37500}}]};
 request(f,'left-pinky');admitted(f);until(w,()=>doctor.surgery?.phase==='work');
 expect(doctor.surgery!.progress).toBeGreaterThan(0);expect(doctor.surgery!.progress).toBeLessThan(2000);expect(surgeryReason(w,doctor,patient,true)).toBeUndefined();
 const encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder();expect(decoder.adopt(structuredClone(encoder.encode(w,0,1))).status).toBe('applied');
 const copy=checkpoint(w),at=w.tick;until(w,()=>doctor.surgery===undefined);stepWorld(copy,w.tick-at);expect(serializeWorld(copy)).toBe(serializeWorld(w));
 expect(partMissing(patient.health!,'left-pinky')).toBe(true);expect(partMissing(patient.health!,'left-hand')).toBe(false);expect(partMissing(patient.health!,'left-thumb')).toBe(false);
 expect(patient.health!.infections?.cases).toEqual([]);expect(patient.surgeryRequest).toBeUndefined();expect(units(w,'medicine')).toBe(2);expect(doctor.skills.medicine.xp).toBeGreaterThan(0);
 expect(decoder.adopt(structuredClone(encoder.encode(w,0,1))).status).toBe('applied');checkpoint(w);
});

it.each(['left-lung','tongue'] as const)('clean %s removal uses native harvest consequences, with an item only when its definition drops one',part=>{
 const f=fixture(),{w,patient,doctor,observer}=f;request(f,part);admitted(f);until(w,()=>doctor.surgery?.phase==='work');
 const spot={...doctor.surgery!.spot};until(w,()=>doctor.surgery===undefined);
 expect(partMissing(patient.health!,part)).toBe(true);expect(patient.health!.death).toBeUndefined();expect(patient.roomMemories?.some(m=>m.kind==='my-organ-harvested')).toBe(true);
 expect(observer.roomMemories?.some(m=>m.kind==='colonist-organ-harvested')).toBe(true);
 expect(units(w,'lung')).toBe(part==='left-lung'?1:0);
 if(part==='left-lung')expect(w.piles.find(p=>p.item==='lung')?.owner).toEqual({type:'ground',...spot});
 expect(units(w,'medicine')).toBe(2);checkpoint(w);
});

it('returns the exact installed added root at the physician and keeps its nonfresh anatomy without natural-organ memories',()=>{
 const f=fixture(),{w,patient,doctor}=f;expect(installArtificialPart(patient.health!,'spine','bionic-spine')).toBe(true);
 request(f,'spine');admitted(f);until(w,()=>doctor.surgery?.phase==='work');const spot={...doctor.surgery!.spot},next=w.nextId;
 until(w,()=>doctor.surgery===undefined);expect(patient.health!.artificialParts).toBeUndefined();expect(patient.health!.missing).toContainEqual({part:'spine',bornAt:patient.health!.tick,nonFresh:true});
 expect(w.piles.find(p=>p.item==='bionic-spine')).toMatchObject({id:next,item:'bionic-spine',quantity:1,owner:{type:'ground',...spot}});
 expect(patient.roomMemories?.some(m=>m.kind==='my-organ-harvested')??false).toBe(false);checkpoint(w);
});

it('preflights all physical returned Things without allocating identities or drawing RNG when the connected ground is full',()=>{
 const {w,doctor}=fixture(),anchor={x:doctor.x,z:doctor.z};
 expect(planSurgeryReturns459(w,anchor,['lung'])?.[0]?.owner).toEqual({type:'ground',...anchor});
 for(const cell of nearbyGround(w,anchor))if(!groundPile(w,cell)&&groundCapacity(w,cell,'wood')>=1)addMaterial(w,'wood',75,{type:'ground',...cell},'wood');
 const before=serializeWorld(w),rng=w.rng,next=w.nextId;
 expect(planSurgeryReturns459(w,anchor,['lung','bionic-spine'])).toBeNull();
 expect(w.nextId).toBe(next);expect(w.rng).toBe(rng);expect(serializeWorld(w)).toBe(before);
});

it('strictly gates the widened target discriminator in saved requests, active work and snapshots, retaining old recipe target limits',()=>{
 const f=fixture(),{w,patient,doctor}=f;request(f,'tongue');
 expect(validSurgeryRequestShape(patient.surgeryRequest,458,w.tick)).toBe(false);expect(validSurgeryRequestShape(patient.surgeryRequest,459,w.tick)).toBe(true);
 for(const field of ['implant','removeArtificial273','harvest405','cureScaria425','common458'])expect(validSurgeryRequestShape({...patient.surgeryRequest,[field]:undefined},SCHEMA_VERSION,w.tick)).toBe(false);
 expect(validSurgeryRequestShape({part:'tongue',requestedAt:w.tick},SCHEMA_VERSION,w.tick)).toBe(false);
 expect(()=>deserializeWorld(asOldSchema(serializeWorld(w),458))).toThrow();
 admitted(f);until(w,()=>doctor.surgery?.phase==='work');expect(validSurgeryTaskShape(doctor.surgery,458,w)).toBe(false);expect(validSurgeryTaskShape(doctor.surgery,459,w)).toBe(true);
 const saved=serializeWorld(w);delete patient.surgeryRequest!.removePart459;expect(validateWorld(w).length).toBeGreaterThan(0);Object.assign(w,deserializeWorld(saved));checkpoint(w);
});

it('discovers exact current Core targets and rejects stale UI requests before dispatching',()=>{
 const {w,patient}=fixture(),before=JSON.stringify(patient),view=healthSurgeryView(patient,w);
 expect(view.generalRemovals.map(o=>o.part)).toEqual(['heart','left-lung','left-kidney','right-lung','right-kidney','liver','tongue']);expect(view.generalRemovals.every(o=>o.reason===undefined)).toBe(true);
 const calls:unknown[]=[];let version=458;const actions={version:()=>version,request(){},cancel(){},removePart:(id:number,part:BodyPartId)=>calls.push({id,part})};
 expect(requestInspectedRemoval459(patient,'tongue',actions)).toBeDefined();version=SCHEMA_VERSION;
 expect(requestInspectedRemoval459(patient,'left-arm',actions)).toBeDefined();expect(requestInspectedRemoval459(patient,'tongue',actions)).toBeUndefined();
 expect(calls).toEqual([{id:patient.id,part:'tongue'}]);expect(JSON.stringify(patient)).toBe(before);
 patient.surgeryRequest={part:'heart',requestedAt:w.tick,removePart459:true};expect(requestInspectedRemoval459(patient,'tongue',actions)).toBeDefined();expect(calls).toHaveLength(1);
});
