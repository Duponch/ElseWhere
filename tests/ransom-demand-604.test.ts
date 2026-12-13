import {expect,test} from 'vitest';
import {malariaGeographicCamp454} from './scenarios/malaria-geography-v454.ts';
import {fixturePower} from './scenarios/power.ts';
import {asOldSchema,withHistoricalVersion} from './scenarios/old-schema.ts';
import {setDeclaredSubsystemTick297} from './scenarios/initial-core-clock-v492.ts';
import {
 advanceRansomDemands604,answerRansomDemand604,canFireRansomDemand604,kidnappedColonists604,launchableSilverTotal604,
 offerRansomDemand604,ransomAcceptBlock604,ransomFee604,validateRansomDemands604,RANSOM_TIMEOUT_604,
} from '../src/sim/ransom-demand-604.ts';
import {adoptMiscIncidents,miscLotteryRows329} from '../src/sim/cassandra-misc.ts';
import {humanMarketValue} from '../src/sim/pawn-market-value.ts';
import {addGroundMaterial} from '../src/sim/materials.ts';
import {reconcilePower} from '../src/sim/power.ts';
import {applyCommand} from '../src/sim/engine.ts';
import {clearReleasedPawnAssignments259} from '../src/sim/work-release.ts';
import {cleanMapRemovedHumanRecord259} from '../src/sim/world-lost-owners.ts';
import {unclaimDetachedActorBed256} from '../src/sim/actor-map-bed-256.ts';
import {suspendWorldPawnGoods259} from '../src/sim/world-pawn-held-259.ts';
import {actualCampRemovalAbsCore256} from '../src/sim/world-pawn-map-removed-256.ts';
import {preparePassedToWorld256} from '../src/sim/world-pawn-transition-256.ts';
import {commitNativeWorldPawnOrder256} from '../src/sim/world-pawn-native-order-256.ts';
import {WORLD_FACTION_TECH_LEVEL_259} from '../src/sim/world-faction-catalog.ts';
import {registeredMapId} from '../src/sim/world-map-context.ts';
import {isLetter352,type Letter352} from '../src/sim/letters-352.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {SnapshotDecoder,SnapshotEncoder} from '../src/bridge/snapshots.ts';
import {decisionLetterCommand} from '../src/ui3d/native-letter-dialog.ts';
import {filterPileEntries} from '../src/sim/pile-identity-directory.ts';
import type {Structure,World} from '../src/sim/types.ts';
import type {WorldPawnOwner256} from '../src/sim/world-pawn-state-256.ts';

/** Prepared scenario, declared as such: the geographic camp of the malaria
 * control, its second colonist taken off the map exactly as the kidnap exit
 * of caravan-map-exit-261 records a victim (same cleanup, the same
 * PassedToWorld with the Kidnapped situation and the captor's reference),
 * plus a fueled generator, a comms console, a trade beacon and silver. The
 * incident, the letter, the answer and the return run the real code. */
