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
import {coreMoveDuration297} from '../src/sim/human-move-core-297.ts';
import {terrainTravelDelay} from '../src/sim/furniture-travel.ts';
import {bedInteractionCells336} from '../src/sim/care-access.ts';
import {addMaterial,refreshStock,reservedSource} from '../src/sim/materials.ts';
import {medicalModel} from '../src/sim/body-model.ts';
import {nativeAnimalAnatomy256} from '../src/sim/native-animal-anatomy-256.ts';
import {animalPartFact256} from '../src/sim/animal-anatomy-v256.ts';
import {animalNutritionMax} from '../src/sim/animal-life.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {TICKS_PER_DAY,type World,type Pawn,type Cell} from '../src/sim/types.ts';
import type {WildAnimal} from '../src/sim/wildlife-state.ts';
import {surgeryCamp} from './helpers/surgery-v192.ts';
import {declaredAnimalClinicPatient} from './scenarios/animal-clinic-save.ts';
import {asNumberOnly,asOldSchema} from './scenarios/old-schema.ts';
import {SURGICAL_COLLECTION_SCHEMA488} from '../src/sim/surgical-collection-488.ts';
import {expireExplicitFood469} from '../src/sim/food-expiration.ts';
import {ROT_DAYS} from '../src/sim/food-preservation.ts';

const original=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8'));
type Domain='human'|'animal';
const raw=(w:World,c:Cell)=>`(${c.x},0,${w.height-1-c.z})`;
const medicineCount=(w:World)=>w.piles.filter(p=>p.kind==='medicine').reduce((n,p)=>n+p.quantity,0);
function check(w:World){
 expect(validateWorld(w),`tick ${w.tick}, phase ${w.phaseCore297}`).toEqual([]);
 const saved=serializeWorld(w);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);return saved;
}

/** Declared synthetic Core boundary, not a naturally played RWS. All clinical
 * owners and the map originate in the existing native clinic fixtures. The
 * selected source, queue, held owner and charged edge are stated explicitly;
 * no future deposit is supplied to Elsewhere's runtime. */
