/** Schema 633: carrying a downed person (FloatMenuOptionProvider_CarryPawn and
 * _CarryingPawn), dressing another person (JobDriver_ForceTargetWear) and the
 * warden's escort to a prison bed (WorkGiver_Warden_TakeToBed). Prepared
 * scenes, real transitions. */
import { expect,test } from 'vitest';
import { prisonerUiFixture } from './scenarios/prison-camp.ts';
import { medicalCamp,controlledInjury } from './scenarios/health.ts';
import { fixtureBuilding } from './scenarios/deconstruction.ts';
import { asOldSchema } from './scenarios/old-schema.ts';
import { applyCommand,stepWorld } from '../src/sim/engine.ts';
import { apparelDefinition,newApparelState } from '../src/sim/apparel-rules.ts';
import { addMaterial,refreshStock } from '../src/sim/materials.ts';
import { carrierOf } from '../src/sim/rescue-state.ts';
import { heldPatient633 } from '../src/sim/carry-state-633.ts';
import { queryOrderOptions } from '../src/sim/player-orders.ts';
import { createPrisonerState } from '../src/sim/prisoner-state.ts';
import { prisonRoom } from '../src/sim/prison-space.ts';
import { deserializeWorld,serializeWorld,validateWorld } from '../src/sim/serialization.ts';
import type { Command,MaterialPile,Pawn,World } from '../src/sim/types.ts';

const pawn=(w:World,id:number)=>w.pawns.find(p=>p.id===id)!;
const ok=(w:World,c:Command)=>expect(applyCommand(w,c)).toEqual({ok:true});
function until(w:World,done:()=>boolean,limit=1500){
  for(let i=0;i<limit&&!done();i++)stepWorld(w);
  expect(done(),JSON.stringify({tick:w.tick,p:w.pawns.map(p=>({id:p.id,x:p.x,z:p.z,state:p.state,rescue:p.rescue,task:p.equipmentTask,path:p.path.length})),events:w.events.slice(-4)})).toBe(true);
}
/** Same future from the live world and from its reloaded copy. */
function replay(w:World,ticks:number){
  expect(validateWorld(w)).toEqual([]);
  const restored=deserializeWorld(serializeWorld(w));
  stepWorld(w,ticks);stepWorld(restored,ticks);expect(serializeWorld(restored)).toBe(serializeWorld(w));
}
function drafted(){
  const f=prisonerUiFixture(),w=f.world,a=pawn(w,f.actorId),p=pawn(w,f.patientId),bed=w.structures.find(s=>s.id===f.bedId)!;
  ok(w,{type:'draft',pawnIds:[a.id],enabled:true});
  return {w,a,p,bed};
}
function holding(){
  const s=drafted();
  ok(s.w,{type:'order-carry633',pawnId:s.a.id,patientId:s.p.id});
  until(s.w,()=>s.a.rescue?.phase==='carry');
  return s;
}
const together=(a:Pawn,p:Pawn)=>expect({x:p.x,z:p.z,motion:p.motion,cooldown:p.moveCooldown}).toEqual({x:a.x,z:a.z,motion:a.motion,cooldown:a.moveCooldown});

test('only a drafted colonist is offered to carry a downed person, and only from schema 633',()=>{
  const f=prisonerUiFixture(),w=f.world,a=pawn(w,f.actorId),p=pawn(w,f.patientId);
  const carry=()=>queryOrderOptions(w,a.id,{x:p.x,z:p.z}).find(o=>o.gesture633?.type==='order-carry633');
  expect(carry()).toBeUndefined();
  expect(applyCommand(w,{type:'order-carry633',pawnId:a.id,patientId:p.id}).ok).toBe(false);
  ok(w,{type:'draft',pawnIds:[a.id],enabled:true});
  expect(carry()).toMatchObject({enabled:true,label:`Porter ${p.name}`});
  // A person standing is not carried.
  const other=w.pawns.find(x=>x.id!==a.id&&x.id!==p.id)!;
  expect(applyCommand(w,{type:'order-carry633',pawnId:a.id,patientId:other.id}).ok).toBe(false);
  w.schemaVersion=632 as World['schemaVersion'];
  expect(carry()).toBeUndefined();
  expect(applyCommand(w,{type:'order-carry633',pawnId:a.id,patientId:p.id}).ok).toBe(false);
});

