import {describe,expect,it} from 'vitest';
import {crashlandedProfile,homeRaidFloor629,homeThreatCycle382,type GameProfile} from '../src/sim/game-profile.ts';
import {FLU_CHECK_INTERVAL,fluFirstCheck382} from '../src/sim/flu-incidents.ts';
import {MISC_FIRST_CHECK,MISC_INTRO_TICK,miscFirstCheck629,miscIntroTick629} from '../src/sim/cassandra-misc.ts';
import {WORLD_FIRST_CHECK,worldFirstCheck629} from '../src/sim/cassandra-world.ts';
import {SMALL_ACTIVE_TICKS,SMALL_CYCLE_START,SMALL_CYCLE_TICKS,SMALL_REFIRE_TICKS} from '../src/sim/cassandra-small.ts';
import {CASSANDRA_ACTIVE_TICKS,CASSANDRA_CYCLE_START,CASSANDRA_CYCLE_TICKS,CASSANDRA_MIN_SPACING} from '../src/sim/cassandra-raids.ts';
import {ORBITAL_ACTIVE_CHECKS,ORBITAL_CHECK,ORBITAL_CYCLE} from '../src/sim/orbital-state.ts';
import {VISITOR_FLOWS} from '../src/sim/visitor-state.ts';
import {assistIncidentHits482} from '../src/sim/assist-incidents-482.ts';
import {CORE_RANDOM_QUEST_COMPONENT_446,RANDY_QUEST_SPACING_629,RANDY_RANDOM_QUEST_COMPONENT_629,QUEST_SPACING_446,naturalQuestHit446,coreQuestCycleSeed446} from '../src/sim/natural-quests-446.ts';
import {
  RANDY_CATEGORIES,RANDY_CHECK_INTERVAL,RANDY_FIRST_CHECK,RANDY_MAX_THREAT_BIG_TICKS,RANDY_MIN_POPULATION_FACTOR,RANDY_MTB_DAYS,
  RANDY_POINTS_FACTOR_MAX,RANDY_POINTS_FACTOR_MIN,RANDY_SMALL_REFIRE_TICKS,
} from '../src/sim/randy-main-629.ts';
import {TICKS_PER_DAY as DAY} from '../src/sim/types.ts';

/** The three storytellers of Core 1.6.4871 (Storytellers.xml), one Core tick being
 * ten of ours. Written by hand from the XML; no value is read from the code. */
const CORE={
  cassandra:{
    id:'Cassandra',
    bigThreat:{minDays:11,onDays:4.6,offDays:6,minSpacingDays:1.9,count:[1,2],forceRaidBeforeDays:20},
    smallThreat:{minDays:11,onDays:4.6,offDays:6,count:[.2,1]},
    disease:{minDays:9},misc:{minDays:5,mtbDays:4.8},world:{minDays:15,mtbDays:15},
    raidFriendlyPerYear:15,randomQuest:{onDays:10,minSpacingDays:3},
    orbital:{onDays:7,offDays:8},
    visitors:{trader:{minDays:5,perYear:5,spacingDays:6},visitor:{minDays:3,perYear:4,spacingDays:5},traveler:{minDays:1,perYear:6,spacingDays:1}},
  },
  phoebe:{
    id:'Phoebe',
    bigThreat:{minDays:13,onDays:8,offDays:8,minSpacingDays:0,count:[1,1],forceRaidBeforeDays:20},
    smallThreat:{minDays:13,onDays:8,offDays:8,count:[.2,1]},
    disease:{minDays:12},misc:{minDays:5,mtbDays:4.8},world:{minDays:15,mtbDays:15},
    raidFriendlyPerYear:15,randomQuest:{onDays:10,minSpacingDays:3},
    orbital:{onDays:7,offDays:8},
  },
  randy:{
    id:'Randy',
    randomMain:{minDays:1,mtbDays:1.35,spaceMtbDayFactor:2,spaceMinSpacingDays:2,maxThreatBigIntervalDays:13,minIncChancePopulationIntentFactor:.2,
      randomPointsFactorRange:[.5,1.5],weights:{Misc:3.5,ThreatBig:1.4,OrbitalVisitor:1.1,FactionArrival:2.4,ThreatSmall:.6,ShipChunkDrop:.22}},
    disease:{minDays:0},world:{minDays:1,mtbDays:15},
    raidFriendlyPerYear:10,randomQuest:{onDays:10,minSpacingDays:.2},
  },
} as const;

