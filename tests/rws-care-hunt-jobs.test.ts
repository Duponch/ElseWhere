import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {bindImportedCareHunt452,type ImportedCareHuntJob452} from '../src/import/rimworld/import-care-hunt-jobs-452.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {RwsLocalCoordinates} from '../src/import/rimworld/local-coordinates.ts';
import {readRwsSave} from '../src/import/rimworld/rws-save.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import type {ImportContext} from '../src/import/rimworld/convert.ts';
import {applyCommand,stepWorld,validateWorld,serializeWorld,deserializeWorld} from '../src/sim/index.ts';
import {reservedSource} from '../src/sim/materials.ts';
import {createAnimalMedicalRecord256} from '../src/sim/animal-clinical-age-v256.ts';
import {reconcileAnimalHealth} from '../src/sim/wildlife-health.ts';
import {reconcileMedicalDeath} from '../src/sim/injury-state.ts';
import {BLOOD_UNIT} from '../src/sim/injury-rules.ts';
import {careCamp} from './scenarios/care.ts';
import {medicineCamp} from './scenarios/medicine.ts';
import {huntingCamp} from './scenarios/hunting.ts';
import {declaredAnimalClinicPatient} from './scenarios/animal-clinic-save.ts';
import {fixtureBuilding} from './scenarios/deconstruction.ts';
import type {Cell,Pawn,World} from '../src/sim/types.ts';

function context(w:World):ImportContext {
 const save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),coordinates=new RwsLocalCoordinates(w.width,w.height);
 const map={...save.maps[0]!,node:parseXml('<map/>'),width:w.width,height:w.height,things:[]};
 return {save,map,w,coordinates,thingIds:new Map(),notes:new ImportNotes(),blocked:new Set(),geographic:false,pendingChunks:[],index:c=>c.z*w.width+c.x,inside:c=>c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height} as ImportContext;
}
const raw=(ctx:ImportContext,c:Cell)=>`(${c.x},0,${ctx.w.height-1-c.z})`;
function source(ctx:ImportContext,p:Pawn,def:string,fields:string,toil:number,driver='',pather=''):ImportedCareHuntJob452 {
 ctx.thingIds.set('Human'+p.id,p.id);
 return {ctx,p,def,forced:false,toil,node:parseXml(`<thing><pather>${pather}</pather></thing>`),job:parseXml(`<job><def>${def}</def><loadID>41</loadID>${fields}</job>`),driver:parseXml(`<driver Class="JobDriver_${def}"><curToilIndex>${toil}</curToilIndex>${driver}</driver>`)};
}
function until(w:World,test:()=>boolean,max=500){for(let i=0;i<max&&!test();i++)stepWorld(w);expect(test()).toBe(true);}
function replay(w:World,ticks=4){
 expect(validateWorld(w)).toEqual([]);const save=serializeWorld(w),copy=deserializeWorld(save);expect(serializeWorld(copy)).toBe(save);
 stepWorld(w,ticks);stepWorld(copy,ticks);expect(copy).toEqual(w);expect(validateWorld(w)).toEqual([]);
}
function preparing(medicine=false){
 const w=medicine?medicineCamp():careCamp(),p=w.pawns[0]!,patient=w.pawns[1]!;
 until(w,()=>p.tend?.phase==='tend');
 const prior=p.tend!,ctx=context(w);ctx.thingIds.set('Patient1',patient.id);
 delete p.tend;p.orders.active=null;p.state='idle';p.planCooldown=0;
 if(prior.medicine)p.interruptedCargo=true;
 return {w,p,patient,prior,ctx};
}

it('resumes the real dry-care patient and saved remaining wait without healing during conversion',()=>{
 const {w,p,patient,ctx}=preparing(),health=structuredClone(patient.health),rng=w.rng;
 const j=source(ctx,p,'TendPatient','<targetA>Thing_Patient1</targetA>',3,'<ticksLeftThisToil>40</ticksLeftThisToil>');
 expect(bindImportedCareHunt452(j)).toMatchObject({ok:true});
 expect(p.tend).toEqual({patientId:patient.id,spot:{x:p.x,z:p.z},phase:'tend',progress:0,duration:40});
 expect(patient.health).toEqual(health);expect(w.rng).toBe(rng);expect(patient.health!.injuries.some(i=>i.tended!==undefined)).toBe(false);
 replay(w);expect(patient.health!.injuries.some(i=>i.tended!==undefined)).toBe(true);
});

it('keeps the carried medicine identity and quantity through native treatment and replay',()=>{
 const {w,p,patient,prior,ctx}=preparing(true),held=w.piles.find(q=>q.id===prior.medicine!.carryPileId)!,health=structuredClone(patient.health);
 ctx.thingIds.set('Medicine1',held.id);
 const j=source(ctx,p,'TendPatient','<targetA>Thing_Patient1</targetA><targetB>Thing_Medicine1</targetB><count>999</count>',13,'<usesMedicine>True</usesMedicine><ticksLeftThisToil>40</ticksLeftThisToil>');
 expect(bindImportedCareHunt452(j)).toMatchObject({ok:true});
 expect(p.interruptedCargo).toBeUndefined();expect(p.tend?.medicine).toMatchObject({sourcePileId:held.id,carryPileId:held.id,quantity:held.quantity});
 expect(held.owner).toEqual({type:'pawn',pawnId:p.id});expect(patient.health).toEqual(health);
 replay(w);expect(w.piles.some(q=>q.id===held.id)).toBe(false);expect(patient.health!.injuries.every(i=>i.tended!==undefined)).toBe(true);
});