test('the carrier walks to the person, takes it, moves it by drafted orders and puts it down',()=>{
  const {w,a,p}=drafted();
  ok(w,{type:'order-carry633',pawnId:a.id,patientId:p.id});
  expect(a.rescue).toEqual({patientId:p.id,bedId:0,phase:'approach',hold633:true});
  replay(w,2);
  until(w,()=>a.rescue?.phase==='carry');
  expect(carrierOf(w,p.id)).toBe(a);expect(heldPatient633(w,a)).toBe(p);expect(a.orders.active).toBeNull();
  expect(p.prisoner).toBeUndefined();together(a,p);
  stepWorld(w,30);expect(a.draft).toBeDefined();expect(a.rescue?.phase).toBe('carry');together(a,p);
  const target={x:18,z:16};
  ok(w,{type:'draft-move',pawnIds:[a.id],target,queue:false});
  expect(heldPatient633(w,a)).toBe(p);
  until(w,()=>a.moveCooldown>0);together(a,p);replay(w,3);
  until(w,()=>a.x===target.x&&a.z===target.z&&a.moveCooldown===0);
  expect(heldPatient633(w,a)).toBe(p);together(a,p);
  ok(w,{type:'draft-stop',pawnIds:[a.id]});expect(heldPatient633(w,a)).toBe(p);
  expect(queryOrderOptions(w,a.id,target).find(o=>o.gesture633?.type==='order-drop-carried633')).toMatchObject({enabled:true,label:`Poser ${p.name}`});
  ok(w,{type:'order-drop-carried633',pawnId:a.id});
  expect(a.rescue).toBeUndefined();expect(carrierOf(w,p.id)).toBeUndefined();expect({x:p.x,z:p.z}).toEqual(target);
  expect(p.state).toBe('downed');expect(validateWorld(w)).toEqual([]);
  expect(applyCommand(w,{type:'order-drop-carried633',pawnId:a.id}).ok).toBe(false);
});

test('undrafting puts the person down on the floor under the carrier',()=>{
  const {w,a,p}=holding();
  ok(w,{type:'draft-move',pawnIds:[a.id],target:{x:19,z:14},queue:false});
  until(w,()=>a.moveCooldown>0);
  const edge=structuredClone(p.motion),at={x:p.x,z:p.z};
  ok(w,{type:'draft',pawnIds:[a.id],enabled:false});
  expect(a.rescue).toBeUndefined();expect({x:p.x,z:p.z}).toEqual(at);expect(p.motion).toEqual(edge);
  expect(validateWorld(w)).toEqual([]);
});

test('a held hostile is captured in a prison bed; a hostile is refused an ordinary bed',()=>{
  const {w,a,p,bed}=holding();
  expect(applyCommand(w,{type:'order-carried-to-bed633',pawnId:a.id,bedId:bed.id}).ok).toBe(false);
  bed.prisoner=true;
  expect(queryOrderOptions(w,a.id,bed).find(o=>o.gesture633?.type==='order-carried-to-bed633')).toMatchObject({enabled:true,label:`Capturer ${p.name} (lit de prison)`});
  ok(w,{type:'order-carried-to-bed633',pawnId:a.id,bedId:bed.id});
  expect(a.rescue).toEqual({patientId:p.id,bedId:bed.id,phase:'carry',capture:true});
  replay(w,2);
  until(w,()=>!a.rescue);
  expect(p.prisoner).toBeDefined();expect(p.bedId).toBe(bed.id);expect({x:p.x,z:p.z}).toEqual({x:bed.x,z:bed.z});
  expect(validateWorld(w)).toEqual([]);
});

