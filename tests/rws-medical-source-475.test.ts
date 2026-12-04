import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {surgeryCamp} from './helpers/surgery-v192';
import {fixtureBuilding} from './scenarios/deconstruction';
import {asNumberOnly,asOldSchema,withoutUnlocatedSurgery475,withoutSurgeryTouch476,withoutSurgerySourceStack478} from './scenarios/old-schema';
import {SURGERY_STACK_SOURCE_SCHEMA} from '../src/sim/surgery-state';
import {applyCommand,stepWorld} from '../src/sim/engine';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization';
import {coreMoveDuration297} from '../src/sim/human-move-core-297';
import {terrainTravelDelay} from '../src/sim/furniture-travel';
import {createSourceReservationRead379,refreshStock,reservedSource,reservedSourcesByPile} from '../src/sim/materials';
import {copyPileCondition} from '../src/sim/pile-condition';
import {withJournalTerrainReadScope} from '../src/sim/terrain-read-scope';
import {markPileContentWrite379} from '../src/sim/ordinary-pile-source-379';
import {bedInteractionCells336,patientClaimed} from '../src/sim/care-access';
import {serviceCell} from '../src/sim/service-reservations';
import {processSurgeryPickup475} from '../src/sim/surgery-pickup-475';
import {isLocatedSurgery475} from '../src/sim/surgery-state';
import {validSurgeryTaskShape} from '../src/sim/surgery-save';
import {expireExplicitFood469} from '../src/sim/food-expiration';
import {ROT_DAYS} from '../src/sim/food-preservation';
import {SCHEMA_VERSION,TICKS_PER_DAY,type Cell,type World} from '../src/sim/types';
import {SnapshotEncoder,SnapshotDecoder} from '../src/bridge/snapshots';
import {ImportContext} from '../src/import/rimworld/convert';
import {ImportNotes} from '../src/import/rimworld/notes';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save';
import {parseXml,at} from '../src/import/rimworld/xml';
import {importActiveJobs} from '../src/import/rimworld/import-active-jobs';
import {auditImportedReservations} from '../src/import/rimworld/import-reservation-audit';
import {HUMAN_PART_MAP} from '../src/import/rimworld/map-pawns';
import {surgicalDoseTouch476,surgicalDoseTouchCells476} from '../src/sim/surgery-touch-476';
import {markTerrainCellChanged} from '../src/sim/terrain-mutation-journal';
import {newDoorState} from '../src/sim/door-rules';

