import {expect,test} from 'vitest';
import {prisonerUiFixture} from './scenarios/prison-camp.ts';
import {medicalCamp,controlledInjury} from './scenarios/health.ts';
import {fixtureBuilding} from './scenarios/deconstruction.ts';
import {asOldSchema,withHistoricalVersion} from './scenarios/old-schema.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {bedSlotCell,bedSlotForPatient,pawnBedPlace660} from '../src/sim/bed-slots.ts';
import {currentMedicalBed} from '../src/sim/hospital-medical-stats.ts';
import {rescueBedPlaces} from '../src/sim/medical-beds.ts';
import {createPrisonerState} from '../src/sim/prisoner-state.ts';
import {prisonBedValid} from '../src/sim/prison-space.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {surgeryReason} from '../src/sim/surgery.ts';
import {COMPLEX_FURNITURE_RESEARCH_COST} from '../src/sim/research.ts';
import type {BedSlot,Pawn,Structure,World} from '../src/sim/types.ts';

/** Core 1.6: Building_Bed.Medical and ForOwnerType empty the owners;
 * SleepingSlotsCount does not depend on the role; Room.Notify_RoomShapeChanged
 * gives the prisoner role to every bed contained in the room. */
const furniture=(w:World)=>{w.research={points:0,project:null,complexFurniture:{points:COMPLEX_FURNITURE_RESEARCH_COST,completedAt:w.tick}};};
function hospital(count=4){
  const w=medicalCamp(count),bed:Structure=fixtureBuilding(w,'double-bed',14,14);Object.assign(bed,{material:'wood',quality:'normal'});furniture(w);
  for(const p of w.pawns){delete p.background;Object.assign(p,{x:3+p.id%4,z:4,hunger:100,rest:80});}
  return {w,bed};
}
/** A closed 5x4 cell with one double bed and one single bed. */
function jail(){
  const f=prisonerUiFixture(),w=f.world;w.structures=w.structures.filter(s=>s.kind!=='wall'&&s.kind!=='door'&&s.id!==f.bedId);
  for(let z=8;z<=13;z++)for(let x=6;x<=12;x++)if(x===6||x===12||z===8||z===13){
    const door=x===12&&z===10,s:Structure=fixtureBuilding(w,door?'door':'wall',x,z);s.material='wood';if(door)s.door={open:false,openTicks:0,lastFriendlyTouch:w.tick} as never;
  }
  const template=prisonerUiFixture().world.structures.find(s=>s.kind==='door')!;w.structures.find(s=>s.kind==='door')!.door=structuredClone(template.door!);
  const bed:Structure=fixtureBuilding(w,'double-bed',8,10);Object.assign(bed,{material:'wood',quality:'normal'});const single:Structure=fixtureBuilding(w,'bed',7,10);Object.assign(single,{material:'wood',quality:'normal'});furniture(w);
  return {w,bed,single,actor:w.pawns.find(p=>p.id===f.actorId)!,patient:w.pawns.find(p=>p.id===f.patientId)!};
}
const fallen=(w:World,p:Pawn,x:number,z:number)=>{Object.assign(p,{x,z});controlledInjury(w,p,'left-leg',30000);controlledInjury(w,p,'right-leg',30000);};
function until(w:World,done:()=>boolean,max=900){
  for(let n=0;n<max&&!done();n++){stepWorld(w,1);const errors=validateWorld(w);if(errors.length)throw Error(`tick ${w.tick}: ${errors.join(' | ')}`);}
  if(!done())throw Error(JSON.stringify({tick:w.tick,pawns:w.pawns.map(p=>({id:p.id,x:p.x,z:p.z,state:p.state,need:p.need,rescue:p.rescue,bedId:p.bedId,slot:p.bedSlot}))}));
}
const lying=(p:Pawn,bed:Structure,slot:BedSlot)=>p.need?.kind==='sleep'&&p.need.phase==='sleep'&&p.need.bedId===bed.id&&p.x===bedSlotCell(bed,slot)!.x&&p.z===bedSlotCell(bed,slot)!.z;

test('lit double médical : propriétaires retirés, deux blessés soignés côte à côte, reprise identique',()=>{
  const {w,bed}=hospital(5),[a,b,p,q,r]=w.pawns as [Pawn,Pawn,Pawn,Pawn,Pawn];
  expect(applyCommand(w,{type:'assign-bed',bedId:bed.id,pawnId:a.id,slot:0}).ok).toBe(true);
  expect(applyCommand(w,{type:'assign-bed',bedId:bed.id,pawnId:b.id,slot:1}).ok).toBe(true);
  expect(applyCommand(w,{type:'medical-bed',bedId:bed.id,enabled:true})).toEqual({ok:true});
  expect(bed.medical).toBe(true);expect([a.bedId,b.bedId,a.bedSlot,b.bedSlot]).toEqual([null,null,undefined,undefined]);
  expect(applyCommand(w,{type:'assign-bed',bedId:bed.id,pawnId:a.id,slot:0}).ok).toBe(false);
  fallen(w,p,9,7);fallen(w,q,10,8);fallen(w,r,11,8);a.priorities.doctor=1;b.priorities.doctor=1;
  expect(applyCommand(w,{type:'order-rescue',pawnId:a.id,patientId:p.id,queue:false}).ok).toBe(true);
  expect(applyCommand(w,{type:'order-rescue',pawnId:b.id,patientId:q.id,queue:false}).ok).toBe(true);
  expect([a.rescue?.bedSlot,b.rescue?.bedSlot]).toEqual([0,1]);expect(rescueBedPlaces(w,bed,r,a.id)).toEqual([]);
  until(w,()=>a.rescue?.phase==='carry');
  const copy=deserializeWorld(serializeWorld(w));
  until(w,()=>lying(p,bed,0)&&lying(q,bed,1));stepWorld(copy,w.tick-copy.tick);expect(serializeWorld(copy)).toBe(serializeWorld(w));
  // Nobody owns a medical place; each patient keeps the one it lies in.
  expect([p.bedId,q.bedId]).toEqual([null,null]);expect([pawnBedPlace660(p,bed),pawnBedPlace660(q,bed)]).toEqual([0,1]);
  expect(currentMedicalBed(w,p)).toBe(bed);expect(currentMedicalBed(w,q)).toBe(bed);
  expect(bedSlotForPatient(w,bed,r,a.id)).toBeUndefined();
  // Back to a civil bed: two people who do not share a bed keep one place.
  expect(applyCommand(w,{type:'medical-bed',bedId:bed.id,enabled:false}).ok).toBe(true);
  expect(bed).not.toHaveProperty('medical');expect([p,q].filter(x=>x.bedId===bed.id)).toHaveLength(1);
  stepWorld(w,1);expect(validateWorld(w)).toEqual([]);
});

