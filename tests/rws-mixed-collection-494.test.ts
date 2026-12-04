import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {SnapshotDecoder,SnapshotEncoder} from '../src/bridge/snapshots.ts';
import {ImportContext} from '../src/import/rimworld/convert.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {at,parseXml} from '../src/import/rimworld/xml.ts';
import {importActiveJobs} from '../src/import/rimworld/import-active-jobs.ts';
import {auditImportedReservations} from '../src/import/rimworld/import-reservation-audit.ts';
import {HUMAN_PART_MAP} from '../src/import/rimworld/map-pawns.ts';
import {advanceWorldCore297,applyCommand,stepWorld} from '../src/sim/engine.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {coreMoveDuration297} from '../src/sim/human-move-core-297.ts';
import {terrainTravelDelay} from '../src/sim/furniture-travel.ts';
import {bedInteractionCells336} from '../src/sim/care-access.ts';
import {addMaterial,refreshStock,reservedSource} from '../src/sim/materials.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {validSurgeryTaskShape} from '../src/sim/surgery-save.ts';
import type {World,Cell} from '../src/sim/types.ts';
import {surgeryCamp} from './helpers/surgery-v192.ts';
import {asNumberOnly,asOldSchema} from './scenarios/old-schema.ts';

const original=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8'));
const raw=(w:World,c:Cell)=>`(${c.x},0,${w.height-1-c.z})`;
function check(w:World){
 expect(validateWorld(w),`tick ${w.tick}, phase ${w.phaseCore297}`).toEqual([]);
 const saved=serializeWorld(w);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);return saved;
}

/** A declared Core collection boundary. The original source quantities, cargo,
 * queue and charged edge are stated explicitly; future deposit cells are absent. */
function collection(toil:4|7,first:'medicine'|'piece'){
 const f=surgeryCamp(),w=f.world,doctor=w.pawns.find(p=>p.id===f.doctorId)!,patient=w.pawns.find(p=>p.id===f.patientId)!,bed=w.structures.find(s=>s.id===f.bedId)!;
 for(const p of w.pawns){
  delete p.traits;delete p.background;p.schedule.fill('work');
  for(const key of Object.keys(p.priorities) as (keyof typeof p.priorities)[])p.priorities[key]=0;
 }
 doctor.skills.medicine.level=20;doctor.priorities.doctor=1;patient.priorities.patient=1;patient.priorities.bedrest=3;
 Object.assign(patient,{x:bed.x,z:bed.z,state:'resting',path:[],moveCooldown:0,need:{kind:'sleep',phase:'sleep',bedId:bed.id,target:{x:bed.x,z:bed.z},medical:'bedrest'}});
 delete patient.motion;const spot=bedInteractionCells336(w,patient)![0]!;
 const neutral=serializeWorld(w);expect(serializeWorld(deserializeWorld(asOldSchema(neutral,493)))).toBe(asNumberOnly(neutral,493));
 w.piles=w.piles.filter(p=>p.kind!=='medicine');
 addMaterial(w,'medicine',first==='medicine'&&toil===4?25:2,{type:'ground',x:13,z:3},'medicine');
 addMaterial(w,'prosthesis',1,{type:'ground',x:13,z:5},'prosthetic-leg');
 const medicine=w.piles.find(p=>p.kind==='medicine')!,piece=w.piles.find(p=>p.item==='prosthetic-leg')!;
 const primary=first==='medicine'?medicine:piece,queued=first==='medicine'?piece:medicine;
 if(toil===7){primary.owner={type:'pawn',pawnId:doctor.id};doctor.interruptedCargo=true;}
 const primaryRef=first==='medicine'?'Medicine1':'Piece1',queueRef=first==='medicine'?'Piece1':'Medicine1';
 const from=toil===4?{x:12,z:first==='medicine'?3:5}:{x:spot.x-2,z:spot.z},to={x:from.x+1,z:from.z};
 Object.assign(doctor,{...from,path:[],moveCooldown:0,state:'idle'});delete doctor.motion;refreshStock(w);
 const total=coreMoveDuration297(from,to,1,terrainTravelDelay(w,to.z*w.width+to.x),false)*10,left=total-5;
 const count=toil===7?1:first==='medicine'?2:1,quantity=first==='medicine'?1:2;
 const patientSource=readThing(parseXml(`<thing Class="Pawn"><def>Human</def><id>Patient1</id><pos>${raw(w,patient)}</pos><billStack><bills><li Class="Bill_Medical"><loadID>901</loadID><recipe>InstallSimpleProstheticLeg</recipe><part><body>Human</body><index>${HUMAN_PART_MAP.indexOf('left-leg')}</index></part><ingredientSearchRadius>999</ingredientSearchRadius><allowedSkillRange>0~20</allowedSkillRange><ingredientFilter><allowedDefs><li>MedicineHerbal</li><li>MedicineIndustrial</li><li>MedicineUltratech</li><li>SimpleProstheticLeg</li></allowedDefs></ingredientFilter></li></bills></billStack></thing>`));
 const sourceDoctor=readThing(parseXml(`<thing Class="Pawn"><def>Human</def><id>Doctor1</id><pos>${raw(w,from)}</pos><jobs><curJob><def>DoBill</def><loadID>903</loadID><bill>Bill_901</bill><targetA>Thing_Patient1</targetA><targetB>Thing_${primaryRef}</targetB><count>${count}</count><targetQueueB><li>Thing_${queueRef}</li></targetQueueB><countQueue><li>${quantity}</li></countQueue><placedThings/></curJob><curDriver Class="JobDriver_DoBill"><curToilIndex>${toil}</curToilIndex><workLeft>0</workLeft><billStartTick>0</billStartTick><ticksSpentDoingRecipeWork>0</ticksSpentDoingRecipeWork></curDriver></jobs><pather><moving>True</moving><peMode>${toil===4?'Touch':'OnCell'}</peMode><destination>${toil===4?'Thing_'+primaryRef:raw(w,spot)}</destination><nextCell>${raw(w,to)}</nextCell><nextCellCostInitial>${total}</nextCellCostInitial><nextCellCostLeft>${left}</nextCellCostLeft></pather></thing>`));
 const claim=(ref:string)=>`<li><claimant>Thing_Doctor1</claimant><target>Thing_${ref}</target><job>Job_903</job><maxPawns>1</maxPawns><stackCount>-1</stackCount></li>`;
 const mapNode=parseXml(`<map><reservationManager><reservations>${['Patient1','Medicine1','Piece1'].map(claim).join('')}</reservations></reservationManager><physicalInteractionReservationManager><reservations/></physicalInteractionReservationManager></map>`);
 const sourcePiles=[['Medicine1',medicine,'MedicineIndustrial'],['Piece1',piece,'SimpleProstheticLeg']] as const;
 const things=sourcePiles.map(([id,pile,def])=>readThing(parseXml(`<thing><def>${def}</def><id>${id}</id><pos>${raw(w,pile.owner.type==='ground'?pile.owner:from)}</pos><stackCount>${pile.quantity}</stackCount></thing>`)));
 const ctx=new ImportContext({...original,ticksGame:effectiveCore297(w)},{...original.maps[0]!,width:w.width,height:w.height,node:mapNode,things:[sourceDoctor,patientSource,...things]},w,new ImportNotes(),false);
 ctx.thingIds.set('Doctor1',doctor.id);ctx.thingIds.set('Patient1',patient.id);ctx.thingIds.set('Medicine1',medicine.id);ctx.thingIds.set('Piece1',piece.id);
 return {w,doctor,patient,ctx,sourceDoctor,primary,queued,medicine,piece,spot,from,to,total,left,count,quantity};
}