const original=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
const raw=(w:World,c:Cell)=>`(${c.x},0,${w.height-1-c.z})`;
function fixture(item:'medicine'|'herbal-medicine'='medicine',recipe:'Euthanize'|'Anesthetize'|'RemoveBodyPart'='Euthanize'){
 const c=surgeryCamp(item),w=c.world,doctor=w.pawns.find(p=>p.id===c.doctorId)!,patient=w.pawns.find(p=>p.id===c.patientId)!,other=w.pawns.find(p=>p.id===c.helperId)!,bed=w.structures.find(s=>s.id===c.bedId)!;
 for(const p of w.pawns){delete p.traits;delete p.background;}
 delete patient.health!.infections;
 Object.assign(patient,{x:bed.x,z:bed.z,state:'resting',path:[],moveCooldown:0,need:{kind:'sleep',phase:'sleep',bedId:bed.id,target:{x:bed.x,z:bed.z},medical:'patient'}});
 delete patient.motion;doctor.priorities.doctor=1;
 const dose=w.piles.find(q=>q.id===c.sourceId)!;markPileContentWrite379(dose).quantity=1;refreshStock(w);
 const from={x:12,z:3},to={x:13,z:3},total=coreMoveDuration297(from,to,1,terrainTravelDelay(w,to.z*w.width+to.x),false)*10,left=total-5;
 doctor.x=from.x;doctor.z=from.z;
 const save={...readRwsSave(original),ticksGame:w.tick*10},map={...save.maps[0]!,node:parseXml('<map/>'),width:w.width,height:w.height,things:[]},ctx=new ImportContext(save,map,w,new ImportNotes(),false);
 const part=recipe==='RemoveBodyPart'?`<part><body>Human</body><index>${HUMAN_PART_MAP.indexOf('tongue')}</index></part>`:'<part IsNull="True"/>';
 const patientSource=readThing(parseXml(`<thing Class="Pawn"><def>Human</def><id>Patient1</id><pos>${raw(w,patient)}</pos><billStack><bills><li Class="Bill_Medical"><loadID>901</loadID><recipe>${recipe}</recipe>${part}<ingredientSearchRadius>999</ingredientSearchRadius><allowedSkillRange>0~20</allowedSkillRange><ingredientFilter><allowedDefs><li>MedicineHerbal</li><li>MedicineIndustrial</li><li>MedicineUltratech</li></allowedDefs><allowedHitPointsPercents>0~1</allowedHitPointsPercents><allowedQualityLevels>Awful~Legendary</allowedQualityLevels></ingredientFilter></li></bills></billStack></thing>`));
 const source=readThing(parseXml(`<thing Class="Pawn"><def>Human</def><id>Doctor1</id><pos>${raw(w,from)}</pos><jobs><curJob><def>DoBill</def><loadID>903</loadID><bill>Bill_901</bill><targetA>Thing_Patient1</targetA><targetB>Thing_Dose1</targetB><count>1</count><targetQueueB/><countQueue/><placedThings/></curJob><curDriver Class="JobDriver_DoBill"><curToilIndex>4</curToilIndex><workLeft>0</workLeft><billStartTick>0</billStartTick><ticksSpentDoingRecipeWork>0</ticksSpentDoingRecipeWork></curDriver></jobs><pather><moving>True</moving><peMode>OnCell</peMode><destination>Thing_Dose1</destination><nextCell>${raw(w,to)}</nextCell><nextCellCostInitial>${total}</nextCellCostInitial><nextCellCostLeft>${left}</nextCellCostLeft></pather></thing>`));
 ctx.thingIds.set('Patient1',patient.id);ctx.thingIds.set('Doctor1',doctor.id);ctx.thingIds.set('Dose1',dose.id);ctx.map.things.push(source,patientSource);
 const reservations=parseXml('<map><reservationManager><reservations><li><claimant>Thing_Doctor1</claimant><target>Thing_Patient1</target><job>Job_903</job><maxPawns>1</maxPawns><stackCount>-1</stackCount></li><li><claimant>Thing_Doctor1</claimant><target>Thing_Dose1</target><job>Job_903</job><maxPawns>1</maxPawns><stackCount>-1</stackCount></li></reservations></reservationManager></map>');ctx.map.node.children.push(...reservations.children);
 return {w,ctx,doctor,patient,other,bed,dose,source,from,to,total,left};
}
function check(w:World){expect(validateWorld(w),`tick ${w.tick}`).toEqual([]);const saved=serializeWorld(w);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);}
function admit(f:ReturnType<typeof fixture>){importActiveJobs(f.ctx);expect(f.doctor.surgery?.phase).toBe('pickup');expect(f.doctor.surgery).not.toHaveProperty('bedId');expect(f.doctor.surgery).not.toHaveProperty('spot');check(f.w);}

it.each(['Anesthetize','Euthanize','RemoveBodyPart'] as const)('admits only its existing one-dose native %s intent before collection',recipe=>{
 const f=fixture('medicine',recipe);admit(f);
 expect(f.doctor.surgery).toMatchObject(recipe==='RemoveBodyPart'?{part:'tongue',removePart459:true}:{part:'torso',common458:recipe==='Anesthetize'?'anesthetize':'euthanize'});
 expect(f.dose.owner).toEqual({type:'ground',x:13,z:3});expect(f.patient.health!.anesthetic).toBeUndefined();
});