test('opération : possible à la seconde place d’un lit double médical',()=>{
  const {w,bed}=hospital(3),[doctor,,patient]=w.pawns as [Pawn,Pawn,Pawn];
  expect(applyCommand(w,{type:'medical-bed',bedId:bed.id,enabled:true}).ok).toBe(true);
  const head=bedSlotCell(bed,1)!;fallen(w,patient,head.x,head.z);patient.need={kind:'sleep',phase:'sleep',bedId:bed.id,target:head};
  expect(validateWorld(w)).toEqual([]);
  const asked=applyCommand(w,{type:'surgery-common',pawnId:patient.id,part:'torso',operation:'anesthetize'});if(!asked.ok)throw Error(asked.reason);
  expect(String(surgeryReason(w,doctor,patient)??'')).not.toMatch(/lit simple/);
});

test('lit double de prison : la pièce entière change de rôle, la capture pose le prisonnier à une place libre',()=>{
  const {w,bed,single,actor,patient}=jail();expect(validateWorld(w)).toEqual([]);
  const other=w.pawns.find(p=>p!==actor&&p!==patient)!;
  expect(applyCommand(w,{type:'assign-bed',bedId:bed.id,pawnId:other.id,slot:1}).ok).toBe(true);
  expect(applyCommand(w,{type:'prison-bed',bedId:single.id,enabled:true})).toEqual({ok:true});
  expect([bed.prisoner,single.prisoner]).toEqual([true,true]);expect(other.bedId).toBeNull();expect(prisonBedValid(w,bed)).toBe(true);
  expect(applyCommand(w,{type:'medical-bed',bedId:bed.id,enabled:true}).ok).toBe(true);expect(bed).toMatchObject({prisoner:true,medical:true});
  // A medical bed is preferred for a wounded detainee.
  const order=applyCommand(w,{type:'order-capture',pawnId:actor.id,patientId:patient.id,queue:false});expect(order,JSON.stringify(order)).toMatchObject({ok:true});
  expect(actor.rescue).toMatchObject({bedId:bed.id,capture:true});const slot=actor.rescue!.bedSlot!;expect([0,1]).toContain(slot);
  until(w,()=>actor.rescue?.phase==='carry');const copy=deserializeWorld(serializeWorld(w));
  until(w,()=>!!patient.prisoner&&lying(patient,bed,slot));stepWorld(copy,w.tick-copy.tick);expect(serializeWorld(copy)).toBe(serializeWorld(w));
});

test('deux prisonniers dorment dans le même lit double',()=>{
  const {w,bed,single,actor,patient}=jail(),second=w.pawns.find(p=>p!==actor&&p!==patient)!;
  w.structures=w.structures.filter(s=>s!==single);
  expect(applyCommand(w,{type:'prison-bed',bedId:bed.id,enabled:true}).ok).toBe(true);
  for(const [i,p] of [patient,second].entries()){
    Object.assign(p,{x:10,z:10+i,state:'idle',faction:'outlaws',hunger:100,rest:10,need:null,path:[],schedule:Array(24).fill('anything')});delete p.health;delete p.hostilityResponse;p.prisoner=createPrisonerState(w,p);
  }
  expect(validateWorld(w)).toEqual([]);
  until(w,()=>[0,1].every(slot=>[patient,second].some(p=>lying(p,bed,slot as BedSlot))));
  expect([patient,second].map(p=>p.bedId)).toEqual([bed.id,bed.id]);expect([patient.bedSlot,second.bedSlot].sort()).toEqual([0,1]);
  expect(deserializeWorld(serializeWorld(w))).toEqual(w);
});

test('une place qui rejoint une prison convertit aussi son lit double',()=>{
  const {w,bed,single}=jail();single.prisoner=true;const owner=w.pawns[0]!;owner.bedId=bed.id;owner.bedSlot=0;
  stepWorld(w,1);expect(bed.prisoner).toBe(true);expect(owner.bedId).toBeNull();expect(owner).not.toHaveProperty('bedSlot');expect(validateWorld(w)).toEqual([]);
});

test('avant 660 : rôle refusé dans une sauvegarde, retiré par la conversion des tests',()=>{
  const {w,bed}=hospital(2);expect(applyCommand(w,{type:'medical-bed',bedId:bed.id,enabled:true}).ok).toBe(true);
  expect(()=>deserializeWorld(withHistoricalVersion(JSON.parse(serializeWorld(w)) as Record<string,unknown>,659))).toThrow(/double bed/i);
  const old=deserializeWorld(asOldSchema(serializeWorld(w),659));expect(old.structures.find(s=>s.id===bed.id)).not.toHaveProperty('medical');
  expect(validateWorld(old)).toEqual([]);
});
