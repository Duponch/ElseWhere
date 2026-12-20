import {expect,test} from 'vitest';
import {deconstructionCamp,fixtureBuilding} from './scenarios/deconstruction.ts';
import {crashlandedProfile} from '../src/sim/game-profile.ts';
import {adoptColonyEconomy} from '../src/sim/colony-economy.ts';
import {adoptFluIncidents,FLU_CHECK_INTERVAL,FLU_FIRST_CHECK} from '../src/sim/flu-incidents.ts';
import {CASSANDRA_CYCLE_START,consumeCassandraOpportunity,enableCassandraRaids,INTRO_RAID_TICK} from '../src/sim/cassandra-raids.ts';
import {advanceRaids} from '../src/sim/raids.ts';
import {injurePawn} from '../src/sim/health.ts';
import {raidEntries} from '../src/sim/raid-space.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {createRaidGroup} from '../src/sim/raid-spawn.ts';
import {createMechanoidRaid,enableMechanoidRaids} from '../src/sim/mechanoid-raids.ts';
import {validComposition} from '../src/sim/raid-save.ts';
import {choosePirateComposition571,PIRATE_MAKERS_571,pirateRoleCost571} from '../src/sim/pirate-raids-571.ts';
import {validMechanoidComposition} from '../src/sim/mechanoid-raid-composition.ts';
import {generateForeignWorldFactions256,completeWorldFactionRegistry256} from '../src/sim/world-faction-generation.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {isColonist} from '../src/sim/affiliation.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {structureMaxHp} from '../src/sim/thing-damage-rules.ts';
import {
 breachPath614,breachPointsFactor614,breachSelectionWeight614,captureBreachMap614,findBuildingToBreach614,minGoodBreachers614,
 newBreachLord614,planBreach614,breachGrids614,assignBreachDuties614,breachPathCosts635,
} from '../src/sim/raid-breach-614.ts';
import {
 breachAdjustedPoints614,chooseMechBreachComposition614,choosePirateBreachComposition614,humanBreachWeight614,humanStrategyFromTicket614,
} from '../src/sim/raid-breach-strategy-614.ts';
import {validTrash581} from '../src/sim/raid-trash-save-581.ts';
import type {SettlementTile} from '../src/sim/world-settlement-placement.ts';
import type {RaidGroup} from '../src/sim/raid-state.ts';
import type {MechanoidRaidGroup} from '../src/sim/mechanoid-raid-state.ts';
import {SCHEMA_VERSION,type Structure,type World} from '../src/sim/types.ts';

// Declared fixture as storyteller-fidelity-341: a Cassandra colony on a
// 64 x 64 grass map whose introductory raid came and ended, then the real
// default world faction registry for the births of a pirate raid (dropped
// after the births, see dropRegistry). Its three colonists are shut in a
// walled room with an owned sleeping spot (RandomRaidDest's first choice).
const ROOM={x0:26,x1:34,z0:29,z1:35};
function clock(w:World,tick:number):void {
 w.tick=tick;w.fluIncidents!.nextCheck=Math.max(FLU_FIRST_CHECK,(Math.floor(tick/FLU_CHECK_INTERVAL)+1)*FLU_CHECK_INTERVAL);
 if(w.corePathBudget297)w.corePathBudget297.tick=tick;
 if(w.deterioration)w.deterioration.lastTick=tick;
 const e=w.economy;if(e){e.sampledAt=Math.floor(tick/501)*501;e.nextSampleAt=e.sampledAt+501;e.nextAdaptAt=Math.ceil((tick+1)/3000)*3000;}
}
function walledColony(material:'wood'|'steel'='wood'):{w:World;bed:Structure} {
 const w=deconstructionCamp(3,64);
 w.scenario={id:'crashlanded',revision:1,landing:{x:16,z:16}};
 w.gameProfile=crashlandedProfile();enableCassandraRaids(w);adoptColonyEconomy(w);adoptFluIncidents(w);
 clock(w,INTRO_RAID_TICK);advanceRaids(w);
 for(const p of w.pawns.filter(q=>q.raid))injurePawn(w,p,'brain','crush',99000);
 advanceRaids(w);expect(w.raids!.active).toBeUndefined();
 clock(w,w.raids!.cassandra!.pending[0]!);expect(w.tick).toBeGreaterThanOrEqual(CASSANDRA_CYCLE_START);
 expect(consumeCassandraOpportunity(w,w.raids!)).toBe(true);
 w.pawns.filter(isColonist).forEach((p,i)=>{p.x=29+i;p.z=33;p.path=[];p.state='idle';delete p.motion;});
 for(let x=ROOM.x0;x<=ROOM.x1;x++)for(const z of [ROOM.z0,ROOM.z1])Object.assign(fixtureBuilding(w,'wall',x,z),{material});
 for(let z=ROOM.z0+1;z<ROOM.z1;z++)for(const x of [ROOM.x0,ROOM.x1])Object.assign(fixtureBuilding(w,'wall',x,z),{material});
 const bed=fixtureBuilding(w,'sleeping-spot',30,31);
 w.pawns.find(isColonist)!.bedId=bed.id;
 const tiles:readonly SettlementTile[]=Array.from({length:128},(_,i)=>({biome:'temperate-forest',hilliness:'flat',neighbours:[(i+127)%128,(i+1)%128]}));
 const foreign=generateForeignWorldFactions256({version:w.schemaVersion,tick:w.tick,tiles,selection:defaultWorldGenerationSettings().factions,population:3,nextFactionId:1,nextSettlementId:1,nextThingId:w.nextId,random:new WorldGenerationRandom(718)});
 if(!foreign.ok)throw Error(foreign.reason);
 const registry=completeWorldFactionRegistry256({version:w.schemaVersion,draft:foreign.draft,playerDef:'PlayerColony',name:'Colonie de contrôle',postWorldRandom:new WorldGenerationRandom(991)});
 if(!registry.ok)throw Error(registry.reason);
 w.worldFactions=registry.registry;w.nextId=foreign.nextThingId;
 return {w,bed};
}
/** This small test map has no geographic campaign: the registry served the
 * births only, and the people and machines keep no faction instance (as
 * raid-trash-582's colony). */