it('resumes the real reserved source with its paid edge, no future bedside and no premature ownership or clinical write',()=>{
 const f=fixture(),{w,doctor,patient,dose,other,left,total}=f,before={health:structuredClone(patient.health),piles:structuredClone(w.piles),skills:structuredClone(doctor.skills),rng:w.rng,next:w.nextId};
 // Pawn_PathFollower.ExposeData omits its default moving=true.
 const path=at(f.source.node,'pather')!;path.children.splice(path.children.indexOf(at(path,'moving')!),1);
 admit(f);auditImportedReservations(f.ctx);
 expect(doctor.surgery).toEqual({patientId:patient.id,part:'torso',common458:'euthanize',phase:'pickup',progress:0,workCore:0,medicine:{item:dose.item,sourcePileId:dose.id,carryPileId:null,quantity:1}});
 expect(doctor.motion).toMatchObject({from:f.from,to:f.to,start:(w.tick*10-(total-left))/10,end:(w.tick*10+left)/10,coreMove297:true});
 expect(doctor.moveCooldown).toBeCloseTo(left/10,12);expect(reservedSource(w,dose.id)).toBe(1);expect(patientClaimed(w,patient.id,other)).toBe(true);expect(serviceCell(doctor,w)).toBeNull();
 expect(f.ctx.notes.after.get('reservations')).toBe(2);expect(patient.health).toEqual(before.health);expect(w.piles).toEqual(before.piles);expect(doctor.skills).toEqual(before.skills);expect(w.rng).toBe(before.rng);expect(w.nextId).toBe(before.next);
 const move=()=>{throw Error('The already paid edge must finish before pickup or a future route');};
 expect(processSurgeryPickup475(w,doctor,patient,{move,search:()=>null,release:()=>false,event:()=>{throw Error('No clinical message before contact');}})).toBe(true);
 expect(w.piles).toEqual(before.piles);expect(patient.health).toEqual(before.health);expect(doctor.surgery).not.toHaveProperty('spot');
 const encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder(),first=decoder.adopt(structuredClone(encoder.encode(w,0,1)));expect(first.status).toBe('applied');
 if(first.status==='applied')expect(first.world.pawns.find(p=>p.id===doctor.id)!.surgery).toEqual(doctor.surgery);
 const reload=deserializeWorld(serializeWorld(w));let sawCarry=false;
 for(let i=0;i<150&&!doctor.surgery?.consumedMedicine;i++){
  stepWorld(w);stepWorld(reload);expect(reload).toEqual(w);
  const task=doctor.surgery;
  if(task?.phase==='approach'){
   sawCarry=true;expect(isLocatedSurgery475(task)).toBe(true);expect(w.piles.find(q=>q.id===dose.id)?.owner).toEqual({type:'pawn',pawnId:doctor.id});expect(patient.health!.anesthetic).toBeUndefined();
  }
 }
 expect(sawCarry).toBe(true);expect(doctor.surgery?.consumedMedicine).toBe(dose.item);expect(w.piles.some(q=>q.id===dose.id)).toBe(false);expect(patient.health!.anesthetic).toBeDefined();
 const last=decoder.adopt(structuredClone(encoder.encode(w,0,1)));expect(last.status).toBe('applied');check(w);
});

it('chooses the current first Core bedside only after taking the dose and never uses an earlier candidate',()=>{
 const f=fixture(),{w,doctor,patient,dose}=f;admit(f);
 const previous=bedInteractionCells336(w,patient)![0]!;fixtureBuilding(w,'wall',previous.x,previous.z);
 const expected=bedInteractionCells336(w,patient)![0]!;expect(expected).not.toEqual(previous);
 for(let i=0;i<20&&doctor.surgery?.phase==='pickup';i++)stepWorld(w);
 expect(doctor.surgery).toMatchObject({bedId:f.bed.id,spot:expected,phase:'approach',medicine:{carryPileId:dose.id}});
 expect(dose.owner).toEqual({type:'pawn',pawnId:doctor.id});expect(patient.health!.anesthetic).toBeUndefined();check(w);
});

