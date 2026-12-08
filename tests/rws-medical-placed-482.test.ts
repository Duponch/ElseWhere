import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {ImportContext} from '../src/import/rimworld/convert.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {at,parseXml} from '../src/import/rimworld/xml.ts';
import {importActiveJobs} from '../src/import/rimworld/import-active-jobs.ts';
import {importVeterinaryBills466} from '../src/import/rimworld/import-veterinary-bills-466.ts';
import {auditImportedReservations} from '../src/import/rimworld/import-reservation-audit.ts';
import {HUMAN_PART_MAP} from '../src/import/rimworld/map-pawns.ts';
import {applyCommand,advanceWorldCore297,stepWorld} from '../src/sim/engine.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {addMaterial,refreshStock,reservedSource} from '../src/sim/materials.ts';
import {markPileContentWrite379} from '../src/sim/ordinary-pile-source-379.ts';
import {medicalModel} from '../src/sim/body-model.ts';
import {nativeAnimalAnatomy256} from '../src/sim/native-animal-anatomy-256.ts';
import {animalPartFact256} from '../src/sim/animal-anatomy-v256.ts';
import {animalNutritionMax} from '../src/sim/animal-life.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import type {World,Pawn,Cell} from '../src/sim/types.ts';
import type {WildAnimal} from '../src/sim/wildlife-state.ts';
import type {SurgicalIngredient} from '../src/sim/surgery-state.ts';
import type {AnimalSurgeryOperation466} from '../src/sim/animal-surgery-466.ts';
import {surgeryCamp} from './helpers/surgery-v192.ts';
import {declaredAnimalClinicPatient} from './scenarios/animal-clinic-save.ts';
import {asNumberOnly,asOldSchema,withoutSleepClamor545} from './scenarios/old-schema.ts';

const original=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8'));
type Recipe='ExciseCarcinoma'|'Anesthetize'|'Euthanize'|'RemoveBodyPart';
const raw=(w:World,c:Cell)=>`(${c.x},0,${w.height-1-c.z})`;
function carcinoma(w:World,p:Pawn|WildAnimal){
 p.health!.animalAgeConditions={revision:1,nextId:2,cases:[{id:1,kind:'Carcinoma',part:'left-kidney',bornAt:w.tick,ageCore:0,severity:Math.fround(.3),noPain:true,growth:{mode:1,growingFactor:1,remissionFactor:1},tend:{ticksLeft:180000,quality:.5,totalQuality:.5}}]};
}
function check(w:World){expect(validateWorld(w),`tick ${w.tick}, phase ${w.phaseCore297}`).toEqual([]);const saved=serializeWorld(w);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);}

/** Capture the actual final native delivery and its subsequent paid return.
 * No incoming motion, staged pile/cell, dose, anesthesia or work is invented. */