it.each([[4,'medicine'],[7,'medicine'],[4,'piece'],[7,'piece']] as const)('resumes mixed toil %i with %s first through the original queue, actual deposits and anesthesia',(toil,first)=>{
 const f=collection(toil,first),{w,doctor,patient,primary,queued}=f;
 const before={piles:structuredClone(w.piles),health:structuredClone(patient.health),rng:w.rng,next:w.nextId};
 importActiveJobs(f.ctx);auditImportedReservations(f.ctx);
 const task=doctor.surgery;
 expect(task,JSON.stringify(f.ctx.notes.messages)).toMatchObject({implant:'prosthetic-leg',ingredients:[],ledger493:{holds:[]},collection488:{toil,targetPileId:primary.id,count:f.count,queue:[{pileId:queued.id,quantity:f.quantity}],heldPileId:toil===4?null:primary.id}});
 expect(task!.collection488!.reservedPileIds.toSorted((a,b)=>a-b)).toEqual([primary.id,queued.id].toSorted((a,b)=>a-b));
 if(toil===4){expect(task).not.toHaveProperty('bedId');expect(task).not.toHaveProperty('spot');expect(reservedSource(w,primary.id)).toBe(primary.quantity);}else expect(task!.spot).toEqual(f.spot);
 expect(w.piles).toEqual(before.piles);expect(patient.health).toEqual(before.health);expect(w.rng).toBe(before.rng);expect(w.nextId).toBe(before.next);
 expect(doctor.motion).toMatchObject({from:f.from,to:f.to});expect(doctor.motion!.end).toBeCloseTo((effectiveCore297(w)+f.left)/10,10);
 expect(f.ctx.notes.after.get('reservations')).toBe(3);
 expect(validSurgeryTaskShape(task,493,w)).toBe(false);expect(()=>deserializeWorld(asOldSchema(serializeWorld(w),493))).toThrow(/Invalid version493 save/);
 const encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder();expect(decoder.adopt(structuredClone(encoder.encode(w,0,0))).status).toBe('applied');
 const copy=deserializeWorld(check(w)),end=doctor.motion!.end*10;
 while(effectiveCore297(w)+1<end){advanceWorldCore297(w);advanceWorldCore297(copy);expect(doctor.surgery!.ingredients).toEqual([]);expect(patient.health?.anesthetic).toBeUndefined();}
 let staged=false;
 for(let i=0;i<12000&&!staged;i++){
  advanceWorldCore297(w);advanceWorldCore297(copy);
  staged=!!doctor.surgery&&!doctor.surgery.collection488&&doctor.surgery.ingredients?.every(row=>row.stage==='placed')===true;
  if(patient.health?.anesthetic)break;
 }
 expect(staged,JSON.stringify(doctor.surgery)).toBe(true);
 expect(doctor.surgery!.ingredients!.map(row=>row.item)).toEqual(first==='medicine'?['medicine','prosthetic-leg']:['prosthetic-leg','medicine']);
 expect(doctor.surgery!.ingredients!.reduce((sum,row)=>sum+row.quantity,0)).toBe(3);
 expect(doctor.surgery!.ingredients!.every(row=>row.corePlaced488)).toBe(true);
 expect(w.piles.some(p=>p.owner.type==='pawn'&&p.owner.pawnId===doctor.id)).toBe(false);expect(patient.health?.anesthetic).toBeUndefined();
 expect(serializeWorld(w)).toBe(serializeWorld(copy));check(w);
 stepWorld(w,2);stepWorld(copy,2);expect(patient.health?.anesthetic).toBeDefined();expect(serializeWorld(w)).toBe(serializeWorld(copy));check(w);
 expect(w.piles.filter(p=>p.kind==='medicine').reduce((n,p)=>n+p.quantity,0)).toBe(before.piles.filter(p=>p.kind==='medicine').reduce((n,p)=>n+p.quantity,0)-1);
 expect(decoder.adopt(structuredClone(encoder.encode(w,0,0))).status).toBe('applied');
 expect(applyCommand(w,{type:'surgery-cancel',pawnId:patient.id}).ok).toBe(true);expect(reservedSource(w,f.piece.id)).toBe(0);check(w);
},120000);