it('does not replace a standable but unreachable first Core bedside with a later reachable cell',()=>{
 const f=fixture(),{w,doctor,patient,dose}=f;admit(f);
 const first=bedInteractionCells336(w,patient)![0]!,bedCells=new Set([`${f.bed.x}:${f.bed.z}`,`${f.bed.x}:${f.bed.z+1}`]);
 for(const cell of [{x:first.x-1,z:first.z},{x:first.x+1,z:first.z},{x:first.x,z:first.z-1},{x:first.x,z:first.z+1}])
  if(!bedCells.has(`${cell.x}:${cell.z}`))fixtureBuilding(w,'wall',cell.x,cell.z);
 expect(bedInteractionCells336(w,patient)![0]).toEqual(first);
 for(let i=0;i<20&&doctor.surgery?.phase==='pickup';i++)stepWorld(w);
 if(doctor.surgery)expect(doctor.surgery.spot).toEqual(first);
 expect(dose.quantity).toBe(1);expect(patient.health!.anesthetic).toBeUndefined();check(w);
});

it.each(['before','after'] as const)('cancels %s real pickup without consuming, duplicating or refunding its original dose',when=>{
 const f=fixture(),{w,doctor,patient,dose}=f;admit(f);const originalOwner=structuredClone(dose.owner),rng=w.rng;
 if(when==='after'){for(let i=0;i<20&&doctor.surgery?.phase==='pickup';i++)stepWorld(w);expect(dose.owner).toEqual({type:'pawn',pawnId:doctor.id});expect(doctor.surgery?.phase).toBe('approach');}
 expect(applyCommand(w,{type:'surgery-cancel',pawnId:patient.id}).ok).toBe(true);
 expect(doctor.surgery).toBeUndefined();expect(patient.surgeryRequest).toBeUndefined();expect(patient.health!.anesthetic).toBeUndefined();expect(w.piles.filter(q=>q.id===dose.id)).toHaveLength(1);expect(dose.quantity).toBe(1);expect(dose.owner.type).toBe('ground');
 if(when==='before'){expect(dose.owner).toEqual(originalOwner);expect(w.rng).toBe(rng);}
 expect(reservedSource(w,dose.id)).toBe(0);check(w);
});

it('cancels a genuinely expired reserved herbal source in the existing retirement pass',()=>{
 const f=fixture('herbal-medicine');admit(f);f.dose.rot={progress:ROT_DAYS['herbal-medicine']*TICKS_PER_DAY,atTick:f.w.tick};
 expect(expireExplicitFood469(f.w,[f.dose])).toBe(true);expect(f.doctor.surgery).toBeUndefined();expect(f.w.piles.some(q=>q.id===f.dose.id)).toBe(false);expect(f.patient.health!.anesthetic).toBeUndefined();expect(f.patient.surgeryRequest).toBeDefined();check(f.w);
});

