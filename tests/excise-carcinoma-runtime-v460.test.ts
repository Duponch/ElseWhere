import {expect,it} from 'vitest';
import {surgeryCamp} from './helpers/surgery-v192.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {addMaterial,refreshStock,reservedSource} from '../src/sim/materials.ts';
import {markPileContentWrite379} from '../src/sim/ordinary-pile-source-379.ts';
import {lyingPatient} from '../src/sim/care-access.ts';
import {validSurgeryRequestShape,validSurgeryTaskShape} from '../src/sim/surgery-save.ts';
import {surgeryProposal,surgeryReason,processSurgery} from '../src/sim/surgery.ts';
import {surgerySuccessChance,surgeryWorkFor405,medicalSurgerySpeed} from '../src/sim/surgery-rules.ts';
import {exciseCarcinomaPotency460} from '../src/sim/surgery-ingredients.ts';
import {blockedCells,reachableCells} from '../src/sim/pathfinding.ts';
import {healthSurgeryView,requestInspectedExcision460} from '../src/ui/health-inspection.ts';
import {SCHEMA_VERSION,type World} from '../src/sim/types.ts';
import {EXCISE_CARCINOMA_460} from '../src/sim/excise-carcinoma-460.ts';
import type {NeedContext} from '../src/sim/needs.ts';

const doses=(w:World)=>w.piles.filter(p=>p.kind==='medicine').reduce((n,p)=>n+p.quantity,0);
function fixture(mixed=true){
 const c=surgeryCamp(),w=c.world,doctor=w.pawns.find(p=>p.id===c.doctorId)!,patient=w.pawns.find(p=>p.id===c.patientId)!;
 for(const p of w.pawns){delete p.traits;delete p.background;}
 delete patient.health!.infections;
 patient.health!.animalAgeConditions={revision:1,nextId:3,cases:[
  {id:1,kind:'Carcinoma',part:'left-kidney',bornAt:w.tick,ageCore:0,severity:Math.fround(.3),noPain:false,growth:{mode:1,growingFactor:1,remissionFactor:1},tend:{ticksLeft:180000,quality:.5,totalQuality:.5}},
  {id:2,kind:'Carcinoma',part:'right-kidney',bornAt:w.tick,ageCore:0,severity:Math.fround(.3),noPain:false,growth:{mode:1,growingFactor:1,remissionFactor:1},tend:{ticksLeft:180000,quality:.5,totalQuality:.5}},
 ]};
 doctor.skills.medicine.level=10;doctor.skills.medicine.xp=500_000;markPileContentWrite379(w.piles.find(p=>p.id===c.sourceId)!).quantity=mixed?2:4;
 if(mixed)addMaterial(w,'medicine',2,{type:'ground',x:13,z:4},'glitterworld-medicine');refreshStock(w);
 return {...c,w,doctor,patient};
}
const check=(w:World)=>expect(validateWorld(w),`tick ${w.tick}`).toEqual([]);
function until(w:World,done:()=>boolean,limit=1400){for(let i=0;i<limit&&!done();i++){stepWorld(w);check(w);}expect(done(),`missing transition at tick ${w.tick}`).toBe(true);}
function checkpoint(w:World){check(w);const saved=serializeWorld(w),copy=deserializeWorld(saved);expect(serializeWorld(copy)).toBe(saved);return copy;}
function request(f:ReturnType<typeof fixture>){const result=applyCommand(f.w,{type:'surgery-excise-carcinoma',pawnId:f.patient.id,part:'left-kidney',conditionId:1});expect(result.ok,result.reason).toBe(true);}
function start(f:ReturnType<typeof fixture>){
 const {w,doctor,patient}=f;request(f);until(w,()=>lyingPatient(patient));
 expect(applyCommand(w,{type:'priority',pawnId:doctor.id,work:'doctor',value:1}).ok).toBe(true);
 expect(surgeryReason(w,doctor,patient)).toBeUndefined();
 expect(surgeryProposal(w,doctor,patient,reachableCells(w,doctor,blockedCells(w),new Set()))).toBeDefined();
}

it('reserves the actual mixed four-dose prescription, resumes its staged phase exactly and finishes only after4500 real work',()=>{
 const f=fixture(),{w,doctor,patient}=f;start(f);until(w,()=>!!doctor.surgery?.ingredients);
 expect(doctor.surgery!.exciseCarcinoma460).toEqual({conditionId:1});expect(doctor.surgery!.ingredients!.reduce((n,i)=>n+i.quantity,0)).toBe(4);
 for(const i of doctor.surgery!.ingredients!)expect(reservedSource(w,i.pileId)).toBe(i.quantity);checkpoint(w);
 until(w,()=>doctor.surgery?.phase==='work');expect(doses(w)).toBe(3);expect(patient.health!.anesthetic).toBeDefined();
 expect(doctor.surgery!.progress).toBeLessThan(4500);expect(surgeryWorkFor405(undefined,false,undefined,{conditionId:1})).toBe(4500);
 const expected=Math.fround(Math.fround(Math.fround(1.6)*2+2)/4);expect(exciseCarcinomaPotency460(doctor.surgery!)).toBe(expected);
 const copy=checkpoint(w);stepWorld(w,3);stepWorld(copy,3);expect(copy).toEqual(w);
 until(w,()=>doctor.surgery===undefined);expect(patient.surgeryRequest).toBeUndefined();expect(doses(w)).toBe(0);expect(doctor.skills.medicine.xp).toBeGreaterThan(0);
 expect(w.events.some(e=>/carcinome|opération|exérèse/.test(e.message))).toBe(true);checkpoint(w);
});

