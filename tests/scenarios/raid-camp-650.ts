import {deconstructionCamp,fixtureBuilding} from './deconstruction.ts';
import {crashlandedProfile} from '../../src/sim/game-profile.ts';
import {adoptColonyEconomy} from '../../src/sim/colony-economy.ts';
import {adoptFluIncidents,FLU_CHECK_INTERVAL,FLU_FIRST_CHECK} from '../../src/sim/flu-incidents.ts';
import {CASSANDRA_CYCLE_START,consumeCassandraOpportunity,enableCassandraRaids,INTRO_RAID_TICK} from '../../src/sim/cassandra-raids.ts';
import {injurePawn} from '../../src/sim/health.ts';
import {advanceRaids} from '../../src/sim/raids.ts';
import {raidEntries} from '../../src/sim/raid-space.ts';
import {createRaidGroup} from '../../src/sim/raid-spawn.ts';
import {generateForeignWorldFactions256,completeWorldFactionRegistry256} from '../../src/sim/world-faction-generation.ts';
import {defaultWorldGenerationSettings} from '../../src/sim/world-generation-settings.ts';
import {WorldGenerationRandom} from '../../src/sim/world-generation-random.ts';
import {isColonist} from '../../src/sim/affiliation.ts';
import {validateWorld} from '../../src/sim/serialization.ts';
import {RAID_FAMILY_BY_DEF_331,chooseRaidComposition331,type RaidFamily331} from '../../src/sim/raid-factions-331.ts';
import {choosePirateComposition571} from '../../src/sim/pirate-raids-571.ts';
import type {SettlementTile} from '../../src/sim/world-settlement-placement.ts';
import type {RaidGroup} from '../../src/sim/raid-state.ts';
import type {Pawn,World} from '../../src/sim/types.ts';

/** A small prepared colony (64 x 64, three colonists in a closed room of
 * rock or of wooden walls) past Cassandra's introduction raid, with a real
 * registry of world factions: an enemy raid is then created by the ordinary
 * createRaidGroup, the registry removed (its campaign is not in the fixture). */
export const ROOM_650={x0:26,x1:34,z0:29,z1:35};
export const at650=(w:World,x:number,z:number):number=>z*w.width+x;
export const ringCells650=():{x:number;z:number}[]=>{
 const out:{x:number;z:number}[]=[],{x0,x1,z0,z1}=ROOM_650;
 for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)if(x===x0||x===x1||z===z0||z===z1)out.push({x,z});
 return out;
};
function clock(w:World,tick:number):void {
 w.tick=tick;w.fluIncidents!.nextCheck=Math.max(FLU_FIRST_CHECK,(Math.floor(tick/FLU_CHECK_INTERVAL)+1)*FLU_CHECK_INTERVAL);
 if(w.corePathBudget297)w.corePathBudget297.tick=tick;
 if(w.deterioration)w.deterioration.lastTick=tick;
 const e=w.economy;if(e){e.sampledAt=Math.floor(tick/501)*501;e.nextSampleAt=e.sampledAt+501;e.nextAdaptAt=Math.ceil((tick+1)/3000)*3000;}
}
export function raidCamp650(ring:'rock'|'wall'|'none'):World {
 const w=deconstructionCamp(3,64);
 w.scenario={id:'crashlanded',revision:1,landing:{x:16,z:16}};
 w.gameProfile=crashlandedProfile();enableCassandraRaids(w);adoptColonyEconomy(w);adoptFluIncidents(w);
 clock(w,INTRO_RAID_TICK);advanceRaids(w);
 for(const p of w.pawns.filter(q=>q.raid))injurePawn(w,p,'brain','crush',99000);
 advanceRaids(w);
 clock(w,w.raids!.cassandra!.pending[0]!);
 if(w.raids!.active||w.tick<CASSANDRA_CYCLE_START||!consumeCassandraOpportunity(w,w.raids!))throw Error('No Cassandra opportunity');
 w.pawns.filter(isColonist).forEach((p,i)=>{p.x=29+i;p.z=33;p.path=[];p.state='idle';delete p.motion;});
 if(ring!=='none')for(const {x,z} of ringCells650()){
  if(ring==='rock')w.tiles[at650(w,x,z)]={terrain:'rock',stone:'sandstone'};
  else Object.assign(fixtureBuilding(w,'wall',x,z),{material:'wood'});
 }
 const bed=fixtureBuilding(w,'sleeping-spot',30,31);w.pawns.find(isColonist)!.bedId=bed.id;
 const tiles:readonly SettlementTile[]=Array.from({length:128},(_,i)=>({biome:'temperate-forest',hilliness:'flat',neighbours:[(i+127)%128,(i+1)%128]}));
 const foreign=generateForeignWorldFactions256({version:w.schemaVersion,tick:w.tick,tiles,selection:defaultWorldGenerationSettings().factions,population:3,nextFactionId:1,nextSettlementId:1,nextThingId:w.nextId,random:new WorldGenerationRandom(718)});
 if(!foreign.ok)throw Error(foreign.reason);
 const reg=completeWorldFactionRegistry256({version:w.schemaVersion,draft:foreign.draft,playerDef:'PlayerColony',name:'Colonie de contrôle',postWorldRandom:new WorldGenerationRandom(991)});
 if(!reg.ok)throw Error(reg.reason);
 w.worldFactions=reg.registry;w.nextId=foreign.nextThingId;
 return w;
}
export function dropRegistry650(w:World):void {
 delete w.worldFactions;
 for(const g of [w.raids?.active,...(w.raids?.extraActive261??[])])if(g){delete g.assault647;if(g.arrival333)delete g.arrival333.factionId;}
 for(const p of w.pawns)delete p.worldAffiliation259;
 for(const m of w.mechanoids??[])delete m.worldFaction259;
 valid650(w);
}
export function valid650(w:World):void {const errors=validateWorld(w);if(errors.length)throw Error(errors.join('; '));}
export const members650=(w:World,g:RaidGroup):Pawn[]=>w.pawns.filter(p=>p.raid?.group===g.id);
/** The first raid of this family and these points that `accept` keeps, its seeds tried in order. */
export function enemyRaid650(base:World,family:RaidFamily331,points:number,accept:(g:RaidGroup)=>boolean,from=1):{w:World;group:RaidGroup;seed:number} {
 const faction=base.worldFactions!.factions.find(f=>RAID_FAMILY_BY_DEF_331[f.def]===family)!;
 const choose=(budget:number,random:{rng:number})=>family==='pirate'?choosePirateComposition571(budget,random):chooseRaidComposition331(budget,family,random);
 for(let seed=from;seed<from+800;seed++){
  const w=structuredClone(base),random={rng:seed*40503+11},composition=choose(points,random);
  if(!composition.roster.length)continue;
  const sites=raidEntries(w,seed,composition.roster.length,{x:0,z:0});if(!sites)throw Error('No entry');
  const group=createRaidGroup(w,{count:sites.length,sites,random,composition,recompose333:choose,faction331:{factionId:faction.id,family}});
  if(!group||!accept(group))continue;
  // A siege Lord names its faction: its world keeps the registry, unchecked.
  if(!group.siege644)dropRegistry650(w);
  return {w,group,seed};
 }
 throw Error(`No ${family} raid accepted`);
}
