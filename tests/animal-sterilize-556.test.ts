import {expect,test} from 'vitest';
import {declaredAnimalClinicPatient} from './scenarios/animal-clinic-save.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {medicalModel} from '../src/sim/body-model.ts';
import {addMaterial,refreshStock} from '../src/sim/materials.ts';
import {animalSurgeryOptions466,animalSurgeryRequestReason466,animalSurgeryWork466,animalSurgeryDoses466,applyAnimalSurgery466,validAnimalSurgeryOperation466} from '../src/sim/animal-surgery-466.ts';
import {advanceAnimalLife,animalNutritionMax,adultAgeTicks} from '../src/sim/animal-life.ts';
import {advanceEggLayers256,canLayAnimalEgg256} from '../src/sim/animal-egg-local-v256.ts';
import {animalSterile556} from '../src/sim/animal-sterilize-556.ts';
import {withHistoricalVersion} from './scenarios/old-schema.ts';
import type {World} from '../src/sim/types.ts';
import type {WildAnimal} from '../src/sim/wildlife-state.ts';

const doses=(w:World)=>w.piles.filter(p=>p.kind==='medicine').reduce((n,p)=>n+p.quantity,0);
function fixture(care:'none'|'industrial'='industrial'){
 const {w,a,doctor}=declaredAnimalClinicPatient('muffalo',care);
 delete doctor.traits;delete doctor.background;doctor.skills.medicine.level=12;doctor.schedule.fill('work');
 for(const key of Object.keys(doctor.priorities) as (keyof typeof doctor.priorities)[])doctor.priorities[key]=0;doctor.priorities.doctor=1;
 a.health!.injuries=[];a.food=animalNutritionMax(a)*.95;a.rest=1;
 w.piles=w.piles.filter(p=>p.kind!=='medicine');addMaterial(w,'medicine',3,{type:'ground',x:8,z:11},'medicine');refreshStock(w);
 expect(applyCommand(w,{type:'designate',kind:'animal-sleeping-spot',x:a.x,z:a.z}).ok).toBe(true);
 const bed=w.structures.find(s=>s.kind==='animal-sleeping-spot')!;bed.medical=true;a.animalRest={spotId:bed.id,phase:'sleep'};a.state='sleeping';
 const root=medicalModel(a.health!).parts.find(p=>p.parent===null)!.id;
 return {w,a,doctor,root};
}
function checkpoint(w:World){expect(validateWorld(w),`tick ${w.tick}`).toEqual([]);const text=serializeWorld(w);expect(serializeWorld(deserializeWorld(text))).toBe(text);return text;}
function until(w:World,done:()=>boolean,limit=1400){for(let i=0;i<limit&&!done();i++)stepWorld(w);expect(done(),`not reached at tick ${w.tick}`).toBe(true);}

test('Sterilize follows the Core recipe: whole body, 500 work, no ingredient, Medicine 3, any medical care',()=>{
 const {w,a,doctor,root}=fixture('none'),operation={part:root,sterilize556:true as const};
 expect([validAnimalSurgeryOperation466(operation,555),validAnimalSurgeryOperation466(operation,556)]).toEqual([false,true]);
 expect(validAnimalSurgeryOperation466({...operation,common458:'anesthetize'},556)).toBe(false);
 expect([animalSurgeryWork466(operation),animalSurgeryDoses466(operation)]).toEqual([500,0]);
 // Medical care filters medicine only: an animal under « no care » can be sterilized,
 // but not anesthetized (one dose) nor operated on with medicine.
 expect(animalSurgeryRequestReason466(w,a,operation)).toBeUndefined();
 expect(animalSurgeryRequestReason466(w,a,{part:root,common458:'anesthetize'})).toBeTypeOf('string');
 expect(animalSurgeryOptions466(w,a).find(o=>o.operation.sterilize556)).toMatchObject({label:'Stériliser'});
 expect(animalSurgeryRequestReason466(w,a,{part:'left-kidney',sterilize556:true})).toBeTypeOf('string');
 a.health!.sterilized556=true;
 expect(animalSurgeryRequestReason466(w,a,operation)).toBe('L’animal est déjà stérile.');
 checkpoint(w);
 // A 555 save has neither the operation nor the condition.
 expect(()=>deserializeWorld(withHistoricalVersion(JSON.parse(serializeWorld(w)),555))).toThrow();
 delete a.health!.sterilized556;doctor.skills.medicine.level=2;
 expect(applyAnimalSurgery466(w,{animalId:a.id,operation})).toEqual({ok:true});
 for(let i=0;i<300;i++)stepWorld(w);
 expect(doctor.animalCare).toBeUndefined();expect(a.surgery466).toBeDefined();
});