function dropRegistry(w:World):void {
 delete w.worldFactions;
 // Schema 647: the assault Lord names a faction instance, gone with the registry.
 for(const g of [w.raids?.active,...(w.raids?.extraActive261??[])])if(g)delete g.assault647;
 for(const p of w.pawns)delete p.worldAffiliation259;
 for(const m of w.mechanoids??[])delete m.worldFaction259;
 const errors=validateWorld(w);if(errors.length)throw Error(errors.join('; '));
}
const pirateFaction=(w:World)=>w.worldFactions!.factions.find(f=>f.def==='Pirate')!;
const insideRoom=(c:{x:number;z:number})=>c.x>ROOM.x0&&c.x<ROOM.x1&&c.z>ROOM.z0&&c.z<ROOM.z1;
const roomWall=(s:Structure)=>s.kind==='wall'&&s.x>=ROOM.x0&&s.x<=ROOM.x1&&s.z>=ROOM.z0&&s.z<=ROOM.z1;

/** A Cassandra pirate raid whose ResolveRaidStrategy drew a breach. */
function pirateBreach(points:number,smart?:boolean):{w:World;group:RaidGroup} {
 const {w:base}=walledColony();
 for(let seed=1;seed<=400;seed++){
  const w=structuredClone(base),random={rng:seed*40503+11},composition=choosePirateComposition571(points,random);
  if(!composition.roster.length)continue;
  const sites=raidEntries(w,seed,composition.roster.length,{x:0,z:0});if(!sites)continue;
  const group=createRaidGroup(w,{count:sites.length,sites,random,composition,recompose333:(b,r)=>choosePirateComposition571(b,r),faction331:{factionId:pirateFaction(w).id,family:'pirate'}});
  if(!group?.breach614||smart!==undefined&&group.breach614.smart!==smart)continue;
  dropRegistry(w);
  return {w,group};
 }
 throw Error('No breach strategy drawn');
}