function collection(domain:Domain,toil:4|7,recipe:'ExciseCarcinoma'|'Anesthetize'='ExciseCarcinoma'){
 let w:World,doctor:Pawn,patient:Pawn|WildAnimal,spot:Cell;
 if(domain==='human'){
  const c=surgeryCamp();w=c.world;doctor=w.pawns.find(p=>p.id===c.doctorId)!;patient=w.pawns.find(p=>p.id===c.patientId)!;
  const bed=w.structures.find(s=>s.id===c.bedId)!;
  delete patient.health!.infections;
  Object.assign(patient,{x:bed.x,z:bed.z,state:'resting',path:[],moveCooldown:0,need:{kind:'sleep',phase:'sleep',bedId:bed.id,target:{x:bed.x,z:bed.z},medical:'patient'}});
  delete patient.motion;spot=bedInteractionCells336(w,patient)![0]!;
 }else {
  const c=declaredAnimalClinicPatient('muffalo','industrial');w=c.w;doctor=c.doctor;patient=c.a;
  patient.health!.injuries=[];patient.food=animalNutritionMax(patient)*.95;patient.rest=1;patient.domestic!.care='best';
  expect(applyCommand(w,{type:'designate',kind:'animal-sleeping-spot',x:patient.x,z:patient.z}).ok).toBe(true);
  const bed=w.structures.find(s=>s.kind==='animal-sleeping-spot')!;bed.medical=true;
  patient.animalRest={spotId:bed.id,phase:'sleep'};patient.state='sleeping';spot={x:patient.x-1,z:patient.z};
 }
 for(const p of w.pawns){
  delete p.traits;delete p.background;p.schedule.fill('work');
  for(const key of Object.keys(p.priorities) as (keyof Pawn['priorities'])[])p.priorities[key]=0;
 }
 doctor.skills.medicine.level=12;doctor.priorities.doctor=1;
 if(domain==='human'){(patient as Pawn).priorities.patient=1;(patient as Pawn).priorities.bedrest=3;}
 if(recipe==='ExciseCarcinoma')patient.health!.animalAgeConditions={revision:1,nextId:2,cases:[{
  id:1,kind:'Carcinoma',part:'left-kidney',bornAt:w.tick,ageCore:0,severity:Math.fround(.3),noPain:true,
  growth:{mode:1,growingFactor:1,remissionFactor:1},tend:{ticksLeft:180000,quality:.5,totalQuality:.5},
 }]};
 w.piles=w.piles.filter(p=>p.kind!=='medicine');
 const doseCount=recipe==='ExciseCarcinoma'?2:1,sourceCell={x:13,z:3};
 addMaterial(w,'medicine',toil===4?25:doseCount,{type:'ground',...sourceCell},'medicine');
 const primary=w.piles.find(p=>p.kind==='medicine')!;
 if(toil===7){primary.owner={type:'pawn',pawnId:doctor.id};doctor.interruptedCargo=true;}
 if(recipe==='ExciseCarcinoma')addMaterial(w,'medicine',2,{type:'ground',x:4,z:9},'glitterworld-medicine');
 const queued=w.piles.find(p=>p.item==='glitterworld-medicine');refreshStock(w);
 const from=toil===4?{x:12,z:3}:{x:spot.x-2,z:spot.z},to={x:from.x+1,z:from.z};
 Object.assign(doctor,{...from,path:[],moveCooldown:0,state:'idle'});delete doctor.motion;
 const total=coreMoveDuration297(from,to,1,terrainTravelDelay(w,to.z*w.width+to.x),false)*10,left=total-5;
 const patientRef=domain==='human'?'Patient1':'Muffalo83';
 const body=domain==='human'?'Human':nativeAnimalAnatomy256((patient as WildAnimal).species).body;
 const part=recipe==='Anesthetize'?'<part IsNull="True"/>':`<part><body>${body}</body><index>${domain==='human'?HUMAN_PART_MAP.indexOf('left-kidney'):animalPartFact256(body as Parameters<typeof animalPartFact256>[0],'left-kidney')!.index}</index></part>`;
 const allowed=recipe==='Anesthetize'?'<li>MedicineHerbal</li><li>MedicineIndustrial</li><li>MedicineUltratech</li>':'<li>MedicineIndustrial</li><li>MedicineUltratech</li>';
 const patientSource=readThing(parseXml(`<thing Class="Pawn"><def>${domain==='human'?'Human':'Muffalo'}</def><id>${patientRef}</id><pos>${raw(w,patient)}</pos><billStack><bills><li Class="Bill_Medical"><loadID>901</loadID><recipe>${recipe}</recipe>${part}<ingredientSearchRadius>999</ingredientSearchRadius><allowedSkillRange>0~20</allowedSkillRange><ingredientFilter><allowedDefs>${allowed}</allowedDefs></ingredientFilter></li></bills></billStack></thing>`));
 // At toil 7 count can retain the final single pickup while two compatible
 // doses have already coalesced in the hands. It is not the held quantity.
 const count=toil===7?1:doseCount;
 const sourceDoctor=readThing(parseXml(`<thing Class="Pawn"><def>Human</def><id>Doctor1</id><pos>${raw(w,from)}</pos><jobs><curJob><def>DoBill</def><loadID>903</loadID><bill>Bill_901</bill><targetA>Thing_${patientRef}</targetA><targetB>Thing_Dose1</targetB><count>${count}</count><targetQueueB>${queued?'<li>Thing_Dose2</li>':''}</targetQueueB><countQueue>${queued?'<li>2</li>':''}</countQueue><placedThings/></curJob><curDriver Class="JobDriver_DoBill"><curToilIndex>${toil}</curToilIndex><workLeft>0</workLeft><billStartTick>0</billStartTick><ticksSpentDoingRecipeWork>0</ticksSpentDoingRecipeWork></curDriver></jobs><pather><moving>True</moving><peMode>${toil===4?'Touch':'OnCell'}</peMode><destination>${toil===4?'Thing_Dose1':raw(w,spot)}</destination><nextCell>${raw(w,to)}</nextCell><nextCellCostInitial>${total}</nextCellCostInitial><nextCellCostLeft>${left}</nextCellCostLeft></pather></thing>`));
 const sourcePiles=[primary,...queued?[queued]:[]].map((pile,i)=>readThing(parseXml(`<thing Class="Medicine"><def>${pile.item==='medicine'?'MedicineIndustrial':'MedicineUltratech'}</def><id>Dose${i+1}</id><pos>${raw(w,pile.owner.type==='ground'?pile.owner:from)}</pos><stackCount>${pile.quantity}</stackCount></thing>`)));
 const claim=(ref:string,physical=false)=>`<li><claimant>Thing_Doctor1</claimant><target>Thing_${ref}</target><job>Job_903</job>${physical?'':'<maxPawns>1</maxPawns><stackCount>-1</stackCount>'}</li>`;
 const mapNode=parseXml(`<map><reservationManager><reservations>${claim(patientRef)}${claim('Dose1')}${queued?claim('Dose2'):''}</reservations></reservationManager><physicalInteractionReservationManager><reservations/></physicalInteractionReservationManager></map>`);
 const ctx=new ImportContext({...original,ticksGame:effectiveCore297(w)},{...original.maps[0]!,width:w.width,height:w.height,node:mapNode,things:[sourceDoctor,patientSource,...sourcePiles]},w,new ImportNotes(),false);
 ctx.thingIds.set('Doctor1',doctor.id);ctx.thingIds.set(patientRef,patient.id);ctx.thingIds.set('Dose1',primary.id);if(queued)ctx.thingIds.set('Dose2',queued.id);
 return {w,doctor,patient,ctx,sourceDoctor,primary,queued,toil,from,to,total,left,spot,claim,
  task(){return domain==='human'?doctor.surgery:doctor.animalCare;},
  admit(){if(domain==='human')importActiveJobs(ctx);else importVeterinaryBills466(ctx);},
 };
}

