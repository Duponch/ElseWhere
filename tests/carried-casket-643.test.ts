/** Schema 643: from the arms of a drafted colonist into a cryptosleep casket
 * (FloatMenuOptionProvider_CarryingPawn CarryToCasket,
 * JobDriver_CarryToCryptosleepCasket). Prepared camp, real transitions. */
import {expect,test} from 'vitest';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {controlledInjury} from './scenarios/health.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {newCryptosleepHolder271,type PlayerCasket271} from '../src/sim/cryptosleep-state-271.ts';
import {carrierOf} from '../src/sim/rescue-state.ts';
import {heldPatient633} from '../src/sim/carry-state-633.ts';
import {queryOrderOptions} from '../src/sim/player-orders.ts';
import {type World,type Command} from '../src/sim/types.ts';

const command=(w:World,c:Command)=>{const result=applyCommand(w,c);expect(result.ok,result.reason??JSON.stringify(c)).toBe(true);};
function until(w:World,done:()=>boolean,limit=600){
  for(let i=0;i<limit&&!done();i++)stepWorld(w);
  expect(done(),JSON.stringify({tick:w.tick,actors:w.pawns.map(p=>({id:p.id,state:p.state,x:p.x,z:p.z,task:p.cryptosleepTask,rescue:p.rescue}))})).toBe(true);
}
function camp(){
  const w=deconstructionCamp(3),[actor,patient,helper]=w.pawns;w.jobs=[];w.piles=[];w.structures=[];w.packed=[];w.stockpiles=[];delete w.wildlife;delete w.arrivals;delete w.raids;
  for(const p of w.pawns){delete p.background;delete p.traits;delete p.health;p.hunger=100;p.rest=100;p.recreation.level=100;p.schedule.fill('work');p.bedId=null;for(const key of Object.keys(p.priorities) as (keyof typeof p.priorities)[])p.priorities[key]=0;}
  Object.assign(actor!,{x:4,z:10});Object.assign(patient!,{x:8,z:12});Object.assign(helper!,{x:20,z:10});
  const casket:PlayerCasket271={id:w.nextId++,kind:'cryptosleep-casket',x:14,z:10,orientation:0,footprint:'standard',material:'steel',cryptosleep:newCryptosleepHolder271(w.tick)};
  w.structures.push(casket);
  controlledInjury(w,patient!,'left-leg',30000);controlledInjury(w,patient!,'right-leg',30000);expect(patient!.state).toBe('downed');
  expect(validateWorld(w)).toEqual([]);
  command(w,{type:'draft',pawnIds:[actor!.id],enabled:true});
  command(w,{type:'order-carry633',pawnId:actor!.id,patientId:patient!.id});
  until(w,()=>heldPatient633(w,actor!)===patient);
  return {w,actor:actor!,patient:patient!,casket};
}

test('a drafted carrier puts the held colonist into a casket after 500 Core ticks, still drafted',()=>{
  const {w,actor,patient,casket}=camp();
  const option=queryOrderOptions(w,actor.id,{x:casket.x,z:casket.z}).find(o=>o.gesture633?.type==='order-carried-to-casket643');
  expect(option).toMatchObject({enabled:true,label:`Placer ${patient.name} dans le caisson de cryptosommeil`});
  command(w,{type:'order-carried-to-casket643',pawnId:actor.id,casketId:casket.id});
  expect(actor.rescue).toBeUndefined();
  expect(actor.cryptosleepTask).toMatchObject({action:'carry',phase:'carry',patientId:patient.id,drafted643:true});
  expect(carrierOf(w,patient.id)).toBe(actor);expect(actor.draft).toBeDefined();
  expect(validateWorld(w)).toEqual([]);
  until(w,()=>actor.cryptosleepTask?.phase==='closing');
  const began=w.tick;
  stepWorld(w,10);
  // Save in the middle of the work: identical continuation.
  expect(validateWorld(w)).toEqual([]);
  const copy=deserializeWorld(serializeWorld(w));
  until(w,()=>casket.cryptosleep.human!==null);
  expect(w.tick-began).toBe(50);
  while(copy.tick<w.tick)stepWorld(copy);
  expect(serializeWorld(copy)).toBe(serializeWorld(w));
  expect(casket.cryptosleep.human?.id).toBe(patient.id);expect(w.pawns.some(p=>p.id===patient.id)).toBe(false);
  expect(actor.cryptosleepTask).toBeUndefined();expect(actor.draft).toBeDefined();
  expect(validateWorld(w)).toEqual([]);
});

test('an occupied casket is refused and a drafted move drops the person where the carrier stands',()=>{
  const {w,actor,patient,casket}=camp();
  casket.cryptosleep.human=w.pawns.find(p=>p!==actor&&p!==patient)!;
  expect(applyCommand(w,{type:'order-carried-to-casket643',pawnId:actor.id,casketId:casket.id}).ok).toBe(false);
  casket.cryptosleep.human=null;
  command(w,{type:'order-carried-to-casket643',pawnId:actor.id,casketId:casket.id});
  until(w,()=>actor.moveCooldown===0&&actor.x!==4);
  command(w,{type:'draft-move',pawnIds:[actor.id],target:{x:4,z:4},queue:false});
  expect(actor.cryptosleepTask).toBeUndefined();expect(carrierOf(w,patient.id)).toBeUndefined();expect(patient.state).toBe('downed');
  expect(validateWorld(w)).toEqual([]);
});

test('below schema 643 the command is refused and the drafted casket carry is removed by asOldSchema',()=>{
  const {w,actor,casket}=camp();
  command(w,{type:'order-carried-to-casket643',pawnId:actor.id,casketId:casket.id});
  const raw=JSON.parse(serializeWorld(w)) as Record<string,unknown>;raw.schemaVersion=642;
  expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
  const old=deserializeWorld(asOldSchema(serializeWorld(w),642));
  expect(old.pawns.find(p=>p.id===actor.id)!.cryptosleepTask).toBeUndefined();
  old.schemaVersion=642 as World['schemaVersion'];
  expect(applyCommand(old,{type:'order-carried-to-casket643',pawnId:actor.id,casketId:casket.id}).ok).toBe(false);
});