test('a downed colonist is carried then placed in the chosen bed and remembers it',()=>{
  const w=medicalCamp(2),[a,p]=w.pawns as [Pawn,Pawn];
  Object.assign(a,{x:4,z:4});Object.assign(p,{x:8,z:4});
  controlledInjury(w,p,'left-leg',30000);controlledInjury(w,p,'right-leg',30000);expect(p.state).toBe('downed');
  const bed=fixtureBuilding(w,'bed',8,10);
  ok(w,{type:'draft',pawnIds:[a.id],enabled:true});
  ok(w,{type:'order-carry633',pawnId:a.id,patientId:p.id});
  until(w,()=>a.rescue?.phase==='carry');
  ok(w,{type:'order-carried-to-bed633',pawnId:a.id,bedId:bed.id});
  expect(p.bedId).toBe(bed.id);
  until(w,()=>!a.rescue);
  expect({x:p.x,z:p.z}).toEqual({x:bed.x,z:bed.z});expect(p.need).toMatchObject({kind:'sleep',bedId:bed.id});
  expect(a.draft).toBeDefined();expect(validateWorld(w)).toEqual([]);
});

function shirt(w:World,at:{x:number;z:number},item:'cloth-shirt'|'cloth-tshirt'='cloth-shirt'):MaterialPile {
  const before=new Set(w.piles.map(p=>p.id));
  addMaterial(w,'apparel',1,{type:'ground',...at},item);
  const pile=w.piles.find(p=>!before.has(p.id))!;pile.apparel=newApparelState(item);refreshStock(w);return pile;
}
function dressScene(){
  const w=medicalCamp(2),[a,b]=w.pawns as [Pawn,Pawn];
  Object.assign(a,{x:4,z:4});Object.assign(b,{x:10,z:4});
  b.schedule.fill('anything');
  const worn=shirt(w,{x:10,z:6},'cloth-tshirt');worn.owner={type:'apparel',pawnId:b.id};refreshStock(w);
  const wanted=shirt(w,{x:6,z:4});
  return {w,a,b,worn,wanted};
}

test('a colonist is dressed: fetch, put down, wait, remove the incompatible piece, then wear',()=>{
  const {w,a,b,worn,wanted}=dressScene();
  const options=queryOrderOptions(w,a.id,{x:6,z:4}).filter(o=>o.gesture633?.type==='order-dress633');
  expect(options).toHaveLength(1);expect(options[0]).toMatchObject({enabled:true,gesture633:{patientId:b.id,itemId:wanted.id}});
  ok(w,{type:'order-dress633',pawnId:a.id,patientId:b.id,itemId:wanted.id});
  // Core Notify_Starting: its own delay plus that of each conflicting piece.
  const duration=apparelDefinition(wanted).equipTicks+apparelDefinition(worn).equipTicks;
  expect(a.equipmentTask).toEqual({itemId:wanted.id,action:'dress',targetId:b.id,phase:'pickup',progress:0,duration});
  until(w,()=>a.equipmentTask?.phase==='carry');expect(wanted.owner).toEqual({type:'pawn',pawnId:a.id});replay(w,1);
  until(w,()=>a.equipmentTask?.phase==='dress');expect(wanted.owner.type).toBe('ground');
  const at={x:b.x,z:b.z};
  let removedAt=0;
  while(a.equipmentTask){
    stepWorld(w);
    if(!removedAt&&w.piles.find(p=>p.id===worn.id)!.owner.type==='ground')removedAt=a.equipmentTask?.progress??-1;
    if(a.equipmentTask){expect({x:b.x,z:b.z}).toEqual(at);expect(validateWorld(w)).toEqual([]);}
  }
  expect(removedAt).toBe(apparelDefinition(worn).equipTicks);
  expect(wanted.owner).toEqual({type:'apparel',pawnId:b.id});expect(wanted.apparel!.forced).toBe(true);
  expect(w.piles.find(p=>p.id===worn.id)!.owner).toMatchObject({type:'ground'});
  expect(validateWorld(w)).toEqual([]);
});