const profile=(storyteller:GameProfile['storyteller']):Pick<{gameProfile:GameProfile},'gameProfile'>=>({gameProfile:{...crashlandedProfile(),storyteller}});
const cassandra=profile('cassandra-partial'),phoebe=profile('phoebe-partial'),randy=profile('randy-partial');
const source={worldRandom:318777,mapId:4};
const YEAR_HITS=(randyFlag:boolean)=>assistIncidentHits482(source,0,1,randyFlag).length;
const days=(n:number):number=>Math.round(n*DAY);

describe('the three storytellers against the Core table',()=>{
  it('Cassandra: big and small threat cycles, orbital cycle and visitors',()=>{
    const t=CORE.cassandra,rule=homeThreatCycle382(cassandra);
    expect(rule).toEqual({start:days(t.bigThreat.minDays),active:days(t.bigThreat.onDays),cycle:days(t.bigThreat.onDays+t.bigThreat.offDays),spacing:days(t.bigThreat.minSpacingDays),bigCount:t.bigThreat.count[1]});
    expect([CASSANDRA_CYCLE_START,CASSANDRA_ACTIVE_TICKS,CASSANDRA_CYCLE_TICKS,CASSANDRA_MIN_SPACING]).toEqual([rule.start,rule.active,rule.cycle,rule.spacing]);
    expect([SMALL_CYCLE_START,SMALL_ACTIVE_TICKS,SMALL_CYCLE_TICKS]).toEqual([days(t.smallThreat.minDays),days(t.smallThreat.onDays),days(t.smallThreat.onDays+t.smallThreat.offDays)]);
    expect(SMALL_REFIRE_TICKS).toBe(days(2));
    expect([ORBITAL_CYCLE,ORBITAL_ACTIVE_CHECKS*ORBITAL_CHECK]).toEqual([days(t.orbital.onDays+t.orbital.offDays),days(t.orbital.onDays)]);
    expect(VISITOR_FLOWS.traveler).toMatchObject({minimum:days(t.visitors.traveler.minDays),count:t.visitors.traveler.perYear,spacing:days(t.visitors.traveler.spacingDays)});
    expect(VISITOR_FLOWS.visitor).toMatchObject({minimum:days(t.visitors.visitor.minDays),count:t.visitors.visitor.perYear,spacing:days(t.visitors.visitor.spacingDays)});
    expect(VISITOR_FLOWS.caravan).toMatchObject({minimum:days(t.visitors.trader.minDays),count:t.visitors.trader.perYear,spacing:days(t.visitors.trader.spacingDays)});
  });

  it('Phoebe: the longer, gentler threat cycle',()=>{
    const t=CORE.phoebe;
    expect(homeThreatCycle382(phoebe)).toEqual({start:days(t.bigThreat.minDays),active:days(t.bigThreat.onDays),cycle:days(t.bigThreat.onDays+t.bigThreat.offDays),spacing:0,bigCount:1});
    expect(fluFirstCheck382(phoebe)).toBe(days(t.disease.minDays)+FLU_CHECK_INTERVAL);
  });

  it('the first check of each calendar follows minDaysPassed: skipped while DaysPassed <= minDays, so one interval later',()=>{
    // Disease (Human and Animal): Cassandra 9, Phoebe 12, Randy 0.
    expect([cassandra,phoebe,randy].map(fluFirstCheck382)).toEqual([CORE.cassandra.disease.minDays,CORE.phoebe.disease.minDays,CORE.randy.disease.minDays].map(d=>days(d)+FLU_CHECK_INTERVAL));
    // Misc CategoryMTB at home: Cassandra and Phoebe 5; Randy has none (his Misc comes from RandomMain at day 1).
    expect(MISC_FIRST_CHECK).toBe(days(CORE.cassandra.misc.minDays)+100);
    expect([miscFirstCheck629(cassandra),miscFirstCheck629(phoebe)]).toEqual([MISC_FIRST_CHECK,MISC_FIRST_CHECK]);
    expect(miscFirstCheck629(randy)).toBe(days(CORE.randy.randomMain.minDays)+RANDY_CHECK_INTERVAL);
    expect(miscIntroTick629(cassandra)).toBe(MISC_INTRO_TICK);expect(miscIntroTick629(randy)).toBe(-1);
    // World misc CategoryMTB: 15 days for the other two, 1 for Randy.
    expect(WORLD_FIRST_CHECK).toBe(days(CORE.cassandra.world.minDays)+100);
    expect([worldFirstCheck629(cassandra),worldFirstCheck629(phoebe),worldFirstCheck629(randy)]).toEqual([WORLD_FIRST_CHECK,WORLD_FIRST_CHECK,days(CORE.randy.world.minDays)+100]);
    // Home threats: the earliest raid a save may hold.
    expect([cassandra,phoebe,randy].map(homeRaidFloor629)).toEqual([days(11),days(13),days(1)]);
  });

  it('RaidFriendly: 15 a year for Cassandra and Phoebe, 10 for Randy, with his own comp index in the seed',()=>{
    expect(YEAR_HITS(false)).toBe(CORE.cassandra.raidFriendlyPerYear);
    expect(YEAR_HITS(true)).toBe(CORE.randy.raidFriendlyPerYear);
    expect(assistIncidentHits482(source,0,1,true)).not.toEqual(assistIncidentHits482(source,0,1,false).slice(0,10));
  });

  it('RandomQuest: ten-day cycle, three days of spacing (Cassandra, Phoebe) or 0.2 day (Randy), at the comp index of each',()=>{
    expect([QUEST_SPACING_446,RANDY_QUEST_SPACING_629]).toEqual([CORE.cassandra.randomQuest.minSpacingDays,CORE.randy.randomQuest.minSpacingDays].map(d=>d*60));
    // Five base comps, then each storyteller's own list: Cassandra's RandomQuest is the 15th, Randy's the 8th.
    expect([CORE_RANDOM_QUEST_COMPONENT_446,RANDY_RANDOM_QUEST_COMPONENT_629]).toEqual([20,13]);
    const world={worldRandom:1234,settledAtCore:0};
    expect(coreQuestCycleSeed446(1234,3)).not.toBe(coreQuestCycleSeed446(1234,3,RANDY_RANDOM_QUEST_COMPONENT_629));
    const cassandraHits=Array.from({length:6},(_,c)=>naturalQuestHit446(1,c,1,world)!);
    const randyHits=Array.from({length:6},(_,c)=>naturalQuestHit446(1,c,1,world,true)!);
    expect(randyHits).not.toEqual(cassandraHits);
  });

  it('Randy: one RandomMain with the Core numbers',()=>{
    const m=CORE.randy.randomMain;
    expect(RANDY_FIRST_CHECK).toBe(days(m.minDays)+RANDY_CHECK_INTERVAL);
    expect(RANDY_MTB_DAYS).toBe(m.mtbDays);
    expect(RANDY_MAX_THREAT_BIG_TICKS).toBe(days(m.maxThreatBigIntervalDays));
    expect(RANDY_MIN_POPULATION_FACTOR).toBe(m.minIncChancePopulationIntentFactor);
    expect([RANDY_POINTS_FACTOR_MIN,RANDY_POINTS_FACTOR_MAX]).toEqual(m.randomPointsFactorRange);
    expect(RANDY_SMALL_REFIRE_TICKS).toBe(days(2));
    const w=m.weights;
    expect(Object.fromEntries(RANDY_CATEGORIES.map(c=>[c.id,c.weight]))).toEqual({misc:w.Misc,'threat-big':w.ThreatBig,'orbital-visitor':w.OrbitalVisitor,'faction-arrival':w.FactionArrival,'threat-small':w.ThreatSmall,'ship-chunk-drop':w.ShipChunkDrop});
  });
});
