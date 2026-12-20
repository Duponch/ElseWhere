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
import {choosePirateComposition571} from '../src/sim/pirate-raids-571.ts';
import {generateForeignWorldFactions256,completeWorldFactionRegistry256} from '../src/sim/world-faction-generation.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {isColonist} from '../src/sim/affiliation.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {RAID_FAMILY_BY_DEF_331,chooseRaidComposition331,type RaidFamily331} from '../src/sim/raid-factions-331.ts';
import {breachPath614,breachPathCosts635,captureBreachMap614,type BreachLord614} from '../src/sim/raid-breach-614.ts';
import {chooseMechBreachComposition614} from '../src/sim/raid-breach-strategy-614.ts';
import {mechFightsFirst614,mechHarmedBreach635} from '../src/sim/raid-breach-behavior-614.ts';
import {validTrash581} from '../src/sim/raid-trash-save-581.ts';
import {validBreachLord614} from '../src/sim/raid-breach-save-614.ts';
import {
 DANGEROUS_ROOM_COST_635,HARMED_FIGHT_RADIUS_635,HARMED_RECENTLY_CORE_635,breachDirectCosts635,dangerousRoomCosts635,mechHarmedRecently635,
 naturalRockPathCost635,noteMechHarm635,randomCellNear635,rockBreachId635,rockBreach635,
} from '../src/sim/raid-breach-635.ts';
import {rockMaxHP} from '../src/sim/mining-rules.ts';
import {damageMechanoidWithBomb} from '../src/sim/mechanoid-impact.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {captureWorldShotGrid} from '../src/sim/combat-world.ts';
import type {SettlementTile} from '../src/sim/world-settlement-placement.ts';
import type {RaidGroup} from '../src/sim/raid-state.ts';
import type {MechanoidRaidGroup} from '../src/sim/mechanoid-raid-state.ts';
import type {Tile,World} from '../src/sim/types.ts';
import {mechRaidGroup261} from '../src/sim/mechanical-raid-groups-261.ts';

