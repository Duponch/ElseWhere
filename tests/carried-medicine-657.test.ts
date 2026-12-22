/** Schema 657: Core HealthAIUtility.FindBestMedicine beyond the ground stacks
 * (the healer's own medicine, then a colony animal's pack) and the drafted
 * tend that uses what the healer carries. Prepared scenes, real transitions. */
import {expect,test} from 'vitest';
import {careCamp} from './scenarios/care.ts';
import {herdCareCamp} from './helpers/veterinary-v277.ts';
import {controlledInjury,medicalCamp} from './scenarios/health.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {reconcilePawnHealth} from '../src/sim/health.ts';
import {BLOOD_UNIT} from '../src/sim/injury-rules.ts';
import {addMaterial,refreshStock,reservedSource} from '../src/sim/materials.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {tacticalTendingPolicy} from '../src/ui/order-menu.ts';
import type {MedicineItem} from '../src/sim/medicine-rules.ts';
import type {Command,MaterialPile,World} from '../src/sim/types.ts';

const valid=(w:World)=>expect(validateWorld(w).join(' | ')).toBe('');
const round=(w:World)=>{const raw=serializeWorld(w);expect(serializeWorld(deserializeWorld(raw))).toBe(raw);};
const put=(w:World,item:MedicineItem,quantity:number,x:number,z:number):MaterialPile=>{const before=new Set(w.piles.map(p=>p.id));addMaterial(w,'medicine',quantity,{type:'ground',x,z},item);refreshStock(w);return w.piles.find(p=>!before.has(p.id))!;};
const give=(w:World,holder:number,item:MedicineItem,quantity:number):number=>{const id=put(w,item,quantity,30,1).id;w.piles=w.piles.map(p=>p.id===id?{...p,owner:{type:'inventory',pawnId:holder}}:p);refreshStock(w);valid(w);return id;};
const units=(w:World,item:MedicineItem)=>w.piles.reduce((n,p)=>n+(p.item===item?p.quantity:0),0);
function until(w:World,done:()=>boolean,limit=600):void {
  for(let i=0;i<limit&&!done();i++){stepWorld(w);valid(w);}
  expect(done(),JSON.stringify({tick:w.tick,p:w.pawns.map(p=>({id:p.id,x:p.x,z:p.z,state:p.state,tend:p.tend,care:p.animalCare})),piles:w.piles.map(p=>[p.id,p.item,p.quantity,p.owner]),events:w.events.slice(-4)})).toBe(true);
}
function bedside():{w:World;doctor:World['pawns'][number];patient:World['pawns'][number]} {
  const w=careCamp(),[doctor,patient]=[w.pawns[0]!,w.pawns[1]!];patient.medicalCare='best';doctor.priorities.doctor=0;
  until(w,()=>patient.state==='resting');return {w,doctor,patient};
}

