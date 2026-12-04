import {readFileSync} from 'node:fs';
import {expect,test} from 'vitest';
import {SnapshotDecoder,SnapshotEncoder} from '../src/bridge/snapshots.ts';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {ImportContext} from '../src/import/rimworld/convert.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {importActiveJobs} from '../src/import/rimworld/import-active-jobs.ts';
import {auditImportedReservations} from '../src/import/rimworld/import-reservation-audit.ts';
import {HUMAN_PART_MAP} from '../src/import/rimworld/map-pawns.ts';
import {surgeryCamp} from './helpers/surgery-v192.ts';
import {applyCommand,advanceWorldCore297,stepWorld} from '../src/sim/engine.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {createMedicalRecord} from '../src/sim/injury-state.ts';
import {addMaterial,refreshStock,reservedSource} from '../src/sim/materials.ts';
import {nearbyGround,groundPile,groundCapacity} from '../src/sim/ground-placement.ts';
import {markPileContentWrite379} from '../src/sim/ordinary-pile-source-379.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {validSurgeryTaskShape} from '../src/sim/surgery-save.ts';
import {damagePile} from '../src/sim/thing-damage.ts';
import type {World,Pawn,Cell} from '../src/sim/types.ts';
import type {LocatedSurgeryTask} from '../src/sim/surgery-state.ts';
import {asOldSchema,asNumberOnly} from './scenarios/old-schema.ts';

const source=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8'));
const raw=(w:World,c:Cell)=>`(${c.x},0,${w.height-1-c.z})`;
function nativeReturn(){
 const f=surgeryCamp(),w=f.world,d=w.pawns.find(p=>p.id===f.doctorId)!,patient=w.pawns.find(p=>p.id===f.patientId)!;
 patient.health=createMedicalRecord(w.tick);
 for(const p of w.pawns){delete p.traits;delete p.background;p.priorities.doctor=0;}
 d.skills.medicine.level=20;d.priorities.doctor=1;
 const neutral=serializeWorld(w);expect(serializeWorld(deserializeWorld(asOldSchema(neutral,492)))).toBe(asNumberOnly(neutral,492));
 w.piles=w.piles.filter(p=>p.kind!=='medicine');
 addMaterial(w,'medicine',2,{type:'ground',x:8,z:14},'medicine');
 addMaterial(w,'prosthesis',1,{type:'ground',x:13,z:5},'prosthetic-leg');refreshStock(w);
 expect(applyCommand(w,{type:'surgery-install',pawnId:patient.id,part:'left-leg',implant:'prosthetic-leg'}).ok).toBe(true);
 const ready=()=>d.surgery?.ingredients?.every(i=>i.stage==='placed')===true&&!d.surgery.consumedMedicine&&!!d.motion&&d.motion.start*10<effectiveCore297(w)&&d.motion.end*10>effectiveCore297(w);
 for(let i=0;i<14000&&!ready()&&!patient.health.anesthetic;i++)advanceWorldCore297(w);
 expect(ready(),JSON.stringify(d.surgery)).toBe(true);
 return {w,d,patient,edge:structuredClone(d.motion!)};
}
function declareSource(w:World,d:Pawn,patient:Pawn,task:LocatedSurgeryTask,toil:12|14){
 const rows=task.ingredients!,holds=task.ledger493?.holds??[],refs=new Map([...rows.map((row,n)=>[row.pileId,`Ingredient${n}`] as const),...holds.map((row,n)=>[row.pileId,`Residual${n}`] as const)]);
 const worked=toil===14,born=patient.health!.anesthetic?.bornAt;
 const consumed=worked?'<consumedMedicine><keys><li>MedicineIndustrial</li></keys><values><li>1</li></values></consumedMedicine>':'';
 const bill=`<billStack><bills><li Class="Bill_Medical"><loadID>901</loadID><recipe>InstallSimpleProstheticLeg</recipe><part><body>Human</body><index>${HUMAN_PART_MAP.indexOf('left-leg')}</index></part><ingredientSearchRadius>999</ingredientSearchRadius><allowedSkillRange>0~20</allowedSkillRange><ingredientFilter><allowedDefs><li>MedicineHerbal</li><li>MedicineIndustrial</li><li>MedicineUltratech</li><li>SimpleProstheticLeg</li></allowedDefs></ingredientFilter>${consumed}</li></bills></billStack>`;
 const sourcePatient=readThing(parseXml(`<thing Class="Pawn"><def>Human</def><id>Patient1</id>${bill}</thing>`)),last=rows.at(-1)!;
 const placed=rows.map(row=>`<li><thing>Thing_${refs.get(row.pileId)}</thing><count>${row.quantity}</count></li>`).join('');
 const edge=d.motion;
 const pather=worked?'<pather><moving>False</moving></pather>':`<pather><moving>True</moving><peMode>OnCell</peMode><destination>${raw(w,task.spot)}</destination><nextCell>${raw(w,edge!.to)}</nextCell><nextCellCostInitial>${(edge!.end-edge!.start)*10}</nextCellCostInitial><nextCellCostLeft>${edge!.end*10-effectiveCore297(w)}</nextCellCostLeft></pather>`;
 const sourceDoctor=readThing(parseXml(`<thing Class="Pawn"><def>Human</def><id>Doctor1</id><jobs><curJob><def>DoBill</def><loadID>903</loadID><bill>Bill_901</bill><targetA>Thing_Patient1</targetA><targetB>Thing_${refs.get(last.pileId)}</targetB><targetC>${raw(w,last.cell)}</targetC><count>${last.quantity}</count><targetQueueB/><countQueue/><placedThings>${placed}</placedThings></curJob><curDriver Class="JobDriver_DoBill"><curToilIndex>${toil}</curToilIndex><workLeft>${worked?Math.fround(2500-task.progress):0}</workLeft><billStartTick>${worked?born!*10:0}</billStartTick><ticksSpentDoingRecipeWork>${worked?task.workCore:0}</ticksSpentDoingRecipeWork></curDriver></jobs>${pather}</thing>`));
 const claim=(ref:string,physical=false)=>`<li><claimant>Thing_Doctor1</claimant><target>Thing_${ref}</target><job>Job_903</job>${physical?'':'<maxPawns>1</maxPawns><stackCount>-1</stackCount>'}</li>`;
 const claimed=rows.filter(row=>row.claim485!=='none').map(row=>refs.get(row.pileId)!).concat(holds.map(row=>refs.get(row.pileId)!));
 const mapNode=parseXml(`<map><reservationManager><reservations>${claim('Patient1')}${claimed.map(ref=>claim(ref)).join('')}</reservations></reservationManager><physicalInteractionReservationManager><reservations>${claimed.map(ref=>claim(ref,true)).join('')}</reservations></physicalInteractionReservationManager></map>`);
 const ctx=new ImportContext({...source,ticksGame:effectiveCore297(w)},{...source.maps[0]!,width:w.width,height:w.height,node:mapNode,things:[sourceDoctor,sourcePatient]},w,new ImportNotes(),false);
 ctx.thingIds.set('Doctor1',d.id);ctx.thingIds.set('Patient1',patient.id);for(const [id,ref] of refs)ctx.thingIds.set(ref,id);
 delete d.surgery;delete patient.surgeryRequest;
 if(!worked){
  d.x=edge!.from.x;d.z=edge!.from.z;d.path=[];d.moveCooldown=0;delete d.motion;d.state='idle';
 }
 return ctx;
}
const check=(w:World)=>{expect(validateWorld(w)).toEqual([]);const text=serializeWorld(w);expect(serializeWorld(deserializeWorld(text))).toBe(text);};

