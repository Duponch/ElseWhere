import {expect,it} from 'vitest';
import {GENERAL_REMOVAL_459,cleanRemovalPart459,generalRemovalOptions459,generalRemovalOption459,generalRemovalRequestReason459,prepareGeneralRemoval459} from '../src/sim/general-removal-459.ts';
import {createMedicalRecord,partMissing,medicalBleed} from '../src/sim/injury-state.ts';
import {validateMedicalRecord} from '../src/sim/injury-validation.ts';
import {installArtificialPart} from '../src/sim/artificial-parts.ts';
import {BLOOD_UNIT} from '../src/sim/injury-rules.ts';
import {createAnimalMedicalRecord256} from '../src/sim/animal-clinical-age-v256.ts';
import {medicalModel} from '../src/sim/body-model.ts';
import {administerAnesthetic} from '../src/sim/anesthetic.ts';
import {HUMAN_YEAR_TICKS} from '../src/sim/human-age.ts';
import {declaredAnimalClinicPatient} from './scenarios/animal-clinic-save.ts';
import {medicalCamp} from './scenarios/health.ts';
import type {MedicalRecord,Injury} from '../src/sim/injury-types.ts';
import type {BodyPartId} from '../src/sim/body-definition.ts';

const F=Math.fround;
const options=(h?:MedicalRecord)=>generalRemovalOptions459(h,459);
const get=(h:MedicalRecord,part:unknown)=>generalRemovalOption459(h,part,459);
const valid=(h:MedicalRecord)=>expect(validateMedicalRecord(h,true,true,true,true,false,false,true,true,true,true,true,459,true)).toBeNull();
function infection(h:MedicalRecord,part:BodyPartId|null){
 const state=h.infections??={nextId:1,immunity:0,cases:[]};state.cases.push({id:state.nextId++,part,bornAt:0,severity:100_000_000,luck:1_000_000});
}
function injury(h:MedicalRecord,part:BodyPartId,permanent=false):Injury {
 const entry:Injury={id:h.nextInjuryId++,part,kind:'cut',severity:1000,bornAt:0,...permanent?{scar:{threshold:1000,pain:0 as const}}:{}};h.injuries.push(entry);return entry;
}
function carcinoma(h:MedicalRecord,part:BodyPartId){
 const state=h.animalAgeConditions??={revision:1,nextId:1,cases:[]};state.cases.push({id:state.nextId++,kind:'Carcinoma',part,bornAt:0,ageCore:0,severity:F(.3),noPain:true,growth:{mode:0,growingFactor:F(1),remissionFactor:F(1)},tend:{ticksLeft:-1,quality:0,totalQuality:0}});
}

it('offers only clean removable human organs and always-removable tongue on an otherwise healthy body',()=>{
 const h=createMedicalRecord(100),before=structuredClone(h);
 expect(GENERAL_REMOVAL_459).toMatchObject({schema:459,workCore:2000,medicineCount:1,successChanceFactor:1.2,minimumHumanAge:3});
 // Historical HUMAN_BODY keeps its original interleaved lung/kidney order.
 expect(options(h).map(o=>o.part)).toEqual(['heart','left-lung','left-kidney','right-lung','right-kidney','liver','tongue']);
 // A declared native Human profile uses Bodies_Humanlike.xml's real order.
 const native={...h,humanHealthScale:1 as const};valid(native);
 expect(options(native).map(o=>o.part)).toEqual(['heart','left-lung','right-lung','left-kidney','right-kidney','liver','tongue']);
 expect(options(undefined).map(o=>o.part)).toEqual(options(h).map(o=>o.part));expect(generalRemovalOptions459(h,458)).toEqual([]);
 expect(get(h,'left-lung')).toMatchObject({clean:true,intent:'harvest',naturalDrop:'lung',returns:['lung']});expect(get(h,'tongue')).toMatchObject({label:'Retirer',clean:true,intent:'harvest',returns:[]});
 expect(h).toEqual(before);
});

