import {expect,it} from 'vitest';
import {applyCommand,deserializeWorld,serializeWorld,stepWorld} from '../src/sim/index.ts';
import {advanceParty292,processParty292,reconcileParty292} from '../src/sim/party-runtime-292.ts';
import {RoomTopologyCache} from '../src/sim/room-topology.ts';
import {blockedCells,reachableCells} from '../src/sim/pathfinding.ts';
import {replaceRelationshipLinks} from '../src/sim/relationship-runtime.ts';
import {createDeteriorationState} from '../src/sim/deterioration-content.ts';
import {performRomanceExchange} from '../src/sim/romance.ts';
import {injurePawn} from '../src/sim/health.ts';
import {romanceMoodThoughts,romanceOpinionCauses,ROMANCE_MEMORY_DEFINITIONS,validRomanceMemoryShape,expireRomanceMemories} from '../src/sim/romance-memories.ts';
import {moodThoughts} from '../src/sim/mood.ts';
import {opinionCauses} from '../src/sim/social-state.ts';
import {validateWorld} from '../src/sim/serialization.ts';
import type {NeedContext} from '../src/sim/needs.ts';
import {SCHEMA_VERSION,type Pawn,type World} from '../src/sim/types.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {partyCamp472} from './scenarios/social-party-v472.ts';

const site={x:14,z:11};
const empty=new Set<number>();
function context(w:World,p:Pawn):NeedContext {
 const topology=new RoomTopologyCache().read(w);
 return {recreationTopology:()=>topology,search:goals=>reachableCells(w,p,blockedCells(w),empty,goals),move:()=>{},release:()=>true,event:()=>{}};
}
const kinds=(p:Pawn,otherId?:number)=>(p.romanceMemories??[]).filter(m=>otherId===undefined||m.otherId===otherId).map(m=>m.kind).sort();
/** A hand-set clock: the engine's own bookkeeping follows it, as in the wedding fixture. */
const settle=(w:World)=>{w.corePathBudget297!.tick=w.tick;w.deterioration=createDeteriorationState(w.seed,w.tick);for(const p of w.pawns)if(p.health)p.health.tick=w.tick;};
const lovers=(w:World,a:Pawn,b:Pawn,kind:'lover'|'spouse'='lover')=>{expect(replaceRelationshipLinks(w,[{kind,aId:a.id,bId:b.id,recordedAt:0}])).toBe(true);};
/** Tries the proposal from successive social seeds on clones until it ends as asked. */
function proposal(base:World,outcome:'engaged'|'declined'){
 for(let n=1;n<200;n++){
  const rng=(n*2654435761)>>>0,w=structuredClone(base),[a,b]=w.pawns as [Pawn,Pawn];a.social={rng,memories:[]};
  if(performRomanceExchange(w,a,b,'marriage-proposal')===outcome)return {w,a,b};
 }
 throw new Error(`No ${outcome} proposal in 200 seeds`);
}

it('RejectedMyProposal(+Mood) for the refused, IRejectedTheirProposal for the one who refused, with Core values, then saved and replayed',()=>{
 const base=partyCamp472(2);base.tick=366000;settle(base);lovers(base,base.pawns[0]!,base.pawns[1]!);
 const {w,a,b}=proposal(base,'declined');
 expect(kinds(a,b.id)).toEqual(['rejected-proposal-mood','rejected-proposal-opinion']);
 expect(kinds(b,a.id)).toEqual(['refused-proposal-opinion']);
 const refused=romanceOpinionCauses(a,b.id,w.tick)[0]!,refuser=romanceOpinionCauses(b,a.id,w.tick)[0]!;
 expect(refused).toMatchObject({kind:'rejected-proposal-opinion',count:1,value:-30,label:'A refusé ma demande'});
 expect(refuser).toMatchObject({kind:'refused-proposal-opinion',count:1,value:-15,label:'J’ai refusé sa demande'});
 expect(opinionCauses(a,b.id,w.tick,w).find(c=>c.kind==='romance-rejected-proposal-opinion')).toMatchObject({value:-30});
 expect(moodThoughts(w,a).find(t=>t.id===`romance-rejected-proposal-mood-${b.id}`)).toMatchObject({offset:-18,kind:'memory'});
 expect(moodThoughts(w,b).some(t=>t.id.startsWith('romance-rejected-proposal-mood'))).toBe(false);
 expect(ROMANCE_MEMORY_DEFINITIONS['rejected-proposal-opinion']).toMatchObject({days:60,offset:-30,perOther:1});
 expect(ROMANCE_MEMORY_DEFINITIONS['rejected-proposal-mood']).toMatchObject({days:25,offset:-18,limit:5,multiplier:.5});
 expect(ROMANCE_MEMORY_DEFINITIONS['refused-proposal-opinion']).toMatchObject({days:60,offset:-15,multiplier:.9});
 // One memory per other person (stackLimitForSameOtherPawn 1): a second refusal renews, never adds.
 const second=structuredClone(w),[a2,b2]=second.pawns as [Pawn,Pawn];
 lovers(second,a2,b2);second.tick+=3000;
 for(let rng=1;rng<200&&kinds(a2,b2.id).length===2&&a2.romanceMemories!.filter(m=>m.kind==='rejected-proposal-opinion')[0]!.at===366000;rng++){
  const trial=structuredClone(second);trial.pawns[0]!.social={rng,memories:[]};
  if(performRomanceExchange(trial,trial.pawns[0]!,trial.pawns[1]!,'marriage-proposal')==='declined'){
   const m=trial.pawns[0]!.romanceMemories!;
   expect(m.filter(x=>x.kind==='rejected-proposal-opinion')).toHaveLength(1);expect(m.filter(x=>x.kind==='rejected-proposal-opinion')[0]!.at).toBe(trial.tick);
   expect(m.filter(x=>x.kind==='rejected-proposal-mood')).toHaveLength(2);break;
  }
 }
 // The moods fade after 25 days, the opinions after 60.
 const late=structuredClone(w);late.tick+=25*6000;expireRomanceMemories(late.pawns[0]!,late.tick);
 expect(kinds(late.pawns[0]!,b.id)).toEqual(['rejected-proposal-opinion']);
 late.tick+=40*6000;expireRomanceMemories(late.pawns[0]!,late.tick);expireRomanceMemories(late.pawns[1]!,late.tick);
 expect(late.pawns[0]!.romanceMemories).toBeUndefined();expect(late.pawns[1]!.romanceMemories).toBeUndefined();
 expect(validateWorld(w)).toEqual([]);
 const saved=serializeWorld(w),restored=deserializeWorld(saved);
 expect(serializeWorld(restored)).toBe(saved);
 stepWorld(w,20);stepWorld(restored,20);expect(serializeWorld(restored)).toBe(serializeWorld(w));
 // A save of schema 619 holding such a memory is refused; the one without loads.
 const raw=JSON.parse(saved) as {schemaVersion:number};raw.schemaVersion=619;
 expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow(/romance|memor/i);
 expect(validateWorld(deserializeWorld(asOldSchema(saved,619)))).toEqual([]);
});