it.each([['human',4],['human',7],['animal',4],['animal',7]] as const)('imports and replays the original %s collection at toil %i through actual deposits',(domain,toil)=>{
 const f=collection(domain,toil),{w,doctor,patient,primary,queued}=f;
 const before={piles:structuredClone(w.piles),health:structuredClone(patient.health),skills:structuredClone(doctor.skills),rng:w.rng,next:w.nextId};
 f.admit();auditImportedReservations(f.ctx);
 const task=f.task();expect(task,JSON.stringify([...f.ctx.notes.tallies.values()].flatMap(rows=>[...rows.values()].map(row=>row.note)))).toBeDefined();
 expect(task!.collection488).toMatchObject({toil,targetPileId:primary.id,count:toil===4?2:1,queue:[{pileId:queued!.id,quantity:2}],heldPileId:toil===4?null:primary.id,...toil===4?{touch:true}:{}});
 expect(task!.collection488!.reservedPileIds.toSorted((a,b)=>a-b)).toEqual([primary.id,queued!.id].toSorted((a,b)=>a-b));
 expect(task!.ingredients).toEqual([]);expect(task!.consumedMedicine).toBeUndefined();
 if(toil===4){expect(task).not.toHaveProperty('spot');expect(task).not.toHaveProperty('bedId');expect(reservedSource(w,primary.id)).toBe(25);}
 else {expect(task!.spot).toEqual(f.spot);expect(primary.owner).toEqual({type:'pawn',pawnId:doctor.id});expect(primary.quantity).toBe(2);}
 expect(w.piles).toEqual(before.piles);expect(patient.health).toEqual(before.health);expect(doctor.skills).toEqual(before.skills);expect(w.rng).toBe(before.rng);expect(w.nextId).toBe(before.next);
 expect(doctor.motion).toMatchObject({from:f.from,to:f.to});expect(doctor.motion!.end).toBeCloseTo((effectiveCore297(w)+f.left)/10,10);
 expect(f.ctx.notes.after.get('reservations')).toBe(3);
 const copy=deserializeWorld(check(w)),end=doctor.motion!.end*10;
 while(effectiveCore297(w)+1<end){advanceWorldCore297(w);advanceWorldCore297(copy);expect(f.task()!.ingredients).toEqual([]);expect(medicineCount(w)).toBe(medicineCount(copy));expect(patient.health?.anesthetic).toBeUndefined();}
 let staged=false;
 for(let i=0;i<12000&&!staged;i++){
  advanceWorldCore297(w);advanceWorldCore297(copy);
  staged=!!f.task()&&!f.task()!.collection488&&!!f.task()!.ingredients?.every(row=>row.stage==='placed');
  if(patient.health?.anesthetic)break;
 }
 expect(staged,`collection did not stage: ${JSON.stringify(f.task())}`).toBe(true);
 expect(f.task()!.ingredients!.reduce((sum,row)=>sum+row.quantity,0)).toBe(4);
 expect(f.task()!.ingredients!.every(row=>row.corePlaced488&&!(row.cell.x===0&&row.cell.z===0))).toBe(true);
 expect(w.piles.some(p=>p.owner.type==='pawn'&&p.owner.pawnId===doctor.id)).toBe(false);expect(patient.health?.anesthetic).toBeUndefined();
 expect(medicineCount(w)).toBe(before.piles.filter(p=>p.kind==='medicine').reduce((sum,p)=>sum+p.quantity,0));
 expect(serializeWorld(w)).toBe(serializeWorld(copy));check(w);
 stepWorld(w,2);stepWorld(copy,2);expect(patient.health?.anesthetic).toBeDefined();expect(serializeWorld(w)).toBe(serializeWorld(copy));check(w);
},120000);

