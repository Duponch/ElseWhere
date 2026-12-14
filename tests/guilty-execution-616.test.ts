import {expect,test} from 'vitest';
import {arrestReason} from '../src/sim/arrest.ts';
import {violentWorkRefusal} from '../src/sim/colonist-backgrounds.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {executionWanted364} from '../src/sim/execute-release-364.ts';
import {guiltInspectLine613,notifyGuilty613} from '../src/sim/guilt-613.ts';
import {awaitingExecution616,SCHEMA_BANISH_EXECUTION_616} from '../src/sim/guilty-execution-616.ts';
import {moodThoughts} from '../src/sim/mood.ts';
import {queryOrderOptions} from '../src/sim/player-orders.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import type {Pawn,World} from '../src/sim/types.ts';
import {arrestCamp} from './helpers/arrest-v278.ts';
import {controlledInjury,medicalCamp} from './scenarios/health.ts';
import {asOldSchema} from './scenarios/old-schema.ts';

const valid=(w:World)=>expect(validateWorld(w),`tick ${w.tick}`).toEqual([]);
const reload=(w:World)=>deserializeWorld(serializeWorld(w));
function until(w:World,done:()=>boolean,limit:number,what:string){for(let i=0;i<limit&&!done();i++)stepWorld(w);expect(done(),`${what} by tick ${w.tick}`).toBe(true);}
const mark=(w:World,p:Pawn,enabled=true)=>applyCommand(w,{type:'pawn-execute-guilty616',pawnId:p.id,enabled});

/** Three colonists: a warden, a guilty colonist away from it, a witness. */
function camp(){
  const w=medicalCamp(3,32),[warden,guilty,witness]=w.pawns as [Pawn,Pawn,Pawn];
  for(const p of w.pawns){delete p.background;delete p.traits;}
  Object.assign(warden,{x:4,z:4});Object.assign(guilty,{x:20,z:20});Object.assign(witness,{x:8,z:20});
  warden.priorities.warden=1;notifyGuilty613(w,guilty);
  valid(w);return {w,warden,guilty,witness};
}

test('the Bio card toggle marks a guilty colonist; the warden walks to it, cuts its neck, and the colony remembers a justified execution',()=>{
  const {w,warden,guilty,witness}=camp();
  expect(violentWorkRefusal(warden)).toBeUndefined();
  expect(executionWanted364(w,warden)).toBe(false);
  // CharacterCardUtility: only a guilty free colonist has the button.
  expect(mark(w,witness)).toMatchObject({ok:false,reason:'Seul un colon coupable peut être exécuté.'});
  expect(mark(w,guilty)).toEqual({ok:true});
  expect(guilty.guilt613).toEqual({until:expect.any(Number),awaitingExecution616:true});
  expect(awaitingExecution616(guilty)).toBe(true);
  expect(guiltInspectLine613(w,guilty)?.value).toContain('exécution ordonnée');
  expect(w.events.at(-1)?.message).toBe(`${guilty.name} est désigné pour être exécuté.`);
  expect(executionWanted364(w,warden)).toBe(true);
  // The mark is saved, and refused one schema earlier; the old projection drops it.
  valid(w);expect(reload(w)).toEqual(w);
  const raw=JSON.parse(serializeWorld(w)) as World;Object.assign(raw,{schemaVersion:SCHEMA_BANISH_EXECUTION_616-1});
  expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
  const old=deserializeWorld(asOldSchema(serializeWorld(w),SCHEMA_BANISH_EXECUTION_616-1));
  valid(old);expect(old.pawns.find(p=>p.id===guilty.id)!.guilt613).toEqual({until:guilty.guilt613!.until});
  // The warden's job, saved mid-walk.
  let walked=0,checked=false;
  until(w,()=>{if(warden.ward?.kind==='execute'){if(warden.state==='moving')walked++;if(!checked&&walked>2){checked=true;valid(w);expect(reload(w)).toEqual(w);}}return guilty.state==='dead';},3000,'the execution of the guilty colonist');
  expect(walked).toBeGreaterThan(3);
  expect(guilty.health!.death).toMatchObject({cause:'execution'});
  expect(guilty.health!.injuries.some(i=>i.kind==='execution-cut'&&i.part==='neck')).toBe(true);
  expect(Math.max(Math.abs(warden.x-guilty.x),Math.abs(warden.z-guilty.z))).toBeLessThanOrEqual(1);
  expect(w.events.some(e=>e.message===`${warden.name} a exécuté ${guilty.name}.`)).toBe(true);
  // KnowColonistExecuted, stage 0, to the witness only; no grief for a guilty colonist.
  expect(witness.deathThoughts).toEqual([expect.objectContaining({kind:'colonist-executed-justified613',otherId:guilty.id})]);
  expect(moodThoughts(w,witness).find(t=>t.id==='death-colonist-executed-justified613')).toMatchObject({offset:-2});
  expect(warden.deathThoughts?.some(m=>m.kind==='colonist-executed-justified613')??false).toBe(false);
  expect(warden.ward).toBeUndefined();
  valid(w);expect(reload(w)).toEqual(w);
});

