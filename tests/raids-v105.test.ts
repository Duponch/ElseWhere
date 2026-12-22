import {expect,test} from 'vitest';
import {isWeaponItem} from '../src/sim/equipment-rules.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {crashlandedProfile} from '../src/sim/game-profile.ts';
import {adoptColonyEconomy} from '../src/sim/colony-economy.ts';
import {adoptFluIncidents,FLU_CHECK_INTERVAL,FLU_FIRST_CHECK} from '../src/sim/flu-incidents.ts';
import {enableCassandraRaids,INTRO_RAID_TICK} from '../src/sim/cassandra-raids.ts';
import {advanceRaids,chooseRaidComposition} from '../src/sim/raids.ts';
import {validateRaids} from '../src/sim/raid-save.ts';
import {RAID_ROLE_COST,pirateMaxPawnCost,type PirateRaidRole} from '../src/sim/raid-state.ts';
import {raidRoleWeapon} from '../src/sim/raid-spawn.ts';
import {coreDrifterWeaponCatalogue518} from '../src/sim/drifter-gear-518.ts';
import {roundToInt} from '../src/sim/verse-rand.ts';
import {injurePawn} from '../src/sim/health.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {setDeclaredSubsystemTick297} from './scenarios/initial-core-clock-v492.ts';
import type {World} from '../src/sim/types.ts';

function fixture():World {
  const world=deconstructionCamp(3);
  world.scenario={id:'crashlanded',revision:1,landing:{x:16,z:16}};
  world.gameProfile=crashlandedProfile();enableCassandraRaids(world);adoptColonyEconomy(world);adoptFluIncidents(world);
  return world;
}
// These focused raid tests skip days without advancing other systems. Move the
// independent, still-unused disease check into the future at each clock jump.
function raidClock(world:World,tick:number):void {
  setDeclaredSubsystemTick297(world,tick);
  world.fluIncidents!.nextCheck=Math.max(FLU_FIRST_CHECK,(Math.floor(tick/FLU_CHECK_INTERVAL)+1)*FLU_CHECK_INTERVAL);
}
function afterIntro(world:World):void {
  raidClock(world,INTRO_RAID_TICK);advanceRaids(world);
  const first=world.pawns.find(p=>p.raid)!;
  expect(world.raids!.active!.members).toEqual([first.id]);
  expect(world.raids!.active!.composition).toBeUndefined();
  injurePawn(world,first,'brain','crush',99000);advanceRaids(world);
  expect(world.raids!.active).toBeUndefined();
  // Since schema 646 the storyteller can change in play: only a composed raid
  // older than Randy's first possible one (one day) is impossible.
  const forged=structuredClone(world);forged.raids!.last!.composition={budget:40,roster:['drifter']};forged.raids!.last!.tick=5999;
  expect(validateRaids(forged,forged.schemaVersion,new Set())).toContain('Invalid raid outcome.');
}

test('projected pirate roster spends its budget with Core kind costs and individual limit',()=>{
  const forty={rng:41};
  expect(chooseRaidComposition(40,forty).roster).toEqual(['drifter']);
  expect(chooseRaidComposition(60,{rng:41}).roster).toEqual(['drifter']);
  const first={rng:93},second={rng:93};
  const a=chooseRaidComposition(10000,first),b=chooseRaidComposition(10000,second);
  expect(a).toEqual(b);expect(first.rng).toBe(second.rng);
  expect(a.roster.length).toBeGreaterThan(2);
  const spent=a.roster.reduce((sum,role)=>sum+RAID_ROLE_COST[role],0);
  expect(spent).toBeLessThanOrEqual(a.budget);
  expect(a.budget-spent).toBeLessThan(35);
  expect(() => chooseRaidComposition(34,{rng:1})).toThrow(RangeError);
});