function preparation(domain:'human'|'animal',recipe:Recipe='ExciseCarcinoma'){
 let w:World,doctor:Pawn,patient:Pawn|WildAnimal,operation:AnimalSurgeryOperation466|undefined;
 if(domain==='human'){
  const c=surgeryCamp();w=c.world;doctor=w.pawns.find(p=>p.id===c.doctorId)!;patient=w.pawns.find(p=>p.id===c.patientId)!;
  delete patient.health!.infections;
  for(const p of w.pawns){delete p.traits;delete p.background;p.priorities.doctor=0;}
  carcinoma(w,patient);doctor.skills.medicine.level=12;doctor.priorities.doctor=1;
 }else {
  const c=declaredAnimalClinicPatient('muffalo','industrial');w=c.w;doctor=c.doctor;patient=c.a;
  delete doctor.traits;delete doctor.background;doctor.skills.medicine.level=12;doctor.schedule.fill('work');
  for(const key of Object.keys(doctor.priorities) as (keyof Pawn['priorities'])[])doctor.priorities[key]=0;doctor.priorities.doctor=1;
  patient.health!.injuries=[];patient.food=animalNutritionMax(patient)*.95;patient.rest=1;patient.domestic!.care='best';
  expect(applyCommand(w,{type:'designate',kind:'animal-sleeping-spot',x:patient.x,z:patient.z}).ok).toBe(true);
  const bed=w.structures.find(s=>s.kind==='animal-sleeping-spot')!;bed.medical=true;patient.animalRest={spotId:bed.id,phase:'sleep'};patient.state='sleeping';
  const model=medicalModel(patient.health!),root=model.parts.find(part=>part.parent===null)!.id;
  if(recipe==='ExciseCarcinoma'){carcinoma(w,patient);operation={part:'left-kidney',exciseCarcinoma460:{conditionId:1}};}
  else if(recipe==='RemoveBodyPart'){
   // Core does not offer removal of a healthy animal ear. This existing
   // rule admits the actual infected leg; its prior tending is still current.
   const leg=model.parts.find(part=>part.nativeDefId==='Leg')!.id;
   patient.health!.infections={nextId:2,immunity:0,cases:[{id:1,part:leg,bornAt:w.tick,severity:100_000_000,luck:1_000_000,tend:{quality:1000,expiresAtCore:w.tick*10+37500}}]};
   operation={part:leg,removePart459:true};
  }
  else operation={part:root,common458:recipe==='Anesthetize'?'anesthetize':'euthanize'};
 }
 // Finite prepared medicine property. Care is already current on the lesion;
 // the operation must collect these original whole stacks through its driver.
 w.piles=w.piles.filter(p=>p.kind!=='medicine');
 // The last human delivery approaches from south of its staging cell. From
 // the original northern source, the shortest drop happened at the bedside
 // itself and therefore produced no return edge for the toil12 proof.
 addMaterial(w,'medicine',recipe==='ExciseCarcinoma'?2:1,{type:'ground',x:8,z:domain==='human'?14:6},'medicine');
 if(recipe==='ExciseCarcinoma')addMaterial(w,'medicine',2,{type:'ground',x:4,z:9},'glitterworld-medicine');
 refreshStock(w);
 expect(applyCommand(w,domain==='human'?{type:'surgery-excise-carcinoma',pawnId:patient.id,part:'left-kidney',conditionId:1}:{type:'animal-surgery466',animalId:patient.id,operation:operation!}).ok).toBe(true);
 const task=()=>domain==='human'?doctor.surgery:doctor.animalCare;
 const ready=()=>!!task()?.ingredients?.length&&task()!.ingredients!.every(i=>i.stage==='placed')&&!task()!.consumedMedicine&&!!doctor.motion&&doctor.motion.start*10<effectiveCore297(w)&&doctor.motion.end*10>effectiveCore297(w);
 for(let i=0;i<14000&&!ready()&&!patient.health?.anesthetic;i++)advanceWorldCore297(w);
 expect(ready(),`no native staged return for ${domain}/${recipe} at tick${w.tick}: ${JSON.stringify(task())}`).toBe(true);
 const actual=structuredClone(task()!),edge=structuredClone(doctor.motion!),ingredients=actual.ingredients as SurgicalIngredient[],spot=actual.spot!;
 expect(ingredients.reduce((n,i)=>n+i.quantity,0)).toBe(recipe==='ExciseCarcinoma'?4:1);
 check(w);
 const target=domain==='human'?'Patient1':'Muffalo83',allowed=recipe==='ExciseCarcinoma'?['MedicineIndustrial','MedicineUltratech']:['MedicineHerbal','MedicineIndustrial','MedicineUltratech'];
 let part='<part IsNull="True"/>';
 if(recipe==='ExciseCarcinoma'||recipe==='RemoveBodyPart'){
  const chosen=domain==='human'?'left-kidney':operation!.part;
  const body=domain==='human'?'Human':nativeAnimalAnatomy256((patient as WildAnimal).species).body;
  const index=domain==='human'?HUMAN_PART_MAP.indexOf(chosen):animalPartFact256(body as Parameters<typeof animalPartFact256>[0],chosen)!.index;
  part=`<part><body>${body}</body><index>${index}</index></part>`;
 }
 const bill=`<billStack><bills><li Class="Bill_Medical"><loadID>901</loadID><recipe>${recipe}</recipe>${part}<ingredientSearchRadius>999</ingredientSearchRadius><allowedSkillRange>0~20</allowedSkillRange><ingredientFilter><allowedDefs>${allowed.map(d=>`<li>${d}</li>`).join('')}</allowedDefs></ingredientFilter></li></bills></billStack>`;
 const sourcePatient=readThing(parseXml(`<thing Class="Pawn"><def>${domain==='human'?'Human':'Muffalo'}</def><id>${target}</id>${bill}</thing>`));
 const staged=ingredients.map((i,n)=>({i,ref:`Dose${n+1}`})),last=staged.at(-1)!;
 const placed=staged.map(({i,ref})=>`<li><thing>Thing_${ref}</thing><count>${i.quantity}</count></li>`).join('');
 const sourceDoctor=readThing(parseXml(`<thing Class="Pawn"><def>Human</def><id>Doctor1</id><jobs><curJob><def>DoBill</def><loadID>903</loadID><bill>Bill_901</bill><targetA>Thing_${target}</targetA><targetB>Thing_${last.ref}</targetB><targetC>${raw(w,last.i.cell)}</targetC><count>${last.i.quantity}</count><targetQueueB/><countQueue/><placedThings>${placed}</placedThings></curJob><curDriver Class="JobDriver_DoBill"><curToilIndex>12</curToilIndex><workLeft>0</workLeft><billStartTick>0</billStartTick><ticksSpentDoingRecipeWork>0</ticksSpentDoingRecipeWork></curDriver></jobs><pather><moving>True</moving><peMode>OnCell</peMode><destination>${raw(w,spot)}</destination><nextCell>${raw(w,edge.to)}</nextCell><nextCellCostInitial>${(edge.end-edge.start)*10}</nextCellCostInitial><nextCellCostLeft>${edge.end*10-effectiveCore297(w)}</nextCellCostLeft></pather></thing>`));
 const claim=(ref:string,physical=false)=>`<li><claimant>Thing_Doctor1</claimant><target>Thing_${ref}</target><job>Job_903</job>${physical?'':'<maxPawns>1</maxPawns><stackCount>-1</stackCount>'}</li>`;
 const mapNode=parseXml(`<map><reservationManager><reservations>${claim(target)}${staged.map(({ref})=>claim(ref)).join('')}</reservations></reservationManager><physicalInteractionReservationManager><reservations>${staged.map(({ref})=>claim(ref,true)).join('')}</reservations></physicalInteractionReservationManager></map>`);
 const sourcePiles=staged.map(({i,ref})=>readThing(parseXml(`<thing Class="Medicine"><def>${i.item==='medicine'?'MedicineIndustrial':'MedicineUltratech'}</def><id>${ref}</id><pos>${raw(w,i.cell)}</pos><stackCount>${i.quantity}</stackCount></thing>`)));
 const ctx=new ImportContext({...original,ticksGame:effectiveCore297(w)},{...original.maps[0]!,width:w.width,height:w.height,node:mapNode,things:[sourceDoctor,sourcePatient,...sourcePiles]},w,new ImportNotes(),false);
 ctx.thingIds.set('Doctor1',doctor.id);ctx.thingIds.set(target,patient.id);for(const {i,ref} of staged)ctx.thingIds.set(ref,i.pileId);
 delete doctor.surgery;delete doctor.animalCare;doctor.x=edge.from.x;doctor.z=edge.from.z;doctor.path=[];doctor.moveCooldown=0;delete doctor.motion;doctor.state='idle';
 if(domain==='human')delete (patient as Pawn).surgeryRequest;else delete (patient as WildAnimal).surgery466;
 return {w,doctor,patient,ctx,sourceDoctor,actual,edge,ingredients,domain,admit(){if(domain==='human')importActiveJobs(ctx);else importVeterinaryBills466(ctx);}};
}