test('a doctor sterilizes the animal at its bed without any medicine, through reloads',()=>{
 const {w,a,doctor,root}=fixture('none'),before=doses(w);
 expect(applyAnimalSurgery466(w,{animalId:a.id,operation:{part:root,sterilize556:true}})).toEqual({ok:true});
 until(w,()=>doctor.animalCare?.phase==='treat');
 expect(doctor.animalCare!.ingredients).toBeUndefined();expect(doctor.animalCare!.consumedMedicine).toBeUndefined();expect(doctor.animalCare!.duration).toBe(500);
 expect(a.health!.anesthetic).toBeDefined();expect(doses(w)).toBe(before);
 checkpoint(w);expect(deserializeWorld(serializeWorld(w))).toEqual(w);
 for(let n=0;n<4000&&a.surgery466;n++){
  const next=structuredClone(w);stepWorld(next);
  if(next.wildlife!.animals[0]!.surgery466){stepWorld(w);continue;}
  w.rng=1;stepWorld(w);
 }
 expect(a.surgery466).toBeUndefined();expect(animalSterile556(a.health)).toBe(true);
 expect(doses(w)).toBe(before);expect(doctor.skills.medicine.xp+doctor.skills.medicine.level).toBeGreaterThan(12);
 checkpoint(w);
});

function herd(sterileMale:boolean,sterileFemale:boolean){
 const {w,a}=fixture();
 a.state='idle';a.animalRest=undefined;delete a.animalRest;a.sex='male';a.ageTicks=adultAgeTicks('muffalo')+100;
 const female:WildAnimal=structuredClone(a);female.id=w.nextId++;female.sex='female';female.x=a.x+1;female.health=structuredClone(a.health);
 delete female.pregnancy;w.wildlife!.animals.push(female);
 if(sterileMale)a.health!.sterilized556=true;
 if(sterileFemale)female.health!.sterilized556=true;
 let mated=false;
 for(let i=0;i<60000&&!mated;i++){w.tick++;advanceAnimalLife(w);mated=!!a.mating||!!female.pregnancy;}
 return mated;
}
test('a sterile male never seeks a mate, a sterile female is never a target',()=>{
 expect(herd(false,false)).toBe(true);
 expect(herd(true,false)).toBe(false);
 expect(herd(false,true)).toBe(false);
});

test('a sterile hen neither progresses nor lays',()=>{
 const {w,a}=fixture();
 const hen:WildAnimal={...structuredClone(a),id:w.nextId++,species:'chicken',sex:'female',state:'idle',path:[],ageTicks:adultAgeTicks('chicken')+100,eggLayer:{progress:0,fertilizations:0}};
 delete hen.health;delete hen.animalRest;delete hen.domestic?.productFullness;w.wildlife!.animals.push(hen);
 const advance=()=>{for(let i=0;i<2500;i++){w.tick++;advanceEggLayers256(w);}};
 advance();const progressed=hen.eggLayer!.progress;expect(progressed).toBeGreaterThan(0);
 hen.health={...structuredClone(a.health!),body:'chicken'};hen.health.sterilized556=true;
 advance();expect(hen.eggLayer!.progress).toBe(progressed);
 hen.eggLayer!.progress=1;expect(canLayAnimalEgg256(w,hen)).toBe(false);
 delete hen.health.sterilized556;expect(canLayAnimalEgg256(w,hen)).toBe(true);
});