test('a failed introductory opportunity does not make the first ordinary raid fixed',()=>{
  const world=fixture(),originalTiles=structuredClone(world.tiles);
  for(let z=0;z<world.height;z++)for(let x=0;x<world.width;x++)
    if(x===0||z===0||x===world.width-1||z===world.height-1)world.tiles[z*world.width+x]={terrain:'rock'};
  raidClock(world,INTRO_RAID_TICK);advanceRaids(world);
  expect(world.raids!.serial).toBe(0);
  expect(world.raids!.active).toBeUndefined();
  world.tiles=originalTiles;
  const due=world.raids!.cassandra!.pending[0]!;
  raidClock(world,due);
  const economy=world.economy!;
  economy.wealth={...economy.wealth,items:100000,pawnsKnown:0,knownTotal:100000,knownStorytellerWealth:100000};
  economy.sampledAt=Math.floor(due/501)*501;economy.nextSampleAt=economy.sampledAt+501;
  economy.nextAdaptAt=Math.ceil((due+1)/3000)*3000;
  advanceRaids(world);
  const active=world.raids!.active!;
  expect(active.id).toBe(1);
  expect(active.composition!.roster.length).toBeGreaterThan(2);
  expect(active.members).toHaveLength(active.composition!.roster.length);
  expect(validateWorld(world)).toEqual([]);
  expect(deserializeWorld(serializeWorld(world))).toEqual(world);
  const missing=structuredClone(world);delete missing.raids!.active!.composition;
  expect(validateRaids(missing,missing.schemaVersion,new Set())).toContain('Invalid active raid group.');
  for(const id of active.members)injurePawn(world,world.pawns.find(p=>p.id===id)!,'brain','crush',99000);
  advanceRaids(world);
  expect(world.raids!.last!.id).toBe(1);
  expect(world.raids!.last!.composition).toEqual(active.composition);
  expect(validateWorld(world)).toEqual([]);
  expect(deserializeWorld(serializeWorld(world))).toEqual(world);
});

test('intro is fixed; an adopted Cassandra occasion has priced physical raiders and saved roster',()=>{
  const world=fixture();afterIntro(world);
  const due=world.raids!.cassandra!.pending[0]!;
  raidClock(world,due);
  const e=world.economy!;
  e.wealth={...e.wealth,items:100000,pawnsKnown:0,knownTotal:100000,knownStorytellerWealth:100000};
  e.sampledAt=Math.floor(due/501)*501;e.nextSampleAt=e.sampledAt+501;
  e.nextAdaptAt=Math.ceil((due+1)/3000)*3000;
  const priorId=world.nextId;advanceRaids(world);
  const active=world.raids!.active!,composition=active.composition!;
  expect(composition.budget).toBeGreaterThan(100);
  expect(composition.roster.length).toBeGreaterThan(2);
  expect(active.members).toHaveLength(composition.roster.length);
  expect(validateRaids(world,world.schemaVersion,new Set())).toEqual([]);
  expect(validateWorld(world)).toEqual([]);
  expect(deserializeWorld(serializeWorld(world))).toEqual(world);
  for(const [index,id] of active.members.entries()){
    const pawn=world.pawns.find(p=>p.id===id)!;
    const gear=world.piles.filter(p=>p.owner.type==='equipment'&&p.owner.pawnId===id);
    expect(pawn.faction).toBe('outlaws');expect(id).toBeGreaterThanOrEqual(priorId);
    expect(gear).toHaveLength(1);
    const role=composition.roster[index]!;
    // Schema 571: Core's pirate makers and each kind's PawnWeaponGenerator
    // draw (pirate-raids-571.test.ts); the drifter keeps its 529 producer.
    const coreKinds=world.schemaVersion>=571;
    if(!coreKinds)expect(raidRoleWeapon(role)).toBe(({drifter:'plasteel-knife',thrasher:'plasteel-knife',
      scavenger:'revolver',pirate:'bolt-action-rifle'} as const)[role as PirateRaidRole]);
    if(role==='drifter'){
      // PawnKinds_Pirate gives Drifter both melee tags and a 60–200 budget.
      // The generated object is damaged to 20–60 percent before arrival.
      const pair=coreDrifterWeaponCatalogue518().find(pair=>pair.item===gear[0]!.item);
      expect(pair).toBeDefined();expect(pair!.price).toBeLessThanOrEqual(200);
      expect(gear[0]!.weapon!.hitPoints).toBeGreaterThanOrEqual(roundToInt(Math.fround(Math.fround(.2)*pair!.maximum)));
      expect(gear[0]!.weapon!.hitPoints).toBeLessThanOrEqual(roundToInt(Math.fround(Math.fround(.6)*pair!.maximum)));
      expect(pair!.quality?['awful','poor','normal']:['normal']).toContain(gear[0]!.weapon!.quality);
    }else if(coreKinds)expect(isWeaponItem(gear[0]!.item)).toBe(true);
    else expect(gear[0]!.item).toBe(raidRoleWeapon(role,{world,pawnId:id}));
  }
  const invalid=structuredClone(world);invalid.raids!.active!.composition!.budget=0;
  expect(validateRaids(invalid,invalid.schemaVersion,new Set())).toContain('Invalid active raid group.');
  const missing=structuredClone(world);delete missing.raids!.active!.composition;
  expect(validateRaids(missing,missing.schemaVersion,new Set())).toContain('Invalid active raid group.');
  const tooExpensive=structuredClone(world),n=composition.roster.length;
  const lowBudget=65+(n-1)*35;
  expect(pirateMaxPawnCost(lowBudget)).toBeLessThan(65);
  tooExpensive.raids!.active!.composition={budget:lowBudget,roster:['pirate',...Array.from({length:n-1},()=> 'drifter' as const)]};
  expect(validateRaids(tooExpensive,tooExpensive.schemaVersion,new Set())).toContain('Invalid active raid group.');
  const predatesAdoption=structuredClone(world);predatesAdoption.economy!.adoptedAt=active.startedAt+1;
  expect(validateRaids(predatesAdoption,predatesAdoption.schemaVersion,new Set())).toContain('Invalid active raid group.');
  for(const id of active.members)injurePawn(world,world.pawns.find(p=>p.id===id)!,'brain','crush',99000);
  advanceRaids(world);
  expect(world.raids!.last!.composition).toEqual(composition);
  expect(world.raids!.last!.killed).toBe(composition.roster.length);
  expect(validateRaids(world,world.schemaVersion,new Set())).toEqual([]);
  expect(deserializeWorld(serializeWorld(world))).toEqual(world);
  const forgedOutcome=structuredClone(world);forgedOutcome.economy!.adoptedAt=world.raids!.last!.tick+1;
  expect(validateRaids(forgedOutcome,forgedOutcome.schemaVersion,new Set())).toContain('Invalid raid outcome.');
});