it('uses the saved medicine reservation rather than Core job.count and keeps the uncollected stack on the ground',()=>{
 const w=medicineCamp(),p=w.pawns[0]!,patient=w.pawns[1]!;until(w,()=>p.tend?.phase==='pickup');
 const ctx=context(w),pile=w.piles.find(q=>q.id===p.tend!.medicine!.sourcePileId)!;ctx.thingIds.set('Patient1',patient.id);ctx.thingIds.set('Medicine1',pile.id);
 delete p.tend;p.state='idle';p.path=[];
 const next={x:p.x+1,z:p.z};
 const j=source(ctx,p,'TendPatient','<targetA>Thing_Patient1</targetA><targetB>Thing_Medicine1</targetB><count>999</count>',3,'<usesMedicine>True</usesMedicine>',`<moving>True</moving><peMode>OnCell</peMode><destination>Thing_Medicine1</destination><nextCell>${raw(ctx,next)}</nextCell><nextCellCostInitial>13</nextCellCostInitial><nextCellCostLeft>6</nextCellCostLeft>`);
 ctx.map.node.children.push(...parseXml(`<map><reservationManager><reservations><li><claimant>Thing_Human${p.id}</claimant><target>Thing_Medicine1</target><job>Job_41</job><maxPawns>10</maxPawns><stackCount>1</stackCount></li></reservations></reservationManager></map>`).children);
 expect(bindImportedCareHunt452(j)).toMatchObject({ok:true});expect(p.tend).toMatchObject({phase:'pickup',medicine:{sourcePileId:pile.id,carryPileId:null,quantity:1}});
 expect(reservedSource(w,pile.id)).toBe(1);expect(pile.quantity).toBe(4);expect(pile.owner.type).toBe('ground');expect(p.motion?.coreMove297).toBe(true);expect(p.moveCooldown).toBe(.6);replay(w,20);
});

it('rejects a missing reservation, distant work and unsupported inventory transfers without mutating owners',()=>{
 const {w,p,ctx}=preparing(true),held=w.piles.find(q=>q.owner.type==='pawn'&&q.owner.pawnId===p.id)!;ctx.thingIds.set('Medicine1',held.id);
 const before=structuredClone(p),piles=structuredClone(w.piles);
 const fields='<targetA>Thing_Patient1</targetA><targetB>Thing_Medicine1</targetB>';
 expect(bindImportedCareHunt452(source(ctx,p,'TendPatient',fields,3,'<usesMedicine>True</usesMedicine>'))).toMatchObject({ok:false,origin:'source'});
 expect(bindImportedCareHunt452(source(ctx,p,'TendPatient',fields,8,'<usesMedicine>True</usesMedicine>'))).toMatchObject({ok:false,origin:'importer'});
 expect(p).toEqual(before);expect(w.piles).toEqual(piles);
 Object.assign(p,{x:25,z:25});
 expect(bindImportedCareHunt452(source(ctx,p,'TendPatient',fields,13,'<usesMedicine>True</usesMedicine><ticksLeftThisToil>40</ticksLeftThisToil>'))).toMatchObject({ok:false,origin:'model'});
 expect(p.interruptedCargo).toBe(true);expect(w.piles).toEqual(piles);
});

it('resumes veterinary treatment on the real animal anatomy and rejects work away from its body',()=>{
 const {w,a,doctor:p}=declaredAnimalClinicPatient('hare','industrial'),ctx=context(w);ctx.thingIds.set('Patient1',a.id);Object.assign(p,{x:a.x-1,z:a.z});
 const j=source(ctx,p,'TendPatient','<targetA>Thing_Patient1</targetA>',3,'<ticksLeftThisToil>40</ticksLeftThisToil>'),health=structuredClone(a.health);
 expect(bindImportedCareHunt452(j)).toMatchObject({ok:true});expect(p.tend).toBeUndefined();expect(p.animalCare).toMatchObject({animalId:a.id,phase:'treat',duration:40,progress:0});expect(a.health).toEqual(health);
 replay(w);expect(a.health!.injuries.some(i=>i.tended!==undefined)).toBe(true);
 delete p.animalCare;Object.assign(p,{x:25,z:25,state:'idle'});a.health=health;
 expect(bindImportedCareHunt452(j)).toMatchObject({ok:false,origin:'model'});expect(p.animalCare).toBeUndefined();
});