it.each(['patient-reservation','dose-reservation','shared','forbidden-dose','count','queue','placed','mode','destination','edge','work','future-place','physical','stopped'] as const)('refuses contradictory source proof %s without a partial doctor/owner/clinical mutation',kind=>{
 const f=fixture(),{ctx,w,doctor,patient,source,dose}=f,reservations=at(ctx.map.node,'reservationManager/reservations')!;
 if(kind==='patient-reservation')reservations.children.splice(0,1);
 if(kind==='dose-reservation'){markPileContentWrite379(dose).quantity=4;at(reservations.children[1],'stackCount')!.text='1';}
 if(kind==='shared')reservations.children.push(structuredClone(reservations.children[1]!));
 if(kind==='forbidden-dose')markPileContentWrite379(dose).forbidden=true;
 if(kind==='count')at(source.node,'jobs/curJob/count')!.text='2';
 if(kind==='queue')at(source.node,'jobs/curJob/targetQueueB')!.children.push(parseXml('<li>Thing_OtherDose</li>'));
 if(kind==='placed')at(source.node,'jobs/curJob/placedThings')!.children.push(parseXml('<li><thing>Thing_Dose1</thing><count>1</count></li>'));
 if(kind==='mode')at(source.node,'pather/peMode')!.text='ClosestTouch';
 if(kind==='stopped')at(source.node,'pather/moving')!.text='False';
 if(kind==='destination')at(source.node,'pather/destination')!.text='Thing_OtherDose';
 if(kind==='edge')at(source.node,'pather/nextCellCostLeft')!.text='0';
 if(kind==='work')at(source.node,'jobs/curDriver/ticksSpentDoingRecipeWork')!.text='1';
 if(kind==='future-place')at(source.node,'jobs/curJob')!.children.push(parseXml(`<targetC>${raw(w,{x:1,z:1})}</targetC>`));
 if(kind==='physical')ctx.map.node.children.push(parseXml('<physicalInteractionReservationManager><reservations><li><target>Thing_Dose1</target><claimant>Thing_Doctor1</claimant><job>Job_903</job></li></reservations></physicalInteractionReservationManager>'));
 const before={doctor:structuredClone(doctor),health:structuredClone(patient.health),piles:structuredClone(w.piles),rng:w.rng,next:w.nextId};
 importActiveJobs(ctx);expect(patient.surgeryRequest?.common458).toBe('euthanize');expect(ctx.notes.after.get('active-jobs')??0).toBe(0);
 expect(doctor).toEqual(before.doctor);expect(patient.health).toEqual(before.health);expect(w.piles).toEqual(before.piles);expect(w.rng).toBe(before.rng);expect(w.nextId).toBe(before.next);check(w);
});

it('reserves the whole original stack, splits one conserved dose after contact and keeps the remaining identity',()=>{
 const f=fixture('herbal-medicine'),{w,doctor,patient,dose}=f;
 markPileContentWrite379(dose).quantity=4;
 markPileContentWrite379(dose).rot={progress:9,atTick:w.tick};
 const next=w.nextId,owner=structuredClone(dose.owner),rng=w.rng;
 admit(f);auditImportedReservations(f.ctx);
 expect(f.ctx.notes.after.get('reservations')).toBe(2);
 expect(doctor.surgery?.medicine?.quantity).toBe(1);
 expect(w.nextId).toBe(next);expect(w.rng).toBe(rng);expect(dose.owner).toEqual(owner);
 const reservations=(quantity:number)=>{
  expect(reservedSource(w,dose.id)).toBe(quantity);
  expect(reservedSource(w,dose.id,doctor.id)).toBe(0);
  expect(reservedSourcesByPile(w).get(dose.id)??0).toBe(quantity);
  expect(withJournalTerrainReadScope({},()=>createSourceReservationRead379(w,[dose.id])(dose.id))).toBe(quantity);
 };
 reservations(4);
 markPileContentWrite379(dose).quantity=6;
 reservations(6);
 const saved=serializeWorld(w);
 const predecessor=SURGERY_STACK_SOURCE_SCHEMA-1;
 for(const version of [476,predecessor]){
   expect(()=>deserializeWorld(asOldSchema(saved,version))).toThrow(new RegExp(`Invalid version${version} save.*exclusive surgical source pickup`));
 }
 const projected=withoutSurgerySourceStack478(saved);
 expect(serializeWorld(deserializeWorld(asOldSchema(projected,predecessor)))).toBe(asNumberOnly(projected,predecessor));
 const copy=deserializeWorld(saved);
 for(let i=0;i<20&&doctor.surgery?.phase==='pickup';i++){
  expect(dose.quantity).toBe(6);expect(w.nextId).toBe(next);
  stepWorld(w);stepWorld(copy);expect(copy).toEqual(w);
 }
 const held=w.piles.find(p=>p.id===next)!;
 expect(doctor.surgery).toMatchObject({phase:'approach',medicine:{sourcePileId:dose.id,carryPileId:next,quantity:1}});
 expect(held).toMatchObject({id:next,item:dose.item,quantity:1,owner:{type:'pawn',pawnId:doctor.id}});
 expect(copyPileCondition(held)).toEqual(copyPileCondition(dose));
 expect(dose.quantity).toBe(5);expect(dose.owner).toEqual(owner);expect(w.nextId).toBe(next+1);
 reservations(0);expect(patient.health!.anesthetic).toBeUndefined();check(w);
 expect(applyCommand(w,{type:'surgery-cancel',pawnId:patient.id}).ok).toBe(true);
 expect(w.piles.filter(p=>p.item===dose.item&&p.owner.type==='ground').reduce((n,p)=>n+p.quantity,0)).toBe(6);
 expect(patient.health!.anesthetic).toBeUndefined();check(w);
});