it('distinguishes permanent direct wounds from transient wounds and infected descendants',()=>{
 const h=createMedicalRecord(100);injury(h,'left-arm');infection(h,'left-hand');
 expect(get(h,'left-arm')).toBeUndefined();expect(get(h,'left-hand')).toMatchObject({intent:'amputate',label:'Amputer',clean:false});
 const wounded=injury(h,'right-arm',true);expect(get(h,'right-arm')).toMatchObject({intent:'amputate',clean:false});
 // A pending scar roll is not an already permanent injury.
 wounded.scar={threshold:500};expect(get(h,'right-arm')).toBeUndefined();
 expect(cleanRemovalPart459(h,'left-arm')).toBe(false);expect(cleanRemovalPart459(h,'left-shoulder')).toBe(true);
});

it('keeps the Core forbidden suggested-amputation definitions even with same-part disease',()=>{
 const h=createMedicalRecord(100);for(const part of ['torso','head','skull','brain','neck','spine','heart','liver'] as const)infection(h,part);
 for(const part of ['torso','head','skull','brain','neck','spine','heart','liver'])expect(get(h,part),part).toBeUndefined();
 infection(h,'stomach');infection(h,'left-eye');infection(h,'left-pinky');infection(h,'right-little-toe');
 expect(get(h,'stomach')).toMatchObject({label:'Retirer un organe',returns:[]});expect(get(h,'left-eye')?.label).toBe('Retirer un organe');expect(get(h,'left-pinky')?.label).toBe('Amputer');expect(get(h,'right-little-toe')?.label).toBe('Amputer');
});

it('removes only the selected subtree in a private success record and preserves systemic disease and identity clocks',()=>{
 const h=createMedicalRecord(1000);infection(h,'left-arm');infection(h,'left-hand');infection(h,'right-arm');infection(h,null);
 injury(h,'left-arm');injury(h,'left-pinky');injury(h,'right-pinky');h.missing=[{part:'left-thumb',bornAt:50},{part:'right-thumb',bornAt:60,tended:true}];h.bloodLoss=30_000_000;
 const before=structuredClone(h),result=prepareGeneralRemoval459(h,'left-arm',459)!;
 expect(result.option).toMatchObject({intent:'amputate',clean:false,returns:[],effect:'missing-part'});expect(h).toEqual(before);
 expect(result.record.missing).toEqual([{part:'right-thumb',bornAt:60,tended:true},{part:'left-arm',bornAt:1000}]);
 expect(result.record.injuries.map(i=>i.part)).toEqual(['right-pinky']);expect(result.record.infections?.cases.map(i=>i.part)).toEqual(['right-arm',null]);
 expect(result.record.infections?.nextId).toBe(h.infections?.nextId);expect(result.record.nextInjuryId).toBe(h.nextInjuryId);expect(result.record.bloodLoss).toBe(h.bloodLoss);expect(result.record.tick).toBe(1000);expect(medicalBleed(result.record)).toBeGreaterThan(0);valid(result.record);
});

it('does not drop an unhealthy organ, does preserve its sibling, and reconciles lethal clean heart removal',()=>{
 const h=createMedicalRecord(100);h.organDecay457=[{part:'left-kidney',severity:F(.4),perDay:F(.02),bornAt:0}];carcinoma(h,'left-kidney');
 expect(get(h,'left-kidney')).toMatchObject({clean:false,intent:'amputate',returns:[]});expect(get(h,'right-kidney')).toMatchObject({clean:true,naturalDrop:'kidney',returns:['kidney']});
 const result=prepareGeneralRemoval459(h,'left-kidney',459)!;expect(result.record.organDecay457).toBeUndefined();expect(result.record.animalAgeConditions?.cases).toEqual([]);expect(result.record.animalAgeConditions?.nextId).toBe(2);expect(result.record.death).toBeUndefined();valid(result.record);
 const removedHeart=prepareGeneralRemoval459(createMedicalRecord(100),'heart',459)!;expect(removedHeart.option.returns).toEqual(['heart']);expect(removedHeart.record.death?.cause).toBe('vital-failure');valid(removedHeart.record);
});