function kidnapped(captorTech:'walk'|'pod'='pod',silver=4000){
 const w=malariaGeographicCamp454('temperate-forest',2).w;
 w.worldPawns={revision:1,atCore:w.tick*10,lastSuccessfulCore:0,currentRate:1,owners:[]};
 const factions=w.worldFactions!,state=w.worldPawns;
 const captor=factions.factions.find(f=>f.id!==factions.playerFactionId&&!f.hidden&&f.lifecycle259
  &&(captorTech==='walk'?WORLD_FACTION_TECH_LEVEL_259[f.def]<4:WORLD_FACTION_TECH_LEVEL_259[f.def]>=4&&WORLD_FACTION_TECH_LEVEL_259[f.def]<6))!;
 expect(captor,'the acquired geography has a faction of this technology').toBeDefined();
 const victim=w.pawns[1]!,mapId=registeredMapId(w)!;
 const draft=structuredClone(victim);clearReleasedPawnAssignments259(draft);cleanMapRemovedHumanRecord259(draft,w.tick);unclaimDetachedActorBed256(draft);delete draft.allowedAreaId;delete draft.allowedAreaReturn;
 const items=w.piles.filter(i=>'pawnId'in i.owner&&i.owner.pawnId===victim.id);
 const context={seed:w.seed,width:w.width,height:w.height,...w.climate?{climate:w.climate}:{},...w.site?{site:w.site}:{},...w.scenario?{scenario:w.scenario}:{}};
 const row:Extract<WorldPawnOwner256,{kind:'human'}>={kind:'human',actor:draft,factionId:draft.worldAffiliation259!.factionId,originMapId:mapId,context,clockCore:w.tick*10,
  enteredAtAbsCore:actualCampRemovalAbsCore256(w,w),entryKind261:'map-exit',mode:'active',items:structuredClone(items),packed:[],captivity261:{factionId:captor.id,atCore:w.tick*10}};
 suspendWorldPawnGoods259(row,w.tick*10);
 const conditions=factions.factions.map(f=>({factionId:f.id,...f.lifecycle259!,techLevel:WORLD_FACTION_TECH_LEVEL_259[f.def]}));
 const nativeBefore=state.nativeOrder,staged={...state,owners:state.owners.slice()};
 const pass=preparePassedToWorld256(staged,row,factions,{float:min=>min},{version:w.schemaVersion,situation:'Kidnapped',conditions});
 if(!pass.ok)throw Error(pass.reason);pass.commit();state.owners.push(pass.row);commitNativeWorldPawnOrder256(state,nativeBefore,staged.nativeOrder);
 w.pawns=w.pawns.filter(p=>p!==victim);const moved=new Set(items);w.piles=filterPileEntries(w.piles,p=>!moved.has(p));
 const generator=fixturePower(w,'wood-generator',92,92);
 const console:Structure={id:w.nextId++,kind:'comms-console',x:96,z:92,orientation:0,footprint:'standard',material:'steel',power:{on:true,parentId:generator.id}};
 const beacon:Structure={id:w.nextId++,kind:'orbital-beacon',x:92,z:96,orientation:0,footprint:'standard',material:'steel',power:{on:true,parentId:generator.id}};
 w.structures.push(console,beacon);reconcilePower(w);
 if(silver)addGroundMaterial(w,'silver',silver,{x:93,z:97},'silver');
 w.events=[];
 expect(validateWorld(w),'prepared kidnapped colonist').toEqual([]);
 const human=pass.row as Extract<WorldPawnOwner256,{kind:'human'}>;
 return {w,row:human,actor:human.actor,captor,console,beacon};
}
const ransomLetters=(w:World):Letter352[]=>w.letters352!.archive.filter((e):e is Letter352=>isLetter352(e)&&e.offer?.kind==='ransom');
const draws=(...values:number[])=>{let i=0;return ()=>values[i++]!;};
const reload=(w:World)=>{expect(validateWorld(w)).toEqual([]);const text=serializeWorld(w);expect(serializeWorld(deserializeWorld(text))).toBe(text);return text;};

test('the fee is the market value times a factor of 1.2 to 2.2, truncated as Core casts it',()=>{
 expect(ransomFee604(1000,0)).toBe(1200);
 expect(ransomFee604(1000,.5)).toBe(1700);
 expect(ransomFee604(1000,.999999)).toBe(2199);
 expect(ransomFee604(1234.5,.25)).toBe(Math.trunc(Math.fround(Math.fround(1234.5)*Math.fround(Math.fround(.25)+Math.fround(1.2)))));
});

test('the incident needs a powered console of the player and a kidnapped colonist',()=>{
 const {w,console,row}=kidnapped();
 expect(kidnappedColonists604(w).map(k=>k.row)).toEqual([row]);
 expect(canFireRansomDemand604(w)).toBe(true);
 console.power!.on=false;expect(canFireRansomDemand604(w)).toBe(false);console.power!.on=true;
 const player=w.worldFactions!.playerFactionId,other=w.worldFactions!.factions.find(f=>f.id!==player)!;
 console.factionId=other.id;expect(canFireRansomDemand604(w)).toBe(false);delete console.factionId;
 // The Misc lottery row is live from 604 and draws nothing in CanFireNow.
 adoptMiscIncidents(w);const state=w.miscIncidents!,rng=state.rng,ransom=miscLotteryRows329(w,state).find(r=>r.id==='ransom-demand')!;
 expect(ransom.eligible!()).toBe(true);expect(state.rng).toBe(rng);
 expect(ransom.resolve!()).toBe(true);expect(state.rng).not.toBe(rng);
 // One open letter per colonist: no second demand for the same person.
 expect(kidnappedColonists604(w)).toEqual([]);expect(canFireRansomDemand604(w)).toBe(false);
 const other604=JSON.parse(withHistoricalVersion(JSON.parse(serializeWorld(w)),603)) as World;
 expect(miscLotteryRows329(other604,other604.miscIncidents!).find(r=>r.id==='ransom-demand')!.eligible!()).toBe(false);
});