it('admits a single physical four-dose stack and preserves the three remaining doses when the operation is cancelled',()=>{
 const f=fixture(false),{w,doctor,patient}=f;start(f);until(w,()=>doctor.surgery?.phase==='work');
 const task=doctor.surgery!,anesthetic=structuredClone(patient.health!.anesthetic);expect(task.ingredients).toHaveLength(1);expect(task.ingredients![0]!.quantity).toBe(3);expect(validSurgeryTaskShape(task,w.schemaVersion,w)).toBe(true);
 expect(applyCommand(w,{type:'surgery-cancel',pawnId:patient.id}).ok).toBe(true);expect(doctor.surgery).toBeUndefined();expect(patient.surgeryRequest).toBeUndefined();expect(patient.health!.anesthetic).toEqual(anesthetic);expect(doses(w)).toBe(3);expect(patient.health!.animalAgeConditions!.cases.some(c=>c.id===1)).toBe(true);checkpoint(w);
});

it('rejects future, stale and mixed operation choices and refuses a doctor below the exact Core skill requirement',()=>{
 const f=fixture(),{w,doctor,patient}=f;const before=serializeWorld(w);
 expect(applyCommand(w,{type:'surgery-excise-carcinoma',pawnId:patient.id,part:'left-kidney',conditionId:2}).ok).toBe(false);expect(serializeWorld(w)).toBe(before);
 request(f);expect(validSurgeryRequestShape(patient.surgeryRequest,EXCISE_CARCINOMA_460.schema-1,w.tick)).toBe(false);expect(validSurgeryRequestShape({...patient.surgeryRequest,removePart459:true},SCHEMA_VERSION,w.tick)).toBe(false);
 until(w,()=>lyingPatient(patient));doctor.skills.medicine.level=9;doctor.priorities.doctor=1;
 expect(surgeryProposal(w,doctor,patient,reachableCells(w,doctor,blockedCells(w),new Set()))).toBeUndefined();doctor.skills.medicine.level=10;
 expect(surgeryProposal(w,doctor,patient,reachableCells(w,doctor,blockedCells(w),new Set()))).toBeDefined();checkpoint(w);
});

it('exposes each real surgical carcinoma site and rereads its current stable target before dispatch',()=>{
 const f=fixture(),{w,patient}=f,calls:unknown[]=[];let version=EXCISE_CARCINOMA_460.schema-1;
 const actions={version:()=>version,request(){},cancel(){},exciseCarcinoma:(pawnId:number,part:unknown,conditionId:number)=>calls.push({pawnId,part,conditionId})};
 const view=healthSurgeryView(patient,w);expect(view.carcinomas.map(c=>[c.part,c.conditionId])).toEqual([['left-kidney',1],['right-kidney',2]]);
 expect(requestInspectedExcision460(patient,'left-kidney',1,actions)).toBeDefined();version=SCHEMA_VERSION;
 expect(requestInspectedExcision460(patient,'left-kidney',2,actions)).toBeDefined();expect(requestInspectedExcision460(patient,'left-kidney',1,actions)).toBeUndefined();expect(calls).toEqual([{pawnId:patient.id,part:'left-kidney',conditionId:1}]);
});

it('uses the complete weighted potency while preserving the previous single-medicine default',()=>{
 const f=fixture(),base={doctor:f.doctor,medicine:'glitterworld-medicine' as const,bedQuality:'normal' as const,patientGlow:1,roomCleanliness:-5,outdoors:false,recipeFactor:1 as const};
 const mixed=surgerySuccessChance({...base,medicinePotency:Math.fround(1.3)}),industrial=surgerySuccessChance({...base,medicine:'medicine'}),glitter=surgerySuccessChance(base);
 expect(mixed).toBeGreaterThan(industrial);expect(mixed).toBeLessThan(glitter);expect(surgerySuccessChance({...base,medicinePotency:Math.fround(1.6)})).toBeGreaterThanOrEqual(glitter);
});

it('releases the real operation without XP or final dose consumption when a staged pile vanishes at its finishing boundary',()=>{
 const f=fixture(),{w,doctor,patient}=f;start(f);until(w,()=>doctor.surgery?.phase==='work');
 until(w,()=>!!doctor.surgery&&doctor.surgery.progress+10*medicalSurgerySpeed(doctor,1)>=EXCISE_CARCINOMA_460.work);
 const task=doctor.surgery!,progress=task.progress,worked=task.workCore,xp=doctor.skills.medicine.xp,anesthetic=structuredClone(patient.health!.anesthetic);
 const lost=task.ingredients![0]!,before=doses(w);let removed=false;
 const context={event(){},move(){throw Error('An actual work contact must not invent a trip');}} as unknown as NeedContext;
 processSurgery(w,doctor,context,()=>{w.piles=w.piles.filter(p=>p.id!==lost.pileId);refreshStock(w);removed=true;return 1;},()=>1);
 expect(removed).toBe(true);expect(doctor.surgery).toBeUndefined();expect(patient.surgeryRequest).toBeUndefined();expect(patient.health!.anesthetic).toEqual(anesthetic);
 expect(task.progress).toBe(progress);expect(task.workCore).toBe(worked);expect(doctor.skills.medicine.xp).toBe(xp);expect(doses(w)).toBe(before-lost.quantity);expect(patient.health!.animalAgeConditions!.cases.some(c=>c.id===1)).toBe(true);checkpoint(w);
});