test('614: the breach strategies weigh and adjust points as BreachingBase; only a faction with a good breacher draws them',()=>{
 // selectionWeightPerPointsCurve (700,0)(2000,0.6), the Mechanoid's (700,0)(1000,0.25).
 expect(breachSelectionWeight614(700,false)).toBe(0);expect(breachSelectionWeight614(2000,false)).toBeCloseTo(.6,6);
 expect(breachSelectionWeight614(1350,false)).toBeCloseTo(.3,6);expect(breachSelectionWeight614(5000,false)).toBeCloseTo(.6,6);
 expect(breachSelectionWeight614(1000,true)).toBeCloseTo(.25,6);expect(breachSelectionWeight614(850,true)).toBeCloseTo(.125,6);
 // pointsFactorCurve (100,1)(1000,0.7)(5000,0.5) then 1.05 x MinimumPoints.
 expect(breachPointsFactor614(100)).toBe(1);expect(breachPointsFactor614(1000)).toBeCloseTo(.7,6);expect(breachPointsFactor614(5000)).toBeCloseTo(.5,6);
 expect(breachAdjustedPoints614(2000,false)).toBeCloseTo(2000*(.7-.2*1000/4000),3);
 expect(breachAdjustedPoints614(40,false)).toBeCloseTo(73.5,4);expect(breachAdjustedPoints614(40,true)).toBeCloseTo(115.5,4);
 // MinRequiredPawnsForPoints: one machine; people (0,1)(200,1)(1000,3)(4000,4).
 expect([100,600,1000,2500,4000].map(p=>minGoodBreachers614(p,false))).toEqual([1,2,3,4,4]);
 expect(minGoodBreachers614(5000,true)).toBe(1);
 // CanUseWith: the pirates' makers have Grenadier_Destructive; since schema
 // 622 the tribal breach maker and the outlanders' grenadiers count too.
 expect(humanBreachWeight614(614,'pirate',2000)).toBeCloseTo(.6,6);
 expect(humanBreachWeight614(614,'tribe',2000)).toBeCloseTo(.6,6);expect(humanBreachWeight614(614,'outlander',2000)).toBeCloseTo(.6,6);
 expect(humanBreachWeight614(613,'pirate',2000)).toBe(0);expect(humanBreachWeight614(614,'pirate',69)).toBe(0);
 // The ticket keeps the earlier order (staged, immediate, smart) before both breaches.
 expect(['staged','immediate','smart','breach','breach-smart'].map((_,i)=>humanStrategyFromTicket614([.5,1.5,2.2,2.6,3.4][i]!,.5,.6))).toEqual(['staged','immediate','smart','breach','breach-smart']);
 expect(humanStrategyFromTicket614(2.4,.5,0)).toBe('smart');
});

test('614: a breach raid has its required breachers first and a valid Core roster',()=>{
 let rosters=0;
 for(const budget of [560,700,1400,2500,4000])for(let seed=1;seed<=60;seed++){
  const c=choosePirateBreachComposition614(budget,{rng:seed*7919+budget});
  const need=minGoodBreachers614(budget,false);
  expect(c.roster.slice(0,need)).toEqual(Array(need).fill('grenadier-destructive'));
  expect(PIRATE_MAKERS_571[c.group571!].options.some(o=>o.kind==='grenadier-destructive')).toBe(true);
  expect(c.roster.reduce((n,r)=>n+pirateRoleCost571(r),0)).toBeLessThanOrEqual(budget);
  expect(validComposition(c,c.roster.length,SCHEMA_VERSION,true,true)).toBe(true);rosters++;
 }
 expect(rosters).toBe(300);
 for(const points of [800,1500,3000])for(let seed=1;seed<=30;seed++){
  const c=chooseMechBreachComposition614(points,{rng:seed*131+points})!;
  expect(c.roster[0]).toBe('termite');expect(validMechanoidComposition(c,true,SCHEMA_VERSION)).toBe(true);
 }
});

test('614: the Lord draws one breach path through the room wall and breaches the wall it reaches first',()=>{
 const {w,bed}=walledColony();
 const m=captureBreachMap614(w),lord=newBreachLord614(false);
 let draws=0;const values=[.3,.1,.7,.2,.9,.4,.6,.8,.05,.5];
 planBreach614(m,lord,{x:1,z:0},4,()=>values[draws++%values.length]!);
 // RandomRaidDest: the owned bed, reachable when passing every destroyable thing.
 expect(lord.dest).toEqual({x:bed.x,z:bed.z});expect(lord.preferMelee).toBe(true);
 expect(lord.radius).toBe(1);expect(lord.margin).toBe(2);
 const path=lord.path;expect(path[0]).toBe(0*w.width+1);expect(path.at(-1)).toBe(bed.z*w.width+bed.x);
 for(let i=1;i<path.length;i++){const a=path[i-1]!,b=path[i]!;expect(Math.max(Math.abs(a%w.width-b%w.width),Math.abs(Math.floor(a/w.width)-Math.floor(b/w.width)))).toBe(1);}
 // It crosses the room's walls once: one destroyable wall rather than a detour.
 const walls=path.filter(i=>m.solid[i]);expect(walls.length).toBe(1);
 // Recomputing is identical (no hidden state); the widened grids hold the path.
 expect(breachPath614(m,lord.start!,lord.dest!,lord.perlinSeed,undefined,breachPathCosts635(w))).toEqual(path);
 const {breach,walk}=breachGrids614(w,lord);expect(path.every(i=>breach[i]&&walk[i])).toBe(true);
 expect(walk.reduce((n,v)=>n+v,0)).toBeGreaterThan(breach.reduce((n,v)=>n+v,0));
 // FindBuildingToBreach: a room wall in the breach grid next to the path.
 const target=findBuildingToBreach614(m,lord)! as Structure;
 expect(roomWall(target)).toBe(true);expect(breach[target.z*w.width+target.x]).toBe(1);
 // Duties: with an escort the destructive pawns breach; without one the first escorts.
 assignBreachDuties614(lord,[{id:1,role:'ranged-destructive',range:12.9,rangedWeapon:true},{id:2,role:'ranged-destructive',range:12.9,rangedWeapon:true}],()=>.5);
 expect(lord.duties.map(d=>d.kind)).toEqual(['escort','breach']);expect(lord.duties[0]).toMatchObject({escortee:2});
 expect(lord.duties[0]!.radius).toBeGreaterThanOrEqual(15);expect(lord.duties[0]!.radius).toBeLessThanOrEqual(19);
 assignBreachDuties614(lord,[{id:1,role:'ranged-destructive',range:12.9,rangedWeapon:true},{id:2,role:'escort',range:0,rangedWeapon:false},{id:3,role:'lost',range:0,rangedWeapon:false}],()=>.5);
 expect(lord.duties.map(d=>d.kind)).toEqual(['breach','escort','assault']);
 expect(lord.maxRange).toBe(12);
});

