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
import {generateForeignWorldFactions256,completeWorldFactionRegistry256} from '../src/sim/world-faction-generation.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import type {SettlementTile} from '../src/sim/world-settlement-placement.ts';
import type {World} from '../src/sim/types.ts';

const setVersion=(w:World,v:number)=>{(w as {schemaVersion:number}).schemaVersion=v;};
// Declared fixture as raid-factions-331: a Cassandra colony with the real
// default world faction registry (generated on a synthetic ring of tiles),
// the intro raid played and the first cycle opportunity consumed; the pirate
// raid is then created directly (its roster is not a drawn composition, so
// the save validator would refuse it), one armed pirate entering 63 cells away on
// open ground, the colonists gathered at the other end.
function approach(version:number){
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
  setVersion(w,version);
  const people=w.pawns.filter(isColonist);
  people.forEach((p,i)=>{p.x=8;p.z=34+i*2;p.path=[];p.state='idle';});
  const group=createRaidGroup(w,{count:1,sites:[{x:71,z:36}],random:{rng:91},composition:{budget:60,roster:['pirate']}});
  expect(group).not.toBeNull();
  const raider=w.pawns.find(p=>p.id===group!.members[0])!;
  let acquired:number|undefined,closest=Infinity;
  for(let i=0;i<900&&raider.state!=='dead'&&raider.state!=='downed';i++){
    stepWorld(w);
    const d=Math.min(...w.pawns.filter(isColonist).map(p=>Math.hypot(p.x-raider.x,p.z-raider.z)));
    closest=Math.min(closest,d);
    if(acquired===undefined&&raider.tactics?.targetId!==null&&raider.tactics?.targetId!==undefined)acquired=d;
    if(raider.shooting&&acquired!==undefined&&i%50===0)break;
  }
  return {w,raider,acquired,closest};
}

test('a raider walking its route reviews its target on Core\'s goto expiry and shoots from range (schema 570)',()=>{
  const now=approach(570);
  expect(now.acquired).toBeDefined();
  // Acquired within the rifle's range, well before contact.
  expect(now.acquired!).toBeGreaterThan(8);
  expect(now.closest).toBeGreaterThan(4);
  const copy=JSON.parse(JSON.stringify(now.w)) as World;expect(copy.pawns.find(p=>p.id===now.raider.id)!.tactics).toEqual(now.raider.tactics);
});

test('before schema 570 the route is only reviewed at its end',()=>{
  const now=approach(570),before=approach(569);
  expect(before.acquired===undefined||before.acquired<now.acquired!).toBe(true);
});