it('retains the independent cargo at toil 4 and validates the historical schema before migrating',()=>{
 const f=collection('human',4),{w,doctor,sourceDoctor,ctx}=f,old=SURGICAL_COLLECTION_SCHEMA488-1;
 const neutral=serializeWorld(surgeryCamp().world);
 expect(serializeWorld(deserializeWorld(asOldSchema(neutral,old)))).toBe(asNumberOnly(neutral,old));
 const id=w.nextId;
 addMaterial(w,'medicine',1,{type:'pawn',pawnId:doctor.id},'medicine');
 const cargo=w.piles.find(p=>p.id===id)!;
 doctor.interruptedCargo=true;
 ctx.thingIds.set('CarriedDose',cargo.id);
 at(sourceDoctor.node,'jobs/curJob/count')!.text='1';
 f.admit();
 expect(doctor.interruptedCargo).toBeUndefined();
 expect(doctor.surgery?.collection488).toMatchObject({toil:4,count:1,targetPileId:f.primary.id,heldPileId:cargo.id});
 expect(cargo.owner).toEqual({type:'pawn',pawnId:doctor.id});
 expect(()=>deserializeWorld(asOldSchema(check(w),old))).toThrow(/Invalid version.*surgery|Invalid version.*carried/i);
},120000);

it.each([4,7] as const)('resumes veterinary single-dose anesthesia at toil %i without a synthetic human service',toil=>{
 const f=collection('animal',toil,'Anesthetize'),{w,doctor,patient}=f,before=medicineCount(w);
 f.admit();expect(doctor.surgery).toBeUndefined();expect(doctor.animalCare?.collection488).toMatchObject({toil,count:1});
 const copy=deserializeWorld(check(w));
 for(let i=0;i<12000&&!patient.health?.anesthetic;i++){advanceWorldCore297(w);advanceWorldCore297(copy);}
 expect(patient.health?.anesthetic).toBeDefined();expect(doctor.animalCare).toBeUndefined();expect(medicineCount(w)).toBe(before-1);
 expect(serializeWorld(w)).toBe(serializeWorld(copy));check(w);
},120000);

