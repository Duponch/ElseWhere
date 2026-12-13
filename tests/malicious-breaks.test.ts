import {expect,test,vi} from 'vitest';
import {stepWorld} from '../src/sim/engine.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {startJailbreaker,startSlaughterer} from '../src/sim/mental-break.ts';
import {MENTAL_CRISIS_CATALOG} from '../src/sim/mental-catalog.ts';
import {mentalCrisisView} from '../src/sim/mental-presentation.ts';
import {jailbreakCandidate,maliciousAdmission} from '../src/sim/malicious-breaks.ts';
import {SCHEMA_MALICIOUS,SLAUGHTER_MAX,escapingPrisonersIgnore,slaughteredByCrisis} from '../src/sim/malicious-state.ts';
import {adoptPrisonBreaks} from '../src/sim/prison-break.ts';
import {prisonBreakActive} from '../src/sim/prison-break-state.ts';
import {recruitmentUiFixture} from './scenarios/prison-camp.ts';
import {slaughterCamp} from './helpers/slaughter-v309.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import type {Pawn,World} from '../src/sim/types.ts';

vi.mock('../src/ui/pawn-portrait', () => ({portraitDataUrl:()=>'data:image/svg+xml,%3Csvg/%3E',portraitExpressionOf:()=>'awake'}));

const valid=(w:World)=>expect(validateWorld(w).join(' | '),`tick ${w.tick}`).toBe('');
const reload=(w:World)=>deserializeWorld(serializeWorld(w));
/** The save renumbered below the schema, unstripped: strictly refused. */
const older=(w:World,version:number)=>JSON.stringify({...JSON.parse(serializeWorld(w)),schemaVersion:version});
function until(w:World,done:()=>boolean,max:number,what:string):void {
  for(let i=0;i<max&&!done();i++){stepWorld(w);if(i%40===0)valid(w);}
  expect(done(),what).toBe(true);
}
/** The warden outside the cell (8..12, 8..12, door at 8,10), the awake
 * prisoner on its prison bed; the warden's work is off. */
function prison(){
  const {world:w,actorId,patientId}=recruitmentUiFixture();
  const actor=w.pawns.find(p=>p.id===actorId)!,prisoner=w.pawns.find(p=>p.id===patientId)!;
  prisoner.prisoner!.mode='maintain';adoptPrisonBreaks(w);
  Object.assign(actor,{x:16,z:10,path:[],state:'idle'});
  for(const p of w.pawns)p.mood=80;
  return {w,actor,prisoner};
}

test('Jailbreaker: walks to a prisoner, sparks the prison break, then wanders silently',()=>{
  const {w,actor,prisoner}=prison();
  expect(MENTAL_CRISIS_CATALOG.jailbreaker).toMatchObject({intensity:2,weight:1,minCore:60000,maxCore:60000});
  expect(jailbreakCandidate(w,actor,prisoner)).toBe(true);
  expect(maliciousAdmission(w,actor,'jailbreaker')).toBe(true);
  // Talking is required (MentalStateWorker_Jailbreaker).
  const xp=actor.skills.social!.xp,level=actor.skills.social!.level;
  expect(startJailbreaker(w,actor)).toBe(true);
  expect(actor.mental!.crisis).toMatchObject({kind:'jailbreaker',prisonerId:null});
  expect(escapingPrisonersIgnore(w,actor)).toBe(true);
  valid(w);
  until(w,()=>actor.mental?.crisis?.kind==='jailbreaker'&&actor.mental.crisis.prisonerId===prisoner.id,40,'the jailbreaker draws the prisoner');
  expect(mentalCrisisView(w,actor)).toMatchObject({label:'Incitation à l’évasion',symbol:'!',target:{type:'pawn',id:prisoner.id}});
  valid(w);
  const copy=reload(w);expect(serializeWorld(copy)).toBe(serializeWorld(w));
  for(let i=0;i<5;i++){stepWorld(w);stepWorld(copy);}expect(serializeWorld(copy)).toBe(serializeWorld(w));
  expect(()=>deserializeWorld(older(w,SCHEMA_MALICIOUS-1))).toThrow();
  const stripped=deserializeWorld(asOldSchema(serializeWorld(w),SCHEMA_MALICIOUS-1));
  expect(stripped.pawns.find(p=>p.id===actor.id)!.mental?.crisis).toBeUndefined();
  until(w,()=>actor.mental?.crisis?.kind!=='jailbreaker',600,'the jailbreak is sparked');
  expect(prisonBreakActive(prisoner)).toBe(true);
  expect(w.events.some(e=>e.message.includes(`${actor.name} pousse ${prisoner.name} à s’évader`))).toBe(true);
  // Silent transition: hiding in one's room or a sad wander, no catharsis yet.
  expect(['wander-own-room','sad-wander']).toContain(actor.mental?.crisis?.kind);
  expect(actor.mental!.crisis!.age).toBe(0);
  expect(actor.mental!.catharsis).toEqual([]);
  expect(escapingPrisonersIgnore(w,actor)).toBe(true);
  expect(actor.skills.social!.level>level||actor.skills.social!.xp>xp).toBe(true);
  valid(w);
});

