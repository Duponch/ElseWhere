import {expect,test} from 'vitest';
import {deconstructionCamp,fixtureBuilding} from './scenarios/deconstruction.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {crashlandedProfile} from '../src/sim/game-profile.ts';
import {adoptColonyEconomy} from '../src/sim/colony-economy.ts';
import {adoptFluIncidents,FLU_CHECK_INTERVAL,FLU_FIRST_CHECK} from '../src/sim/flu-incidents.ts';
import {CASSANDRA_CYCLE_START,consumeCassandraOpportunity,enableCassandraRaids,INTRO_RAID_TICK} from '../src/sim/cassandra-raids.ts';
import {injurePawn} from '../src/sim/health.ts';
import {advanceRaids} from '../src/sim/raids.ts';
import {raidColonyReach,raidEdgeCandidates,raidEntries} from '../src/sim/raid-space.ts';
import {createRaidGroup} from '../src/sim/raid-spawn.ts';
import {createMechanoidRaid,enableMechanoidRaids} from '../src/sim/mechanoid-raids.ts';
import {generateForeignWorldFactions256,completeWorldFactionRegistry256} from '../src/sim/world-faction-generation.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {isColonist} from '../src/sim/affiliation.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {RAID_FAMILY_BY_DEF_331,chooseRaidComposition331} from '../src/sim/raid-factions-331.ts';
import {chooseMechBreachComposition614} from '../src/sim/raid-breach-strategy-614.ts';
import {mechBreachVerb614} from '../src/sim/raid-breach-behavior-614.ts';
import {validBreachLord614} from '../src/sim/raid-breach-save-614.ts';
import {rockMaxHP} from '../src/sim/mining-rules.ts';
import {damageMechanoidWithBomb} from '../src/sim/mechanoid-impact.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {mechRaidGroup261} from '../src/sim/mechanical-raid-groups-261.ts';
import {mechanoidRangedProfile} from '../src/sim/mechanoid-ranged-profile.ts';
import {RAID_ARRIVAL_SCHEMA_638,mechGunBreach638} from '../src/sim/raid-arrival-638.ts';
import {NPC_MIN_MINING_SPEED_638,SAPPER_COSTS_638,SAP_EXPIRY_638,sapperBlocker638,validSap638} from '../src/sim/raid-sapper-638.ts';
import type {SettlementTile} from '../src/sim/world-settlement-placement.ts';
import type {RaidGroup} from '../src/sim/raid-state.ts';
import type {MechanoidRaidGroup} from '../src/sim/mechanoid-raid-state.ts';
import type {Tile,World} from '../src/sim/types.ts';