test('mixed recipes retain source deposit order, exact dose split and the residual physical hold across import, work reload, destruction and cancellation',()=>{
 const {w,d,patient,edge}=nativeReturn(),native=structuredClone(d.surgery!) as LocatedSurgeryTask;
 const piece=native.ingredients!.find(row=>row.item==='prosthetic-leg')!,first=native.ingredients!.find(row=>row.item==='medicine')!;
 // Declared source preparation. The first recipe portion is one dose in a
 // five-dose original stack, followed by the piece and a second whole dose.
 markPileContentWrite379(w.piles.find(p=>p.id===first.pileId)!).quantity=5;
 const free=nearbyGround(w,native.spot,2).find(c=>!groundPile(w,c)&&groundCapacity(w,c,'medicine')>=1&&!(c.x===native.spot.x&&c.z===native.spot.z))!;
 addMaterial(w,'medicine',3,{type:'ground',...free},'medicine');const last=w.piles.find(p=>p.owner.type==='ground'&&p.owner.x===free.x&&p.owner.z===free.z)!;
 native.ingredients=[{...first,quantity:1,claim485:'whole',corePlaced488:true},{...piece,claim485:'whole',corePlaced488:true},{pileId:last.id,item:'medicine',quantity:1,stage:'placed',cell:free,claim485:'whole',corePlaced488:true}];
 native.ledger493={holds:[]};refreshStock(w);
 const ctx=declareSource(w,d,patient,native,12),unchanged={health:structuredClone(patient.health),piles:structuredClone(w.piles),next:w.nextId,rng:w.rng};
 importActiveJobs(ctx);auditImportedReservations(ctx);
 expect(d.surgery,JSON.stringify(ctx.notes.messages)).toMatchObject({phase:'approach',ledger493:{holds:[]},ingredients:native.ingredients});
 expect(d.motion).toMatchObject({from:edge.from,to:edge.to});
 expect(d.motion!.start).toBeCloseTo(edge.start,10);expect(d.motion!.end).toBeCloseTo(edge.end,10);
 expect(patient.health).toEqual(unchanged.health);expect(w.piles).toEqual(unchanged.piles);expect(w.nextId).toBe(unchanged.next);expect(w.rng).toBe(unchanged.rng);
 expect(validSurgeryTaskShape(d.surgery,492,w)).toBe(false);expect(()=>deserializeWorld(asOldSchema(serializeWorld(w),492))).toThrow(/Invalid version492 save/);check(w);
 const encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder();
 const publish=()=>{
  const result=decoder.adopt(structuredClone(encoder.encode(w,0,0)));
  expect(result.status).toBe('applied');
  if(result.status!=='applied')throw Error('Le registre opératoire doit être publié.');
  expect(result.world.pawns.find(p=>p.id===d.id)?.surgery).toEqual(d.surgery);
 };
 publish();
 const copy=deserializeWorld(serializeWorld(w));let played=0;
 while(played<100&&!d.surgery?.consumedMedicine){stepWorld(w);stepWorld(copy);played++;}
 expect(d.surgery?.consumedMedicine).toBe('medicine');expect(w.nextId).toBe(unchanged.next+1);
 expect(d.surgery!.ledger493!.holds).toEqual([{pileId:first.pileId,item:'medicine',cell:first.cell}]);expect(reservedSource(w,first.pileId)).toBe(4);
 expect(d.surgery!.ingredients!.map(row=>row.pileId)).toEqual([piece.pileId,last.id]);expect(serializeWorld(copy)).toBe(serializeWorld(w));check(w);publish();
 const state=structuredClone(d.surgery!) as LocatedSurgeryTask,progress=state.progress,inventory=structuredClone(w.piles),next=w.nextId;
 const work=declareSource(w,d,patient,state,14);importActiveJobs(work);auditImportedReservations(work);
 expect(d.surgery,JSON.stringify(work.notes.messages)).toMatchObject({phase:'work',progress,ledger493:state.ledger493,ingredients:state.ingredients});
 expect(w.piles).toEqual(inventory);expect(w.nextId).toBe(next);expect(reservedSource(w,first.pileId)).toBe(4);check(w);
 const completed=deserializeWorld(serializeWorld(w)),operator=completed.pawns.find(p=>p.id===d.id)!;
 let beforeFinish=completed.nextId;
 for(let i=0;i<500&&operator.surgery;i++){beforeFinish=completed.nextId;stepWorld(completed);}
 expect(operator.surgery).toBeUndefined();expect(completed.pawns.find(p=>p.id===patient.id)!.surgeryRequest).toBeUndefined();
 expect(completed.piles.some(p=>p.id===piece.pileId)).toBe(false);
 expect(completed.piles.find(p=>p.id===last.id)?.quantity).toBe(2);
 // The split is consumed. The bleeding outcome allocates the next identity.
 expect(completed.piles.some(p=>p.id===beforeFinish)).toBe(false);
 expect(completed.filth?.items.find(row=>row.id===beforeFinish+1)).toMatchObject({kind:'blood',x:patient.x,z:patient.z});
 expect(completed.nextId).toBe(beforeFinish+2);
 expect(completed.piles.find(p=>p.id===first.pileId)?.quantity).toBe(4);expect(reservedSource(completed,first.pileId)).toBe(0);check(completed);
 const destroyed=deserializeWorld(serializeWorld(w)),surgeon=destroyed.pawns.find(p=>p.id===d.id)!;
 expect(damagePile(destroyed,destroyed.piles.find(p=>p.id===first.pileId)!,10000,'fire')).toBe(true);
 expect(surgeon.surgery?.ledger493?.holds).toEqual([]);expect(surgeon.surgery?.progress).toBe(progress);check(destroyed);
 expect(applyCommand(w,{type:'surgery-cancel',pawnId:patient.id}).ok).toBe(true);expect(reservedSource(w,first.pileId)).toBe(0);
 expect(w.piles).toEqual(inventory);check(w);
},120000);
