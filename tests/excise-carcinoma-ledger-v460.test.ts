import {expect,it} from 'vitest';
import {planImplantIngredients,validImplantTaskRelations,gatherImplantIngredient,implantIngredientsReady,consumeImplantAnestheticDose273,consumeImplantIngredients,exciseCarcinomaPotency460} from '../src/sim/surgery-ingredients.ts';
import {medicalCamp} from './scenarios/health.ts';
import {createMedicalRecord} from '../src/sim/injury-state.ts';
import {addMaterial,reservedSource} from '../src/sim/materials.ts';
import {blockedCells,reachableCells} from '../src/sim/pathfinding.ts';
import type {SurgeryTask} from '../src/sim/surgery-state.ts';
import {EXCISE_CARCINOMA_460,type ExciseCarcinomaChoice460} from '../src/sim/excise-carcinoma-460.ts';
import {withHistoricalVersion} from './scenarios/old-schema.ts';
import type {World} from '../src/sim/types.ts';
import type {NeedContext} from '../src/sim/needs.ts';
import type {MedicineItem} from '../src/sim/medicine-rules.ts';

type Task460=SurgeryTask&{exciseCarcinoma460:ExciseCarcinomaChoice460};
function fixture(quantities=[1,2,1],item:MedicineItem='medicine'){
 const w=medicalCamp(3);
 const [doctor,other,patient]=w.pawns;
 for(const p of w.pawns){delete p.background;delete p.traits;delete p.health;delete p.idleWander300;delete p.motion;p.path=[];p.moveCooldown=0;p.priorities.doctor=1;}
 patient!.health=createMedicalRecord(w.tick);patient!.medicalCare='industrial';
 const request={part:'left-kidney' as const,requestedAt:w.tick,exciseCarcinoma460:{conditionId:1}};patient!.surgeryRequest=request;
 const spot={x:18,z:16};Object.assign(patient!,{x:19,z:16});
 for(const [i,quantity] of quantities.entries())addMaterial(w,'medicine',quantity,{type:'ground',x:10,z:13+i},item);
 const reach=reachableCells(w,doctor!,blockedCells(w),new Set());
 const planned=planImplantIngredients(w,doctor!,patient!,spot,reach);
 return {w,doctor:doctor!,other:other!,patient:patient!,spot,planned};
}
function task(f:ReturnType<typeof fixture>):Task460 {
 expect(f.planned).toBeDefined();const t:Task460={patientId:f.patient.id,part:'left-kidney',bedId:1,spot:f.spot,phase:'pickup',progress:0,workCore:0,ingredients:f.planned!.ingredients,exciseCarcinoma460:{conditionId:1}};
 f.doctor.surgery=t;return t;
}
function place(f:ReturnType<typeof fixture>,t:Task460):void {
 const context={move:()=>{throw Error('The fixture must first reach its real target');}} as unknown as NeedContext;
 for(const i of t.ingredients!){
  const pile=f.w.piles.find(p=>p.id===i.pileId)!;expect(pile.owner.type).toBe('ground');
  if(pile.owner.type!=='ground')throw Error('Missing fixture source');Object.assign(f.doctor,{x:pile.owner.x,z:pile.owner.z});
  expect(gatherImplantIngredient(f.w,f.doctor,t,context)).toBe(true);expect(i.stage).toBe('held');expect(pile.owner).toEqual({type:'pawn',pawnId:f.doctor.id});
  Object.assign(f.doctor,i.cell);expect(gatherImplantIngredient(f.w,f.doctor,t,context)).toBe(true);expect(i.stage).toBe('placed');expect(pile.owner).toEqual({type:'ground',...i.cell});
 }
 Object.assign(f.doctor,f.spot);
}

it('reserves four existing industrial doses across several stacks and denies them to a competing surgeon',()=>{
 const f=fixture(),t=task(f);expect(t.ingredients!.map(i=>i.quantity)).toEqual([1,2,1]);
 for(const i of t.ingredients!)expect(reservedSource(f.w,i.pileId)).toBe(i.quantity);
 expect(validImplantTaskRelations(f.w,f.doctor,f.patient,t)).toBe(true);
 const competing=planImplantIngredients(f.w,f.other,f.patient,f.spot,reachableCells(f.w,f.other,blockedCells(f.w),new Set()));expect(competing).toBeUndefined();
});

it('keeps three real staged doses after consuming the one actual anesthetic dose, then consumes them only at the finishing boundary',()=>{
 const f=fixture(),t=task(f);place(f,t);
 expect(implantIngredientsReady(f.w,f.doctor,f.patient,t)).toBe('medicine');expect(f.w.piles.reduce((n,p)=>n+p.quantity,0)).toBe(4);
 const originalIds=new Set(t.ingredients!.map(i=>i.pileId));consumeImplantAnestheticDose273(f.w,t);t.consumedMedicine='medicine';t.phase='work';
 expect(t.ingredients!.reduce((n,i)=>n+i.quantity,0)).toBe(3);expect(f.w.piles.reduce((n,p)=>n+p.quantity,0)).toBe(3);
 expect(t.ingredients!.every(i=>originalIds.has(i.pileId)&&i.stage==='placed')).toBe(true);expect(validImplantTaskRelations(f.w,f.doctor,f.patient,t)).toBe(true);
  expect(exciseCarcinomaPotency460(t)).toBe(1);
 consumeImplantIngredients(f.w,t);expect(t.ingredients).toBeUndefined();expect(f.w.piles).toEqual([]);
});