test('an interrupted dressing leaves the garment on the floor, and the refusals of the targeter hold',()=>{
  const {w,a,b,wanted}=dressScene();
  expect(applyCommand(w,{type:'order-dress633',pawnId:a.id,patientId:a.id,itemId:wanted.id}).ok).toBe(false);
  ok(w,{type:'order-dress633',pawnId:a.id,patientId:b.id,itemId:wanted.id});
  until(w,()=>a.equipmentTask?.phase==='carry');
  ok(w,{type:'clear-orders',pawnId:a.id});
  expect(a.equipmentTask).toBeUndefined();expect(w.piles.find(p=>p.id===wanted.id)!.owner.type).toBe('ground');
  expect(validateWorld(w)).toEqual([]);
  // A stranger on its feet is neither a colonist, a prisoner nor downed.
  b.faction='outlaws';delete b.hostilityResponse;
  expect(applyCommand(w,{type:'order-dress633',pawnId:a.id,patientId:b.id,itemId:wanted.id}).ok).toBe(false);
});

test('a downed stranger can be dressed: its removed piece is forbidden when its faction is hostile',()=>{
  const f=prisonerUiFixture(),w=f.world,a=pawn(w,f.actorId),p=pawn(w,f.patientId);
  const worn=shirt(w,{x:20,z:13},'cloth-tshirt');worn.owner={type:'apparel',pawnId:p.id};refreshStock(w);
  const wanted=shirt(w,{x:18,z:9});
  ok(w,{type:'order-dress633',pawnId:a.id,patientId:p.id,itemId:wanted.id});
  until(w,()=>!a.equipmentTask);
  expect(wanted.owner).toEqual({type:'apparel',pawnId:p.id});expect(wanted.apparel!.forced).toBeUndefined();
  expect(w.piles.find(x=>x.id===worn.id)!.apparel!.forbidden).toBe(true);
  expect(validateWorld(w)).toEqual([]);
});

/** A healthy prisoner outside its cell, the prison bed free in the room. */
function strayPrisoner(){
  const f=prisonerUiFixture(),w=f.world,a=pawn(w,f.actorId),p=pawn(w,f.patientId),bed=w.structures.find(s=>s.id===f.bedId)!;
  bed.prisoner=true;delete p.health;p.state='idle';p.hunger=100;p.prisoner=createPrisonerState(w,p);
  Object.assign(p,{x:18,z:14});
  return {w,a,p,bed};
}

test('a warden carries a standing prisoner to a free prison bed of another room',()=>{
  const {w,a,p,bed}=strayPrisoner();
  a.priorities.warden=1;
  until(w,()=>!!a.rescue,200);
  expect(a.rescue).toEqual({patientId:p.id,bedId:bed.id,phase:'approach',escort633:true});
  until(w,()=>a.rescue?.phase==='carry');together(a,p);replay(w,3);
  until(w,()=>!a.rescue);
  expect({x:p.x,z:p.z}).toEqual({x:bed.x,z:bed.z});expect(p.bedId).toBe(bed.id);expect(prisonRoom(w,p)).toBeDefined();
  expect(validateWorld(w)).toEqual([]);
  // Once lodged in its room, nothing more to escort.
  stepWorld(w,150);expect(a.rescue).toBeUndefined();
});

test('no escort without a warden, for a prisoner to release, or below schema 633',()=>{
  const none=strayPrisoner();stepWorld(none.w,150);expect(none.a.rescue).toBeUndefined();
  const freed=strayPrisoner();freed.a.priorities.warden=1;freed.p.prisoner!.mode='release';
  stepWorld(freed.w,20);expect(freed.a.rescue?.escort633).toBeUndefined();
});

test('the fields of schema 633 are refused under it and stripped by the old-schema helper',()=>{
  const held=holding();
  const dress=dressScene();ok(dress.w,{type:'order-dress633',pawnId:dress.a.id,patientId:dress.b.id,itemId:dress.wanted.id});
  const stray=strayPrisoner();stray.a.priorities.warden=1;until(stray.w,()=>!!stray.a.rescue,200);
  for(const w of [held.w,dress.w,stray.w]){
    const json=serializeWorld(w);
    expect(()=>deserializeWorld(json)).not.toThrow();
    const relabelled=JSON.parse(json) as {schemaVersion:number};relabelled.schemaVersion=632;
    expect(()=>deserializeWorld(JSON.stringify(relabelled))).toThrow();
    const stripped=deserializeWorld(asOldSchema(json,632));
    expect(stripped.pawns.some(p=>p.rescue||p.equipmentTask)).toBe(false);
    expect(validateWorld(stripped)).toEqual([]);
  }
});
