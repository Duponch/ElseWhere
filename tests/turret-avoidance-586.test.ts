import {expect,test} from 'vitest';
import {fixtureBuilding,deconstructionCamp} from './scenarios/deconstruction.ts';
import {asOldSchema,asNumberOnly} from './scenarios/old-schema.ts';
import {crashlandedProfile} from '../src/sim/game-profile.ts';
import {adoptColonyEconomy} from '../src/sim/colony-economy.ts';
import {adoptFluIncidents,FLU_CHECK_INTERVAL,FLU_FIRST_CHECK} from '../src/sim/flu-incidents.ts';
import {consumeCassandraOpportunity,enableCassandraRaids,INTRO_RAID_TICK} from '../src/sim/cassandra-raids.ts';
import {advanceRaids,chooseRaidComposition} from '../src/sim/raids.ts';
import {createRaidGroup} from '../src/sim/raid-spawn.ts';
import {raidEntries} from '../src/sim/raid-space.ts';
import {injurePawn} from '../src/sim/health.ts';
import {smartAvoidance477} from '../src/sim/raid-avoidance-477.ts';
import {smartRaid477} from '../src/sim/raid-smart-477.ts';
import {raidExitAvoidsTurrets586,readsTurretAvoidance586} from '../src/sim/cast-position-avoid-586.ts';
import {navigationCosts} from '../src/sim/furniture-travel.ts';
import {blockedCells} from '../src/sim/pathfinding.ts';
import {captureWorldShotGrid} from '../src/sim/combat-world.ts';
import {firingPosition} from '../src/sim/tactical-positions.ts';
import {newMiniTurretState} from '../src/sim/mini-turret-state.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import type {RaidGroup} from '../src/sim/raid-state.ts';
import {SCHEMA_VERSION,type Cell,type Pawn,type World} from '../src/sim/types.ts';

const setVersion=(w:World,v:number)=>{(w as {schemaVersion:number}).schemaVersion=v;};
/** A Cassandra colony at its first cycle opportunity, as raid-arrival-333:
 * a whole valid save without a world faction registry. */
function colony():World {
 const w=deconstructionCamp(3,72);
 w.scenario={id:'crashlanded',revision:1,landing:{x:16,z:16}};
 w.gameProfile=crashlandedProfile();enableCassandraRaids(w);adoptColonyEconomy(w);adoptFluIncidents(w);
 clock(w,INTRO_RAID_TICK);advanceRaids(w);
 for(const p of w.pawns.filter(q=>q.raid))injurePawn(w,p,'brain','crush',99000);
 advanceRaids(w);clock(w,w.raids!.cassandra!.pending[0]!);
 expect(consumeCassandraOpportunity(w,w.raids!)).toBe(true);
 return w;
}
function clock(w:World,tick:number):void {
 w.tick=tick;w.fluIncidents!.nextCheck=Math.max(FLU_FIRST_CHECK,(Math.floor(tick/FLU_CHECK_INTERVAL)+1)*FLU_CHECK_INTERVAL);
 if(w.corePathBudget297)w.corePathBudget297.tick=tick;
 if(w.deterioration)w.deterioration.lastTick=tick;
 const e=w.economy;if(e){e.sampledAt=Math.floor(tick/501)*501;e.nextSampleAt=e.sampledAt+501;e.nextAdaptAt=Math.ceil((tick+1)/3000)*3000;}
}
/** A real drawn ordinary (not Smart, not staged) pirate raid walking in. */
function ordinaryRaid():{w:World;group:RaidGroup;raider:Pawn;target:Pawn} {
 const base=colony();
 for(let seed=1;seed<=200;seed++){
  const w=structuredClone(base),random={rng:seed*40503+7};
  const composition=chooseRaidComposition(400,random);
  const sites=raidEntries(w,(seed*2654435761>>>0)||1,composition.roster.length);if(!sites)continue;
  const group=createRaidGroup(w,{count:sites.length,sites,random,composition,recompose333:(b,r)=>chooseRaidComposition(b,r)});
  if(!group||group.smart477||group.stage330||group.arrival333?.mode!=='edge-walk-in')continue;
  const raider=w.pawns.find(p=>p.raid?.group===group.id)!,target=w.pawns.find(p=>!p.raid)!;
  return {w,group,raider,target};
 }
 throw Error('No ordinary raid');
}
const at=(w:World,c:Cell)=>c.z*w.width+c.x;
/** An unpowered steel mini-turret of the colony: Core counts it all the same. */
const turret=(w:World,x:number,z:number)=>Object.assign(fixtureBuilding(w,'mini-turret',x,z),{material:'steel' as const,power:{on:false,parentId:null},turret:newMiniTurretState()});