test('at equal potency the doctor treats with the medicine it carries, taken from the pack at the bedside',()=>{
  const {w,doctor,patient}=bedside(),own=give(w,doctor.id,'medicine',2),loose=put(w,'medicine',5,doctor.x+1,doctor.z);
  doctor.priorities.doctor=1;
  until(w,()=>!!doctor.tend);
  expect(doctor.tend).toMatchObject({phase:'pickup',useMedicine:true,medicine:{item:'medicine',sourcePileId:own,carryPileId:null}});
  expect(reservedSource(w,own)).toBe(doctor.tend!.medicine!.quantity);round(w);
  // Carried until the bedside, as in Core: nothing in the hands on the way.
  until(w,()=>doctor.tend?.phase!=='pickup');expect({x:doctor.x,z:doctor.z}).toEqual(doctor.tend!.spot);
  const before=units(w,'medicine');
  until(w,()=>patient.health!.injuries.some(i=>i.tended!==undefined));
  expect(units(w,'medicine')).toBe(before-1);expect(w.piles.find(p=>p.id===loose.id)?.quantity).toBe(5);round(w);
});
test('a stronger medicine on the map is fetched, a weaker one or a forbidden care is not',()=>{
  const {w,doctor,patient}=bedside();give(w,doctor.id,'herbal-medicine',2);const strong=put(w,'medicine',3,20,20);
  doctor.priorities.doctor=1;until(w,()=>!!doctor.tend);
  expect(doctor.tend!.medicine).toMatchObject({item:'medicine',sourcePileId:strong.id});
  const again=bedside();give(again.w,again.doctor.id,'medicine',2);again.patient.medicalCare='herbal';const herb=put(again.w,'herbal-medicine',3,20,20);
  again.doctor.priorities.doctor=1;until(again.w,()=>!!again.doctor.tend);
  expect(again.doctor.tend!.medicine).toMatchObject({item:'herbal-medicine',sourcePileId:herb.id});expect(patient.id).toBe(again.patient.id);
});
test('with no medicine on the map nor on the doctor, a colony animal’s pack is used, at the animal',()=>{
  const {w,doctor,patient}=bedside(),herd=herdCareCamp('muffalo').world.wildlife!.animals[0]!;
  const animal={...structuredClone(herd),id:w.nextId++,x:20,z:5,state:'idle' as const};delete animal.health;
  w.wildlife={profile:'temperate-hares-v1',rng:1,animals:[animal],eatenPlants:0,eatenNutrition:0,eatenItems:0};
  const pack=give(w,animal.id,'medicine',4);doctor.priorities.doctor=1;
  until(w,()=>!!doctor.tend);
  expect(doctor.tend).toMatchObject({phase:'pickup',medicine:{sourcePileId:pack}});round(w);
  until(w,()=>doctor.tend?.phase!=='pickup');
  const beast=w.wildlife!.animals[0]!;expect(Math.abs(doctor.x-beast.x)+Math.abs(doctor.z-beast.z)).toBeLessThanOrEqual(2);
  until(w,()=>patient.health!.injuries.some(i=>i.tended!==undefined));expect(units(w,'medicine')).toBe(3);
});
test('a medicine carried by the doctor also treats an animal',()=>{
  const {world:w,doctorId}=herdCareCamp('muffalo'),doctor=w.pawns.find(p=>p.id===doctorId)!;w.piles=[];
  const own=give(w,doctorId,'medicine',2);until(w,()=>!!doctor.animalCare);
  expect(doctor.animalCare).toMatchObject({phase:'pickup',medicine:{sourcePileId:own}});round(w);
  until(w,()=>w.wildlife!.animals[0]!.health!.injuries.some(i=>i.tended!==undefined),1200);expect(units(w,'medicine')).toBe(1);
});
function field():{w:World;ids:Set<number>;order:Extract<Command,{type:'order-drafted-tend'}>} {
  const w=medicalCamp(2),[d,p]=[w.pawns[0]!,w.pawns[1]!];Object.assign(d,{x:3,z:5});d.skills.medicine={level:8,xp:0,dailyXp:0,passion:0};Object.assign(p,{x:12,z:5,medicalCare:'best'});
  controlledInjury(w,p,'left-arm',5000,'cut');controlledInjury(w,p,'right-arm',5000,'bruise');
  controlledInjury(w,p,'left-leg',9000,'cut');controlledInjury(w,p,'right-leg',9000,'cut');p.health!.bloodLoss=BLOOD_UNIT*.61;reconcilePawnHealth(w,p);
  expect(applyCommand(w,{type:'draft',pawnIds:[d.id],enabled:true}).ok).toBe(true);valid(w);
  return {w,ids:new Set([d.id]),order:{type:'order-drafted-tend',pawnId:d.id,patientId:p.id,queue:false}};
}
test('a drafted colonist offers its own medicine or a dry tend; the map’s stock is not a choice',()=>{
  const {w,ids,order}=field(),[doctor,patient]=[w.pawns[0]!,w.pawns[1]!];put(w,'medicine',5,4,5);
  expect(tacticalTendingPolicy(w,ids,patient.id,false)).toMatchObject({enabled:true,label:`Soigner ${patient.name} (sans médicament)`});
  const own=give(w,doctor.id,'medicine',1);
  expect(tacticalTendingPolicy(w,ids,patient.id,false)).toMatchObject({enabled:true,medicine:true,label:`Soigner ${patient.name}`});
  const dry=structuredClone(w);expect(applyCommand(dry,{...order,dry:true}).ok).toBe(true);expect(dry.pawns[0]!.tend).toEqual({drafted:true,patientId:patient.id,spot:dry.pawns[0]!.tend!.spot,phase:'approach',progress:0});
  expect(applyCommand(w,order).ok).toBe(true);valid(w);
  expect(doctor.tend).toMatchObject({drafted:true,phase:'pickup',medicine:{sourcePileId:own,quantity:1}});round(w);
  // A 656 save cannot hold this drafted task.
  expect(()=>deserializeWorld(asOldSchema(serializeWorld(w),656))).toThrow();
  until(w,()=>doctor.tend?.phase==='tend');expect(doctor.draft).toBeTruthy();round(w);
  until(w,()=>patient.health!.injuries.some(i=>i.tended!==undefined));expect(units(w,'medicine')).toBe(5);
  // Core FindMoreMedicine: the next dose of the same order comes from the map.
  until(w,()=>doctor.tend?.phase==='pickup');expect(doctor.tend!.medicine!.sourcePileId).not.toBe(own);round(w);
  until(w,()=>!doctor.tend,900);expect(doctor.draft).toBeTruthy();
});
