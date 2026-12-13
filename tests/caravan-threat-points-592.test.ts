import {afterEach,expect,test,vi} from 'vitest';
import {peaceTalksCamp473} from './scenarios/peace-talks-v473.ts';
import * as chance from '../src/sim/caravan-incident-calculation-261.ts';
import * as roster from '../src/sim/caravan-foreign-roster-261.ts';
import {admitBornCaravan261,advanceCaravanIncidents261,caravanMapAllowed261} from '../src/sim/caravan-incidents-261.ts';
import type {EncounterGroup261} from '../src/sim/caravan-encounter-state-261.ts';
import {caravanThreatPoints592,caravanThreatPointsDetail592,caravanWealthForStoryteller592} from '../src/sim/caravan-threat-points-592.ts';
import {SCHEMA_592} from '../src/sim/schema-592.ts';
import {visitorPoints} from '../src/sim/visitor-state.ts';
import {deserializeCampaign,serializeCampaign} from '../src/sim/serialization.ts';
import type {AwayGroup} from '../src/sim/group-capture.ts';
import type {World} from '../src/sim/types.ts';

afterEach(()=>vi.restoreAllMocks());

let prepared:{raw:string;groupId:number}|undefined;
/** Prepared once per file: the acquired V462 caravan (2 colonists), moved off
 * the settlement it stands on (Core fires no caravan incident there), admitted
 * to caravan incidents and placed on an incident boundary. The incident MTB is
 * forced to one kind. */
function camp(version:number,kind:'ambush'|'demand'){
 if(!prepared){const {w,groupId}=peaceTalksCamp473(false);prepared={raw:serializeCampaign(w),groupId};}
 const w=deserializeCampaign(prepared.raw) as World,record=w.worldGroups!.groups.find(r=>r.state.id===prepared!.groupId)! as EncounterGroup261,g=record.state as AwayGroup;
 let tile=g.tile;while(!caravanMapAllowed261(w,tile))tile++;g.tile=tile;
 admitBornCaravan261(w,record);w.tick=Math.ceil((w.tick+1)/100)*100;g.lastPersonalTick=w.tick;
 w.schemaVersion=version as typeof w.schemaVersion;
 vi.spyOn(chance,'caravanIncidentOccurs261').mockImplementation((_biome,incident)=>incident===kind);
 const points:number[]=[],draft=roster.draftForeignRoster261;
 vi.spyOn(roster,'draftForeignRoster261').mockImplementation((...args)=>{points.push(args[3]);return draft(...args);});
 return {w,record,g,points};
}

test('an ambush on a caravan takes DefaultThreatPointsNow(caravan) from schema 592',()=>{
 const {w,record,g,points}=camp(SCHEMA_592,'ambush'),rng=w.rng;
 expect(caravanWealthForStoryteller592(g,w.schemaVersion)).toBeGreaterThan(0);
 const expected=caravanThreatPoints592(w,g,{rng});
 // One colonist and one prisoner, half a day in: below Core's 35-point floor.
 const detail=caravanThreatPointsDetail592(w,g,{rng});
 expect(detail.points).toBe(expected);
 expect(detail.unclampedPoints).toBeLessThan(detail.minimum);
 expect(expected).toBe(detail.minimum);
 // The prisoner is not a free colonist; eight colonists weigh more on the same draw.
 const colonist=g.members.find(p=>!p.prisoner)!;
 const larger={...g,members:[...g.members,...Array.from({length:7},(_,n)=>({...colonist,id:colonist.id+1000*(n+1)}))]};
 const largerDetail=caravanThreatPointsDetail592(w,larger,{rng});
 expect(largerDetail.colonistPoints).toBeCloseTo(detail.colonistPoints*8);
 expect(largerDetail.unclampedPoints).toBeGreaterThan(detail.unclampedPoints*7);
 expect(advanceCaravanIncidents261(w)).toBe(true);
 expect(record.pending261?.kind).toBe('ambush');
 expect(points).toEqual([expected]);
 expect(record.pending261!.people.length).toBeGreaterThan(0);
},600_000);

test('a demand multiplies its points by 1 to 1.7 after CanFireNow',()=>{
 const {w,record,g,points}=camp(SCHEMA_592,'demand'),base=caravanThreatPoints592(w,g,{rng:w.rng});
 expect(advanceCaravanIncidents261(w)).toBe(true);
 expect(record.pending261?.kind).toBe('demand');
 expect(points).toHaveLength(1);
 expect(points[0]!/base).toBeGreaterThanOrEqual(1);
 expect(points[0]!/base).toBeLessThanOrEqual(1.7);
},600_000);

test('below schema 592 the caravan keeps the visitor curve',()=>{
 const {w,points}=camp(SCHEMA_592-1,'ambush'),expected=visitorPoints({rng:w.rng},'visitor');
 expect(advanceCaravanIncidents261(w)).toBe(true);
 expect(points).toEqual([expected]);
 expect(expected).toBeLessThanOrEqual(500);
},600_000);