it.each([4,7] as const)('releases the veterinary collection at toil %i when its real herbal dose expires',toil=>{
 const f=collection('animal',toil,'Anesthetize'),{ctx,w,doctor,patient,primary}=f;
 primary.item='herbal-medicine';primary.rot={progress:0,atTick:w.tick};
 const index=ctx.map.things.findIndex(thing=>thing.id==='Dose1'),node=ctx.map.things[index]!.node;
 at(node,'def')!.text='MedicineHerbal';ctx.map.things[index]=readThing(node);
 refreshStock(w);f.admit();expect(doctor.animalCare?.collection488).toMatchObject({toil});
 primary.rot.progress=ROT_DAYS['herbal-medicine']*TICKS_PER_DAY;
 expect(expireExplicitFood469(w,[primary])).toBe(true);
 expect(doctor.animalCare).toBeUndefined();expect(w.piles).not.toContain(primary);expect(doctor.interruptedCargo).toBeUndefined();
 expect(patient.health?.anesthetic).toBeUndefined();check(w);
});

it.each([4,7] as const)('keeps a past deposit/C at toil %i while selecting the next deposit only on arrival',toil=>{
 const f=collection('human',toil),{w,doctor,ctx,sourceDoctor,primary}=f;
 const pastCell={x:f.spot.x,z:f.spot.z+1},priorId=w.nextId;
 addMaterial(w,'medicine',1,{type:'ground',...pastCell},'medicine');
 const prior=w.piles.find(p=>p.id===priorId)!;expect(prior).toBeDefined();
 if(toil===7)primary.quantity=1;
 const job=at(sourceDoctor.node,'jobs/curJob')!;at(job,'count')!.text='1';
 job.children.push(parseXml(`<targetC>${raw(w,pastCell)}</targetC>`));
 at(job,'placedThings')!.children.push(parseXml('<li><thing>Thing_Dose3</thing><count>1</count></li>'));
 at(ctx.map.node,'reservationManager/reservations')!.children.push(parseXml(f.claim('Dose3')));
 at(ctx.map.node,'physicalInteractionReservationManager/reservations')!.children.push(parseXml(f.claim('Dose3',true)));
 ctx.thingIds.set('Dose3',prior.id);
 ctx.map.things.push(readThing(parseXml(`<thing Class="Medicine"><def>MedicineIndustrial</def><id>Dose3</id><pos>${raw(w,pastCell)}</pos><stackCount>1</stackCount></thing>`)));
 if(toil===7)at(ctx.map.things.find(p=>p.id==='Dose1')!.node,'stackCount')!.text='1';
 refreshStock(w);f.admit();
 expect(doctor.surgery?.ingredients).toEqual([{pileId:prior.id,item:'medicine',quantity:1,stage:'placed',cell:pastCell,claim485:'whole',corePlaced488:true}]);
 expect(doctor.surgery?.collection488).toMatchObject({toil,count:1,queue:[{pileId:f.queued!.id,quantity:2}]});
 const copy=deserializeWorld(check(w));
 for(let i=0;i<12000&&doctor.surgery?.collection488;i++){advanceWorldCore297(w);advanceWorldCore297(copy);}
 expect(doctor.surgery?.collection488).toBeUndefined();expect(doctor.surgery?.consumedMedicine).toBeUndefined();
 expect(doctor.surgery?.ingredients?.[0]).toMatchObject({pileId:prior.id,quantity:1,cell:pastCell});
 expect(doctor.surgery?.ingredients?.some(row=>row.pileId!==prior.id&&row.cell.x===f.spot.x&&row.cell.z===f.spot.z)).toBe(true);
 expect(doctor.surgery?.ingredients?.reduce((sum,row)=>sum+row.quantity,0)).toBe(4);
 expect(prior.owner).toEqual({type:'ground',...pastCell});expect(prior.quantity).toBe(1);
 expect(serializeWorld(w)).toBe(serializeWorld(copy));check(w);
},120000);

