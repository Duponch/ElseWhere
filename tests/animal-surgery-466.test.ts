import {expect,test} from 'vitest';
import {declaredAnimalClinicPatient} from './scenarios/animal-clinic-save.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {medicalModel} from '../src/sim/body-model.ts';
import {partMissing} from '../src/sim/injury-state.ts';
import {addMaterial,refreshStock,reservedSource} from '../src/sim/materials.ts';
import {markPileContentWrite379} from '../src/sim/ordinary-pile-source-379.ts';
import {animalSurgeryOptions466,animalSurgeryRequestReason466,applyAnimalSurgery466,validAnimalSurgeryOperation466,validAnimalSurgeryRequest466,animalCarcinomaOutcome466,validAnimalCarcinomaFatal466,type AnimalSurgeryOperation466} from '../src/sim/animal-surgery-466.ts';
import {validImplantTaskRelations,exciseCarcinomaPotency460} from '../src/sim/surgery-ingredients.ts';
import {withHistoricalVersion} from './scenarios/old-schema.ts';
import type {World} from '../src/sim/types.ts';
import type {WildAnimal} from '../src/sim/wildlife-state.ts';
import type {BodyPartId} from '../src/sim/body-definition.ts';
import {readFileSync} from 'node:fs';
import {ImportContext} from '../src/import/rimworld/convert.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {importVeterinaryBills466} from '../src/import/rimworld/import-veterinary-bills-466.ts';
import {animalNutritionMax} from '../src/sim/animal-life.ts';
import {anestheticCivilBornAt271} from '../src/sim/anesthetic.ts';