it('retains mixed medicine owners and derives the complete Single average including the anesthetic dose before consumption',()=>{
 const f=fixture([2]);f.patient.medicalCare='best';addMaterial(f.w,'medicine',2,{type:'ground',x:10,z:17},'glitterworld-medicine');
 f.planned=planImplantIngredients(f.w,f.doctor,f.patient,f.spot,reachableCells(f.w,f.doctor,blockedCells(f.w),new Set()));
 const t=task(f);expect(t.ingredients!.map(i=>[i.item,i.quantity])).toEqual([['glitterworld-medicine',2],['medicine',2]]);place(f,t);
 const item=implantIngredientsReady(f.w,f.doctor,f.patient,t)!;expect(item).toBe('glitterworld-medicine');consumeImplantAnestheticDose273(f.w,t);t.consumedMedicine=item;t.phase='work';
 expect(validImplantTaskRelations(f.w,f.doctor,f.patient,t)).toBe(true);
 expect(t.ingredients!.map(i=>[i.item,i.quantity])).toEqual([['glitterworld-medicine',1],['medicine',2]]);
 const before=JSON.stringify(f.w),weighted=Math.fround(Math.fround(Math.fround(1.6)*2)+Math.fround(1*2));
 expect(exciseCarcinomaPotency460(t)).toBe(Math.fround(weighted/4));expect(JSON.stringify(f.w)).toBe(before);
 consumeImplantIngredients(f.w,t);expect(f.w.piles).toEqual([]);
});

it('preserves the prior single-item prescription for operations without the new mode',()=>{
 const f=fixture([2]);f.patient.medicalCare='best';delete (f.patient.surgeryRequest as {exciseCarcinoma460?:unknown}).exciseCarcinoma460;
 addMaterial(f.w,'medicine',2,{type:'ground',x:10,z:17},'glitterworld-medicine');
 const planned=planImplantIngredients(f.w,f.doctor,f.patient,f.spot,reachableCells(f.w,f.doctor,blockedCells(f.w),new Set()));
 expect(planned!.ingredients.map(i=>[i.item,i.quantity])).toEqual([['glitterworld-medicine',2]]);
});

it.each(['only three doses','herbal source','forbidden source','policy ceiling','future schema'])('does not fabricate missing or forbidden prescription material: %s',scenario=>{
 const f=fixture(scenario==='only three doses'?[3]:[4],scenario==='herbal source'?'herbal-medicine':'medicine');
 if(scenario==='forbidden source')f.w.piles[0]!.forbidden=true;
 if(scenario==='policy ceiling')f.patient.medicalCare='herbal';
 const w:World=scenario==='future schema'?JSON.parse(withHistoricalVersion(JSON.parse(JSON.stringify(f.w)),EXCISE_CARCINOMA_460.schema-1)):f.w,doctor=w.pawns.find(p=>p.id===f.doctor.id)!,patient=w.pawns.find(p=>p.id===f.patient.id)!;
 const before=JSON.stringify(w);expect(planImplantIngredients(w,doctor,patient,f.spot,reachableCells(w,doctor,blockedCells(w),new Set()))).toBeUndefined();expect(JSON.stringify(w)).toBe(before);
});

it.each(['stale condition','other operation','missing remaining dose','false fourth dose','changed owner','herbal retained','future schema'])('rejects a conflicting or corrupted retained ledger without mutation: %s',scenario=>{
 const f=fixture([4]),t=task(f);place(f,t);consumeImplantAnestheticDose273(f.w,t);t.consumedMedicine='medicine';t.phase='work';
 if(scenario==='stale condition')t.exciseCarcinoma460={conditionId:2};
 if(scenario==='other operation')t.cureScaria425=true;
 if(scenario==='missing remaining dose'){t.ingredients![0]!.quantity=2;f.w.piles[0]!.quantity=2;}
 if(scenario==='false fourth dose'){t.ingredients![0]!.quantity=4;f.w.piles[0]!.quantity=4;}
 if(scenario==='changed owner')f.w.piles[0]!.owner={type:'pawn',pawnId:f.other.id};
 if(scenario==='herbal retained'){t.ingredients![0]!.item='herbal-medicine';f.w.piles[0]!.item='herbal-medicine';t.consumedMedicine='herbal-medicine';}
 const w:World=scenario==='future schema'?JSON.parse(withHistoricalVersion(JSON.parse(JSON.stringify(f.w)),EXCISE_CARCINOMA_460.schema-1)):f.w,doctor=w.pawns.find(p=>p.id===f.doctor.id)!,patient=w.pawns.find(p=>p.id===f.patient.id)!;
 const before=JSON.stringify(w);expect(validImplantTaskRelations(w,doctor,patient,doctor.surgery!)).toBe(false);expect(JSON.stringify(w)).toBe(before);
});