it.each([['human','ExciseCarcinoma'],['animal','ExciseCarcinoma'],['animal','Anesthetize'],['animal','Euthanize'],['animal','RemoveBodyPart']] as const)('resumes the real staged %s/%s return without an early dose or work', (domain,recipe)=>{
 const f=preparation(domain,recipe),{w,doctor,patient,ingredients}=f,before={health:structuredClone(patient.health),piles:structuredClone(w.piles),skills:structuredClone(doctor.skills),rng:w.rng,next:w.nextId};
 f.admit();auditImportedReservations(f.ctx);
 const task=domain==='human'?doctor.surgery:doctor.animalCare;
 expect(task,JSON.stringify([...f.ctx.notes.tallies.values()].flatMap(rows=>[...rows.values()].map(row=>row.note)))).toMatchObject({phase:'approach',progress:0,ingredients});
 expect(task!.consumedMedicine).toBeUndefined();expect(patient.health).toEqual(before.health);expect(w.piles).toEqual(before.piles);expect(doctor.skills).toEqual(before.skills);expect(w.rng).toBe(before.rng);expect(w.nextId).toBe(before.next);
 expect(doctor.motion).toMatchObject({from:f.edge.from,to:f.edge.to});expect(doctor.motion!.start).toBeCloseTo(f.edge.start,10);expect(doctor.motion!.end).toBeCloseTo(f.edge.end,10);
 for(const i of ingredients)expect(reservedSource(w,i.pileId)).toBe(i.quantity);
 expect(f.ctx.notes.after.get('reservations')).toBe(1+2*ingredients.length);
 check(w);const copy=deserializeWorld(serializeWorld(w));stepWorld(w,20);stepWorld(copy,20);
 expect(patient.health?.anesthetic).toBeDefined();expect(w.piles.filter(p=>p.kind==='medicine').reduce((n,p)=>n+p.quantity,0)).toBe(before.piles.filter(p=>p.kind==='medicine').reduce((n,p)=>n+p.quantity,0)-1);
 expect(serializeWorld(w)).toBe(serializeWorld(copy));check(w);
},120000);

