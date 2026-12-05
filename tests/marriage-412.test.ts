import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {convertRwsSave} from '../src/import/rimworld/convert.ts';
import {readRwsSave} from '../src/import/rimworld/rws-save.ts';
import {at,parseXml} from '../src/import/rimworld/xml.ts';
import {applyCommand,deserializeWorld,serializeWorld,stepWorld} from '../src/sim/index.ts';
import {advanceParty292,processParty292,reconcileParty292} from '../src/sim/party-runtime-292.ts';
import {footprintCells} from '../src/sim/definitions.ts';
import {RoomTopologyCache} from '../src/sim/room-topology.ts';
import {blockedCells,reachableCells} from '../src/sim/pathfinding.ts';
import {replaceRelationshipLinks} from '../src/sim/relationship-runtime.ts';
import {createDeteriorationState} from '../src/sim/deterioration-content.ts';
import {performRomanceExchange} from '../src/sim/romance.ts';
import {nativeHumanHealthScaleForCore256} from '../src/sim/native-human-clinical-scale-256.ts';
import {createMedicalRecord} from '../src/sim/injury-state.ts';
import {applyWeddingSurname506,MARRIAGE_NAME_SCHEMA_506} from '../src/sim/marriage-name-506.ts';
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
function name(w:World,p:Pawn,gender:'Male'|'Female',first:string,last:string):void {
 p.nativeHuman={revision:1,gender,biologicalCoreRemainder:0,startingName496:true,
  name:{first,nick:first,last,nickSet:true},birthLastName506:last};
 p.name=`${first} ${last}`;
 (p.health??=createMedicalRecord(w.tick)).humanHealthScale=nativeHumanHealthScaleForCore256(p.age!.biologicalTicks*10);
}

it('holds a real wedding at the placed marker and resumes the vows after saving',()=>{
 let w=partyCamp472(4,42,62000);
 const [a,b]=w.pawns as [Pawn,Pawn,...Pawn[]];
 name(w,a,'Male','Lou','Aulne');name(w,b,'Female','Camille','Bruyère');
 a.marriageName506=b.marriageName506='womans';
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
 for(const p of w.pawns)if(p.health)p.health.tick=w.tick;
 const saved=serializeWorld(w);w=deserializeWorld(saved);
 expect(w.pawns.slice(0,2).map(p=>p.marriageName506)).toEqual(['womans','womans']);
 while(!w.party292!.active!.wedding412!.marriedAtCore&&w.tick*10<ceremony.startedAtCore+10000)pass();
 expect(w.relationships?.links[0]?.kind).toBe('spouse');
 expect(w.pawns.slice(0,2).map(p=>p.name)).toEqual(['Lou Bruyère','Camille Bruyère']);
 expect(w.pawns[0]!.nativeHuman?.birthLastName506).toBe('Aulne');
 expect(w.pawns[0]!.romanceMemories?.[0]?.kind).toBe('newlywed');
 expect(w.pawns[2]!.romanceMemories?.[0]?.kind).toBe('wedding-guest');
 expect(w.history407?.tales.at(-1)?.def).toBe('Marriage');
 w.corePathBudget297!.tick=w.tick;
 w.deterioration=createDeteriorationState(w.seed,w.tick);
 for(const p of w.pawns)if(p.health)p.health.tick=w.tick;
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
 expect([a.marriageName506,b.marriageName506,a.social.rng]).toEqual(['womans','womans',67634689]);
});

it('uses the earlier ID for a same-gender marriage and draws a birth surname only for the renamed spouse',()=>{
 const w=partyCamp472(2),[a,b]=w.pawns as [Pawn,Pawn];
 name(w,a,'Female','Lou','Aulne');name(w,b,'Female','Camille','Bruyère');
 b.marriageName506='mans';applyWeddingSurname506(b,a);
 expect([a.name,b.name]).toEqual(['Lou Aulne','Camille Aulne']);
 expect(replaceRelationshipLinks(w,[{kind:'spouse',aId:a.id,bId:b.id,recordedAt:0}])).toBe(true);
 a.social={rng:1,memories:[]};
 expect(performRomanceExchange(w,a,b,'breakup')).toBe('broken-up');
 expect([a.name,b.name,a.social.rng]).toEqual(['Lou Aulne','Camille Bruyère',270369]);
 expect(serializeWorld(deserializeWorld(serializeWorld(w)))).toBe(serializeWorld(w));
});

it('imports actual name choices and birth surnames, and validates the old save before changing its number',()=>{
 const source=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8'));
 const first=source.maps[0]!.things.find(t=>t.id==='Human1')!.node;
 at(first,'story')!.children.push(parseXml('<birthLastName>Delaunay</birthLastName>'));
 first.children.push(parseXml('<social><nextMarriageNameChange>MansName</nextMarriageNameChange></social>'));
 const w=convertRwsSave(source,{planet:false}).world,p=w.pawns[0]!;
 expect(p.marriageName506).toBe('mans');expect(p.nativeHuman?.birthLastName506).toBe('Delaunay');
 const save=serializeWorld(w),version=MARRIAGE_NAME_SCHEMA_506-1;
 const old=asOldSchema(save,version);
 expect(serializeWorld(deserializeWorld(old))).toBe(old.replace(`"schemaVersion":${version}`,`"schemaVersion":${SCHEMA_VERSION}`));
 const prior=JSON.parse(old);prior.pawns[0].marriageName506='mans';
 expect(()=>deserializeWorld(JSON.stringify(prior))).toThrow(/Invalid version505 save: .*marriage surname/);
 delete prior.pawns[0].marriageName506;prior.pawns[0].nativeHuman.birthLastName506='Delaunay';
 expect(()=>deserializeWorld(JSON.stringify(prior))).toThrow(/Invalid version505 save: .*human age/);
 const corrupt=JSON.parse(save);corrupt.pawns[0].marriageName506='guess';
 expect(()=>deserializeWorld(JSON.stringify(corrupt))).toThrow(/marriage surname/);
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
