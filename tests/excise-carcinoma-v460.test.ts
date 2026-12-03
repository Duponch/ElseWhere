import {expect,it} from 'vitest';
import {EXCISE_CARCINOMA_460,validExciseCarcinomaChoice460,excisableCarcinomas460,selectedCarcinoma460,exciseCarcinomaRequestReason460,exciseCarcinomaDoctorSkill460,validExciseCarcinomaDoses460,exciseCarcinoma460,resolveExciseCarcinoma460,validCarcinomaFatalReceipt460} from '../src/sim/excise-carcinoma-460.ts';
import {createMedicalRecord} from '../src/sim/injury-state.ts';
import {validateMedicalRecord} from '../src/sim/injury-validation.ts';
import {medicalCamp} from './scenarios/health.ts';
import {HUMAN_YEAR_TICKS} from '../src/sim/human-age.ts';
import {SCHEMA_VERSION} from '../src/sim/types.ts';
import type {MedicalRecord} from '../src/sim/injury-types.ts';
import type {AnimalAgeConditionCase256} from '../src/sim/animal-age-condition-state-256.ts';

function condition(id:number,part:AnimalAgeConditionCase256['part']='left-kidney'):AnimalAgeConditionCase256 {
 return {id,kind:'Carcinoma',part,bornAt:0,ageCore:0,severity:Math.fround(.3),noPain:false,growth:{mode:0,growingFactor:1,remissionFactor:1},tend:{ticksLeft:-1,quality:0,totalQuality:0}};
}
function record():MedicalRecord {const h=createMedicalRecord(3000);h.animalAgeConditions={revision:1,nextId:4,cases:[condition(1),condition(2,'right-kidney')]};return h;}
function check(h:MedicalRecord){expect(validateMedicalRecord(h,true,true,true,true,false,false,true,true,true,true,true,SCHEMA_VERSION,true)).toBeNull();}

it('retains the Core work, doctor threshold and real nonherbal four-dose prescription',()=>{
 expect(EXCISE_CARCINOMA_460).toMatchObject({work:4500,medicineSkill:10,doses:4,deathOnFailure:.25,successFactor:1});
 const w=medicalCamp(),p=w.pawns[0]!;p.skills.medicine.level=9;expect(exciseCarcinomaDoctorSkill460(p)).toBe(false);p.skills.medicine.level=10;expect(exciseCarcinomaDoctorSkill460(p)).toBe(true);
 expect(validExciseCarcinomaDoses460([{item:'medicine',quantity:1},{item:'medicine',quantity:3}])).toBe(true);
 expect(validExciseCarcinomaDoses460([{item:'medicine',quantity:3}],true)).toBe(true);
 expect(validExciseCarcinomaDoses460([{item:'glitterworld-medicine',quantity:4}])).toBe(true);
 expect(validExciseCarcinomaDoses460([{item:'herbal-medicine',quantity:4}])).toBe(false);
 expect(validExciseCarcinomaDoses460([{item:'medicine',quantity:3}])).toBe(false);
 expect(validExciseCarcinomaDoses460([{item:'medicine',quantity:4}],true)).toBe(false);
});

it.each([EXCISE_CARCINOMA_460.schema-1,EXCISE_CARCINOMA_460.schema])('gates only the new exact condition payload at schema %s',version=>{
 expect(validExciseCarcinomaChoice460({conditionId:1},version)).toBe(version>=EXCISE_CARCINOMA_460.schema);
 expect(validExciseCarcinomaChoice460({conditionId:1,extra:true},version)).toBe(false);
 expect(validExciseCarcinomaChoice460({conditionId:0},version)).toBe(false);
});

it('enumerates real local carcinoma targets and never invents an anatomical site for a systemic debug hediff',()=>{
 const h=record();h.animalAgeConditions!.cases.push(condition(3,null));
 expect(excisableCarcinomas460(h).map(c=>c.id)).toEqual([1,2]);expect(selectedCarcinoma460(h,'right-kidney',{conditionId:1})).toBeUndefined();
 h.missing.push({part:'left-kidney',bornAt:0});expect(excisableCarcinomas460(h).map(c=>c.id)).toEqual([2]);
});

it('offers only the first matching carcinoma at each site and cannot excise a later same-site condition before it',()=>{
 const h=record();h.animalAgeConditions!.cases.splice(1,0,condition(3,'left-kidney'));
 expect(excisableCarcinomas460(h).map(c=>c.id)).toEqual([1,2]);expect(selectedCarcinoma460(h,'left-kidney',{conditionId:3})).toBeUndefined();
 expect(exciseCarcinoma460(h,'left-kidney',{conditionId:3})).toBe(false);expect(exciseCarcinoma460(h,'left-kidney',{conditionId:1})).toBe(true);
 expect(excisableCarcinomas460(h).map(c=>c.id)).toEqual([3,2]);
});