test('614: pirate grenadiers blow a hole in the wall on their path, then the raiders storm the room',()=>{
 const {w,group}=pirateBreach(2000);
 expect(group.deadline).toBeGreaterThanOrEqual(group.startedAt+3300);expect(group.deadline).toBeLessThanOrEqual(group.startedAt+3800);
 expect(group.arrival333?.mode).toBe('edge-walk-in');expect(group.stage330).toBeUndefined();
 const roster=group.composition!.roster;
 expect(roster.slice(0,minGoodBreachers614(group.composition!.budget,false))).toEqual(Array(minGoodBreachers614(group.composition!.budget,false)).fill('grenadier-destructive'));
 expect(w.events.at(-1)!.message).toContain('perceront vos murs');
 expect(validateWorld(w)).toEqual([]);
 const walls=()=>w.structures.filter(roomWall);
 const wallsBefore=walls().length,hp=()=>walls().reduce((n,s)=>n+structureMaxHp(s)-(s.damage??0),0),hpBefore=hp();
 let breached=false,thrown=false,resumed=false,inside=false,fought=false,planned='';
 for(let i=0;i<3000&&!(inside&&fought);i++){
  stepWorld(w);
  const lord=group.breach614!;
  if(lord.dest&&!planned)planned=JSON.stringify(lord.path);
  if(w.pawns.some(p=>p.raid?.group===group.id&&p.raid.trash581?.giver==='breach614'&&p.raid.trash581.act==='throw'))thrown=true;
  if(!breached&&(walls().length<wallsBefore||hp()<hpBefore))breached=true;
  if(thrown&&!resumed&&w.pawns.some(p=>p.raid?.trash581?.giver==='breach614'&&p.raid.trash581.stanceCore!==undefined)){
   // Save and reload in the middle of the breach: the continuation is exact.
   resumed=true;expect(validateWorld(w)).toEqual([]);
   const copy=deserializeWorld(serializeWorld(w));stepWorld(w,40);stepWorld(copy,40);expect(serializeWorld(copy)).toBe(serializeWorld(w));
  }
  const raiders=w.pawns.filter(p=>p.raid?.group===group.id&&p.state!=='dead'&&p.state!=='downed');
  if(raiders.some(p=>insideRoom(p)))inside=true;
  if(raiders.some(p=>p.tactics?.targetId!=null&&w.pawns.some(q=>q.id===p.tactics!.targetId&&isColonist(q))))fought=true;
  if(i%250===0)expect(validateWorld(w)).toEqual([]);
 }
 expect(planned).not.toBe('');expect(thrown).toBe(true);expect(breached).toBe(true);expect(resumed).toBe(true);
 // The opened walls stay damaged or destroyed.
 expect(walls().length<wallsBefore||hp()<hpBefore).toBe(true);
 expect(inside||fought).toBe(true);
 expect(validateWorld(w)).toEqual([]);
});