it('an accepted proposal forgets the refusals of the pair',()=>{
 const base=partyCamp472(2);base.tick=366000;lovers(base,base.pawns[0]!,base.pawns[1]!);
 const w=structuredClone(base),[a,b]=w.pawns as [Pawn,Pawn];
 a.romanceMemories=[{otherId:b.id,kind:'rejected-proposal-opinion',at:w.tick-1000},{otherId:b.id,kind:'rejected-proposal-mood',at:w.tick-1000}];
 b.romanceMemories=[{otherId:a.id,kind:'refused-proposal-opinion',at:w.tick-1000}];
 const done=proposal(w,'engaged');
 expect(done.a.romanceMemories).toBeUndefined();expect(done.b.romanceMemories).toBeUndefined();
});

it('a divorce gives the one left DivorcedMe and its mood, and both lose every GotMarried and the pair honeymoon',()=>{
 const w=partyCamp472(3),[a,b,c]=w.pawns as [Pawn,Pawn,Pawn];w.tick=366000;settle(w);lovers(w,a,b,'spouse');
 a.social={rng:1,memories:[]};
 const at=w.tick-1000;
 a.romanceMemories=[{otherId:b.id,kind:'newlywed',at},{otherId:b.id,kind:'honeymoon-opinion',at},{otherId:c.id,kind:'newlywed',at}];
 b.romanceMemories=[{otherId:a.id,kind:'newlywed',at},{otherId:a.id,kind:'honeymoon-opinion',at}];
 expect(performRomanceExchange(w,a,b,'breakup')).toBe('broken-up');
 // The initiator keeps nothing of the marriage and gains nothing; no BrokeUpWithMe for a spouse.
 expect(a.romanceMemories).toBeUndefined();
 expect(kinds(b,a.id)).toEqual(['divorced-mood','divorced-opinion']);
 expect(romanceOpinionCauses(b,a.id,w.tick)[0]).toMatchObject({kind:'divorced-opinion',value:-70,label:'A divorcé de moi'});
 expect(moodThoughts(w,b).find(t=>t.id===`romance-divorced-mood-${a.id}`)).toMatchObject({offset:-20,kind:'memory'});
 expect(romanceMoodThoughts(w,a)).toEqual([]);
 expect(ROMANCE_MEMORY_DEFINITIONS['divorced-opinion']).toMatchObject({days:180,offset:-70,perOther:1});
 expect(ROMANCE_MEMORY_DEFINITIONS['divorced-mood']).toMatchObject({days:30,offset:-20,limit:2});
 expect(validateWorld(w)).toEqual([]);
 const saved=serializeWorld(w);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
 const raw=JSON.parse(saved) as {schemaVersion:number};raw.schemaVersion=619;
 expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow(/romance|memor/i);
 // A breakup of lovers is still BrokeUpWithMe, not a divorce.
 const other=partyCamp472(2),[x,y]=other.pawns as [Pawn,Pawn];lovers(other,x,y);x.social={rng:1,memories:[]};
 expect(performRomanceExchange(other,x,y,'breakup')).toBe('broken-up');
 expect(kinds(y,x.id)).toEqual(['breakup-mood','breakup-opinion']);
});