test('unmarking stops the warden; innocence clears the mark; violence, aggressive breaks and Psychopath are respected',()=>{
  const {w,warden,guilty,witness}=camp();
  mark(w,guilty);
  until(w,()=>warden.ward?.kind==='execute'&&warden.state==='moving',400,'the warden takes the job');
  expect(mark(w,guilty,false)).toEqual({ok:true});expect(guilty.guilt613).toEqual({until:expect.any(Number)});
  until(w,()=>!warden.ward,50,'the warden drops the job');
  for(let i=0;i<300;i++)stepWorld(w);
  expect(guilty.state).not.toBe('dead');expect(warden.ward).toBeUndefined();valid(w);
  // Pawn_GuiltTracker: once innocent, the mark goes with the guilt.
  mark(w,guilty);guilty.guilt613!.until=w.tick;stepWorld(w);
  expect(guilty.guilt613).toBeUndefined();expect(executionWanted364(w,warden)).toBe(false);
  expect(mark(w,guilty)).toMatchObject({ok:false});
  // IncapableOfViolenceLower: a peaceful warden never takes the job.
  notifyGuilty613(w,guilty);mark(w,guilty);warden.background={childhood:'quiet-child'};
  expect(violentWorkRefusal(warden)).toBeDefined();expect(executionWanted364(w,warden)).toBe(false);
  delete warden.background;expect(executionWanted364(w,warden)).toBe(true);
  // An aggressive mental state is not a target.
  guilty.mental!.crisis={kind:'berserk',age:0,target:null,waitUntil:w.tick,targetId:null,jobUntilCore:null};
  expect(executionWanted364(w,warden)).toBe(false);delete guilty.mental!.crisis;
  // KnowColonistExecuted is nullified by Psychopath only.
  witness.traits=['bloodlust'];valid(w);
  until(w,()=>guilty.state==='dead',3000,'the second execution');
  expect(witness.deathThoughts?.map(m=>m.kind)).toEqual(['colonist-executed-justified613']);
  valid(w);
  const again=camp();again.witness.traits=['psychopath'];mark(again.w,again.guilty);
  until(again.w,()=>again.guilty.state==='dead',3000,'the psychopath case');
  expect(again.witness.deathThoughts).toBeUndefined();valid(again.w);
});

test('a downed guilty colonist is captured by an undrafted colonist: Capture replaces Arrest (GenAI.CanBeCaptured)',()=>{
  const f=arrestCamp(),w=f.world,a=w.pawns.find(p=>p.id===f.actorId)!,p=w.pawns.find(p=>p.id===f.patientId)!;
  expect(applyCommand(w,{type:'draft',pawnIds:[a.id],enabled:false}).ok).toBe(true);
  delete p.mental!.crisis;Object.assign(p,{state:'idle',path:[]});
  for(let i=0;i<6&&p.state!=='downed';i++)controlledInjury(w,p,i%2?'left-leg':'right-leg',40000,'cut');
  expect(p.state,'the patient lies down').toBe('downed');
  const options=()=>queryOrderOptions(w,a.id,{x:p.x,z:p.z}).filter(o=>o.arrestPatientId===p.id);
  // Innocent and downed: an undrafted colonist has no Arrest option.
  expect(options()).toEqual([]);
  expect(arrestReason(w,a,p)).toMatch(/Mobilisez/);
  notifyGuilty613(w,p);
  expect(options()).toEqual([expect.objectContaining({label:`Capturer ${p.name}`,enabled:true})]);
  expect(applyCommand(w,{type:'order-arrest',pawnId:a.id,patientId:p.id,queue:false})).toEqual({ok:true});
  until(w,()=>!!p.prisoner&&!a.rescue,2000,'the capture');
  expect(p.prisoner).toBeDefined();valid(w);expect(reload(w)).toEqual(w);
});