function hunted(){const w=huntingCamp(),p=w.pawns[0]!,a=w.wildlife!.animals[0]!,ctx=context(w);ctx.thingIds.set('Prey1',a.id);expect(applyCommand(w,{type:'hunt',animalId:a.id,enabled:true}).ok).toBe(true);return {w,p,a,ctx};}

it('resumes the original live hunt and its elapsed timeout without firing or changing prey',()=>{
 const {w,p,a,ctx}=hunted(),animal=structuredClone(a),rng=w.rng;
 const j=source(ctx,p,'Hunt','<targetA>Thing_Prey1</targetA>',2,`<jobStartTick>${w.tick*10-100}</jobStartTick>`);
 expect(bindImportedCareHunt452(j)).toMatchObject({ok:true});expect(p.hunting).toMatchObject({animalId:a.id,startedAt:w.tick-10,phase:'stalk',progress:0});
 expect(a).toEqual(animal);expect(w.rng).toBe(rng);expect(w.projectiles??[]).toEqual([]);replay(w,12);
});

it('continues only the remaining contact work on the same downed prey and executes after nine native ticks',()=>{
 const {w,p,a,ctx}=hunted();Object.assign(p,{x:9,z:10});a.health=createAnimalMedicalRecord256(w,a);a.health.bloodLoss=BLOOD_UNIT*.7;reconcileAnimalHealth(w,a);expect(a.state).toBe('downed');
 const j=source(ctx,p,'Hunt','<targetA>Thing_Prey1</targetA>',10,`<jobStartTick>${w.tick*10-100}</jobStartTick><ticksLeftThisToil>90</ticksLeftThisToil>`);
 expect(bindImportedCareHunt452(j)).toMatchObject({ok:true});expect(p.hunting).toMatchObject({phase:'finish',progress:9});expect(a.health.death).toBeUndefined();
 replay(w,8);expect(a.health.death).toBeUndefined();stepWorld(w);expect(w.piles.find(q=>q.id===a.id)?.corpse?.health.death?.cause).toBe('execution');expect(validateWorld(w)).toEqual([]);
});

it('rejects an off-contact finish, indivisible source clock and in-flight shot without effects',()=>{
 const {w,p,a,ctx}=hunted();a.health=createAnimalMedicalRecord256(w,a);a.health.bloodLoss=BLOOD_UNIT*.7;reconcileAnimalHealth(w,a);
 const j=source(ctx,p,'Hunt','<targetA>Thing_Prey1</targetA>',10,`<jobStartTick>${w.tick*10-100}</jobStartTick><ticksLeftThisToil>90</ticksLeftThisToil>`),before=structuredClone(w);
 expect(bindImportedCareHunt452(j)).toMatchObject({ok:false,origin:'model'});expect(w).toEqual(before);
 Object.assign(p,{x:9,z:10});
 j.driver=parseXml(`<driver><jobStartTick>${w.tick*10-101}</jobStartTick><ticksLeftThisToil>90</ticksLeftThisToil></driver>`);
 expect(bindImportedCareHunt452(j)).toMatchObject({ok:false,origin:'model'});
 j.toil=5;expect(bindImportedCareHunt452(j)).toMatchObject({ok:false,origin:'importer'});
 // Contact through the corner of two blocking walls is also forbidden.
 Object.assign(p,{x:9,z:9});fixtureBuilding(w,'wall',10,9);fixtureBuilding(w,'wall',9,10);
 j.toil=10;j.driver=parseXml(`<driver><jobStartTick>${w.tick*10-100}</jobStartTick><ticksLeftThisToil>90</ticksLeftThisToil></driver>`);
 expect(bindImportedCareHunt452(j)).toMatchObject({ok:false,origin:'model'});expect(a.health!.death).toBeUndefined();expect(p.hunting).toBeUndefined();
});

it('transfers a real dead hunt target to its exact native corpse pickup and storage reservation',()=>{
 const {w,p,a,ctx}=hunted();a.health=createAnimalMedicalRecord256(w,a);a.health.bloodLoss=BLOOD_UNIT;reconcileMedicalDeath(a.health);reconcileAnimalHealth(w,a);stepWorld(w);
 const body=w.piles.find(q=>q.id===a.id&&q.kind==='corpse')!,slot=w.stockpiles[0]!;expect(body).toBeDefined();delete p.hunting;delete p.shooting;delete p.idleWander300;p.state='idle';p.path=[];p.moveCooldown=0;delete p.motion;
 ctx.thingIds.set('Corpse1',body.id);
 const j=source(ctx,p,'Hunt',`<targetA>Thing_Corpse1</targetA><targetB>${raw(ctx,slot)}</targetB><count>1</count>`,14);
 expect(bindImportedCareHunt452(j)).toMatchObject({ok:true});expect(p.haul).toMatchObject({sourcePileId:body.id,quantity:1,phase:'pickup',destination:{type:'stockpile',stockpileId:slot.id,forHunting:true}});
 replay(w,8);until(w,()=>body.owner.type==='ground'&&body.owner.x===slot.x&&body.owner.z===slot.z,200);expect(validateWorld(w)).toEqual([]);
});