it.each(['physical-claim','queue','missing-portion','work','deposit'] as const)('refuses a contradictory staged human proof (%s) transactionally',kind=>{
 const f=preparation('human'),{w,doctor,patient,ctx,sourceDoctor}=f;
 if(kind==='physical-claim')at(ctx.map.node,'physicalInteractionReservationManager/reservations')!.children.pop();
 if(kind==='queue')at(sourceDoctor.node,'jobs/curJob/targetQueueB')!.children.push(parseXml('<li>Thing_Dose1</li>'));
 if(kind==='missing-portion')markPileContentWrite379(w.piles.find(p=>p.id===f.ingredients[0]!.pileId)!).quantity--;
 if(kind==='work')at(sourceDoctor.node,'jobs/curDriver/workLeft')!.text='1';
 if(kind==='deposit')at(sourceDoctor.node,'jobs/curJob/targetC')!.text=raw(w,{x:0,z:0});
 const before={doctor:structuredClone(doctor),health:structuredClone(patient.health),piles:structuredClone(w.piles),rng:w.rng,next:w.nextId};
 f.admit();expect(doctor.surgery).toBeUndefined();expect(doctor).toEqual(before.doctor);expect(patient.health).toEqual(before.health);expect(w.piles).toEqual(before.piles);expect(w.rng).toBe(before.rng);expect(w.nextId).toBe(before.next);
 expect((patient as Pawn).surgeryRequest?.exciseCarcinoma460).toEqual({conditionId:1});expect(ctx.notes.after.get('active-jobs')??0).toBe(0);check(w);
},120000);