test('586: an ordinary raider weighs the turret danger in its firing position, as every hostile human in Core; before 586 it ignored it',()=>{
 const {w,raider,target}=ordinaryRaid();
 expect(w.schemaVersion).toBe(SCHEMA_VERSION);
 expect(smartRaid477(w,raider)).toBeUndefined();
 Object.assign(raider,{x:39,z:25});Object.assign(target,{x:46,z:25});
 turret(w,9,25);
 const danger=smartAvoidance477(w);
 expect(danger[at(w,raider)]).toBe(45);
 const pick=(world:World)=>{
  const r=world.pawns.find(p=>p.id===raider.id)!,t=world.pawns.find(p=>p.id===target.id)!;
  return firingPosition(world,r,t,10,captureWorldShotGrid(world),blockedCells(world));
 };
 expect(readsTurretAvoidance586(w,raider)).toBe(true);
 const safe=pick(w);
 expect(safe).toBeDefined();
 expect(danger[at(w,safe!.post)]).toBe(0);
 expect(safe!.path.at(-1)).toEqual(safe!.post);
 // The grid is derived: a reloaded colony makes the same choice.
 const saved=serializeWorld(w);
 expect(validateWorld(w)).toEqual([]);
 expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
 expect(pick(deserializeWorld(saved))).toEqual(safe);
 // A 585 colony migrates by its number alone; before 586 the ordinary
 // position search does not read the grid and stands in the danger.
 expect(serializeWorld(deserializeWorld(asOldSchema(saved,585)))).toBe(asNumberOnly(saved,585));
 setVersion(w,585);
 expect(readsTurretAvoidance586(w,raider)).toBe(false);
 const before=pick(w);
 expect(before).toBeDefined();
 expect(danger[at(w,before!.post)]).toBe(45);
});

test('586: JobGiver_AIFightEnemy keeps a raider able to hit from within five cells, even in the danger; a non-hostile pawn never reads the grid',()=>{
 const {w,raider,target}=ordinaryRaid();
 Object.assign(raider,{x:36,z:25});Object.assign(target,{x:39,z:25});
 turret(w,9,25);
 expect(smartAvoidance477(w)[at(w,raider)]).toBe(45);
 expect(firingPosition(w,raider,target,10,captureWorldShotGrid(w),blockedCells(w))).toEqual({post:{x:36,z:25},path:[]});
 // TryGetAvoidGrid: the faction must be hostile to the player.
 raider.faction='outlanders';
 expect(readsTurretAvoidance586(w,raider)).toBe(false);
 raider.faction='colony';
 expect(readsTurretAvoidance586(w,raider)).toBe(false);
 // FactionDef.canUseAvoidGrid is false for the Mechanoid and Insect factions.
 const registry=(def:string)=>({schemaVersion:586,worldFactions:{playerFactionId:1,factions:[{id:1,def:'PlayerColony'},{id:2,def}],relations:[{aId:1,bId:2,goodwill:-100,kind:'hostile'}]}}) as unknown as World;
 const hostile={faction:'outlaws',worldAffiliation259:{factionId:2},state:'idle'} as unknown as Pawn;
 expect(readsTurretAvoidance586(registry('Pirate'),hostile)).toBe(true);
 expect(readsTurretAvoidance586(registry('Mechanoid'),hostile)).toBe(false);
 expect(readsTurretAvoidance586(registry('Insect'),hostile)).toBe(false);
 expect(readsTurretAvoidance586(registry('Pirate'),{...hostile,worldAffiliation259:{factionId:null}} as unknown as Pawn)).toBe(false);
});

test('586: an ordinary raid pays eightfold danger on its way out (ExitMap, PanicFlee and Kidnap toils), never while assaulting',()=>{
 const {w,raider}=ordinaryRaid();
 Object.assign(raider,{x:39,z:25});
 turret(w,9,25);
 const i=at(w,raider),cost=()=>navigationCosts(w,raider).costs?.get(i)??0;
 const assault=cost();
 expect(raidExitAvoidsTurrets586(w,raider)).toBe(false);
 raider.raid!.exiting=true;
 expect(raidExitAvoidsTurrets586(w,raider)).toBe(true);
 expect(cost()-assault).toBe(360);
 // A faction that is no longer hostile leaves without it.
 raider.faction='outlanders';
 expect(cost()).toBe(assault);
 raider.faction='outlaws';
 setVersion(w,585);
 expect(raidExitAvoidsTurrets586(w,raider)).toBe(false);
 expect(cost()).toBe(assault);
});