test('Jailbreaker: without a prisoner to free it recovers at its next 500-tick check',()=>{
  const {w,actor,prisoner}=prison();
  expect(startJailbreaker(w,actor)).toBe(true);
  // FindPrisoner needs an awake prisoner on the map.
  prisoner.state='sleeping';
  expect(jailbreakCandidate(w,actor,prisoner)).toBe(false);
  prisoner.state='idle';expect(jailbreakCandidate(w,actor,prisoner)).toBe(true);
  // The prisoner leaves the map (a prepared removal): nobody is left to free.
  w.pawns=w.pawns.filter(p=>p!==prisoner);
  expect(maliciousAdmission(w,w.pawns.find(p=>p!==actor)!,'jailbreaker')).toBeUndefined();
  let ended=-1;
  for(let i=0;i<60&&ended<0;i++){stepWorld(w);if(actor.mental?.crisis?.kind!=='jailbreaker')ended=i;}
  expect(ended).toBeGreaterThanOrEqual(0);
  expect(actor.mental?.crisis).toBeUndefined();
  expect(actor.mental!.catharsis).toHaveLength(1);
});

test('Slaughterer: slaughters undesignated colony animals, one per 3 750 ticks, ends without one',()=>{
  const {world:w,handlerId,animalId}=slaughterCamp();
  const handler=w.pawns.find(p=>p.id===handlerId)!,first=w.wildlife!.animals.find(a=>a.id===animalId)!;
  const second=structuredClone(first);second.id=w.nextId++;second.x=first.x;second.z=first.z+3;w.wildlife!.animals.push(second);
  // No work setting matters (JobGiver_SlaughterRandomAnimal), no designation either.
  handler.priorities.handle=0;
  expect(first.domestic!.slaughter).toBeUndefined();
  valid(w);
  expect(MENTAL_CRISIS_CATALOG.slaughterer).toMatchObject({intensity:2,weight:.75,minCore:8000,maxCore:12000});
  expect(maliciousAdmission(w,handler,'slaughterer')).toBe(true);
  expect(startSlaughterer(w,handler)).toBe(true);
  expect(handler.mental!.crisis).toMatchObject({kind:'slaughterer',lastSlaughterCore:null,slaughtered:0});
  until(w,()=>handler.animalHandling?.kind==='slaughter',40,'the slaughterer takes an animal');
  const victimId=handler.animalHandling!.animalId;
  expect(mentalCrisisView(w,handler)).toMatchObject({label:'Crise d’abattage',target:{type:'animal',id:victimId}});
  until(w,()=>handler.animalHandling?.kind==='slaughter'&&(handler.animalHandling as {phase:string}).phase==='interact',400,'the slaughterer reaches it');
  valid(w);
  const copy=reload(w);expect(serializeWorld(copy)).toBe(serializeWorld(w));
  for(let i=0;i<5;i++){stepWorld(w);stepWorld(copy);}expect(serializeWorld(copy)).toBe(serializeWorld(w));
  expect(()=>deserializeWorld(older(w,SCHEMA_MALICIOUS-1))).toThrow();
  const firstKill=()=>2-w.wildlife!.animals.filter(a=>a.state!=='dead'&&!a.health?.death).length;
  until(w,()=>firstKill()===1,200,'the first slaughter');
  const killedAt=w.tick;
  expect(handler.mental!.crisis).toMatchObject({kind:'slaughterer',lastSlaughterCore:killedAt*10,slaughtered:1});
  valid(w);
  // SlaughteredRecently: no new slaughter before 3 750 ticks.
  until(w,()=>handler.animalHandling?.kind==='slaughter',600,'the second slaughter starts');
  expect(w.tick-killedAt).toBeGreaterThanOrEqual(375);
  until(w,()=>firstKill()===2||!handler.mental?.crisis,400,'the second slaughter');
  expect(firstKill()).toBe(2);
  // Nothing left: the break ends at its next 600-tick check, with its catharsis.
  until(w,()=>!handler.mental?.crisis,80,'recovery without an animal');
  expect(handler.mental!.catharsis).toHaveLength(1);
  expect(handler.animalHandling).toBeUndefined();
  valid(w);
});

test('Slaughterer: the fourth slaughter ends the break',()=>{
  const {world:w,handlerId}=slaughterCamp();
  const handler=w.pawns.find(p=>p.id===handlerId)!;
  expect(startSlaughterer(w,handler)).toBe(true);
  const c=handler.mental!.crisis as Extract<NonNullable<Pawn['mental']>['crisis'],{kind:'slaughterer'}>;
  for(let i=1;i<SLAUGHTER_MAX;i++){slaughteredByCrisis(w,handler);expect(c.slaughtered).toBe(i);}
  slaughteredByCrisis(w,handler);
  expect(handler.mental!.crisis).toBeUndefined();
  expect(handler.mental!.catharsis).toHaveLength(1);
});