// A colony dug into the rock with no way out: the colonists' room is walled
// by natural sandstone on every side (no built wall, no door), on a 64 x 64
// grass map. Before schema 638 no raid on foot could arrive: the arrival
// asked for an edge cell connected to a colonist through walls and doors only.
const ROOM={x0:26,x1:34,z0:29,z1:35};
const ROCK:Tile={terrain:'rock',stone:'sandstone'};
const at=(w:World,x:number,z:number)=>z*w.width+x;
const roomEdge=(x:number,z:number)=>x>=ROOM.x0&&x<=ROOM.x1&&z>=ROOM.z0&&z<=ROOM.z1&&(x===ROOM.x0||x===ROOM.x1||z===ROOM.z0||z===ROOM.z1);
const inRoom=(c:{x:number;z:number})=>c.x>ROOM.x0&&c.x<ROOM.x1&&c.z>ROOM.z0&&c.z<ROOM.z1;
function clock(w:World,tick:number):void {
 w.tick=tick;w.fluIncidents!.nextCheck=Math.max(FLU_FIRST_CHECK,(Math.floor(tick/FLU_CHECK_INTERVAL)+1)*FLU_CHECK_INTERVAL);
 if(w.corePathBudget297)w.corePathBudget297.tick=tick;
 if(w.deterioration)w.deterioration.lastTick=tick;
 const e=w.economy;if(e){e.sampledAt=Math.floor(tick/501)*501;e.nextSampleAt=e.sampledAt+501;e.nextAdaptAt=Math.ceil((tick+1)/3000)*3000;}
}
function sealedColony(registry:boolean):World {
 const w=deconstructionCamp(3,64);
 w.scenario={id:'crashlanded',revision:1,landing:{x:16,z:16}};
 w.gameProfile=crashlandedProfile();enableCassandraRaids(w);adoptColonyEconomy(w);adoptFluIncidents(w);
 if(registry){
  // As raid-breach-fin-635.test.ts: the introduction raid is beaten off,
  // then the cycle's first opportunity is taken (an open field before the rock).
  clock(w,INTRO_RAID_TICK);advanceRaids(w);
  for(const p of w.pawns.filter(q=>q.raid))injurePawn(w,p,'brain','crush',99000);
  advanceRaids(w);expect(w.raids!.active).toBeUndefined();
  clock(w,w.raids!.cassandra!.pending[0]!);expect(w.tick).toBeGreaterThanOrEqual(CASSANDRA_CYCLE_START);
  expect(consumeCassandraOpportunity(w,w.raids!)).toBe(true);
 }
 w.pawns.filter(isColonist).forEach((p,i)=>{p.x=29+i;p.z=33;p.path=[];p.state='idle';delete p.motion;});
 for(let z=ROOM.z0;z<=ROOM.z1;z++)for(let x=ROOM.x0;x<=ROOM.x1;x++)if(roomEdge(x,z))w.tiles[at(w,x,z)]={...ROCK};
 const bed=fixtureBuilding(w,'sleeping-spot',30,31);
 w.pawns.find(isColonist)!.bedId=bed.id;
 if(registry){
  const tiles:readonly SettlementTile[]=Array.from({length:128},(_,i)=>({biome:'temperate-forest',hilliness:'flat',neighbours:[(i+127)%128,(i+1)%128]}));
  const foreign=generateForeignWorldFactions256({version:w.schemaVersion,tick:w.tick,tiles,selection:defaultWorldGenerationSettings().factions,population:3,nextFactionId:1,nextSettlementId:1,nextThingId:w.nextId,random:new WorldGenerationRandom(718)});
  if(!foreign.ok)throw Error(foreign.reason);
  const reg=completeWorldFactionRegistry256({version:w.schemaVersion,draft:foreign.draft,playerDef:'PlayerColony',name:'Colonie de contrôle',postWorldRandom:new WorldGenerationRandom(991)});
  if(!reg.ok)throw Error(reg.reason);
  w.worldFactions=reg.registry;w.nextId=foreign.nextThingId;
 }
 return w;
}
function dropRegistry(w:World):void {
 delete w.worldFactions;
 // Schema 647: the assault Lord names a faction instance, gone with the registry.
 for(const g of [w.raids?.active,...(w.raids?.extraActive261??[])])if(g)delete g.assault647;
 for(const p of w.pawns)delete p.worldAffiliation259;
 for(const m of w.mechanoids??[])delete m.worldFaction259;
 const errors=validateWorld(w);if(errors.length)throw Error(errors.join('; '));
}
const rockHp=(w:World)=>{let n=0;for(let z=ROOM.z0;z<=ROOM.z1;z++)for(let x=ROOM.x0;x<=ROOM.x1;x++){if(!roomEdge(x,z))continue;const t=w.tiles[at(w,x,z)]!;if(t.terrain==='rock')n+=rockMaxHP(t)-(t.miningDamage??0);}return n;};
const setVersion=(x:World,v:number)=>{(x as {schemaVersion:number}).schemaVersion=v;};

