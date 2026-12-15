import {expect,it} from 'vitest';
import {TICKS_PER_DAY} from '../src/sim/types.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {MISC_CHECK_INTERVAL,MISC_COLD_COOLDOWN,MISC_ECLIPSE_COOLDOWN,MISC_HEAT_COOLDOWN,MISC_RAW_WEIGHT,miscLotteryRows329} from '../src/sim/cassandra-misc.ts';
import {SMALL_ANIMAL_WEIGHT,SMALL_REFIRE_TICKS} from '../src/sim/cassandra-small.ts';
import {SOLAR_FLARE_COOLDOWN} from '../src/sim/cassandra-world.ts';
import {AURORA_MAX_DURATION_CORE305,AURORA_MIN_DURATION_CORE305,AURORA_REFIRE_TICKS305} from '../src/sim/misc-incidents-305.ts';
import {ECLIPSE_MAX_DURATION,ECLIPSE_MIN_DURATION} from '../src/sim/eclipse.ts';
import {FLASHSTORM_COOLDOWN} from '../src/sim/flashstorm.ts';
import {SHORT_CIRCUIT_COOLDOWN} from '../src/sim/short-circuit.ts';
import {CROP_BLIGHT_COOLDOWN} from '../src/sim/crop-blight-incident.ts';
import {COLD_SNAP_MAX_OFFSET} from '../src/sim/cold-snap.ts';
import {PSYCHIC_DURATION_DAYS_350} from '../src/sim/psychic-state-350.ts';
import {PSYCHIC_REFIRE_DAYS_350} from '../src/sim/psychic-emanation-350.ts';
import {TOXIC_FALLOUT_COOLDOWN_DAYS294,TOXIC_FALLOUT_FIRST_DAY294,TOXIC_FALLOUT_MAX_CORE294,TOXIC_FALLOUT_MIN_CORE294} from '../src/sim/toxic-fallout-state-294.ts';
import {VOLCANIC_WINTER_FIRST_DAY310,VOLCANIC_WINTER_MAX_CORE310,VOLCANIC_WINTER_MIN_CORE310,VOLCANIC_WINTER_REFIRE_DAYS310} from '../src/sim/volcanic-winter-state-310.ts';
import {CARAVAN_BIOME_MTB_261} from '../src/sim/caravan-incident-calculation-261.ts';
import {STRANGER_MIN_GREATEST_POPULATION,STRANGER_REFIRE_TICKS} from '../src/sim/stranger-in-black.ts';
import {malariaGeographicCamp454} from './scenarios/malaria-geography-v454.ts';

/* Core 1.6.4871 values, read from Data/Core/Defs/Storyteller/Incidents_*.xml by
 * scripts/incidents-audit.py. A day is 60 000 Core ticks, 6 000 Elsewhere ticks. */
const DAY=TICKS_PER_DAY;

it('draws the Misc lottery with the baseChance of every Core Misc incident',()=>{
  const w=malariaGeographicCamp454('temperate-forest',2).w;stepWorld(w,1);
  const rows=miscLotteryRows329(w,w.miscIncidents!);
  const weights=Object.fromEntries(rows.map(r=>[r.id,r.weight]));
  expect(weights).toEqual({
    'heat-wave':1,flashstorm:.4,'refugee-pod':1.5,'cold-snap':1,'resource-pod':1,'psychic-soothe':1,'self-tame':1,'ambrosia-sprout':1,
    'farm-animals':.4,'wanderer-join':.4,'thrumbo-passes':.7,'ransom-demand':2,meteorite:.5,'herd-migration':1,'wild-man':1,
    'psychic-drone':1,'toxic-fallout':.12,'volcanic-winter':.08,'short-circuit':1,'crop-blight':.3,alphabeavers:.5,
  });
  // The population effect column: IncreaseEasy -0.4, IncreaseMedium 0, IncreaseHard 0.4.
  const effect=Object.fromEntries(rows.filter(r=>r.population!==null).map(r=>[r.id,r.population]));
  expect(effect).toEqual({'refugee-pod':0,'wanderer-join':-.4,'ransom-demand':.4,'wild-man':0});
  expect(rows.reduce((sum,r)=>sum+r.weight,0)).toBeCloseTo(MISC_RAW_WEIGHT,10);
  expect(MISC_CHECK_INTERVAL).toBe(100);
});

it('keeps the Core refire delays of the Misc and World incidents',()=>{
  expect(MISC_HEAT_COOLDOWN).toBe(30*DAY);expect(MISC_COLD_COOLDOWN).toBe(30*DAY);
  expect(MISC_ECLIPSE_COOLDOWN).toBe(15*DAY);expect(SOLAR_FLARE_COOLDOWN).toBe(15*DAY);expect(AURORA_REFIRE_TICKS305).toBe(15*DAY);
  expect(FLASHSTORM_COOLDOWN).toBe(15*DAY);expect(SHORT_CIRCUIT_COOLDOWN).toBe(8*DAY);expect(CROP_BLIGHT_COOLDOWN).toBe(30*DAY);
  expect(PSYCHIC_REFIRE_DAYS_350).toBe(15);
  expect(TOXIC_FALLOUT_COOLDOWN_DAYS294).toBe(90);expect(TOXIC_FALLOUT_FIRST_DAY294).toBe(60);
  expect(VOLCANIC_WINTER_REFIRE_DAYS310).toBe(140);expect(VOLCANIC_WINTER_FIRST_DAY310).toBe(60);
  expect(SMALL_REFIRE_TICKS).toBe(2*DAY);expect(SMALL_ANIMAL_WEIGHT).toBe(5);
  expect(STRANGER_REFIRE_TICKS).toBe(60*DAY);expect(STRANGER_MIN_GREATEST_POPULATION).toBe(3);
});

it('keeps the Core durations (days) of the game conditions',()=>{
  // Core durationDays, in Core ticks (60 000 a day); Elsewhere ticks are tenths.
  expect([TOXIC_FALLOUT_MIN_CORE294,TOXIC_FALLOUT_MAX_CORE294]).toEqual([2.5*60000,10.5*60000]);
  expect([VOLCANIC_WINTER_MIN_CORE310,VOLCANIC_WINTER_MAX_CORE310]).toEqual([7.5*60000,40*60000]);
  expect([AURORA_MIN_DURATION_CORE305,AURORA_MAX_DURATION_CORE305]).toEqual([.125*60000,.35*60000]);
  expect([ECLIPSE_MIN_DURATION*10,ECLIPSE_MAX_DURATION*10]).toEqual([.75*60000,1.25*60000]);
  expect(PSYCHIC_DURATION_DAYS_350.drone).toEqual([.75,1.75]);expect(PSYCHIC_DURATION_DAYS_350.soothe).toEqual([1.5,3]);
  // GameCondition_TemperatureOffset of the cold snap.
  expect(COLD_SNAP_MAX_OFFSET).toBe(-20);
});

it('keeps the Core mean times of the caravan incidents by biome',()=>{
  const core={
    'temperate-forest':[20,10],'boreal-forest':[20,10],'tropical-rainforest':[20,10],'arid-shrubland':[20,10],
    desert:[30,15],tundra:[30,15],'tropical-swamp':[30,15],'temperate-swamp':[30,15],
    'cold-bog':[35,25],'extreme-desert':[35,25],'ice-sheet':[40,35],'sea-ice':[60,80],
  } as const;
  for(const [biome,[ambush,meeting]] of Object.entries(core))
    expect(CARAVAN_BIOME_MTB_261[biome as keyof typeof core]).toEqual({ambush,'manhunter-ambush':ambush,meeting,demand:ambush});
});