it('keeps strict historical refusal, exact shape exclusions and number-only migration through the old-schema helper',()=>{
 const f=fixture();admit(f);const {w,doctor}=f,task=structuredClone(doctor.surgery!);
 expect(validSurgeryTaskShape(task,SCHEMA_VERSION,w)).toBe(true);expect(validSurgeryTaskShape(task,474,w)).toBe(false);
 for(const patch of [{bedId:f.bed.id},{spot:{x:1,z:1}},{phase:'approach'},{phase:'work'},{progress:1},{workCore:10},{consumedMedicine:'medicine'},{ingredients:[]},{implant:'wooden-foot'},{cureScaria425:true},{exciseCarcinoma460:{conditionId:1}},{medicine:{...task.medicine,carryPileId:f.dose.id}},{medicine:{...task.medicine,quantity:2}}])expect(validSurgeryTaskShape({...task,...patch},SCHEMA_VERSION,w)).toBe(false);
 const saved=serializeWorld(w);expect(()=>deserializeWorld(asOldSchema(saved,474))).toThrow(/Invalid version474 save/);
 const projected=withoutUnlocatedSurgery475(saved),old=asOldSchema(projected,474);expect(serializeWorld(deserializeWorld(old))).toBe(asNumberOnly(projected,474));
 const historical=deserializeWorld(old);expect(historical.piles).toEqual(w.piles);expect(historical.rng).toBe(w.rng);expect(historical.nextId).toBe(w.nextId);expect(historical.pawns.find(p=>p.id===f.patient.id)!.surgeryRequest).toEqual(f.patient.surgeryRequest);
});

/** Ordinary Core ClosestTouch resolves to Touch for the 42-cost river cell.
 * Both endpoints of its charged step remain on ordinary grass. */
function touchFixture(diagonal=false){
 const f=fixture(),{w,doctor,source}=f,from={x:11,z:diagonal?2:3},to={x:12,z:diagonal?2:3};
 doctor.x=from.x;doctor.z=from.z;
 const river=3*w.width+13;w.tiles[river]={...w.tiles[river]!,terrain:'river-chest-deep'};markTerrainCellChanged(w.tiles,river);
 at(source.node,'pos')!.text=raw(w,from);at(source.node,'pather/peMode')!.text='Touch';at(source.node,'pather/nextCell')!.text=raw(w,to);
 const path=at(source.node,'pather')!;path.children.splice(path.children.indexOf(at(path,'moving')!),1);
 const rebuilt=readThing(source.node);f.ctx.map.things[f.ctx.map.things.indexOf(source)]=rebuilt;
 return {...f,source:rebuilt,from,to};
}