test('blocked adopted occasion consumes calendar without identities or raid RNG',()=>{
  const world=fixture();afterIntro(world);
  for(let z=0;z<world.height;z++)for(let x=0;x<world.width;x++)
    if(x===0||z===0||x===world.width-1||z===world.height-1)world.tiles[z*world.width+x]={terrain:'rock'};
  const due=world.raids!.cassandra!.pending[0]!,nextId=world.nextId,rng=world.raids!.rng;
  raidClock(world,due);advanceRaids(world);
  expect(world.raids!.active).toBeUndefined();
  expect(world.raids!.serial).toBe(1);
  expect(world.nextId).toBe(nextId);
  expect(world.raids!.rng).toBe(rng);
  expect(world.raids!.nextCheck).toBeGreaterThan(due);
});

test('minimum ordinary budget makes one physical melee drifter with its drawn club durability',()=>{
  const world=fixture();afterIntro(world);
  const due=world.raids!.cassandra!.pending[0]!,e=world.economy!;
  raidClock(world,due);e.wealth={...e.wealth,items:0,structures:0,floors:0,pawnsKnown:0,
    knownTotal:0,knownStorytellerWealth:0};
  e.sampledAt=Math.floor(due/501)*501;e.nextSampleAt=e.sampledAt+501;
  e.nextAdaptAt=Math.ceil((due+1)/3000)*3000;
  advanceRaids(world);
  expect(world.raids!.active!.composition!.budget).toBeGreaterThanOrEqual(35);
  expect(world.raids!.active!.composition!.budget).toBeLessThan(50);
  expect(world.raids!.active!.composition!.roster).toEqual(['drifter']);
  const id=world.raids!.active!.members[0]!;
  // The same ordinary incident now gives its Drifter a real Core weapon,
  // including its drawn initial condition, instead of a fixed pristine knife.
  // Schema 574: its tech hediff chance is drawn first (GenerateInitialHediffs).
  expect(world.piles.find(p=>p.owner.type==='equipment'&&p.owner.pawnId===id)).toMatchObject({
    item:'steel-knife',weapon:{quality:'normal',hitPoints:39}});
  expect(validateWorld(world)).toEqual([]);
  expect(deserializeWorld(serializeWorld(world))).toEqual(world);
});