it('uses the exact request target without introducing an unsupported age minimum',()=>{
 const w=medicalCamp(),p=w.pawns[0]!;delete p.background;delete p.traits;p.health=record();p.age={biologicalTicks:2*HUMAN_YEAR_TICKS,chronologicalTicks:2*HUMAN_YEAR_TICKS};
 expect(exciseCarcinomaRequestReason460(p,'left-kidney',{conditionId:1},EXCISE_CARCINOMA_460.schema)).toBeUndefined();
 expect(exciseCarcinomaRequestReason460(p,'left-kidney',{conditionId:2},EXCISE_CARCINOMA_460.schema)).toMatch(/exact/);
 expect(exciseCarcinomaRequestReason460(p,'left-kidney',{conditionId:1},EXCISE_CARCINOMA_460.schema-1)).toMatch(/indisponible/);
});

it('successfully removes only the selected carcinoma, preserving its organ and every unrelated original',()=>{
 const h=record(),other=h.animalAgeConditions!.cases[1]!,state=h.animalAgeConditions!;
 h.injuries.push({id:h.nextInjuryId++,part:'left-kidney',kind:'bruise',severity:1000,bornAt:2900});const injury=h.injuries[0];
 expect(exciseCarcinoma460(h,'left-kidney',{conditionId:1})).toBe(true);
 expect(h.animalAgeConditions).toBe(state);expect(h.animalAgeConditions!.cases).toEqual([other]);expect(h.animalAgeConditions!.cases[0]).toBe(other);expect(h.injuries[0]).toBe(injury);expect(h.missing).toEqual([]);check(h);
});

it('refuses stale, absent, already terminal or unrelated targets before mutating anatomy',()=>{
 for(const scenario of ['stale','wrong part','dead'] as const){
  const h=record();if(scenario==='dead')h.death={tick:3000,cause:'unrecorded'};const before=JSON.stringify(h);
  expect(exciseCarcinoma460(h,scenario==='wrong part'?'right-kidney':'left-kidney',{conditionId:scenario==='stale'?99:1})).toBe(false);expect(JSON.stringify(h)).toBe(before);
 }
});

it('success uses only its first genuine chance ticket and leaves the caller’s record intact',()=>{
 const h=record(),before=JSON.stringify(h);let calls=0;
 const out=resolveExciseCarcinoma460(h,'left-kidney',{conditionId:1},.9,()=>{calls++;return .2;});
 expect(out.kind).toBe('success');expect(calls).toBe(1);expect(out.record.animalAgeConditions!.cases.map(c=>c.id)).toEqual([2]);expect(JSON.stringify(h)).toBe(before);check(out.record);
});

it.each(['left-kidney','right-kidney'] as const)('keeps the true zero-damage fatal boundary for every operated part: %s',part=>{
 const h=record(),id=part==='left-kidney'?1:2,before=JSON.stringify(h),draws=[.95,.24];
 const out=resolveExciseCarcinoma460(h,part,{conditionId:id},.9,()=>draws.shift()!);
 expect(out.kind).toBe('fatal460');expect(out.hits).toEqual([]);expect(out.record).toEqual(h);expect(out.record).not.toBe(h);expect(out.record.death).toBeUndefined();expect(JSON.stringify(h)).toBe(before);expect(draws).toEqual([]);
 if(out.kind==='fatal460'){
  expect(validCarcinomaFatalReceipt460(out.record,out.fatal,EXCISE_CARCINOMA_460.schema)).toBe(true);expect(validCarcinomaFatalReceipt460(out.record,out.fatal,EXCISE_CARCINOMA_460.schema-1)).toBe(false);
  expect(validCarcinomaFatalReceipt460(out.record,{...out.fatal,conditionId:99},EXCISE_CARCINOMA_460.schema)).toBe(false);expect(validCarcinomaFatalReceipt460(out.record,{...out.fatal,atTick:2999},EXCISE_CARCINOMA_460.schema)).toBe(false);
 }
});

it('uses the strict25% failed-surgery boundary before delegating the existing native minor injury kernel',()=>{
 const h=record(),draws=[.95,.25],history:number[]=[];
 const out=resolveExciseCarcinoma460(h,'left-kidney',{conditionId:1},.9,()=>{const v=draws.shift()??.9;history.push(v);return v;},{nativeScratch382:true});
 expect(out.kind).toBe('minor');expect(history.slice(0,4)).toEqual([.95,.25,.9,.9]);expect(out.hits.length).toBeGreaterThan(0);expect(out.record.animalAgeConditions!.cases.some(c=>c.id===1)).toBe(true);check(out.record);
});

it('rejects invalid chance, unreadable randomness and changed targets before creating a fake result',()=>{
 const h=record(),before=JSON.stringify(h);let calls=0;
 expect(()=>resolveExciseCarcinoma460(h,'left-kidney',{conditionId:99},.9,()=>{calls++;return 0;})).toThrow(/Invalid/);expect(calls).toBe(0);
 expect(()=>resolveExciseCarcinoma460(h,'left-kidney',{conditionId:1},1,()=>{calls++;return 0;})).toThrow(/Invalid/);expect(calls).toBe(0);
 expect(()=>resolveExciseCarcinoma460(h,'left-kidney',{conditionId:1},.9,()=>NaN)).toThrow(/random/);expect(JSON.stringify(h)).toBe(before);
});