it.each([false,true])('resumes saved Core Touch at its real %s contact, retaining dose, paid time and reload before bedside consumption',diagonal=>{
 const f=touchFixture(diagonal),{w,doctor,patient,dose}=f,before={health:structuredClone(patient.health),piles:structuredClone(w.piles),rng:w.rng,next:w.nextId};
 admit(f);auditImportedReservations(f.ctx);expect(doctor.surgery).toMatchObject({touch476:true,phase:'pickup',medicine:{sourcePileId:dose.id,carryPileId:null}});
 expect(doctor.motion).toMatchObject({from:f.from,to:f.to,start:(w.tick*10-5)/10,end:(w.tick*10+f.left)/10});expect(f.ctx.notes.after.get('reservations')).toBe(2);
 expect(w.piles).toEqual(before.piles);expect(patient.health).toEqual(before.health);expect(w.rng).toBe(before.rng);expect(w.nextId).toBe(before.next);
 expect(surgicalDoseTouch476(w,doctor,{x:13,z:3})).toBe(true);
 expect(processSurgeryPickup475(w,doctor,patient,{move:()=>{throw Error('No move before paid contact');},search:()=>null,release:()=>false,event:()=>{throw Error('No anesthesia before paid contact');}})).toBe(true);
 expect(dose.owner).toEqual({type:'ground',x:13,z:3});expect(doctor.surgery).not.toHaveProperty('spot');
 const encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder(),packet=decoder.adopt(structuredClone(encoder.encode(w,0,1)));expect(packet.status).toBe('applied');
 if(packet.status==='applied')expect(packet.world.pawns.find(p=>p.id===doctor.id)!.surgery).toEqual(doctor.surgery);
 const copy=deserializeWorld(serializeWorld(w));let carried=false;
 for(let i=0;i<150&&!doctor.surgery?.consumedMedicine;i++){
  stepWorld(w);stepWorld(copy);expect(copy).toEqual(w);
  if(doctor.surgery?.phase==='approach'){
   carried=true;expect(doctor.surgery).not.toHaveProperty('touch476');expect(dose.owner).toEqual({type:'pawn',pawnId:doctor.id});expect(patient.health!.anesthetic).toBeUndefined();
  }
 }
 expect(carried).toBe(true);expect(doctor.surgery?.consumedMedicine).toBe(dose.item);expect(w.piles.some(q=>q.id===dose.id)).toBe(false);expect(patient.health!.anesthetic).toBeDefined();check(w);
});

it('retains the resolved Touch contract if its original costly ground becomes ordinary before arrival',()=>{
 const f=touchFixture(),{w,doctor,dose}=f;admit(f);
 const cell=3*w.width+13;w.tiles[cell]={...w.tiles[cell]!,terrain:'grass'};markTerrainCellChanged(w.tiles,cell);
 for(let i=0;i<20&&doctor.surgery?.phase==='pickup';i++)stepWorld(w);
 expect(doctor.surgery?.phase).toBe('approach');expect(dose.owner).toEqual({type:'pawn',pawnId:doctor.id});expect(doctor.motion?.from).toEqual(f.to);check(w);
});

it('replans its still uncollected dose when a saved diagonal contact closes during the paid edge',()=>{
 const f=touchFixture(true),{w,doctor,patient,dose}=f;admit(f);
 fixtureBuilding(w,'wall',12,3);fixtureBuilding(w,'wall',13,2);
 expect(surgicalDoseTouch476(w,f.to,{x:13,z:3})).toBe(false);
 const copy=deserializeWorld(serializeWorld(w));stepWorld(w,2);stepWorld(copy,2);expect(copy).toEqual(w);
 expect(doctor.surgery).toMatchObject({phase:'pickup',touch476:true});expect(dose.owner).toEqual({type:'ground',x:13,z:3});expect(patient.health!.anesthetic).toBeUndefined();
 for(let i=0;i<100&&doctor.surgery?.phase==='pickup';i++){stepWorld(w);stepWorld(copy);}
 expect(copy).toEqual(w);expect(doctor.surgery?.phase).toBe('approach');expect(dose.owner).toEqual({type:'pawn',pawnId:doctor.id});expect(patient.health!.anesthetic).toBeUndefined();check(w);
});