it('declares a residual physical reservation during import before admitting the rest of the collection',()=>{
 const f=collection('human',4),{w,doctor,ctx,sourceDoctor}=f,spot={x:f.spot.x,z:f.spot.z+1},id=w.nextId;
 addMaterial(w,'medicine',2,{type:'ground',...spot},'medicine');
 ctx.thingIds.set('Deposited',id);
 const job=at(sourceDoctor.node,'jobs/curJob')!;
 at(job,'count')!.text='1';
 at(job,'placedThings')!.children.push(parseXml('<li><thing>Thing_Deposited</thing><count>1</count></li>'));
 at(ctx.map.node,'physicalInteractionReservationManager/reservations')!.children.push(parseXml(f.claim('Deposited',true)));
 f.admit();
 expect(doctor.surgery).toBeUndefined();
 expect(w.piles.find(p=>p.id===id)).toMatchObject({quantity:2,owner:{type:'ground',...spot}});
 expect([...ctx.notes.tallies.get('active-jobs')!.values()].some(row=>row.note?.includes('reste de sa pile'))).toBe(true);
});

it.each(['exclusive-source','physical-source','wrong-held-owner','queue-count','recipe-total','mode'] as const)('refuses contradictory original collection evidence transactionally (%s)',kind=>{
 const f=collection(kind==='physical-source'||kind==='queue-count'?'animal':'human',kind==='wrong-held-owner'?7:4);
 const {w,doctor,patient,ctx,sourceDoctor,primary}=f;
 if(kind==='exclusive-source')at(at(ctx.map.node,'reservationManager/reservations')!.children[1],'maxPawns')!.text='2';
 if(kind==='physical-source')at(ctx.map.node,'physicalInteractionReservationManager/reservations')!.children.push(parseXml(f.claim('Dose1',true)));
 if(kind==='wrong-held-owner'){primary.owner={type:'ground',x:13,z:3};delete doctor.interruptedCargo;}
 if(kind==='queue-count')at(sourceDoctor.node,'jobs/curJob/countQueue')!.children.splice(0);
 if(kind==='recipe-total')at(sourceDoctor.node,'jobs/curJob/count')!.text='3';
 if(kind==='mode')at(sourceDoctor.node,'pather/peMode')!.text='InteractionCell';
 refreshStock(w);
 const before={doctor:structuredClone(doctor),health:structuredClone(patient.health),piles:structuredClone(w.piles),rng:w.rng,next:w.nextId};
 f.admit();expect(doctor.surgery).toBeUndefined();expect(doctor.animalCare).toBeUndefined();expect(doctor).toEqual(before.doctor);
 expect(patient.health).toEqual(before.health);expect(w.piles).toEqual(before.piles);expect(w.rng).toBe(before.rng);expect(w.nextId).toBe(before.next);expect(ctx.notes.after.get('active-jobs')??0).toBe(0);check(w);
},120000);

it.each(['human','animal'] as const)('cancels the %s collection after a real pickup with every physical dose retained',domain=>{
 const f=collection(domain,4),{w,doctor,patient}=f,before=medicineCount(w);f.admit();
 for(let i=0;i<12000&&f.task()?.collection488?.heldPileId===null;i++)advanceWorldCore297(w);
 expect(f.task()?.collection488?.heldPileId).toBeTypeOf('number');expect(patient.health?.anesthetic).toBeUndefined();check(w);
 expect(applyCommand(w,domain==='human'?{type:'surgery-cancel',pawnId:patient.id}:{type:'animal-surgery466',animalId:patient.id}).ok).toBe(true);
 expect(doctor.surgery).toBeUndefined();expect(doctor.animalCare).toBeUndefined();expect(medicineCount(w)).toBe(before);
 expect(w.piles.filter(p=>p.kind==='medicine').every(p=>p.owner.type==='ground')).toBe(true);
 for(const pile of w.piles.filter(p=>p.kind==='medicine'))expect(reservedSource(w,pile.id)).toBe(0);
 expect(patient.health?.anesthetic).toBeUndefined();check(w);
},120000);
