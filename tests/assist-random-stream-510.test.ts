import {expect,test} from 'vitest';
import {ASSIST_SHARED_STREAM_SCHEMA_510,createAssistGroup482} from '../src/sim/assist-colony-482.ts';
import {chooseRaidComposition331} from '../src/sim/raid-factions-331.ts';
import {generateForeignWorldFactions256,completeWorldFactionRegistry256} from '../src/sim/world-faction-generation.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {initialWorldPawns256} from '../src/sim/world-pawn-state-256.ts';
import {VerseRand} from '../src/sim/verse-rand.ts';
import type {SettlementTile} from '../src/sim/world-settlement-placement.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';

/** Prepared small combat map. Its real faction generator supplies the
 * membership constraints; the ordinary assistance constructor owns all goods. */
function camp(version:number){
 const w=deconstructionCamp(1,48);
 Object.assign(w,{schemaVersion:version});
 const tiles:readonly SettlementTile[]=Array.from({length:128},(_,i)=>({biome:'temperate-forest',hilliness:'flat',neighbours:[(i+127)%128,(i+1)%128]}));
 const foreign=generateForeignWorldFactions256({version:w.schemaVersion,tick:w.tick,tiles,selection:defaultWorldGenerationSettings().factions,population:3,nextFactionId:1,nextSettlementId:1,nextThingId:w.nextId,random:new WorldGenerationRandom(718)});
 if(!foreign.ok)throw Error(foreign.reason);
 const completed=completeWorldFactionRegistry256({version:w.schemaVersion,draft:foreign.draft,playerDef:'PlayerColony',name:'Colonie de contrôle',postWorldRandom:new WorldGenerationRandom(991)});
 if(!completed.ok)throw Error(completed.reason);
 w.worldFactions=completed.registry;w.worldPawns=initialWorldPawns256(w.tick*10);w.nextId=foreign.nextThingId;
 const ally=w.worldFactions.factions.find(f=>f.def==='OutlanderCivil')!;
 const relation=w.worldFactions.relations.find(r=>r.aId===Math.min(ally.id,w.worldFactions!.playerFactionId)&&r.bId===Math.max(ally.id,w.worldFactions!.playerFactionId))!;
 relation.kind='ally';relation.goodwill=75;
 return {w,factionId:ally.id};
}

test('a combat maker consumes the supplied incident stream and leaves its legacy seed untouched',()=>{
 const state={rng:123456},before=state.rng;let draws=0;
 const roster=chooseRaidComposition331(215,'outlander',state,()=>{draws++;return .25;});
 expect(roster.group331).toBe('outlander');
 expect(roster.roster).toEqual(['town-guard','town-guard','town-guard']);
 expect(draws).toBe(3);
 expect(state.rng).toBe(before);
});

test('radio mode reads the first incident draw and the same stream continues through gear and pods',()=>{
 const {w,factionId}=camp(ASSIST_SHARED_STREAM_SCHEMA_510);
 const stream=new VerseRand(718);
 let draws=0;
 const draw=()=>{const value=stream.value;return draws++===0?.8:value;};
 expect(createAssistGroup482(w,factionId,215,draw,'radio')).toBe(true);
 const group=w.assistColony482!.groups[0]!;
 expect(group.arrival?.mode).toBe('center-drop');
 expect(group.prepared490).toHaveLength(group.members.length);
 expect(draws).toBeGreaterThan(group.members.length*10);
 expect(group.prepared490!.some(row=>row.items.some(item=>item.owner.type==='apparel'))).toBe(true);
 for(const row of group.prepared490!){
  expect(row.items.some(item=>item.kind==='weapon')).toBe(true);
  if(!row.pawn.traits?.includes('nudist'))expect(row.items.some(item=>item.owner.type==='apparel')).toBe(true);
  expect(row.items.every(item=>'pawnId'in item.owner&&item.owner.pawnId===row.pawn.id)).toBe(true);
 }
 for(const pod of group.arrival!.pods!){
  expect(pod.landAtCore-group.arrival!.atCore).toBeGreaterThanOrEqual(120);
  expect(pod.landAtCore-group.arrival!.atCore).toBeLessThanOrEqual(200);
  expect(pod.openAtCore-pod.landAtCore).toBe(521);
 }
});

test('the previous schema retains its two source draws and its private generation',()=>{
 const {w,factionId}=camp(ASSIST_SHARED_STREAM_SCHEMA_510-1);
 let draws=0;
 expect(createAssistGroup482(w,factionId,215,()=>draws++===0?.8:.25,'radio')).toBe(true);
 expect(draws).toBe(2);
 expect(w.assistColony482!.groups[0]!.arrival?.mode).toBe('edge-drop');
});

test('the retained source state reproduces every original, item and pod on retry',()=>{
 const first=camp(ASSIST_SHARED_STREAM_SCHEMA_510),second=camp(ASSIST_SHARED_STREAM_SCHEMA_510);
 const a=new VerseRand(718),b=new VerseRand(718);
 expect(createAssistGroup482(first.w,first.factionId,215,()=>a.value,'radio')).toBe(true);
 expect(createAssistGroup482(second.w,second.factionId,215,()=>b.value,'radio')).toBe(true);
 expect(first.w.assistColony482).toEqual(second.w.assistColony482);
 expect(first.w.pawns).toEqual(second.w.pawns);expect(first.w.piles).toEqual(second.w.piles);
 expect(a.state).toEqual(b.state);expect(a.state.iterations).toBeGreaterThan(2);
});