test('638: the colony is reached as Core\'s CanReachColony: its pawns, a touch of its buildings, the largest edge district',()=>{
 expect(RAID_ARRIVAL_SCHEMA_638).toBe(638);
 const w=deconstructionCamp(2,48);
 // A rock ridge at x = 40 splits the map: a large western district and a small eastern one.
 for(let z=0;z<w.height;z++)w.tiles[at(w,40,z)]={...ROCK};
 w.pawns.forEach((p,i)=>{p.x=10+i;p.z=10;});
 let reach=raidColonyReach(w)!;
 expect(reach[at(w,0,5)]).toBe(1);expect(reach[at(w,47,5)]).toBe(0);expect(reach[at(w,40,5)]).toBe(0);
 // Seal the colonists in rock: the west is still reached (the largest edge district).
 for(let z=8;z<=12;z++)for(let x=8;x<=14;x++)if(x===8||x===14||z===8||z===12)w.tiles[at(w,x,z)]={...ROCK};
 reach=raidColonyReach(w)!;
 expect(reach[at(w,0,5)]).toBe(1);expect(reach[at(w,11,10)]).toBe(1);expect(reach[at(w,47,5)]).toBe(0);
 // A colony building in the east, touched from its side: the east is reached too.
 fixtureBuilding(w,'wall',44,20);
 reach=raidColonyReach(w)!;
 expect(reach[at(w,47,5)]).toBe(1);
 // A building of another faction does not count.
 w.structures.at(-1)!.factionId=null;
 expect(raidColonyReach(w)![at(w,47,5)]).toBe(0);
 // Edge entry cells: never roofed (no Core tile mutator allows a roofed edge walk-in).
 const edges=raidEdgeCandidates(w)!,first=edges[0]!;
 expect(edges.every(c=>reach[at(w,c.x,c.z)]===1)).toBe(true);
 w.roofing={constructed:[at(w,first.x,first.z)],build:[],remove:[],cursor:0};
 expect(raidEdgeCandidates(w)!.some(c=>c.x===first.x&&c.z===first.z)).toBe(false);
 // No standing colonist: no arrival is planned, as before.
 for(const p of w.pawns)p.state='downed';
 expect(raidColonyReach(w)).toBeNull();
});

test('638: Cassandra\'s first raid reaches a colony dug into the rock with no way out and its raiders dig the rock',()=>{
 const w=sealedColony(false);
 const reach=raidColonyReach(w)!;
 expect(reach[at(w,30,33)]).toBe(1);expect(reach[at(w,0,0)]).toBe(1);
 const entries=raidEntries(w,7,2);
 expect(entries).not.toBeNull();expect(entries!.every(c=>!inRoom(c))).toBe(true);
 // The real storyteller transition: the introduction raid arrives on foot at the edge.
 clock(w,INTRO_RAID_TICK);advanceRaids(w);
 const group=w.raids!.active;
 expect(group).toBeDefined();
 const raiders=w.pawns.filter(p=>p.raid?.group===group!.id);
 expect(raiders.length).toBeGreaterThan(0);
 expect(raiders.every(p=>p.x===0||p.z===0||p.x===w.width-1||p.z===w.height-1)).toBe(true);
 expect(validateWorld(w)).toEqual([]);
 // JobGiver_AISapper: no route even through walls and doors, so the raiders
 // dig the rock with JobDriver_Mine (canMineMineables), from the cell before it.
 const before=rockHp(w);
 let digging=false,struck=false;
 for(let i=0;i<4000&&!(struck&&rockHp(w)<before-200);i++){
  stepWorld(w);
  const sapper=w.pawns.find(p=>p.raid?.sap638?.hitAt!==undefined);
  if(sapper&&!digging){
   digging=true;const job=sapper.raid!.sap638!;
   expect(job.interval).toBeGreaterThanOrEqual(SAP_EXPIRY_638[0]);expect(job.interval).toBeLessThanOrEqual(SAP_EXPIRY_638[1]);
   expect(roomEdge(job.x,job.z)).toBe(true);expect(Math.abs(job.post.x-job.x)+Math.abs(job.post.z-job.z)).toBe(1);
   expect(validateWorld(w)).toEqual([]);
   // Save, reload and replay agree; a schema 637 world refuses the job and the projection drops it.
   const copy=deserializeWorld(serializeWorld(w));stepWorld(w,30);stepWorld(copy,30);expect(serializeWorld(copy)).toBe(serializeWorld(w));
   const old=structuredClone(w);setVersion(old,637);
   if(sapper.raid?.sap638)expect(validSap638(old,old.pawns.find(p=>p.id===sapper.id)!,sapper.raid.sap638)).toBe(false);
   expect(()=>deserializeWorld(asOldSchema(serializeWorld(w),637))).not.toThrow();
  }
  if(digging&&rockHp(w)<before)struck=true;
  if(i%250===0)expect(validateWorld(w)).toEqual([]);
 }
 expect({digging,struck}).toEqual({digging:true,struck:true});
 // Natural rock takes the pick's 80 points a hit.
 expect((before-rockHp(w))%80).toBe(0);
 expect(validateWorld(w)).toEqual([]);
});