test('the letter names the faction, the colonist and the fee, and reloads exactly',()=>{
 const {w,actor,captor}=kidnapped();
 expect(offerRansomDemand604(w,draws(0,.5))).toBe(true);
 const demand=w.ransomDemands604!.pending[0]!;
 expect(demand).toEqual({id:1,pawnId:actor.id,factionId:captor.id,fee:ransomFee604(humanMarketValue(actor),.5),openedAt:w.tick,expiresAt:w.tick+RANSOM_TIMEOUT_604});
 expect(RANSOM_TIMEOUT_604).toBe(6000);
 const [letter]=ransomLetters(w);
 expect(letter!.title).toBe('Demande de rançon');expect(letter!.text).toContain(captor.name);expect(letter!.text).toContain(actor.name);expect(letter!.text).toContain(`${demand.fee} d’argent`);
 expect(letter!.offer).toEqual({kind:'ransom',id:1,expiresAt:demand.expiresAt});expect(w.letters352!.stack).toContain(letter!.id);
 expect(validateRansomDemands604(w,w.schemaVersion)).toEqual([]);
 const text=reload(w);
 expect(()=>deserializeWorld(withHistoricalVersion(JSON.parse(text),603))).toThrow();
 // Below 604 the calendar and its letters do not exist: the neutral migration gives them back to nobody.
 const old=deserializeWorld(asOldSchema(text,603));expect(old.ransomDemands604).toBeUndefined();expect(ransomLetters(old)).toEqual([]);
 // A ransom letter without its demand, or a demand without its letter, is refused.
 const orphan=JSON.parse(text) as World;delete orphan.ransomDemands604;expect(validateWorld(orphan).length).toBeGreaterThan(0);
 const lost=JSON.parse(text) as World;lost.letters352!.archive=lost.letters352!.archive.filter(e=>!(isLetter352(e)&&e.offer?.kind==='ransom'));lost.letters352!.stack=lost.letters352!.stack.filter(id=>id!==letter!.id);
 expect(validateWorld(lost).length).toBeGreaterThan(0);
 const snapshot=new SnapshotDecoder().adopt(structuredClone(new SnapshotEncoder().encode(w,0,1,true)));
 expect(snapshot.status,snapshot.status==='applied'?undefined:JSON.stringify(snapshot)).toBe('applied');
 if(snapshot.status!=='applied')throw Error('Missing adopted ransom demand');
 const seen=snapshot.world.letters352!.archive.filter(isLetter352).find(e=>e.offer?.kind==='ransom')!;
 expect(decisionLetterCommand(seen,snapshot.world,true)).toEqual({type:'answer-ransom',demandId:1,accept:true});
 expect(ransomAcceptBlock604(snapshot.world,1)).toBeUndefined();
});