test('614: a breaching termite walks to a firing position and shells a wall on the path; its escorts follow it',()=>{
 const {w}=walledColony('steel');
 expect(enableMechanoidRaids(w)).toBe(true);
 let group:MechanoidRaidGroup|null=null;
 const composition=chooseMechBreachComposition614(1500,{rng:77})!;
 expect(composition.roster[0]).toBe('termite');
 for(let seed=1;seed<40&&!group;seed++){const sites=raidEntries(w,seed,composition.roster.length,{x:w.width-1,z:0});if(sites)group=createMechanoidRaid(w,composition,{rng:50},sites,false,{smart:false});}
 if(!group)throw Error('No mechanoid breach raid');
 dropRegistry(w);
 expect(group.phase).toBe('assault');expect(group.stage.delayCore).toBe(0);
 expect(w.events.at(-1)!.message).toContain('perceront vos murs');
 expect(validateWorld(w)).toEqual([]);
 const termite=w.mechanoids!.find(m=>m.id===group!.members[0])!;
 let shelled=false,resumed=false,escorted=false,posted=false;
 for(let i=0;i<2500&&!shelled;i++){
  stepWorld(w);
  const lord=group.breach614!,duty=lord.duties.find(d=>d.id===termite.id);
  if(duty?.kind==='breach'&&duty.target?.post&&termite.x===duty.target.post.x&&termite.z===duty.target.post.z)posted=true;
  if(lord.duties.some(d=>d.kind==='escort'&&d.escortee===termite.id))escorted=true;
  if(duty?.shot&&!resumed){
   resumed=true;expect(validateWorld(w)).toEqual([]);
   const copy=deserializeWorld(serializeWorld(w));stepWorld(w,20);stepWorld(copy,20);expect(serializeWorld(copy)).toBe(serializeWorld(w));
  }
  const s=duty?.target&&w.structures.find(x=>x.id===duty.target!.id);
  if(w.projectiles?.some(q=>q.flight.launcherKey===`mech:${termite.id}`&&s&&q.flight.intendedKey===`structure:${s.id}`)||w.bombWaves?.some(b=>b.instigatorKey===`mech:${termite.id}`))shelled=true;
  if(i%250===0)expect(validateWorld(w)).toEqual([]);
 }
 expect({posted,resumed,shelled}).toEqual({posted:true,resumed:true,shelled:true});
 if(composition.roster.length>1)expect(escorted).toBe(true);
 // The shell lands on the room wall the Lord chose (or its forced miss nearby).
 expect(roomWall(w.structures.find(x=>x.id===group!.breach614!.targetId)!)).toBe(true);
 const damaged=()=>w.structures.filter(roomWall).some(x=>(x.damage??0)>0)||w.structures.filter(roomWall).length<2*(ROOM.x1-ROOM.x0+1)+2*(ROOM.z1-ROOM.z0-1);
 for(let i=0;i<600&&!damaged();i++)stepWorld(w);
 expect(damaged()).toBe(true);
 expect(validateWorld(w)).toEqual([]);
});

test('614: a breach Lord and a breaching job are refused below schema 614 and stripped by the old-schema projection',()=>{
 const {w,group}=pirateBreach(2000);
 for(let i=0;i<400&&!w.pawns.some(p=>p.raid?.trash581?.giver==='breach614');i++)stepWorld(w);
 const raider=w.pawns.find(p=>p.raid?.trash581?.giver==='breach614');
 expect(raider).toBeDefined();
 expect(validateWorld(w)).toEqual([]);
 const json=serializeWorld(w);
 // A 613 save cannot hold the Lord (its group keys) nor the job's giver.
 const raw=JSON.parse(asOldSchema(json,613)) as World;
 expect((raw.raids!.active as RaidGroup|undefined)?.breach614).toBeUndefined();
 const forged=JSON.parse(asOldSchema(json,613)) as World;
 (forged.raids!.active as RaidGroup).breach614=structuredClone(group.breach614);
 expect(()=>deserializeWorld(JSON.stringify(forged))).toThrow(/raid/i);
 const job=structuredClone(raider!.raid!.trash581!);
 // The same job read by a schema 613 world, and a 613 save holding it.
 const old=structuredClone(w);(old as {schemaVersion:number}).schemaVersion=613;
 expect(validTrash581(old,old.pawns.find(p=>p.id===raider!.id)!,job)).toBe(false);
 const forgedJob=JSON.parse(asOldSchema(json,613)) as World;
 forgedJob.pawns.find(p=>p.id===raider!.id)!.raid!.trash581=job;
 expect(()=>deserializeWorld(JSON.stringify(forgedJob))).toThrow();
 // Without them, the 613 projection loads and migrates.
 expect(()=>deserializeWorld(asOldSchema(json,613))).not.toThrow();
 expect(validTrash581(w,raider!,job)).toBe(true);
 // The interval is the breaching one, 120..300.
 expect(validTrash581(w,raider!,{...job,interval:450})).toBe(false);
});
