import {expect,it} from 'vitest';
import {applyCommand,deserializeWorld,serializeWorld,stepWorld} from '../src/sim/index.ts';
import {advanceParty292,processParty292,reconcileParty292} from '../src/sim/party-runtime-292.ts';
import {footprintCells} from '../src/sim/definitions.ts';
import {RoomTopologyCache} from '../src/sim/room-topology.ts';
import {blockedCells,reachableCells} from '../src/sim/pathfinding.ts';
import {replaceRelationshipLinks} from '../src/sim/relationship-runtime.ts';
import {createDeteriorationState} from '../src/sim/deterioration-content.ts';
import {performRomanceExchange} from '../src/sim/romance.ts';
import type {NeedContext} from '../src/sim/needs.ts';
import {SCHEMA_VERSION,type Pawn,type World} from '../src/sim/types.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {partyCamp472} from './scenarios/social-party-v472.ts';

const site={x:14,z:11};
const empty=new Set<number>();
function context(w:World,p:Pawn):NeedContext {
 const topology=new RoomTopologyCache().read(w);
 return {recreationTopology:()=>topology,search:goals=>reachableCells(w,p,blockedCells(w),empty,goals),
  move:()=>{},release:()=>true,event:()=>{}};
}

it('holds a real wedding at the placed marker and resumes the vows after saving',()=>{
 let w=partyCamp472(4,42,62000);
 const [a,b]=w.pawns as [Pawn,Pawn,...Pawn[]];
 expect(replaceRelationshipLinks(w,[{kind:'fiance',aId:a.id,bId:b.id,recordedAt:100}])).toBe(true);
 expect(applyCommand(w,{type:'designate',kind:'marriage-spot',...site,orientation:0}).ok).toBe(true);
 const [,otherSite]=footprintCells(w.structures.find(s=>s.kind==='marriage-spot')!);
 advanceParty292(w);
 w.party292!.rng=1;
 while((w.tick*10+a.id)%1017>=10)w.tick++;
 advanceParty292(w);
 const ceremony=w.party292!.active!;
 expect(ceremony.site).toEqual(site);
 expect(ceremony.wedding412?.secondCell).toEqual(otherSite);

 // Admit the genuine recreation tasks and put the synthetic pawns at their
 // respective endpoints. The production engine walks these same paths.
 for(const p of w.pawns){
  expect(processParty292(w,p,context(w,p))).toBe(true);
  const task=p.recreation.task!;
  Object.assign(p,task.target);p.motion=null;p.moveCooldown=0;p.path=[];
  expect(processParty292(w,p,context(w,p))).toBe(true);
 }
 w.tick+=500;
 const rooms=new RoomTopologyCache();
 const pass=()=>{w.tick++;const map=rooms.read(w);reconcileParty292(w,map);advanceParty292(w,map);};
 for(let i=0;i<100;i++)pass();
 expect(w.relationships?.links[0]?.kind).toBe('fiance');
 expect(w.party292?.active?.wedding412?.contactCore).toBeGreaterThan(0);
 w.corePathBudget297!.tick=w.tick;
 w.deterioration=createDeteriorationState(w.seed,w.tick);
 const saved=serializeWorld(w);w=deserializeWorld(saved);
 while(!w.party292!.active!.wedding412!.marriedAtCore&&w.tick*10<ceremony.startedAtCore+10000)pass();
 expect(w.relationships?.links[0]?.kind).toBe('spouse');
 expect(w.pawns[0]!.romanceMemories?.[0]?.kind).toBe('newlywed');
 expect(w.pawns[2]!.romanceMemories?.[0]?.kind).toBe('wedding-guest');
 expect(w.history407?.tales.at(-1)?.def).toBe('Marriage');
 w.corePathBudget297!.tick=w.tick;
 w.deterioration=createDeteriorationState(w.seed,w.tick);
 expect(serializeWorld(deserializeWorld(serializeWorld(w)))).toBe(serializeWorld(w));
});

it('selects the dedicated party spot and can remove it instantly',()=>{
 const w=partyCamp472();
 expect(applyCommand(w,{type:'designate',kind:'party-spot',...site}).ok).toBe(true);
 advanceParty292(w);w.party292!.pending=true;stepWorld(w,500);
 expect(w.party292?.active?.site).toEqual(site);
 expect(applyCommand(w,{type:'designate',kind:'deconstruct',...site}).ok).toBe(true);
 expect(w.structures.some(s=>s.kind==='party-spot')).toBe(false);
 expect(w.jobs).toEqual([]);
});

it('proposes to an established lover through the native romance interaction',()=>{
 const w=partyCamp472(2),[a,b]=w.pawns as [Pawn,Pawn];w.tick=366000;
 expect(replaceRelationshipLinks(w,[{kind:'lover',aId:a.id,bId:b.id,recordedAt:0}])).toBe(true);
 a.social={rng:1,memories:[]};
 expect(performRomanceExchange(w,a,b,'marriage-proposal')).toBe('engaged');
 expect(w.relationships?.links).toEqual([{kind:'fiance',aId:a.id,bId:b.id,recordedAt:w.tick}]);
});

it.each([409,410,411])('gates the new markers and relations before the number-only migration from %s',version=>{
 const w=partyCamp472(2),[a,b]=w.pawns as [Pawn,Pawn];
 expect(applyCommand(w,{type:'designate',kind:'marriage-spot',...site}).ok).toBe(true);
 expect(replaceRelationshipLinks(w,[{kind:'fiance',aId:a.id,bId:b.id,recordedAt:0}])).toBe(true);
 const current=serializeWorld(w);
 const old=asOldSchema(current,version);
 expect(serializeWorld(deserializeWorld(old))).toBe(old.replace(`"schemaVersion":${version}`,`"schemaVersion":${SCHEMA_VERSION}`));
 const contaminated=JSON.parse(old);contaminated.structures.push(w.structures.at(-1));
 expect(()=>deserializeWorld(JSON.stringify(contaminated))).toThrow(new RegExp(`version${version} save`));
});
