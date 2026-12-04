import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {convertRwsSave,ImportContext} from '../src/import/rimworld/convert.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {readMedicalBillCandidate458,importMedicalRequests458} from '../src/import/rimworld/import-medical-bills-458.ts';
import {importActiveJobs} from '../src/import/rimworld/import-active-jobs.ts';
import {auditImportedReservations} from '../src/import/rimworld/import-reservation-audit.ts';
import {HUMAN_PART_MAP} from '../src/import/rimworld/map-pawns.ts';
import {surgeryCamp} from './helpers/surgery-v192.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {lyingPatient} from '../src/sim/care-access.ts';
import {anestheticCivilBornAt271} from '../src/sim/anesthetic.ts';
import {EXCISE_CARCINOMA_460} from '../src/sim/excise-carcinoma-460.ts';
import {GENERAL_REMOVAL_459} from '../src/sim/general-removal-459.ts';
import {at} from '../src/import/rimworld/xml.ts';
import {addMaterial,refreshStock,reservedSource} from '../src/sim/materials.ts';
import type {BodyPartId} from '../src/sim/body-definition.ts';
import type {World,Cell} from '../src/sim/types.ts';
import {isLocatedSurgery475} from '../src/sim/surgery-state.ts';

const original=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
const defs=['MedicineHerbal','MedicineIndustrial','MedicineUltratech'];
function bill(recipe='Anesthetize',extra='',allowed=defs,part?:BodyPartId){
 const anatomical=part?`<part><body>Human</body><index>${HUMAN_PART_MAP.indexOf(part)}</index></part>`:'<part IsNull="True"/>';
 return `<li Class="Bill_Medical"><loadID>901</loadID><recipe>${recipe}</recipe>${anatomical}<ingredientSearchRadius>999</ingredientSearchRadius><allowedSkillRange>0~20</allowedSkillRange><ingredientFilter><allowedDefs>${allowed.map(d=>`<li>${d}</li>`).join('')}</allowedDefs><allowedHitPointsPercents>0~1</allowedHitPointsPercents><allowedQualityLevels>Awful~Legendary</allowedQualityLevels></ingredientFilter>${extra}</li>`;
}
function context(){
 const c=surgeryCamp(),w=c.world;for(const p of w.pawns){delete p.traits;delete p.background;}delete w.pawns.find(p=>p.id===c.patientId)!.health!.infections;
 const save={...readRwsSave(original),ticksGame:w.tick*10},map={...save.maps[0]!,width:w.width,height:w.height,things:[]};
 const ctx=new ImportContext(save,map,w,new ImportNotes(),false);
 return {...c,ctx,w,doctor:w.pawns.find(p=>p.id===c.doctorId)!,patient:w.pawns.find(p=>p.id===c.patientId)!};
}
const raw=(w:World,c:Cell)=>`(${c.x},0,${w.height-1-c.z})`;
function patientSource(f:ReturnType<typeof context>,rows:string,jobs=''){
 const t=readThing(parseXml(`<thing Class="Pawn"><def>Human</def><id>Patient1</id><pos>${raw(f.w,f.patient)}</pos><billStack><bills>${rows}</bills></billStack>${jobs}</thing>`));f.ctx.thingIds.set(t.id,f.patient.id);f.ctx.map.things.push(t);return t;
}
function check(w:World){expect(validateWorld(w),`tick ${w.tick}`).toEqual([]);const saved=serializeWorld(w);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);}

it.each(['Anesthetize','Euthanize'] as const)('converts an actual serialized %s pending bill to one native request without medicine/RNG/clinical work',recipe=>{
 const parsed=readRwsSave(original),person=parsed.maps[0]!.things.find(t=>t.cls==='Pawn'&&t.def==='Human'&&t.faction===parsed.playerFaction)!;
 const source=original.replace(`<id>${person.id}</id>`,`<id>${person.id}</id><billStack><bills>${bill(recipe)}</bills></billStack>`);
 const before=readRwsSave(source),result=convertRwsSave(before,{planet:false}),p=result.world.pawns.find(p=>p.id===result.thingIds.get(person.id))!;
 expect(p.surgeryRequest).toMatchObject({part:'torso',requestedAt:result.world.tick,common458:recipe==='Anesthetize'?'anesthetize':'euthanize'});
 expect(p.health!.anesthetic).toBeUndefined();expect(result.notes.tallies.get('production')&&[...result.notes.tallies.get('production')!.values()].some(r=>r.def.startsWith(recipe)&&r.status==='adapted')).toBe(true);check(result.world);
});

