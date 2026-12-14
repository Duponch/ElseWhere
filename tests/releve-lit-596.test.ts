import {expect,test} from 'vitest';
import {reconcilePawnHealth} from '../src/sim/health.ts';
import {addResolvedInjury} from '../src/sim/injury-state.ts';
import {lyingPatient} from '../src/sim/care-access.ts';
import {awakeLayDown541} from '../src/sim/lay-down-541.ts';
import {SCHEMA_596} from '../src/sim/schema-596.ts';
import {medicalCamp,controlledInjury} from './scenarios/health.ts';
import {fixtureBuilding} from './scenarios/deconstruction.ts';
import {careCamp} from './scenarios/care.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {SCHEMA_VERSION,type World} from '../src/sim/types.ts';

const setVersion=(w:World,v:number)=>{(w as {schemaVersion:number}).schemaVersion=v;};

/** A colonist downed in a bed by pain (declared preparation), then healed. */
function downedInBed(version:number,medical:boolean,asleep:boolean,wound=true){
 const w=medicalCamp(1);setVersion(w,version);
 const p=w.pawns[0]!,bed=fixtureBuilding(w,'bed',12,12);
 if(medical)Object.assign(bed,{medical:true});else p.bedId=bed.id;
 Object.assign(p,{x:12,z:12,path:[],moveCooldown:0,state:'idle'});delete p.motion;
 p.priorities.patient=1;p.priorities.bedrest=1;
 controlledInjury(w,p,'left-leg',30000);controlledInjury(w,p,'right-leg',30000);
 expect(p.state).toBe('downed');
 p.need={kind:'sleep',phase:'sleep',bedId:bed.id,target:{x:12,z:12}};
 if(asleep)p.medicalSleep=true;else delete p.medicalSleep;
 // The legs heal (declared): the person can stand again.
 p.health!.injuries=[];p.health!.missing=[];
 // An untended cut still wants treatment.
 if(wound)addResolvedInjury(p.health!,'torso','cut',300,()=>.999999);
 reconcilePawnHealth(w,p);
 expect(p.state).not.toBe('downed');
 return {w,p,bed};
}

test('a person who stops being downed in its bed keeps lying there, asleep or awake (schema 596)',()=>{
 const asleep=downedInBed(SCHEMA_596,false,true).p;
 expect(asleep.state).toBe('sleeping');
 expect(asleep.need).toMatchObject({kind:'sleep',phase:'sleep'});
 expect(asleep.medicalSleep).toBeUndefined();
 expect(lyingPatient(asleep)).toBe(true);
 const awake=downedInBed(SCHEMA_596,false,false).p;
 expect(awake.state).toBe('resting');
 expect(awakeLayDown541(awake,SCHEMA_596)).toBe(true);
 expect(lyingPatient(awake)).toBe(true);
});

test('in a medical bed it keeps lying as a patient when its work admits it (schema 596)',()=>{
 const {p}=downedInBed(SCHEMA_596,true,true);
 expect(p.state).toBe('resting');
 expect(p.need).toMatchObject({kind:'sleep',phase:'sleep'});
 expect(p.need?.kind==='sleep'&&p.need.medical).toBeTruthy();
 expect(p.medicalSleep).toBe(true);
 expect(lyingPatient(p)).toBe(true);
 // Healed, with nothing medical left: it gets up, as before.
 const healed=downedInBed(SCHEMA_596,true,true,false).p;
 expect(healed.state).toBe('idle');
 expect(healed.need).toBeNull();
});

test('before 596 the person gets up at once, losing the lying task',()=>{
 const {p}=downedInBed(SCHEMA_596-1,false,true);
 expect(p.state).toBe('idle');
 expect(p.need).toBeNull();
 expect(lyingPatient(p)).toBe(false);
});

/** The doctor's tending runs on while its patient stops being downed in the
 * medical bed (siege of Yes: the tending at 990 of 1 171 was lost, E17). */
function tendingInterrupted(version:number){
 let w=careCamp();setVersion(w,version);
 const d=w.pawns[0]!,p=w.pawns[1]!;
 for(let i=0;i<1500&&p.state!=='resting';i++)stepWorld(w);
 expect(p.state).toBe('resting');
 // Declared: the patient is downed in its bed, and the doctor starts tending.
 controlledInjury(w,p,'left-leg',30000);controlledInjury(w,p,'right-leg',30000);
 expect(p.state).toBe('downed');
 for(let i=0;i<1500&&!(d.tend?.phase==='tend'&&d.tend.progress>0);i++)stepWorld(w);
 expect(d.tend?.phase).toBe('tend');
 // The legs heal (declared) in the middle of the tending.
 p.health!.injuries=p.health!.injuries.filter(i=>i.part!=='left-leg'&&i.part!=='right-leg');
 p.health!.missing=p.health!.missing.filter(m=>m.part!=='left-leg'&&m.part!=='right-leg');
 reconcilePawnHealth(w,p);
 expect(p.state).not.toBe('downed');
 const tended=()=>p.health!.injuries.filter(i=>i.tended!==undefined).length;
 const before=tended();let restarted=false,last=d.tend?.progress??0;
 for(let i=0;i<400&&tended()===before;i++){
  stepWorld(w);
  // A finished tending starts the next one from 0; a lost one restarts unfinished.
  if(tended()===before&&(!d.tend||d.tend.progress<last))restarted=true;
  last=d.tend?.progress??last;
 }
 return {w,d,p,tendedNow:tended()>before,restarted};
}

test('the tending in progress ends without restarting when the patient stands up in its bed (596)',()=>{
 // The 596 rule holds from 596 on: played at the current schema, which validateWorld accepts.
 const {w,p,tendedNow,restarted}=tendingInterrupted(SCHEMA_VERSION);
 expect(tendedNow).toBe(true);
 expect(restarted).toBe(false);
 expect(p.need).toMatchObject({kind:'sleep',phase:'sleep'});
 expect(validateWorld(w)).toEqual([]);
 const copy=deserializeWorld(serializeWorld(w));expect(serializeWorld(copy)).toBe(serializeWorld(w));
},120_000);

test('before 596 the patient gets up and the tending in progress is lost',()=>{
 const {restarted,tendedNow}=tendingInterrupted(SCHEMA_596-1);
 expect(restarted||!tendedNow).toBe(true);
},120_000);