test('638: the sapper path crosses natural rock at Core\'s PassAllDestroyableThings costs',()=>{
 expect(SAPPER_COSTS_638).toEqual({wallBase:70,wallPerHitPoint:.2,naturalExtra:0,doorBase:50,doorPerHitPoint:.2});
 expect(NPC_MIN_MINING_SPEED_638).toBe(.6);
 const w=deconstructionCamp(1,32);
 const p=w.pawns[0]!;p.x=26;p.z=16;
 // A sealed rock cell around the colonist at (26, 16); a thin ridge to the west.
 for(let z=14;z<=18;z++)for(let x=24;x<=28;x++)if(x===24||x===28||z===14||z===18)w.tiles[at(w,x,z)]={...ROCK};
 const goals=new Set([at(w,26,16)]);
 const found=sapperBlocker638(w,{x:2,z:16},goals)!;
 expect(found.rock).toEqual({x:24,z:16});expect(found.before).toEqual({x:23,z:16});
 // A built wooden wall in front of the rock is the first blocker instead.
 const wall=fixtureBuilding(w,'wall',23,16);Object.assign(wall,{material:'wood'});
 for(let z=0;z<w.height;z++)if(z!==16)w.tiles[at(w,23,z)]={...ROCK};
 const second=sapperBlocker638(w,{x:2,z:16},goals)!;
 expect(second.structure?.id).toBe(wall.id);expect(second.before).toEqual({x:22,z:16});
 // Identical when recomputed.
 expect(sapperBlocker638(w,{x:2,z:16},goals)).toEqual(second);
});

/** A raid of a human family whose ResolveRaidStrategy drew a breach, arriving at the sealed colony. */
function tribalBreach():{w:World;group:RaidGroup} {
 const base=sealedColony(true);
 const faction=base.worldFactions!.factions.find(f=>RAID_FAMILY_BY_DEF_331[f.def]==='tribe');
 if(!faction)throw Error('No tribe in the registry');
 for(let seed=1;seed<=600;seed++){
  const w=structuredClone(base),random={rng:seed*40503+11};
  const composition=chooseRaidComposition331(2000,'tribe',random);
  if(!composition.roster.length)continue;
  const sites=raidEntries(w,seed,composition.roster.length,{x:0,z:0});if(!sites)throw Error('No entry into the sealed colony');
  const group=createRaidGroup(w,{count:sites.length,sites,random,composition,recompose333:(b,r)=>chooseRaidComposition331(b,'tribe',r),faction331:{factionId:faction.id,family:'tribe'}});
  if(!group?.breach614)continue;
  dropRegistry(w);
  return {w,group};
 }
 throw Error('No tribal breach strategy drawn');
}

test('638: a tribal breach raid arrives at the sealed colony and its breachers cut the rock; save, reload and replay agree',()=>{
 const {w,group}=tribalBreach();
 const before=rockHp(w);
 let rockTarget=false,saved=false;
 for(let i=0;i<3500&&!(saved&&rockHp(w)<before);i++){
  stepWorld(w);
  if(group.breach614!.targetId!==null&&group.breach614!.targetId<0)rockTarget=true;
  if(!saved&&rockHp(w)<before){
   saved=true;expect(validateWorld(w)).toEqual([]);
   const copy=deserializeWorld(serializeWorld(w));stepWorld(w,40);stepWorld(copy,40);expect(serializeWorld(copy)).toBe(serializeWorld(w));
  }
  if(i%250===0)expect(validateWorld(w)).toEqual([]);
 }
 expect({rockTarget,saved}).toEqual({rockTarget:true,saved:true});
 expect(rockHp(w)).toBeLessThan(before);
});