it('exposes a pure generic medical reader with the real part, recipe, filter and consumed counters for later recipes',()=>{
 const f=context(),part=HUMAN_PART_MAP.indexOf('left-lung'),row=bill('RemoveBodyPart','<consumedMedicine><keys><li>MedicineIndustrial</li></keys><values><li>1</li></values></consumedMedicine>').replace('<part IsNull="True"/>',`<part><body>Human</body><index>${part}</index></part>`),source=patientSource(f,row),before=structuredClone(f.w);
 const result=readMedicalBillCandidate458(f.ctx,source);expect(result.ok).toBe(true);
 if(result.ok)expect(result.candidate).toMatchObject({patient:f.patient,id:'Bill_901',recipe:'RemoveBodyPart',part:'left-lung',allowedMedicine:['herbal-medicine','medicine','glitterworld-medicine'],consumedMedicine:[{item:'medicine',quantity:1}]});
 expect(f.w).toEqual(before);
});

it.each(['<keys><li>MedicineIndustrial</li></keys><values/>','<keys><li>MedicineIndustrial</li></keys><values><li>0.5</li></values>'])('refuses an unreadable consumed medicine ledger %s without effects',ledger=>{
 const f=context(),source=patientSource(f,bill('Euthanize',`<consumedMedicine>${ledger}</consumedMedicine>`)),before=structuredClone(f.w);
 expect(readMedicalBillCandidate458(f.ctx,source).ok).toBe(false);importMedicalRequests458(f.ctx);expect(f.w).toEqual(before);expect(f.ctx.notes.summary('production').dropped).toBe(1);check(f.w);
});

it.each(['queue','filter','suspended','doctor','unknown'] as const)('declares unavailable %s medical requests without altering original owners or consuming medicine',kind=>{
 const f=context(),rows=kind==='queue'?bill()+bill('Euthanize'):kind==='filter'?bill('Anesthetize','',['MedicineHerbal']):kind==='suspended'?bill('Anesthetize','<suspended>True</suspended>'):kind==='doctor'?bill('Anesthetize','<pawnRestriction>Thing_Doctor1</pawnRestriction>'):bill('UnknownSurgery');
 patientSource(f,rows);const before=structuredClone(f.w);importMedicalRequests458(f.ctx);expect(f.w).toEqual(before);expect([...f.ctx.notes.tallies.get('production')!.values()].every(r=>r.status==='dropped'&&r.note)).toBe(true);check(f.w);
});

// Schema 485 resumes deposited single human doses instead of refusing every
// one. This toil-12 return has neither the patient's real bed nor a deposited
// dose, so it is refused at its first missing owner, the operating bed.
it('retains the pending request while refusing a toil-12 return without its real operating bed',()=>{
 const f=context();patientSource(f,bill('Euthanize'));
 const source=readThing(parseXml('<thing Class="Pawn"><def>Human</def><id>Doctor1</id><jobs><curJob><def>DoBill</def><bill>Bill_901</bill><targetA>Thing_Patient1</targetA></curJob><curDriver Class="JobDriver_DoBill"><curToilIndex>12</curToilIndex></curDriver></jobs></thing>'));
 f.ctx.thingIds.set(source.id,f.doctor.id);f.ctx.map.things.unshift(source);const rng=f.w.rng,next=f.w.nextId;
 importActiveJobs(f.ctx);expect(f.patient.surgeryRequest?.common458).toBe('euthanize');expect(f.doctor.surgery).toBeUndefined();expect(f.ctx.notes.after.get('active-jobs')??0).toBe(0);
 expect([...f.ctx.notes.tallies.get('active-jobs')!.values()].some(r=>r.status==='dropped'&&r.note?.includes('ne possède pas son véritable lit opératoire'))).toBe(true);expect(f.w.rng).toBe(rng);expect(f.w.nextId).toBe(next);check(f.w);
});

