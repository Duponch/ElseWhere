import {expect,test} from 'vitest';
import {stepWorld} from '../src/sim/engine.ts';
import {moodThoughts} from '../src/sim/mood.ts';
import {blockedCells,reachableCells} from '../src/sim/pathfinding.ts';
import {notifyRescuedByOfferingHelp610,SCHEMA_PRISON_THOUGHTS_610} from '../src/sim/prison-thoughts-610.ts';
import {exitPrisoner} from '../src/sim/prisoner-exit.ts';
import {releaseProposal,startPrisonerRelease} from '../src/sim/prisoner-release.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {opinionCauses} from '../src/sim/social-state.ts';
import type {Pawn,World} from '../src/sim/types.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {recruitmentUiFixture} from './scenarios/prison-camp.ts';

function fixture(){
  const f=recruitmentUiFixture(),w=f.world,a=w.pawns.find(p=>p.id===f.actorId)!,p=w.pawns.find(p=>p.id===f.patientId)!;
  return {w,a,p};
}
const thought=(w:World,p:Pawn,id:string)=>moodThoughts(w,p).find(t=>t.id===id);
/** A save of this schema holding one of its kinds is refused one schema earlier. */
function refusedBefore610(w:World){
  const raw=JSON.parse(serializeWorld(w)) as World;Object.assign(raw,{schemaVersion:SCHEMA_PRISON_THOUGHTS_610-1});
  expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
  expect(validateWorld(deserializeWorld(asOldSchema(serializeWorld(w),SCHEMA_PRISON_THOUGHTS_610-1)))).toEqual([]);
}

test('ColonyPrisonerEscaped: an unreleased prisoner walking off the map saddens every colonist but a psychopath, one group for all escapes',()=>{
  const {w,a,p}=fixture(),psychopath=w.pawns.find(q=>q!==a&&q!==p&&!q.prisoner)!;
  psychopath.traits=[...(psychopath.traits??[]).filter(t=>t!=='psychopath'),'psychopath'];
  const escape=(q:Pawn)=>{q.prisoner!.escape={x:0,z:0};q.x=0;q.z=0;q.motion=null;q.moveCooldown=0;q.path=[];q.need=null;delete q.health;q.bedId=null;return exitPrisoner(w,q);};
  expect(escape(p)).toBe(true);
  expect(a.roomMemories?.filter(m=>m.kind==='colony-prisoner-escaped')).toHaveLength(1);
  expect(psychopath.roomMemories?.some(m=>m.kind==='colony-prisoner-escaped')).not.toBe(true);
  expect(thought(w,a,'mood350-colony-prisoner-escaped')).toMatchObject({label:'Un prisonnier s’est évadé',offset:-4,kind:'memory'});
  // A second escape joins the same group: -4 × (1 + 0.75).
  const second=structuredClone(p);second.id=w.nextId++;second.name='Second évadé';second.prisoner={...p.prisoner!,releasedAt:undefined};delete second.prisoner.releasedAt;
  w.pawns.push(second);expect(escape(second)).toBe(true);
  expect(thought(w,a,'mood350-colony-prisoner-escaped')).toMatchObject({label:'Un prisonnier s’est évadé ×2',offset:-7});
  expect(validateWorld(w)).toEqual([]);
  expect(deserializeWorld(serializeWorld(w))).toEqual(w);
  refusedBefore610(w);
  // Six days later the memories are gone.
  w.tick+=36000;expect(thought(w,a,'mood350-colony-prisoner-escaped')).toBeUndefined();
});

test('a released prisoner who is not ours leaves no escape memory; an arrested colonist released remembers WasImprisoned',()=>{
  const {w,a,p}=fixture();p.prisoner!.releasedAt=w.tick;p.prisoner!.escape={x:0,z:0};p.x=0;p.z=0;p.motion=null;p.moveCooldown=0;p.path=[];p.need=null;p.bedId=null;
  expect(exitPrisoner(w,p)).toBe(true);
  expect(a.roomMemories?.some(m=>m.kind==='colony-prisoner-escaped')).not.toBe(true);
  const f=fixture(),q=f.p;q.faction='colony';q.prisoner!.mode='release';f.a.priorities.warden=1;
  startPrisonerRelease(f.a,releaseProposal(f.w,f.a,q,reachableCells(f.w,f.a,blockedCells(f.w),new Set()))!);
  for(let i=0;i<800&&q.prisoner;i++)stepWorld(f.w);
  expect(q.prisoner).toBeUndefined();
  expect(q.roomMemories?.filter(m=>m.kind==='was-imprisoned')).toHaveLength(1);
  expect(thought(f.w,q,'mood350-was-imprisoned')).toMatchObject({label:'A été emprisonné',offset:-6});
  expect(validateWorld(f.w)).toEqual([]);
  refusedBefore610(f.w);
  f.w.tick+=72000;expect(thought(f.w,q,'mood350-was-imprisoned')).toBeUndefined();
});

test('JoinColonyBecauseRescuedBy: RecruitedMe, Rescued (+18) and RescuedMeByOfferingHelp (+25) about the helper',()=>{
  const {w,a,p}=fixture();delete p.prisoner;p.faction='colony';p.bedId=null;
  notifyRescuedByOfferingHelp610(w,p,a);
  expect(thought(w,p,'mood350-rescued')).toMatchObject({label:'Secouru',offset:18});
  expect(p.social?.memories.filter(m=>m.otherId===a.id).map(m=>m.kind).sort()).toEqual(['recruited-me','rescued-me-offering-help']);
  expect(opinionCauses(p,a.id,w.tick,w).find(c=>c.kind==='rescued-me-offering-help')).toMatchObject({count:1,value:25,label:'M’a secouru'});
  // stackLimitForSameOtherPawn 1: a second rescue by the same helper keeps one memory.
  notifyRescuedByOfferingHelp610(w,p,a);
  expect(p.social?.memories.filter(m=>m.kind==='rescued-me-offering-help')).toHaveLength(1);
  expect(thought(w,p,'mood350-rescued')).toMatchObject({label:'Secouru ×2',offset:18*1.75});
  expect(validateWorld(w)).toEqual([]);
  expect(deserializeWorld(serializeWorld(w))).toEqual(w);
  refusedBefore610(w);
});
