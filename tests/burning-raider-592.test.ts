import {expect,test} from 'vitest';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {crashlandedProfile} from '../src/sim/game-profile.ts';
import {adoptColonyEconomy} from '../src/sim/colony-economy.ts';
import {adoptFluIncidents,FLU_CHECK_INTERVAL,FLU_FIRST_CHECK} from '../src/sim/flu-incidents.ts';
import {consumeCassandraOpportunity,enableCassandraRaids,INTRO_RAID_TICK} from '../src/sim/cassandra-raids.ts';
import {advanceRaids} from '../src/sim/raids.ts';
import {setDeclaredSubsystemTick297} from './scenarios/initial-core-clock-v492.ts';
import {createRaidGroup} from '../src/sim/raid-spawn.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {isColonist} from '../src/sim/affiliation.ts';
import {attachPawnFire} from '../src/sim/fire.ts';
import {advanceMelee} from '../src/sim/melee.ts';
import {shootingQueries} from '../src/sim/shooting.ts';
import {generateForeignWorldFactions256,completeWorldFactionRegistry256} from '../src/sim/world-faction-generation.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {SCHEMA_VERSION} from '../src/sim/types.ts';
import type {SettlementTile} from '../src/sim/world-settlement-placement.ts';

// Declared fixture as raider-route-review-570: a Cassandra colony with the real
// default world faction registry, the intro raid played, then one armed
// pirate created directly at the map edge and moved 46 cells from the
// gathered colonists (out of any rifle's range, within the 65 cells of the
// assault's target search, so that it walks whatever its weapon). The roster is not a drawn composition, so the save
// validator would refuse this world: the oracle is the raider's own state.
// Before 592 the move review gave it a target while burning; the next panic
// path then kept that target, which made Yes's siege save invalid.
function camp(){
  const w=deconstructionCamp(3,72);
  w.scenario={id:'crashlanded',revision:1,landing:{x:10,z:36}};
  w.gameProfile=crashlandedProfile();enableCassandraRaids(w);adoptColonyEconomy(w);adoptFluIncidents(w);
  const tiles:readonly SettlementTile[]=Array.from({length:128},(_,i)=>({biome:'temperate-forest',hilliness:'flat',neighbours:[(i+127)%128,(i+1)%128]}));
  const foreign=generateForeignWorldFactions256({version:w.schemaVersion,tick:w.tick,tiles,selection:defaultWorldGenerationSettings().factions,population:3,nextFactionId:1,nextSettlementId:1,nextThingId:w.nextId,random:new WorldGenerationRandom(718)});
  if(!foreign.ok)throw Error(foreign.reason);
  const registry=completeWorldFactionRegistry256({version:w.schemaVersion,draft:foreign.draft,playerDef:'PlayerColony',name:'Colonie de contrôle',postWorldRandom:new WorldGenerationRandom(991)});
  if(!registry.ok)throw Error(registry.reason);
  w.worldFactions=registry.registry;w.nextId=foreign.nextThingId;
  const clock=(tick:number)=>{setDeclaredSubsystemTick297(w,tick);w.fluIncidents!.nextCheck=Math.max(FLU_FIRST_CHECK,(Math.floor(tick/FLU_CHECK_INTERVAL)+1)*FLU_CHECK_INTERVAL);};
  clock(INTRO_RAID_TICK);advanceRaids(w);
  for(const p of w.pawns)if(p.raid)p.state='dead';
  advanceRaids(w);clock(w.raids!.cassandra!.pending[0]!);
  expect(consumeCassandraOpportunity(w,w.raids!)).toBe(true);
  w.pawns.filter(isColonist).forEach((p,i)=>{p.x=8;p.z=34+i*2;p.path=[];p.state='idle';});
  const group=createRaidGroup(w,{count:1,sites:[{x:71,z:36}],random:{rng:91},composition:{budget:60,roster:['pirate']}});
  expect(group).not.toBeNull();
  // Moved 46 cells from the colonists, before its first decision.
  const raider=w.pawns.find(p=>p.id===group!.members[0])!;
  Object.assign(raider,{x:54,z:36,path:[],moveCooldown:0});delete raider.motion;
  return {w,raider};
}

test('a burning raider runs in panic without acquiring a target on the move (schema 592)',()=>{
  const {w,raider}=camp();
  expect(w.schemaVersion).toBe(SCHEMA_VERSION);
  for(let i=0;i<40&&!(raider.moveCooldown>0&&raider.path.length);i++)stepWorld(w);
  expect(raider.moveCooldown).toBeGreaterThan(0);
  expect(attachPawnFire(w,raider.id)).toBe(true);
  let burningTicks=0,moving=0;
  for(let i=0;i<600&&raider.burning&&raider.state!=='dead'&&raider.state!=='downed';i++){
    stepWorld(w);
    if(!raider.burning)break;
    burningTicks++;if(raider.moveCooldown>0)moving++;
    expect(raider.tactics).toBeUndefined();
    expect(raider.melee).toBeUndefined();
  }
  expect(burningTicks).toBeGreaterThan(20);
  expect(moving).toBeGreaterThan(0);
},300_000);

test('a burning raider drops a melee order on a building and lands no blow (schema 592)',()=>{
  const {w,raider}=camp();
  expect(attachPawnFire(w,raider.id)).toBe(true);
  // As the trash job a move review used to start while it burned.
  raider.melee={order:{targetId:w.nextId,startedDowned:false,structure:true,auto:'trash581'},strike:null};
  expect(advanceMelee(w,raider,w.tick*10,()=>new Uint8Array(w.width*w.height),shootingQueries(w))).toBe(false);
  expect(raider.melee).toBeUndefined();
},300_000);