// The fixture of raid-breach-614.test.ts, with the colonists' room walled by
// natural rock instead of built walls: a Cassandra colony on a 64 x 64 grass
// map, three colonists inside with an owned sleeping spot, the real world
// faction registry for the births of a raid (dropped after them).
const ROOM={x0:26,x1:34,z0:29,z1:35};
const ROCK:Tile={terrain:'rock',stone:'sandstone'};
const GATE={x:30,z:35};
function clock(w:World,tick:number):void {
 w.tick=tick;w.fluIncidents!.nextCheck=Math.max(FLU_FIRST_CHECK,(Math.floor(tick/FLU_CHECK_INTERVAL)+1)*FLU_CHECK_INTERVAL);
 if(w.corePathBudget297)w.corePathBudget297.tick=tick;
 if(w.deterioration)w.deterioration.lastTick=tick;
 const e=w.economy;if(e){e.sampledAt=Math.floor(tick/501)*501;e.nextSampleAt=e.sampledAt+501;e.nextAdaptAt=Math.ceil((tick+1)/3000)*3000;}
}
const roomEdge=(x:number,z:number)=>x>=ROOM.x0&&x<=ROOM.x1&&z>=ROOM.z0&&z<=ROOM.z1&&(x===ROOM.x0||x===ROOM.x1||z===ROOM.z0||z===ROOM.z1);
function rockColony():World {
 const w=deconstructionCamp(3,64);
 w.scenario={id:'crashlanded',revision:1,landing:{x:16,z:16}};
 w.gameProfile=crashlandedProfile();enableCassandraRaids(w);adoptColonyEconomy(w);adoptFluIncidents(w);
 clock(w,INTRO_RAID_TICK);advanceRaids(w);
 for(const p of w.pawns.filter(q=>q.raid))injurePawn(w,p,'brain','crush',99000);
 advanceRaids(w);expect(w.raids!.active).toBeUndefined();
 clock(w,w.raids!.cassandra!.pending[0]!);expect(w.tick).toBeGreaterThanOrEqual(CASSANDRA_CYCLE_START);
 expect(consumeCassandraOpportunity(w,w.raids!)).toBe(true);
 w.pawns.filter(isColonist).forEach((p,i)=>{p.x=29+i;p.z=33;p.path=[];p.state='idle';delete p.motion;});
 for(let z=ROOM.z0;z<=ROOM.z1;z++)for(let x=ROOM.x0;x<=ROOM.x1;x++)if(roomEdge(x,z)&&!(x===GATE.x&&z===GATE.z))w.tiles[z*w.width+x]={...ROCK};
 // One built wall on the far (north) face keeps the colony reachable for the
 // arrival (raidColonyReach ignores breachable barriers, not rock).
 Object.assign(fixtureBuilding(w,'wall',GATE.x,GATE.z),{material:'wood'});
 const bed=fixtureBuilding(w,'sleeping-spot',30,31);
 w.pawns.find(isColonist)!.bedId=bed.id;
 const tiles:readonly SettlementTile[]=Array.from({length:128},(_,i)=>({biome:'temperate-forest',hilliness:'flat',neighbours:[(i+127)%128,(i+1)%128]}));
 const foreign=generateForeignWorldFactions256({version:w.schemaVersion,tick:w.tick,tiles,selection:defaultWorldGenerationSettings().factions,population:3,nextFactionId:1,nextSettlementId:1,nextThingId:w.nextId,random:new WorldGenerationRandom(718)});
 if(!foreign.ok)throw Error(foreign.reason);
 const registry=completeWorldFactionRegistry256({version:w.schemaVersion,draft:foreign.draft,playerDef:'PlayerColony',name:'Colonie de contrôle',postWorldRandom:new WorldGenerationRandom(991)});
 if(!registry.ok)throw Error(registry.reason);
 w.worldFactions=registry.registry;w.nextId=foreign.nextThingId;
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
/** A Cassandra raid of a human family whose ResolveRaidStrategy drew a breach. */
function humanBreach(family:RaidFamily331,points:number):{w:World;group:RaidGroup} {
 const base=rockColony();
 const faction=base.worldFactions!.factions.find(f=>RAID_FAMILY_BY_DEF_331[f.def]===family);
 if(!faction)throw Error(`No ${family} faction in the registry`);
 for(let seed=1;seed<=600;seed++){
  const w=structuredClone(base),random={rng:seed*40503+11};
  const composition=family==='pirate'?choosePirateComposition571(points,random):chooseRaidComposition331(points,family,random);
  if(!composition.roster.length)continue;
  const sites=raidEntries(w,seed,composition.roster.length,{x:0,z:0});if(!sites)continue;
  const group=createRaidGroup(w,{count:sites.length,sites,random,composition,recompose333:(b,r)=>family==='pirate'?choosePirateComposition571(b,r):chooseRaidComposition331(b,family,r),faction331:{factionId:faction.id,family}});
  if(!group?.breach614)continue;
  dropRegistry(w);
  return {w,group};
 }
 throw Error(`No ${family} breach strategy drawn`);
}
const rockHp=(w:World)=>{let n=0;for(let z=ROOM.z0;z<=ROOM.z1;z++)for(let x=ROOM.x0;x<=ROOM.x1;x++){if(!roomEdge(x,z)||x===GATE.x&&z===GATE.z)continue;const t=w.tiles[z*w.width+x]!;if(t.terrain==='rock')n+=rockMaxHP(t)-(t.miningDamage??0);}return n;};
const setVersion=(x:World,v:number)=>{(x as {schemaVersion:number}).schemaVersion=v;};

test('635: the breach path costs of natural rock, walkable cells and dangerous rooms are Core\'s',()=>{
 // CostForCell 20 + RoundToInt(hp x 0.015) (banker's rounding of the float),
 // then the custom offset (ushort)(20 + hp x 0.015) and the natural wall extra 20.
 expect(naturalRockPathCost635(900)).toBe(20+14+33+20);// granite: 13.5 rounds to even 14
 expect(naturalRockPathCost635(400)).toBe(20+6+26+20);// sandstone
 expect(naturalRockPathCost635(450)).toBe(20+7+26+20);// marble: 6.75
 expect(DANGEROUS_ROOM_COST_635).toBe(600);
 expect([HARMED_RECENTLY_CORE_635,HARMED_FIGHT_RADIUS_635]).toEqual([600,65]);
 // pathGridDirect: shallow water costs its Core path cost, 30.
 const w=deconstructionCamp(0,32),at=(x:number,z:number)=>z*w.width+x;
 w.tiles[at(5,5)]={terrain:'water-shallow'};
 const direct=breachDirectCosts635(w);
 expect(direct(at(5,5))).toBe(30);
 // A rock target's id is the negative cell index, never a structure's.
 w.tiles[at(3,3)]={...ROCK};
 expect(rockBreachId635(at(3,3))).toBe(-(at(3,3)+1));expect(rockBreach635(w,at(3,3))).toMatchObject({x:3,z:3,id:-(at(3,3)+1)});
 expect(rockBreach635(w,at(4,3))).toBeUndefined();
 // Fog-free: no room cost at all.
 expect(dangerousRoomCosts635(w)).toBeUndefined();
});

test('635: the breach path crosses natural rock and goes around costly ground',()=>{
 const w=deconstructionCamp(0,32),at=(x:number,z:number)=>z*w.width+x;
 for(const p of w.pawns)p.x=0;
 // A rock ridge across the whole map: the path crosses it once.
 for(let z=0;z<w.height;z++)w.tiles[at(16,z)]={...ROCK};
 let m=captureBreachMap614(w);
 const path=breachPath614(m,{x:2,z:16},{x:29,z:16},7,undefined,breachPathCosts635(w));
 expect(path.length).toBeGreaterThan(0);expect(path.at(-1)).toBe(at(29,16));
 expect(path.filter(i=>m.rock[i]).length).toBe(1);
 // Identical when recomputed.
 expect(breachPath614(m,{x:2,z:16},{x:29,z:16},7,undefined,breachPathCosts635(w))).toEqual(path);
 // A band of shallow water with an opening: with the path grid the path
 // wades through fewer water cells than without it (the same noise).
 for(let z=0;z<w.height;z++)w.tiles[at(16,z)]={terrain:'grass'};
 for(let z=0;z<w.height;z++)if(z<12||z>13)for(let x=12;x<=20;x++)w.tiles[at(x,z)]={terrain:'water-shallow'};
 m=captureBreachMap614(w);
 const wet=(p:number[])=>p.filter(i=>w.tiles[i]!.terrain==='water-shallow').length;
 const blind=breachPath614(m,{x:2,z:16},{x:29,z:16},7),seen=breachPath614(m,{x:2,z:16},{x:29,z:16},7,undefined,breachPathCosts635(w));
 expect(wet(blind)).toBeGreaterThan(0);expect(wet(seen)).toBe(0);
});

test('635: a fogged room with a hive costs 600 and the breach path goes around it',()=>{
 const w=deconstructionCamp(0,32),at=(x:number,z:number)=>z*w.width+x;
 for(const p of w.pawns)p.x=0;
 // A tall walled room across the straight line, open only at the map's top and bottom rows.
 for(let z=2;z<=29;z++)for(let x=12;x<=18;x++)if(x===12||x===18||z===2||z===29)fixtureBuilding(w,'wall',x,z);
 fixtureBuilding(w,'insect-hive',15,16);
 const from={x:2,z:16},to={x:29,z:16};
 const inside=(p:number[])=>p.filter(i=>{const x=i%w.width,z=Math.floor(i/w.width);return x>12&&x<18&&z>2&&z<29;}).length;
 const open=breachPath614(captureBreachMap614(w),from,to,11,undefined,breachPathCosts635(w));
 expect(dangerousRoomCosts635(w)).toBeUndefined();// not fogged: not dangerous
 expect(inside(open)).toBeGreaterThan(0);
 for(let z=3;z<29;z++)for(let x=13;x<18;x++)w.tiles[at(x,z)]={...w.tiles[at(x,z)]!,fogged:true};
 const rooms=dangerousRoomCosts635(w)!;
 expect(rooms[at(15,16)]).toBe(600);expect(rooms[at(12,16)]).toBe(600);// the room and its border
 expect(rooms[at(10,16)]).toBe(0);
 const around=breachPath614(captureBreachMap614(w),from,to,11,undefined,breachPathCosts635(w));
 expect(inside(around)).toBe(0);
});

test('635: tribal breachers strike a natural rock wall with their axes; save, reload and replay agree',()=>{
 const {w,group}=humanBreach('tribe',2000);
 const before=rockHp(w);
 let rockTarget=false,struck=false,resumed=false;
 for(let i=0;i<3500&&!(struck&&resumed&&rockHp(w)<before);i++){
  stepWorld(w);
  const lord=group.breach614!;
  if(lord.targetId!==null&&lord.targetId<0)rockTarget=true;
  const job=w.pawns.find(p=>p.raid?.group===group.id&&p.raid.trash581?.giver==='breach614'&&p.raid.trash581.targetId<0&&p.raid.trash581.act==='demolish')?.raid?.trash581;
  if(job?.cast){
   struck=true;
   if(!resumed){
    resumed=true;expect(validateWorld(w)).toEqual([]);
    const raider=w.pawns.find(p=>p.raid?.trash581===job)!;
    expect(validTrash581(w,raider,job)).toBe(true);
    // A schema 634 world refuses the same job and the Lord's rock target.
    const old=structuredClone(w);setVersion(old,634);
    expect(validTrash581(old,old.pawns.find(p=>p.id===raider.id)!,job)).toBe(false);
    expect(validBreachLord614(old,structuredClone(lord),group.members)).toBe(lord.targetId===null||lord.targetId>0);
    const copy=deserializeWorld(serializeWorld(w));stepWorld(w,40);stepWorld(copy,40);expect(serializeWorld(copy)).toBe(serializeWorld(w));
   }
  }
  if(i%250===0)expect(validateWorld(w)).toEqual([]);
 }
 expect({rockTarget,struck,resumed}).toEqual({rockTarget:true,struck:true,resumed:true});
 expect(rockHp(w)).toBeLessThan(before);
 expect(validateWorld(w)).toEqual([]);
 // The projection to 634 drops the rock targets and loads.
 const json=serializeWorld(w);
 expect(()=>deserializeWorld(asOldSchema(json,634))).not.toThrow();
});

test('635: an outlander grenadier\'s grenades and the raiders\' bullets break natural rock',()=>{
 const {w,group}=humanBreach('outlander',2000);
 const before=rockHp(w);
 let thrown=false,rockKey=false;
 for(let i=0;i<3000&&!(thrown&&rockHp(w)<before);i++){
  stepWorld(w);
  if(w.pawns.some(p=>p.raid?.group===group.id&&p.raid.trash581?.targetId!==undefined&&p.raid.trash581.targetId<0&&(p.raid.trash581.act==='throw'||p.raid.trash581.act==='shoot')&&p.raid.trash581.cast))thrown=true;
  if(w.projectiles?.some(q=>q.flight.intendedKey?.startsWith('rock:')))rockKey=true;
  if(i%250===0)expect(validateWorld(w)).toEqual([]);
 }
 expect({thrown,rockKey}).toEqual({thrown:true,rockKey:true});
 expect(rockHp(w)).toBeLessThan(before);
 expect(validateWorld(w)).toEqual([]);
});

test('635: a breaching termite shells natural rock; harmed, it fights any enemy within 65 cells for 600 ticks',()=>{
 const w=rockColony();
 expect(enableMechanoidRaids(w)).toBe(true);
 let group:MechanoidRaidGroup|null=null;
 const composition=chooseMechBreachComposition614(1500,{rng:77})!;
 for(let seed=1;seed<40&&!group;seed++){const sites=raidEntries(w,seed,composition.roster.length,{x:w.width-1,z:0});if(sites)group=createMechanoidRaid(w,composition,{rng:50},sites,false,{smart:false});}
 if(!group)throw Error('No mechanoid breach raid');
 dropRegistry(w);
 const termite=w.mechanoids!.find(m=>m.id===group!.members[0])!;
 expect(termite.mechKind).toBe('termite');
 // The harm branch, from a copy: an external hit is noted on the breach Lord.
 const before=rockHp(w);
 const hurt=structuredClone(w),t2=hurt.mechanoids!.find(m=>m.id===termite.id)!;
 expect(mechHarmedBreach635(hurt,t2)).toBe(false);
 const core=effectiveCore297(hurt);
 expect(damageMechanoidWithBomb(hurt,t2,core,12,1)).not.toBeNull();expect(t2.state).not.toBe("dead");
 expect(mechHarmedBreach635(hurt,t2)).toBe(true);
 const lord=mechRaidGroup261(hurt,group.id)!.breach614!;
 expect(lord.harmed635).toEqual([{id:t2.id,core}]);
 expect(validateWorld(hurt)).toEqual([]);
 // A colonist 40 cells away is beyond the 12-cell first fight, within the harmed 65.
 const grid=captureWorldShotGrid(hurt),far=[{id:-1,x:t2.x-40,z:t2.z}];
 expect(mechFightsFirst614(hurt,t2,far,grid,false)).toBe(false);
 expect(mechFightsFirst614(hurt,t2,far,grid,true)).toBe(true);
 expect(mechFightsFirst614(hurt,t2,[{id:-1,x:t2.x-70,z:t2.z}],grid,true)).toBe(false);
 expect(mechHarmedRecently635(lord.harmed635,t2.id,core+599)).toBe(true);
 expect(mechHarmedRecently635(lord.harmed635,t2.id,core+600)).toBe(false);
 // Save and reload keep it; a 634 save refuses it and the projection drops it.
 const json=serializeWorld(hurt);
 expect(mechRaidGroup261(deserializeWorld(json),group.id)!.breach614!.harmed635).toEqual([{id:t2.id,core}]);
 const old=structuredClone(hurt);setVersion(old,634);
 expect(validBreachLord614(old,structuredClone(lord),group.members)).toBe(false);
 expect(()=>deserializeWorld(asOldSchema(json,634))).not.toThrow();
 expect(noteMechHarm635([{id:9,core:5}],3,7)).toEqual([{id:3,core:7},{id:9,core:5}]);
 // The unharmed raid: the termite shells the rock wall the Lord chose.
 let shelled=false,resumed=false;
 for(let i=0;i<2500&&!shelled;i++){
  stepWorld(w);
  const l=group.breach614!,duty=l.duties.find(d=>d.id===termite.id);
  if(duty?.shot&&duty.target&&duty.target.id<0&&!resumed){
   resumed=true;expect(validateWorld(w)).toEqual([]);
   const copy=deserializeWorld(serializeWorld(w));stepWorld(w,20);stepWorld(copy,20);expect(serializeWorld(copy)).toBe(serializeWorld(w));
  }
  if(w.projectiles?.some(q=>q.flight.launcherKey===`mech:${termite.id}`&&q.flight.intendedKey?.startsWith('rock:'))||w.bombWaves?.some(b=>b.instigatorKey===`mech:${termite.id}`))shelled=true;
  if(i%250===0)expect(validateWorld(w)).toEqual([]);
 }
 expect({resumed,shelled}).toEqual({resumed:true,shelled:true});
 for(let i=0;i<600&&rockHp(w)>=before;i++)stepWorld(w);
 expect(rockHp(w)).toBeLessThan(before);
 expect(validateWorld(w)).toEqual([]);
});

test('635: the detritus cell is drawn as CellFinder.TryFindRandomCellNear',()=>{
 const map={width:10,height:10},seq=(values:number[])=>{let i=0;return ()=>values[i++%values.length]!;};
 // The first random cell that passes: x then z, RangeInclusive.
 expect(randomCellNear635(map,{x:5,z:5},()=>true,seq([0,0]))).toEqual({x:4,z:4});
 expect(randomCellNear635(map,{x:5,z:5},()=>true,seq([.999,.5]))).toEqual({x:6,z:5});
 // At the map's edge Core's bound is the map size: a draw past it is refused,
 // twenty times, then the shuffled rows and columns (no swap at .999) give the first valid cell.
 expect(randomCellNear635(map,{x:9,z:5},()=>true,seq([.999]))).toEqual({x:8,z:4});
 // Nothing valid: the root.
 expect(randomCellNear635(map,{x:5,z:5},()=>false,seq([.3]))).toEqual({x:5,z:5});
});