it('uses the existing Core one-open-side contact rule, including PassThroughOnly furniture, closed corners, doors and bridges',()=>{
 const f=fixture(),{w,doctor}=f,actor={x:7,z:7},target={x:8,z:8};
 expect(surgicalDoseTouch476(w,actor,target)).toBe(true);expect(surgicalDoseTouch476(w,{x:6,z:7},target)).toBe(false);expect(surgicalDoseTouch476(w,target,target)).toBe(true);
 const a=fixtureBuilding(w,'wall',7,8),b=fixtureBuilding(w,'wall',8,7);expect(surgicalDoseTouch476(w,actor,target)).toBe(false);
 w.structures=w.structures.map(s=>s===b?{...s,kind:'dining-chair'}:s);expect(surgicalDoseTouch476(w,actor,target)).toBe(true);
 w.structures=w.structures.map(s=>s.id===b.id?{...s,kind:'door',door:{...newDoorState(w.tick),open:true,from:1}}:s);expect(surgicalDoseTouch476(w,actor,target)).toBe(false);
 w.structures=w.structures.filter(s=>s.id!==b.id);const index=7*w.width+8;w.tiles[index]={...w.tiles[index]!,terrain:'water-deep',bridge:true};markTerrainCellChanged(w.tiles,index);
 expect(surgicalDoseTouch476(w,actor,target)).toBe(true);expect(surgicalDoseTouchCells476(w,doctor,target)).toContainEqual(actor);
 expect(surgicalDoseTouch476(w,{x:a.x,z:a.z},target)).toBe(true); // Cardinal touch never needs a corner.
});

it.each(['before','after','forbidden'] as const)('releases real Touch ownership and reservations on %s cancellation/invalidation without consumption',when=>{
 const f=touchFixture(),{w,doctor,patient,dose}=f;admit(f);
 if(when==='after'){for(let i=0;i<20&&doctor.surgery?.phase==='pickup';i++)stepWorld(w);expect(dose.owner).toEqual({type:'pawn',pawnId:doctor.id});}
 if(when==='forbidden'){markPileContentWrite379(dose).forbidden=true;stepWorld(w);}else expect(applyCommand(w,{type:'surgery-cancel',pawnId:patient.id}).ok).toBe(true);
 expect(doctor.surgery).toBeUndefined();expect(patient.health!.anesthetic).toBeUndefined();expect(w.piles.filter(q=>q.id===dose.id)).toHaveLength(1);expect(dose.quantity).toBe(1);expect(dose.owner.type).toBe('ground');expect(reservedSource(w,dose.id)).toBe(0);check(w);
});

it('strictly refuses a future Touch contract at 475 and migrates a genuine old OnCell colony by number alone',()=>{
 const f=touchFixture();admit(f);const {w,doctor}=f,task=structuredClone(doctor.surgery!),saved=serializeWorld(w);
 expect(validSurgeryTaskShape(task,SCHEMA_VERSION,w)).toBe(true);expect(validSurgeryTaskShape(task,475,w)).toBe(false);
 for(const touch476 of [false,null,'Touch',1,undefined])expect(validSurgeryTaskShape({...task,touch476},SCHEMA_VERSION,w)).toBe(false);
 expect(validSurgeryTaskShape({...task,bedId:f.bed.id,spot:{x:1,z:1},phase:'approach',medicine:{...task.medicine,carryPileId:f.dose.id}},SCHEMA_VERSION,w)).toBe(false);
 expect(()=>deserializeWorld(asOldSchema(saved,475))).toThrow(/Invalid version475 save/);
 const projected=withoutSurgeryTouch476(saved),old=asOldSchema(projected,475);expect(serializeWorld(deserializeWorld(old))).toBe(asNumberOnly(projected,475));
 expect(deserializeWorld(old).piles).toEqual(w.piles);expect(deserializeWorld(old).rng).toBe(w.rng);
 const ordinary=fixture();admit(ordinary);const onCell=serializeWorld(ordinary.w);expect(withoutSurgeryTouch476(onCell)).toBe(onCell);
 expect(serializeWorld(deserializeWorld(asOldSchema(onCell,475)))).toBe(asNumberOnly(onCell,475));
});