const doses=(w:World)=>w.piles.filter(p=>p.kind==='medicine').reduce((n,p)=>n+p.quantity,0);
function fixture(){
 // The old herdCareCamp is deliberately a historical literal animal without
 // a native mind. Prospective condition ticking needs the actual constructor.
 const {w,a,doctor}=declaredAnimalClinicPatient('muffalo','industrial');
 delete doctor.traits;delete doctor.background;doctor.skills.medicine.level=12;doctor.schedule.fill('work');
 for(const key of Object.keys(doctor.priorities) as (keyof typeof doctor.priorities)[])doctor.priorities[key]=0;doctor.priorities.doctor=1;
 a.health!.injuries=[];a.food=animalNutritionMax(a)*.95;a.rest=1;
 w.piles=w.piles.filter(p=>p.kind!=='medicine');addMaterial(w,'medicine',3,{type:'ground',x:8,z:11},'medicine');refreshStock(w);
 expect(applyCommand(w,{type:'designate',kind:'animal-sleeping-spot',x:a.x,z:a.z}).ok).toBe(true);
 const bed=w.structures.find(s=>s.kind==='animal-sleeping-spot')!;bed.medical=true;a.animalRest={spotId:bed.id,phase:'sleep'};a.state='sleeping';
 const root=medicalModel(a.health!).parts.find(p=>p.parent===null)!.id;
 return {w,a,doctor,bed,root};
}
function checkpoint(w:World){expect(validateWorld(w),`tick ${w.tick}`).toEqual([]);const text=serializeWorld(w);expect(serializeWorld(deserializeWorld(text))).toBe(text);return text;}
function until(w:World,done:()=>boolean,limit=1400){for(let i=0;i<limit&&!done();i++)stepWorld(w);expect(done(),`missing clinical phase at tick ${w.tick}: ${JSON.stringify({doctor:w.pawns.map(p=>({x:p.x,z:p.z,state:p.state,need:p.need,care:p.animalCare})),animals:w.wildlife?.animals.map(a=>({state:a.state,rest:a.animalRest,request:a.surgery466,food:a.food}))})}`).toBe(true);}
function carcinoma(a:WildAnimal,part:BodyPartId){
 a.health!.animalAgeConditions={revision:1,nextId:3,cases:[
  {id:1,kind:'Carcinoma',part,bornAt:a.health!.tick,ageCore:0,severity:Math.fround(.3),noPain:true,growth:{mode:1,growingFactor:1,remissionFactor:1},tend:{ticksLeft:180000,quality:.5,totalQuality:.5}},
  {id:2,kind:'Carcinoma',part:'right-kidney',bornAt:a.health!.tick,ageCore:0,severity:Math.fround(.3),noPain:true,growth:{mode:1,growingFactor:1,remissionFactor:1},tend:{ticksLeft:180000,quality:.5,totalQuality:.5}},
 ]};
}
test('prescriptions keep a real animal site and strict schema466 ownership',()=>{
 const {w,a,root}=fixture(),operation={part:root,common458:'anesthetize' as const};
 expect(validAnimalSurgeryOperation466(operation,w.schemaVersion)).toBe(true);expect(validAnimalSurgeryOperation466(operation,465)).toBe(false);
 expect(validAnimalSurgeryOperation466({...operation,removePart459:true},w.schemaVersion)).toBe(false);
 expect(animalSurgeryRequestReason466(w,a,{part:'left-arm',removePart459:true})).toBeDefined();
 expect(applyAnimalSurgery466(w,{animalId:a.id,operation})).toEqual({ok:true});
 expect(validAnimalSurgeryRequest466(a.surgery466,w.schemaVersion,w.tick)).toBe(true);const text=checkpoint(w);
 expect(()=>deserializeWorld(withHistoricalVersion(JSON.parse(text),465))).toThrow();
 expect(applyAnimalSurgery466(w,{animalId:a.id})).toEqual({ok:true});expect(a.surgery466).toBeUndefined();checkpoint(w);
});
test('anesthesia walks to one real dose and patient contact before administering it',()=>{
 const {w,a,doctor,root}=fixture(),before=doses(w);
 expect(applyAnimalSurgery466(w,{animalId:a.id,operation:{part:root,common458:'anesthetize'}})).toEqual({ok:true});
 stepWorld(w);expect(a.health!.anesthetic).toBeUndefined();expect(doses(w)).toBe(before);
 until(w,()=>!!a.health!.anesthetic);expect(a.surgery466).toBeUndefined();expect(doctor.animalCare).toBeUndefined();
 expect(doses(w)).toBe(before-1);expect(Math.abs(doctor.x-a.x)+Math.abs(doctor.z-a.z)).toBe(1);checkpoint(w);
});
test('euthanasia reloads its physical veterinary work and retains the actual corpse',()=>{
 const {w,a,doctor,root}=fixture(),before=doses(w),id=a.id;
 expect(applyAnimalSurgery466(w,{animalId:id,operation:{part:root,common458:'euthanize'}})).toEqual({ok:true});
 until(w,()=>doctor.animalCare?.phase==='treat');expect(doctor.animalCare?.duration).toBe(500);expect(doctor.animalCare?.workCore425).toBeGreaterThan(0);
 expect(doses(w)).toBe(before-1);checkpoint(w);until(w,()=>!a.surgery466);
 expect(a.state).toBe('dead');expect(a.health!.death?.cause).toBe('execution');expect(doses(w)).toBe(before-1);
 expect(w.nextId).toBeGreaterThan(id);checkpoint(w);
});
test('excision reserves four mixed doses, reloads three staged doses and never consumes an unrelated organ',()=>{
 const {w,a,doctor}=fixture();carcinoma(a,'left-kidney');a.domestic!.care='best';
 markPileContentWrite379(w.piles.find(p=>p.kind==='medicine')!).quantity=2;addMaterial(w,'medicine',2,{type:'ground',x:4,z:9},'glitterworld-medicine');refreshStock(w);
 expect(applyAnimalSurgery466(w,{animalId:a.id,operation:{part:'left-kidney',exciseCarcinoma460:{conditionId:1}}})).toEqual({ok:true});
 stepWorld(w);expect(doctor.animalCare?.ingredients?.reduce((n,i)=>n+i.quantity,0)).toBe(4);
 for(const i of doctor.animalCare!.ingredients!)expect(reservedSource(w,i.pileId)).toBeGreaterThanOrEqual(i.quantity);
 until(w,()=>doctor.animalCare?.phase==='treat');
 expect(doctor.animalCare!.ingredients!.reduce((n,i)=>n+i.quantity,0)).toBe(3);expect(validImplantTaskRelations(w,doctor,a,doctor.animalCare!)).toBe(true);
 expect(exciseCarcinomaPotency460(doctor.animalCare!)).toBe(Math.fround(1.3));checkpoint(w);
 until(w,()=>!a.surgery466);expect(doses(w)).toBe(0);expect(a.health!.animalAgeConditions!.cases.some(c=>c.id===2)).toBe(true);expect(partMissing(a.health!,'left-kidney')).toBe(false);checkpoint(w);
});
test('success, fatal25 and ordinary failure share Core draws on the real veterinary carcinoma',()=>{
 const {w,a}=fixture();carcinoma(a,'left-kidney');const before=JSON.stringify(a.health),operation:AnimalSurgeryOperation466={part:'left-kidney',exciseCarcinoma460:{conditionId:1}};
 const success=animalCarcinomaOutcome466(a.health!,operation,.8,()=>0);expect(success.kind).toBe('success');expect(success.record.animalAgeConditions!.cases.map(c=>c.id)).toEqual([2]);
 const draws=[.9,.1];let calls=0;const fatal=animalCarcinomaOutcome466(a.health!,operation,.8,()=>{calls++;return draws.shift()!;});
 expect(fatal.kind).toBe('fatal');expect(calls).toBe(2);expect(fatal.record.death?.cause).toBe('surgery-failure');
 expect(validAnimalCarcinomaFatal466(fatal.record,fatal.record.death!.carcinoma460,w.schemaVersion)).toBe(true);expect(validAnimalCarcinomaFatal466(fatal.record,fatal.record.death!.carcinoma460,465)).toBe(false);
 expect(JSON.stringify(a.health)).toBe(before);
});
test('all offered removals use the animal model, including native hoofed and bird anatomy',()=>{
 for(const species of ['muffalo','cow','chicken'] as const){
  const {w,a}=declaredAnimalClinicPatient(species,'industrial'),model=medicalModel(a.health!),leg=model.parts.find(p=>p.nativeDefId==='Leg')!;
  expect(leg).toBeDefined();a.health!.infections={nextId:2,immunity:0,cases:[{id:1,part:leg.id,bornAt:w.tick,severity:100_000_000,luck:1_000_000}]};
  const option=animalSurgeryOptions466(w,a).find(o=>o.operation.removePart459&&o.operation.part===leg.id);
  expect(option?.reason).toBeUndefined();expect(option).toBeDefined();expect(animalSurgeryRequestReason466(w,a,option!.operation)).toBeUndefined();
  for(const entry of animalSurgeryOptions466(w,a))expect(model.byId[entry.operation.part]).toBeDefined();
 }
});

