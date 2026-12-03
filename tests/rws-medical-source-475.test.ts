import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {surgeryCamp} from './helpers/surgery-v192';
import {fixtureBuilding} from './scenarios/deconstruction';
import {asNumberOnly,asOldSchema,withoutUnlocatedSurgery475} from './scenarios/old-schema';
import {applyCommand,stepWorld} from '../src/sim/engine';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization';
import {coreMoveDuration297} from '../src/sim/human-move-core-297';
import {terrainTravelDelay} from '../src/sim/furniture-travel';
import {refreshStock,reservedSource} from '../src/sim/materials';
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

it.each(['patient-reservation','dose-reservation','shared','dose','count','queue','placed','mode','destination','edge','work','future-place','physical','stopped'] as const)('refuses contradictory source proof %s without a partial doctor/owner/clinical mutation',kind=>{
 const f=fixture(),{ctx,w,doctor,patient,source,dose}=f,reservations=at(ctx.map.node,'reservationManager/reservations')!;
 if(kind==='patient-reservation')reservations.children.splice(0,1);
 if(kind==='dose-reservation')at(reservations.children[1],'stackCount')!.text='1';
 if(kind==='shared')reservations.children.push(structuredClone(reservations.children[1]!));
 if(kind==='dose'){markPileContentWrite379(dose).quantity=2;refreshStock(w);}
 if(kind==='count')at(source.node,'jobs/curJob/count')!.text='2';
 if(kind==='queue')at(source.node,'jobs/curJob/targetQueueB')!.children.push(parseXml('<li>Thing_OtherDose</li>'));
 if(kind==='placed')at(source.node,'jobs/curJob/placedThings')!.children.push(parseXml('<li><thing>Thing_Dose1</thing><count>1</count></li>'));
 if(kind==='mode')at(source.node,'pather/peMode')!.text='Touch';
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

it('keeps strict historical refusal, exact shape exclusions and number-only migration through the old-schema helper',()=>{
 const f=fixture();admit(f);const {w,doctor}=f,task=structuredClone(doctor.surgery!);
 expect(validSurgeryTaskShape(task,SCHEMA_VERSION,w)).toBe(true);expect(validSurgeryTaskShape(task,474,w)).toBe(false);
 for(const patch of [{bedId:f.bed.id},{spot:{x:1,z:1}},{phase:'approach'},{phase:'work'},{progress:1},{workCore:10},{consumedMedicine:'medicine'},{ingredients:[]},{implant:'wooden-foot'},{cureScaria425:true},{exciseCarcinoma460:{conditionId:1}},{medicine:{...task.medicine,carryPileId:f.dose.id}},{medicine:{...task.medicine,quantity:2}}])expect(validSurgeryTaskShape({...task,...patch},SCHEMA_VERSION,w)).toBe(false);
 const saved=serializeWorld(w);expect(()=>deserializeWorld(asOldSchema(saved,474))).toThrow(/Invalid version474 save/);
 const projected=withoutUnlocatedSurgery475(saved),old=asOldSchema(projected,474);expect(serializeWorld(deserializeWorld(old))).toBe(asNumberOnly(projected,474));
 const historical=deserializeWorld(old);expect(historical.piles).toEqual(w.piles);expect(historical.rng).toBe(w.rng);expect(historical.nextId).toBe(w.nextId);expect(historical.pawns.find(p=>p.id===f.patient.id)!.surgeryRequest).toEqual(f.patient.surgeryRequest);
});