test('accepting returns the same colonist by the drop spot of an industrial faction and launches the silver',()=>{
 const {w,actor,row,beacon}=kidnapped('pod');
 const items=row.items.slice(),next=w.nextId;
 expect(offerRansomDemand604(w,draws(0,0))).toBe(true);
 const demand=w.ransomDemands604!.pending[0]!,silver=launchableSilverTotal604(w);
 expect(silver).toBe(4000);expect(demand.fee).toBeLessThanOrEqual(silver);
 // Another colonist's "lost" memory of the victim ends with the return.
 w.worldGroups!.lostMemories.push({receiverId:w.pawns[0]!.id,mapId:registeredMapId(w)!,otherId:actor.id,kind:'colonist-lost',at:w.tick});
 expect(applyCommand(w,{type:'answer-ransom',demandId:demand.id,accept:true})).toEqual({ok:true});
 expect(w.pawns.find(p=>p.id===actor.id)).toBe(actor);
 expect(Math.abs(actor.x-beacon.x)+Math.abs(actor.z-beacon.z)).toBe(1);
 for(const item of items)expect(w.piles).toContain(item);
 expect(w.worldPawns!.owners.some(r=>r.actor.id===actor.id)).toBe(false);
 expect(actor.faction).toBe('colony');expect(actor.worldAffiliation259!.factionId).toBe(w.worldFactions!.playerFactionId);
 expect(launchableSilverTotal604(w)).toBe(silver-demand.fee);expect(w.nextId).toBe(next);
 expect(w.worldGroups!.lostMemories.some(m=>m.otherId===actor.id)).toBe(false);
 expect(w.ransomDemands604!.pending).toEqual([]);expect(ransomLetters(w)[0]!.offer).toMatchObject({outcome:'accepted'});
 expect(w.letters352!.stack).not.toContain(ransomLetters(w)[0]!.id);
 reload(w);
 expect(answerRansomDemand604(w,demand.id,true).ok).toBe(false);
});

test('a colonist held by a faction below the industrial level walks in from the edge',()=>{
 const {w,actor}=kidnapped('walk');
 expect(offerRansomDemand604(w,draws(0,0))).toBe(true);
 expect(answerRansomDemand604(w,1,true)).toEqual({ok:true});
 expect(actor.x===0||actor.z===0||actor.x===w.width-1||actor.z===w.height-1).toBe(true);
 reload(w);
});

test('without enough launchable silver the accept option is disabled and refused',()=>{
 const {w,row}=kidnapped('pod',100);
 expect(offerRansomDemand604(w,draws(0,0))).toBe(true);
 const demand=w.ransomDemands604!.pending[0]!;
 expect(ransomAcceptBlock604(w,demand.id)).toBe(`Il faut ${demand.fee} d’argent près des balises commerciales alimentées.`);
 const before=serializeWorld(w);
 expect(answerRansomDemand604(w,demand.id,true).ok).toBe(false);expect(serializeWorld(w)).toBe(before);
 expect(w.worldPawns!.owners).toContain(row);
});

test('refusing closes the letter and leaves the colonist with the faction',()=>{
 const {w,row}=kidnapped();
 expect(offerRansomDemand604(w,draws(0,0))).toBe(true);
 expect(applyCommand(w,{type:'answer-ransom',demandId:1,accept:false})).toEqual({ok:true});
 expect(w.worldPawns!.owners).toContain(row);expect(row.captivity261).toBeDefined();
 expect(ransomLetters(w)[0]!.offer).toMatchObject({outcome:'rejected'});expect(w.ransomDemands604!.pending).toEqual([]);
 reload(w);
 // A new demand may come later for the same colonist.
 expect(canFireRansomDemand604(w)).toBe(true);
});

test('the letter expires after a day, and leaves at once when the colonist is no longer held',()=>{
 const {w,row}=kidnapped();
 expect(offerRansomDemand604(w,draws(0,0))).toBe(true);
 const demand=w.ransomDemands604!.pending[0]!;
 setDeclaredSubsystemTick297(w,demand.expiresAt);advanceRansomDemands604(w);
 expect(ransomLetters(w)[0]!.offer).toMatchObject({outcome:'expired'});expect(w.ransomDemands604!.pending).toEqual([]);
 expect(w.worldPawns!.owners).toContain(row);
 const second=kidnapped();
 expect(offerRansomDemand604(second.w,draws(0,0))).toBe(true);
 // KidnappedPawnsTracker: the captor makes the colonist one of its own.
 delete second.row.captivity261;second.row.factionId=second.captor.id;
 advanceRansomDemands604(second.w);
 expect(ransomLetters(second.w)[0]!.offer).toMatchObject({outcome:'unavailable'});expect(second.w.ransomDemands604!.pending).toEqual([]);
});