it.each([['human','none'],['human','whole'],['animal','none'],['animal','whole']] as const)('preserves a %s merged portion with a %s claim',(domain,claim485)=>{
 const f=preparation(domain),{w,doctor,patient,ctx,sourceDoctor}=f,i=f.ingredients.at(-1)!;
 const pile=w.piles.find(p=>p.id===i.pileId)!;
 const originalQuantity=i.quantity+3;
 markPileContentWrite379(pile).quantity=originalQuantity;
 const job=at(sourceDoctor.node,'jobs/curJob')!;
 const last=at(job,'targetB')!.text;
 if(claim485==='none'){
  at(job,'targetB')!.text=''; // The carried object was destroyed by the merge.
  for(const path of ['reservationManager/reservations','physicalInteractionReservationManager/reservations']){
   const rows=at(ctx.map.node,path)!;
   rows.children.splice(0,rows.children.length,...rows.children.filter(r=>at(r,'target')?.text!==last));
  }
 }
 at(ctx.map.things.find(t=>'Thing_'+t.id===last)!.node,'stackCount')!.text=String(originalQuantity);
 refreshStock(w);
 if(domain==='animal'){
  const neutral=withoutSleepClamor545(serializeWorld(w));
  expect(serializeWorld(deserializeWorld(asOldSchema(neutral,484)))).toBe(asNumberOnly(neutral,484));
 }
 f.admit();
 const task=domain==='human'?doctor.surgery:doctor.animalCare;
 expect(task?.ingredients?.at(-1)).toEqual({...i,claim485});
 expect(pile.quantity).toBe(originalQuantity);expect(reservedSource(w,pile.id)).toBe(claim485==='whole'?pile.quantity:0);
 const json=serializeWorld(w);
 expect(()=>deserializeWorld(asOldSchema(withoutSleepClamor545(json),484))).toThrow(/Invalid version484 save/);
 const copy=deserializeWorld(json);stepWorld(w,20);stepWorld(copy,20);
 expect(patient.health?.anesthetic).toBeDefined();
 expect(pile.quantity).toBe(originalQuantity-Number(f.ingredients[0]===i));
 expect(reservedSource(w,pile.id)).toBe(claim485==='whole'?pile.quantity:0);
 expect(serializeWorld(w)).toBe(serializeWorld(copy));check(w);
},120000);

it('resumes a single human dose already on the ground without transferring it to the doctor',()=>{
 const f=preparation('human'),{w,doctor,patient,ctx,sourceDoctor}=f,i=f.ingredients.at(-1)!;
 const bill=at(ctx.map.things[1]!.node,'billStack/bills/li')!;
 at(bill,'recipe')!.text='Anesthetize';
 bill.children[bill.children.findIndex(n=>n.name==='part')]=parseXml('<part IsNull="True"/>');
 at(bill,'ingredientFilter/allowedDefs')!.children.unshift(parseXml('<li>MedicineHerbal</li>'));
 const job=at(sourceDoctor.node,'jobs/curJob')!,last=at(job,'targetB')!.text;
 const placed=at(job,'placedThings')!;placed.children.splice(0,placed.children.length-1);
 at(placed.children[0],'count')!.text='1';at(job,'count')!.text='1';
 for(const path of ['reservationManager/reservations','physicalInteractionReservationManager/reservations']){
  const rows=at(ctx.map.node,path)!;
  rows.children.splice(0,rows.children.length,...rows.children.filter(r=>[last,'Thing_Patient1'].includes(at(r,'target')?.text??'')));
 }
 w.piles=w.piles.filter(p=>p.id!==f.ingredients[0]!.pileId);
 markPileContentWrite379(w.piles.find(p=>p.id===i.pileId)!).quantity=1;
 refreshStock(w);
 f.admit();
 expect(doctor.surgery).toMatchObject({common458:'anesthetize',phase:'approach',ingredients:[{...i,quantity:1}]});
 expect(doctor.surgery?.medicine).toBeUndefined();expect(patient.health?.anesthetic).toBeUndefined();
 expect(reservedSource(w,i.pileId)).toBe(1);
 const json=serializeWorld(w);
 expect(()=>deserializeWorld(asOldSchema(withoutSleepClamor545(json),484))).toThrow(/Invalid version484 save.*surgery/is);
 const copy=deserializeWorld(json);stepWorld(w,20);stepWorld(copy,20);
 expect(patient.health?.anesthetic).toBeDefined();
 expect(w.piles.some(p=>p.id===i.pileId)).toBe(false);expect(doctor.surgery).toBeUndefined();
 expect(serializeWorld(w)).toBe(serializeWorld(copy));check(w);
},120000);