it('returns actual direct and descendant prostheses without treating non-replacing brain implants as added parts',()=>{
 const h=createMedicalRecord(100);expect(installArtificialPart(h,'spine','bionic-spine')).toBe(true);
 const spine=prepareGeneralRemoval459(h,'spine',459)!;expect(spine.option).toMatchObject({addedKind:'bionic-spine',clean:false,intent:'harvest',returns:['bionic-spine']});expect(spine.record.missing).toContainEqual({part:'spine',bornAt:100,nonFresh:true});valid(spine.record);
 const nested=createMedicalRecord(100);expect(installArtificialPart(nested,'left-hand','power-claw')).toBe(true);expect(get(nested,'left-arm')).toBeUndefined();injury(nested,'left-arm',true);
 const result=prepareGeneralRemoval459(nested,'left-arm',459)!;expect(result.option.returns).toEqual(['power-claw']);expect(result.record.artificialParts).toBeUndefined();expect(result.record.missing).toEqual([{part:'left-arm',bornAt:100}]);valid(result.record);
 const brain=createMedicalRecord(100);expect(installArtificialPart(brain,'brain','painstopper')).toBe(true);expect(get(brain,'brain')).toBeUndefined();
});

it('retains the real anatomy of animal patients, never creates human organ drops, and refuses absent/dead/lethally stale records atomically',()=>{
 const {w,a}=declaredAnimalClinicPatient('hare','industrial'),h=createAnimalMedicalRecord256(w,a),model=medicalModel(h),leg=model.parts.find(p=>p.nativeDefId==='Leg')!;infection(h,leg.id);
 expect(options(h)).toHaveLength(1);const result=prepareGeneralRemoval459(h,leg.id,459)!;expect(result.option.returns).toEqual([]);expect(result.record.body).toBe('hare');expect(partMissing(result.record,leg.id)).toBe(true);
 for(const source of [{...createMedicalRecord(100),bloodLoss:BLOOD_UNIT},{...createMedicalRecord(100),death:{tick:100,cause:'unrecorded' as const}}]){
  const before=structuredClone(source);expect(prepareGeneralRemoval459(source,'tongue',459)).toBeUndefined();expect(source).toEqual(before);
 }
 const absent=createMedicalRecord(100);absent.missing=[{part:'jaw',bornAt:0}];expect(get(absent,'tongue')).toBeUndefined();
});

it('preserves the Core SurgicalCut effect on an indestructible diseased bone instead of inventing a missing bone or cure',()=>{
 const h=createMedicalRecord(100);carcinoma(h,'left-clavicle');const before=structuredClone(h),result=prepareGeneralRemoval459(h,'left-clavicle',459)!;
 expect(result.option).toMatchObject({effect:'surgical-cut',intent:'amputate',returns:[]});expect(h).toEqual(before);
 expect(result.record.missing).toEqual([]);expect(result.record.animalAgeConditions).toEqual(h.animalAgeConditions);expect(result.record.injuries).toMatchObject([{part:'left-clavicle',kind:'surgical-cut',severity:99_999_000}]);expect(result.record.death?.cause).toBe('trauma');valid(result.record);
});

it('admits live colonists or secured prisoners and protects the Child/Adult filter without weakening clinical selection',()=>{
 const w=medicalCamp(1),patient=w.pawns[0]!;delete patient.health;
 expect(generalRemovalRequestReason459(patient,'tongue',459)).toBeUndefined();expect(generalRemovalRequestReason459(patient,'tongue',458)).toBeDefined();
 expect(generalRemovalRequestReason459(patient,'left-arm',459)).toBeDefined();
 patient.age={biologicalTicks:2*HUMAN_YEAR_TICKS,chronologicalTicks:2*HUMAN_YEAR_TICKS};expect(generalRemovalRequestReason459(patient,'tongue',459)).toBeDefined();
 patient.age={biologicalTicks:3*HUMAN_YEAR_TICKS,chronologicalTicks:3*HUMAN_YEAR_TICKS};expect(generalRemovalRequestReason459(patient,'tongue',459)).toBeUndefined();
 patient.health=createMedicalRecord(w.tick);expect(administerAnesthetic(patient.health,()=>.5)).toBe(true);
 expect(generalRemovalRequestReason459(patient,'tongue',459)).toBeDefined();expect(generalRemovalRequestReason459(patient,'tongue',459,true)).toBeUndefined();
});
