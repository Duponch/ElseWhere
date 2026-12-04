import {describe,it,expect,vi} from 'vitest';
vi.mock('../src/sim/assist-colony-482.ts',()=>({createAssistGroup482:vi.fn(()=>true)}));
import {assistIncidentHits482,assistIncidentEligible482,advanceAssistIncidents482} from '../src/sim/assist-incidents-482.ts';
import {SCHEMA_VERSION,type World} from '../src/sim/types.ts';
import {asOldSchema} from './scenarios/old-schema.ts';

function dangerWorld():World {
 return {schemaVersion:SCHEMA_VERSION,tick:100,seed:123,rng:456,pawns:[],structures:[],
  gameProfile:{revision:1,storyteller:'cassandra-partial',difficulty:'adventure-story',saveMode:'reloadable'},
  mechanoids:[1,2,3].map(id=>({id,mechKind:'lancer',state:'idle'})),
  worldFactions:{playerFactionId:1,factions:[{id:1,def:'PlayerColony',hidden:false},{id:2,def:'OutlanderCivil',hidden:false},{id:3,def:'Mechanoid',hidden:true}],
   relations:[{aId:1,bId:2,kind:'ally',goodwill:75},{aId:1,bId:3,kind:'hostile',goodwill:-100},{aId:2,bId:3,kind:'hostile',goodwill:-100}]},
 } as unknown as World;
}
describe('Core FactionInteraction allied assistance',()=>{
 it('keeps annual spacing across the year boundary and isolates its random source',()=>{
  const source={worldRandom:17391,mapId:3},before={...source};
  const first=assistIncidentHits482(source,0,1).sort((a,b)=>a-b),second=assistIncidentHits482(source,1,1).sort((a,b)=>a-b);
  expect(first).toHaveLength(15);expect(second).toHaveLength(15);
  const combined=[...first,...second];
  expect(combined.every((hit,i)=>i===0||hit-combined[i-1]!>=24)).toBe(true);
  expect(first.every(hit=>hit>=0&&hit<=3600)).toBe(true);
  expect(second.every(hit=>hit>=3600&&hit<=7200)).toBe(true);
  expect(source).toEqual(before);expect(assistIncidentHits482(source,0,1).sort((a,b)=>a-b)).toEqual(first);
  expect(assistIncidentHits482({...source,mapId:4},0,1)).not.toEqual(first);
 });
 it('accepts a rounded share of the whole annual list',()=>{
  const source={worldRandom:17391,mapId:3};
  expect(assistIncidentHits482(source,0,.6)).toHaveLength(9);
  expect(assistIncidentHits482(source,0,.6).every(hit=>assistIncidentHits482(source,0,1).includes(hit))).toBe(true);
 });
 it('requires an ally hostile to at least one active threatening faction',()=>{
  const w=dangerWorld();expect(assistIncidentEligible482(w)).toBe(true);
  w.worldFactions!.relations[2]!.kind='neutral';expect(assistIncidentEligible482(w)).toBe(false);
  w.worldFactions!.relations[2]!.kind='hostile';w.worldFactions!.relations[0]!.kind='neutral';
  expect(assistIncidentEligible482(w)).toBe(false);
 });
 it('distinguishes an active threat from High story danger and excludes dormant units',()=>{
  const w=dangerWorld();w.mechanoids=w.mechanoids!.slice(0,1);
  expect(assistIncidentEligible482(w)).toBe(false);
  const m=w.mechanoids![0]!;m.raid={group:7,goal:null};
  w.raids={mechActive:{id:7,phase:'assault',members:[m.id]}} as World['raids'];
  expect(assistIncidentEligible482(w)).toBe(true);
  m.temple={group:1,madeAtCore:0,awakeAtCore:null,goal:null};
  expect(assistIncidentEligible482(w)).toBe(false);
 });
 it('admits recent external harm strictly inside 900 Core ticks, after the low-power exception',()=>{
  const w=dangerWorld();w.phaseCore297=4;w.mechanoids=w.mechanoids!.slice(0,1);
  w.lastColonistHarmCore486=105;expect(assistIncidentEligible482(w)).toBe(true);
  w.phaseCore297=5;expect(assistIncidentEligible482(w)).toBe(false);
  w.phaseCore297=4;w.mechanoids=[];
  w.pawns=Array.from({length:4},(_,i)=>({id:i+10,faction:'outlaws',state:'idle',worldAffiliation259:{factionId:3}})) as World['pawns'];
  w.pawns.push(...Array.from({length:8},(_,i)=>({id:i+20,state:'idle'})) as World['pawns']);
  expect(assistIncidentEligible482(w)).toBe(false);
  w.pawns.pop();expect(assistIncidentEligible482(w)).toBe(true);
 });
 it('leaves old schemas and non-interval ticks completely unchanged',()=>{
  const w=dangerWorld();w.tick=101;const before=JSON.stringify(w);advanceAssistIncidents482(w);expect(JSON.stringify(w)).toBe(before);
  w.tick=100;const old=asOldSchema(JSON.stringify(w),481),historical=JSON.parse(old) as World;
  advanceAssistIncidents482(historical);expect(JSON.stringify(historical)).toBe(old);
 });
});