it.each(['Euthanize','RemoveBodyPart','ExciseCarcinoma'] as const)('resumes %s work only on its real patient, bedside and ledger, regardless of Thing order',recipe=>{
 const f=context(),{w,patient,doctor}=f,excision=recipe==='ExciseCarcinoma',removal=recipe==='RemoveBodyPart';
 const choice=excision?{part:'left-kidney' as const,exciseCarcinoma460:{conditionId:1}}:removal?{part:'tongue' as const,removePart459:true}:{part:'torso' as const,common458:'euthanize'};
 const work=excision?EXCISE_CARCINOMA_460.work:removal?GENERAL_REMOVAL_459.workCore:500;
 if(excision){
  patient.health!.animalAgeConditions={revision:1,nextId:2,cases:[{id:1,kind:'Carcinoma',part:'left-kidney',bornAt:w.tick,ageCore:0,severity:Math.fround(.3),noPain:false,growth:{mode:0,growingFactor:1,remissionFactor:1},tend:{ticksLeft:-1,quality:0,totalQuality:0}}]};
  doctor.skills.medicine.level=12;
  addMaterial(w,'medicine',2,{type:'ground',x:12,z:6},'glitterworld-medicine');refreshStock(w);
 }
 const command=excision?{type:'surgery-excise-carcinoma' as const,part:'left-kidney' as const,conditionId:1}:removal?{type:'surgery-remove-part' as const,part:'tongue' as const}:{type:'surgery-common' as const,part:'torso' as const,operation:'euthanize' as const};
 expect(applyCommand(w,{...command,pawnId:patient.id}).ok).toBe(true);expect(applyCommand(w,{type:'priority',pawnId:doctor.id,work:'doctor',value:1}).ok).toBe(true);
 for(let i=0;i<900&&doctor.surgery?.phase!=='work';i++)stepWorld(w);
 expect(doctor.surgery?.phase).toBe('work');check(w);const actual=structuredClone(doctor.surgery!),anesthetic=structuredClone(patient.health!.anesthetic!),skills=structuredClone(doctor.skills),rng=w.rng,next=w.nextId,medicine=w.piles.filter(p=>p.kind==='medicine').reduce((n,p)=>n+p.quantity,0);
 const medicineDef=actual.consumedMedicine==='glitterworld-medicine'?'MedicineUltratech':'MedicineIndustrial';
 const consumed=`<consumedMedicine><keys><li>${medicineDef}</li></keys><values><li>1</li></values></consumedMedicine>`;
 f.ctx=new ImportContext({...f.ctx.save,ticksGame:w.tick*10},f.ctx.map,w,f.ctx.notes,false);
 patientSource(f,bill(recipe,consumed,excision?defs.slice(1):defs,excision||removal?choice.part:undefined),'<jobs><curJob><def>LayDown</def><targetA>Thing_Bed1</targetA></curJob><curDriver><curToilIndex>2</curToilIndex><asleep>False</asleep></curDriver></jobs>');
 const placed=(actual.ingredients??[]).map((ingredient,index)=>{
  const id=`Medicine${index+1}`;f.ctx.thingIds.set(id,ingredient.pileId);
  return `<li><thing>Thing_${id}</thing><count>${ingredient.quantity}</count></li>`;
 }).join('');
 const source=readThing(parseXml(`<thing Class="Pawn"><def>Human</def><id>Doctor1</id><jobs><curJob><def>DoBill</def><loadID>903</loadID><bill>Bill_901</bill><targetA>Thing_Patient1</targetA><placedThings>${placed}</placedThings></curJob><curDriver Class="JobDriver_DoBill"><curToilIndex>14</curToilIndex><billStartTick>${anestheticCivilBornAt271(patient.health!)!*10}</billStartTick><workLeft>${work-actual.progress}</workLeft><ticksSpentDoingRecipeWork>${actual.workCore}</ticksSpentDoingRecipeWork></curDriver></jobs><pather><moving>False</moving></pather></thing>`));
 f.ctx.thingIds.set(source.id,doctor.id);f.ctx.thingIds.set('Bed1',f.bedId);f.ctx.map.things.unshift(source);
 delete patient.surgeryRequest;patient.need=null;patient.state='downed';delete doctor.surgery;doctor.state='idle';
 const reservations=parseXml(`<map><reservationManager><reservations><li><claimant>Thing_Doctor1</claimant><target>Thing_Patient1</target><job>Job_903</job><maxPawns>1</maxPawns><stackCount>-1</stackCount></li></reservations></reservationManager></map>`);f.ctx.map.node.children.push(...reservations.children);
 importActiveJobs(f.ctx);auditImportedReservations(f.ctx);expect(lyingPatient(patient)).toBe(true);
 const resumed=w.pawns.find(p=>p.id===doctor.id)!.surgery;
 expect(resumed).toMatchObject({patientId:patient.id,bedId:f.bedId,phase:'work',...choice,consumedMedicine:actual.consumedMedicine,progress:Math.fround(work-Math.fround(work-actual.progress)),workCore:actual.workCore});
 expect(resumed?.ingredients).toEqual(actual.ingredients);
 for(const ingredient of actual.ingredients??[])expect(reservedSource(w,ingredient.pileId)).toBe(ingredient.quantity);
 expect(patient.health!.anesthetic).toEqual(anesthetic);expect(doctor.skills).toEqual(skills);expect(w.rng).toBe(rng);expect(w.nextId).toBe(next);expect(w.piles.filter(p=>p.kind==='medicine').reduce((n,p)=>n+p.quantity,0)).toBe(medicine);
 expect(f.ctx.notes.after.get('reservations')).toBe(1);check(w);const copy=deserializeWorld(serializeWorld(w));stepWorld(w,3);stepWorld(copy,3);expect(copy).toEqual(w);check(w);
});