test('638: without its termite, a mechanoid breach raid\'s gunners fire their bursts at the rock wall',()=>{
 // Core: FindVerbToUseForBreaching gives a lancer, a pikeman or a centipede
 // its gun (no destroyer verb): pawnsRangedGeneral, who breach when nobody
 // holds a destroyer. A centipede burner's inferno cannon is a Flame verb.
 const w=sealedColony(true);
 expect(enableMechanoidRaids(w)).toBe(true);
 const composition=chooseMechBreachComposition614(5000,{rng:308})!;
 expect(composition.roster).toContain('centipede-blaster');
 let group:MechanoidRaidGroup|null=null;
 for(let seed=1;seed<40&&!group;seed++){const sites=raidEntries(w,seed,composition.roster.length,{x:w.width-1,z:0});if(sites)group=createMechanoidRaid(w,composition,{rng:50},sites,false,{smart:false});}
 if(!group)throw Error('No mechanoid breach raid into the sealed colony');
 dropRegistry(w);
 const termite=w.mechanoids!.find(m=>m.id===group!.members[0])!;
 expect(termite.mechKind).toBe('termite');
 expect(mechBreachVerb614({...termite,mechKind:'centipede-burner'})?.flame).toBe(true);
 expect(mechBreachVerb614({...termite,mechKind:'lancer'})).toMatchObject({kind:'ranged'});
 expect(mechBreachVerb614({...termite,mechKind:'scyther'})).toBeUndefined();
 for(let k=0;k<40&&termite.state!=='dead';k++)damageMechanoidWithBomb(w,termite,effectiveCore297(w),200,1);
 expect(termite.state).toBe('dead');
 const before=rockHp(w);
 let bursting=false,fired=false,breachers=false;
 for(let i=0;i<3000&&!(bursting&&fired&&rockHp(w)<before);i++){
  stepWorld(w);
  const lord=mechRaidGroup261(w,group.id)?.breach614;if(!lord)break;
  if(lord.duties.some(d=>d.kind==='breach'&&w.mechanoids!.find(m=>m.id===d.id)?.mechKind!=='termite'))breachers=true;
  if(w.projectiles?.some(q=>q.flight.launcherKey.startsWith('mech:')&&q.flight.intendedKey?.startsWith('rock:')))fired=true;
  const duty=lord.duties.find(d=>d.shot?.shots!==undefined);
  if(duty&&!bursting){
   bursting=true;
   const m=w.mechanoids!.find(x=>x.id===duty.id)!;
   expect(duty.shot!.shots).toBeLessThanOrEqual(mechanoidRangedProfile(m.mechKind)!.burst!.shots-1);
   expect(validateWorld(w)).toEqual([]);
   const copy=deserializeWorld(serializeWorld(w));stepWorld(w,20);stepWorld(copy,20);expect(serializeWorld(copy)).toBe(serializeWorld(w));
   // A schema 637 world refuses the burst; the projection drops it and loads.
   const l2=mechRaidGroup261(w,group.id)!.breach614!;
   if(l2.duties.some(d=>d.shot?.shots!==undefined)){
    const old=structuredClone(w);setVersion(old,637);
    expect(validBreachLord614(old,structuredClone(l2),group.members)).toBe(false);
    expect(mechGunBreach638(637)).toBe(false);
   }
   expect(()=>deserializeWorld(asOldSchema(serializeWorld(w),637))).not.toThrow();
  }
  if(i%250===0)expect(validateWorld(w)).toEqual([]);
 }
 expect({breachers,fired,bursting}).toEqual({breachers:true,fired:true,bursting:true});
 for(let i=0;i<800&&rockHp(w)>=before;i++)stepWorld(w);
 expect(rockHp(w)).toBeLessThan(before);
 expect(validateWorld(w)).toEqual([]);
});