const sourceVeterinaryBill='<billStack><bills><li Class="Bill_Medical"><recipe>Euthanize</recipe><loadID>77</loadID><ingredientFilter><allowedDefs><li>MedicineHerbal</li><li>MedicineIndustrial</li><li>MedicineUltratech</li></allowedDefs></ingredientFilter></li></bills></billStack>';
test('imported veterinary prescription keeps the original patient and admits no free dose or treatment',()=>{
 const {w,a,root}=fixture(),before=doses(w),save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8'));
 const animal=readThing(parseXml(`<thing Class="Pawn"><def>Muffalo</def><id>Muffalo83</id>${sourceVeterinaryBill}</thing>`));
 const ctx=new ImportContext(save,{...save.maps[0]!,things:[animal]},w,new ImportNotes(),false);ctx.thingIds.set(animal.id,a.id);
 importVeterinaryBills466(ctx);
 expect(a.surgery466).toEqual({part:root,requestedAt:w.tick,common458:'euthanize'});
 expect(doses(w)).toBe(before);expect(a.health?.anesthetic).toBeUndefined();expect(w.pawns.some(p=>p.animalCare)).toBe(false);
 checkpoint(w);
});

test('imported veterinary work resumes its real bedside, consumed dose and Single progress',()=>{
 const {w,a,doctor,root}=fixture();
 expect(applyCommand(w,{type:'animal-surgery466',animalId:a.id,operation:{part:root,common458:'euthanize'}}).ok).toBe(true);
 until(w,()=>doctor.animalCare?.phase==='treat');
 const task=structuredClone(doctor.animalCare!),born=anestheticCivilBornAt271(a.health!)!,before=doses(w);
 delete doctor.animalCare;doctor.state='idle';delete a.surgery466;
 const input=sourceVeterinaryBill.replace('</ingredientFilter>','</ingredientFilter><consumedInitialMedicineDef>MedicineIndustrial</consumedInitialMedicineDef>');
 const animal=readThing(parseXml(`<thing Class="Pawn"><def>Muffalo</def><id>Muffalo83</id>${input}</thing>`));
 const sourceDoctor=readThing(parseXml(`<thing Class="Pawn"><def>Human</def><id>Human9</id><jobs><curJob><def>DoBill</def><bill>Bill_77</bill><targetA>Thing_Muffalo83</targetA></curJob><curDriver Class="JobDriver_DoBill"><curToilIndex>14</curToilIndex><billStartTick>${born*10}</billStartTick><workLeft>${500-task.progress}</workLeft><ticksSpentDoingRecipeWork>${task.workCore425}</ticksSpentDoingRecipeWork></curDriver></jobs></thing>`));
 const save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8'));
 const ctx=new ImportContext({...save,ticksGame:w.tick*10},{...save.maps[0]!,things:[animal,sourceDoctor]},w,new ImportNotes(),false);
 ctx.thingIds.set(animal.id,a.id);ctx.thingIds.set(sourceDoctor.id,doctor.id);
 importVeterinaryBills466(ctx);
 expect(doctor.animalCare,JSON.stringify([...ctx.notes.tallies.values()].flatMap(rows=>[...rows.values()].map(row=>row.note)))).toEqual({...task,progress:Math.fround(500-Math.fround(500-task.progress))});
 expect(doses(w)).toBe(before);checkpoint(w);
});