it.each(['quantity','claim','medicine'] as const)('refuses a contradictory mixed collection before changing its doctor or stocks (%s)',kind=>{
 const f=collection(4,'medicine'),{w,doctor,patient,sourceDoctor}=f;
 if(kind==='quantity')at(sourceDoctor.node,'jobs/curJob/countQueue/li')!.text='2';
 if(kind==='claim')at(f.ctx.map.node,'reservationManager/reservations')!.children.at(-1)!.children.find(row=>row.name==='maxPawns')!.text='2';
 if(kind==='medicine')f.medicine.item='wood';
 const before={doctor:structuredClone(doctor),piles:structuredClone(w.piles),health:structuredClone(patient.health),rng:w.rng,next:w.nextId};
 importActiveJobs(f.ctx);
 expect(doctor.surgery).toBeUndefined();expect(doctor).toEqual(before.doctor);expect(w.piles).toEqual(before.piles);expect(patient.health).toEqual(before.health);expect(w.rng).toBe(before.rng);expect(w.nextId).toBe(before.next);
 expect(f.ctx.notes.after.get('active-jobs')??0).toBe(0);
},120000);

it('retains the independent carried dose at toil 4 while its selected source and implant remain in the original queue',()=>{
 const f=collection(4,'medicine'),{w,doctor,patient,ctx,sourceDoctor}=f;
 addMaterial(w,'medicine',1,{type:'pawn',pawnId:doctor.id},'medicine');
 const carried=w.piles.find(p=>p.owner.type==='pawn'&&p.owner.pawnId===doctor.id)!;
 doctor.interruptedCargo=true;at(sourceDoctor.node,'jobs/curJob/count')!.text='1';
 const before=structuredClone(w.piles);importActiveJobs(ctx);
 expect(doctor.interruptedCargo).toBeUndefined();expect(w.piles).toEqual(before);
 expect(doctor.surgery?.collection488).toMatchObject({toil:4,count:1,targetPileId:f.primary.id,heldPileId:carried.id,queue:[{pileId:f.piece.id,quantity:1}]});
 const copy=deserializeWorld(check(w));
 for(let i=0;i<12000&&doctor.surgery?.collection488;i++){advanceWorldCore297(w);advanceWorldCore297(copy);}
 expect(doctor.surgery?.collection488).toBeUndefined();expect(doctor.surgery?.ingredients?.[0]).toMatchObject({pileId:carried.id,item:'medicine',quantity:2,stage:'placed'});
 expect(w.piles.find(p=>p.id===f.primary.id)?.quantity).toBe(24);expect(patient.health?.anesthetic).toBeUndefined();
 expect(serializeWorld(w)).toBe(serializeWorld(copy));check(w);
},120000);