/** Prepare the original dose through native pickup and capture an actual
 * partly charged travel edge before the doctor reaches the patient's bed. */
function carriedPreparation(){
 const f=context(),{w,doctor,patient}=f;
 expect(applyCommand(w,{type:'surgery-common',pawnId:patient.id,part:'torso',operation:'euthanize'}).ok).toBe(true);
 expect(applyCommand(w,{type:'priority',pawnId:doctor.id,work:'doctor',value:1}).ok).toBe(true);
 for(let i=0;i<900;i++){
  if(doctor.surgery?.phase==='approach'&&doctor.surgery.medicine?.carryPileId&&doctor.motion&&doctor.motion.start<w.tick&&doctor.motion.end>w.tick)break;
  stepWorld(w);
 }
 expect(doctor.surgery?.phase).toBe('approach');expect(doctor.motion).toBeDefined();check(w);
 const task=structuredClone(doctor.surgery!),edge=structuredClone(doctor.motion!),dose=w.piles.find(q=>q.id===task.medicine!.carryPileId)!;
 if(!isLocatedSurgery475(task))throw Error('The native carried approach must already have selected its bedside');
 expect(edge.start).toBeLessThan(w.tick);expect(edge.end).toBeGreaterThan(w.tick);expect(patient.health!.anesthetic).toBeUndefined();
 f.ctx=new ImportContext({...f.ctx.save,ticksGame:w.tick*10},f.ctx.map,w,f.ctx.notes,false);
 patientSource(f,bill('Euthanize'));
 const source=readThing(parseXml(`<thing Class="Pawn"><def>Human</def><id>Doctor1</id><jobs><curJob><def>DoBill</def><loadID>903</loadID><bill>Bill_901</bill><targetA>Thing_Patient1</targetA><targetB>Thing_Dose1</targetB><count>1</count><targetQueueB/><countQueue/><placedThings/></curJob><curDriver Class="JobDriver_DoBill"><curToilIndex>7</curToilIndex><workLeft>0</workLeft><billStartTick>0</billStartTick><ticksSpentDoingRecipeWork>0</ticksSpentDoingRecipeWork></curDriver></jobs><pather><moving>True</moving><peMode>OnCell</peMode><destination>${raw(w,task.spot)}</destination><nextCell>${raw(w,edge.to)}</nextCell><nextCellCostInitial>${(edge.end-edge.start)*10}</nextCellCostInitial><nextCellCostLeft>${(edge.end-w.tick)*10}</nextCellCostLeft></pather></thing>`));
 f.ctx.thingIds.set(source.id,doctor.id);f.ctx.thingIds.set('Dose1',dose.id);f.ctx.map.things.unshift(source);
 const reservations=parseXml('<map><reservationManager><reservations><li><claimant>Thing_Doctor1</claimant><target>Thing_Patient1</target><job>Job_903</job><maxPawns>1</maxPawns><stackCount>-1</stackCount></li><li><claimant>Thing_Doctor1</claimant><target>Thing_Dose1</target><job>Job_903</job><maxPawns>1</maxPawns><stackCount>1</stackCount></li></reservations></reservationManager></map>');
 f.ctx.map.node.children.push(...reservations.children);
 delete patient.surgeryRequest;delete doctor.surgery;doctor.x=edge.from.x;doctor.z=edge.from.z;doctor.path=[];doctor.moveCooldown=0;delete doctor.motion;doctor.state='idle';doctor.interruptedCargo=true;
 return {...f,source,task,edge,dose};
}