it('a wedding gives both people the honeymoon (+40 opinion, 30 days) and forgets the divorce of the pair',()=>{
 let w=partyCamp472(4,42,62000);
 const [a,b]=w.pawns as [Pawn,Pawn,...Pawn[]];
 a.marriageName506=b.marriageName506='womans';
 a.romanceMemories=[{otherId:b.id,kind:'divorced-opinion',at:w.tick-3000},{otherId:b.id,kind:'divorced-mood',at:w.tick-3000}];
 expect(replaceRelationshipLinks(w,[{kind:'fiance',aId:a.id,bId:b.id,recordedAt:100}])).toBe(true);
 expect(applyCommand(w,{type:'designate',kind:'marriage-spot',...site,orientation:0}).ok).toBe(true);
 advanceParty292(w);w.party292!.rng=1;
 while((w.tick*10+a.id)%1017>=10)w.tick++;
 advanceParty292(w);
 for(const p of w.pawns){
  expect(processParty292(w,p,context(w,p))).toBe(true);
  const task=p.recreation.task!;Object.assign(p,task.target);p.motion=null;p.moveCooldown=0;p.path=[];
  expect(processParty292(w,p,context(w,p))).toBe(true);
 }
 w.tick+=500;
 const rooms=new RoomTopologyCache();
 const pass=()=>{w.tick++;const map=rooms.read(w);reconcileParty292(w,map);advanceParty292(w,map);};
 for(let i=0;i<100;i++)pass();
 w.corePathBudget297!.tick=w.tick;w.deterioration=createDeteriorationState(w.seed,w.tick);
 for(const p of w.pawns)if(p.health)p.health.tick=w.tick;
 while(!w.party292!.active!.wedding412!.marriedAtCore&&w.tick<80000)pass();
 expect(w.relationships?.links[0]?.kind).toBe('spouse');
 // Marriage removes DivorcedMe only; DivorcedMeMood stays until its 30 days end.
 expect(kinds(a,b.id)).toEqual(['divorced-mood','honeymoon-opinion','newlywed']);expect(kinds(b,a.id)).toEqual(['honeymoon-opinion','newlywed']);
 expect(romanceOpinionCauses(a,b.id,w.tick)).toMatchObject([{kind:'honeymoon-opinion',count:1,value:40,label:'Lune de miel'}]);
 expect(ROMANCE_MEMORY_DEFINITIONS['honeymoon-opinion']).toMatchObject({days:30,offset:40,perOther:1});
 // Another wedding of the same pair renews the memory instead of adding one.
 expect(a.romanceMemories!.filter(m=>m.kind==='honeymoon-opinion')).toHaveLength(1);
 // Thirty days later, no honeymoon.
 const later=structuredClone(w);later.tick+=30*6000;for(const p of later.pawns)expireRomanceMemories(p,later.tick);
 expect(kinds(later.pawns[0]!,b.id)).toEqual([]);
 settle(w);const saved=serializeWorld(w);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
 const raw=JSON.parse(saved) as {schemaVersion:number};raw.schemaVersion=619;
 expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow(/romance|memor/i);
});

it('the death of a spouse takes GotMarried and the honeymoon from the survivor, who keeps other memories',()=>{
 const w=partyCamp472(3),[a,b,c]=w.pawns as [Pawn,Pawn,Pawn];lovers(w,a,b,'spouse');
 const at=w.tick;
 a.romanceMemories=[{otherId:b.id,kind:'newlywed',at},{otherId:b.id,kind:'honeymoon-opinion',at},{otherId:c.id,kind:'wedding-guest',at},{otherId:c.id,kind:'breakup-opinion',at}];
 c.romanceMemories=[{otherId:b.id,kind:'wedding-guest',at}];
 injurePawn(w,b,'heart','bruise',15000);expect(b.state).toBe('dead');
 expect(kinds(a)).toEqual(['breakup-opinion','wedding-guest']);
 expect(kinds(c)).toEqual(['wedding-guest']);
 expect(validateWorld(w)).toEqual([]);
});

it('the new memory shapes follow the per-kind limits and are refused in an older save',()=>{
 const tick=100000;
 const one=[{otherId:2,kind:'honeymoon-opinion',at:tick-10}];
 expect(validRomanceMemoryShape(one,SCHEMA_VERSION,tick)).toBe(true);
 expect(validRomanceMemoryShape(one,619,tick)).toBe(false);
 expect(validRomanceMemoryShape([...one,{otherId:2,kind:'honeymoon-opinion',at:tick-5}],SCHEMA_VERSION,tick)).toBe(false); // perOther 1
 const mood=[1,2,3].map(n=>({otherId:2,kind:'divorced-mood',at:tick-n}));
 expect(validRomanceMemoryShape(mood,SCHEMA_VERSION,tick)).toBe(false); // stack 2
 expect(validRomanceMemoryShape(mood.slice(0,2),SCHEMA_VERSION,tick)).toBe(true);
 expect(validRomanceMemoryShape([{otherId:2,kind:'unknown-kind',at:tick-1}],SCHEMA_VERSION,tick)).toBe(false);
});