it.each([true,false])('resumes the original carried surgical dose with its reservation and charged edge (moving serialized: %s)',serialized=>{
 const {ctx,w,doctor,patient,task,edge,dose,source}=carriedPreparation(),before={health:structuredClone(patient.health),piles:structuredClone(w.piles),skills:structuredClone(doctor.skills),rng:w.rng,next:w.nextId};
 if(!serialized){const path=at(source.node,'pather')!;path.children.splice(path.children.indexOf(at(path,'moving')!),1);}
 importActiveJobs(ctx);auditImportedReservations(ctx);
 expect(doctor.surgery).toEqual({...task,medicine:{item:dose.item,sourcePileId:dose.id,carryPileId:dose.id,quantity:1}});
 expect(doctor.motion).toMatchObject({from:edge.from,to:edge.to,start:edge.start,end:edge.end,coreMove297:true});
 expect(doctor.moveCooldown).toBe(edge.end-w.tick);expect(doctor.x!==task.spot.x||doctor.z!==task.spot.z).toBe(true);
 expect(doctor.interruptedCargo).toBeUndefined();expect(patient.health).toEqual(before.health);expect(w.piles).toEqual(before.piles);expect(doctor.skills).toEqual(before.skills);expect(w.rng).toBe(before.rng);expect(w.nextId).toBe(before.next);
 expect(ctx.notes.after.get('reservations')).toBe(2);check(w);
 const reload=deserializeWorld(serializeWorld(w));for(let i=0;i<120&&!doctor.surgery?.consumedMedicine;i++){stepWorld(w);stepWorld(reload);}
 expect(doctor.surgery?.consumedMedicine).toBe(dose.item);expect(w.piles.some(q=>q.id===dose.id)).toBe(false);expect(reload).toEqual(w);check(w);
});

it.each(['reservation','dose','destination','work','queue','edge','stopped'] as const)('refuses contradictory surgical travel proof: %s',kind=>{
 const {ctx,w,doctor,patient,source}=carriedPreparation();
 if(kind==='reservation')at(ctx.map.node,'reservationManager/reservations')!.children.splice(0);
 if(kind==='dose')at(source.node,'jobs/curJob/targetB')!.text='Thing_OtherDose';
 if(kind==='destination')at(source.node,'pather/destination')!.text=raw(w,{x:1,z:1});
 if(kind==='work')at(source.node,'jobs/curDriver/ticksSpentDoingRecipeWork')!.text='1';
 if(kind==='queue')at(source.node,'jobs/curJob/targetQueueB')!.children.push(parseXml('<li>Thing_OtherDose</li>'));
 if(kind==='edge')at(source.node,'pather/nextCellCostLeft')!.text='0';
 if(kind==='stopped')at(source.node,'pather/moving')!.text='False';
 const before={doctor:structuredClone(doctor),health:structuredClone(patient.health),piles:structuredClone(w.piles),rng:w.rng,next:w.nextId};
 importActiveJobs(ctx);
 expect(patient.surgeryRequest?.common458).toBe('euthanize');expect(doctor).toEqual(before.doctor);expect(patient.health).toEqual(before.health);expect(w.piles).toEqual(before.piles);expect(w.rng).toBe(before.rng);expect(w.nextId).toBe(before.next);
 expect(ctx.notes.after.get('active-jobs')??0).toBe(0);check(w);
});
