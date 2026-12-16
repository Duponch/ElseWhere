import {describe,expect,it} from 'vitest';
import {newColony629} from './helpers/randy-world-629.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {validGameProfile} from '../src/sim/game-profile-save.ts';
import {crashlandedProfile,isRandy629} from '../src/sim/game-profile.ts';
import {isColonist} from '../src/sim/affiliation.ts';
import {mtbEventOccurs360} from '../src/sim/inspirations-360.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {adoptRwsProfile382,importRandyMain629} from '../src/import/rimworld/import-clock.ts';
import type {ImportContext} from '../src/import/rimworld/convert.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {readRwsSave} from '../src/import/rimworld/rws-save.ts';
import {readFileSync} from 'node:fs';
import {createWorld} from '../src/sim/index.ts';
import {
  RANDY_CATEGORIES,RANDY_CHECK_INTERVAL,RANDY_FIRST_CHECK,RANDY_MAX_THREAT_BIG_TICKS,RANDY_MTB_DAYS,
  adoptRandyMain629,advanceRandyMain629,chooseRandyCategory629,validRandyMain629,
} from '../src/sim/randy-main-629.ts';
import {TICKS_PER_DAY,type World} from '../src/sim/types.ts';

const MISC=0,THREAT_BIG=1,ORBITAL=2,ARRIVAL=3,SMALL=4,CHUNK=5;
const DAY=TICKS_PER_DAY;

/** The comp's own stream, restated: one xorshift32 per draw. */
const nextState=(n:number):number=>{n^=n<<13;n^=n>>>17;n^=n<<5;return n>>>0;};
function seededDraw(seed:number):()=>number {let s=seed;return ()=>{s=nextState(s);return s/0x100000000;};}
const MTB_CHANCE=1000/(RANDY_MTB_DAYS*60000);
const WEIGHT_SUM=RANDY_CATEGORIES.reduce((sum,c)=>sum+c.weight,0);
/** A comp stream whose first interval rolls an incident and whose category
 * draw falls in [lo,hi) of the cumulated weights. */
function streamFor(category:number):number {
  const lo=RANDY_CATEGORIES.slice(0,category).reduce((s,c)=>s+c.weight,0)/WEIGHT_SUM,hi=lo+RANDY_CATEGORIES[category]!.weight/WEIGHT_SUM;
  for(let seed=1;seed<5_000_000;seed++){
    const first=nextState(seed);if(first/0x100000000>=MTB_CHANCE)continue;
    const second=nextState(first)/0x100000000;if(second>=lo&&second<hi)return seed;
  }
  throw Error('no stream');
}
function landed(narrator:'randy'|'cassandra'='randy'):World {
  const w=newColony629(narrator);
  let guard=0;while(!w.pawns.some(isColonist)&&guard++<40)stepWorld(w,50);
  return w;
}
/** The comp alone, one storyteller interval after the other (the other
 * calendars are not stepped: this is the Randy calendar, not the colony). */
function playComp(w:World,to:number,onFire?:(tick:number,before:number[],after:number[])=>void):void {
  for(let tick=Math.floor(w.tick/RANDY_CHECK_INTERVAL)*RANDY_CHECK_INTERVAL+RANDY_CHECK_INTERVAL;tick<=to;tick+=RANDY_CHECK_INTERVAL){
    w.tick=tick;
    const state=w.randyMain629,before=state?[...state.fired]:[];
    advanceRandyMain629(w);
    if(onFire&&w.randyMain629&&w.randyMain629.fired.some((n,i)=>n!==before[i]))onFire(tick,before,[...w.randyMain629.fired]);
  }
}

describe('Randy Aléatoire: the profile and the first interval',()=>{
  it('is born with the colony, adopts at the first played step and never invents a past interval',()=>{
    const w=newColony629('randy');
    expect(w.gameProfile).toEqual({...crashlandedProfile(),storyteller:'randy-partial'});
    expect(isRandy629(w)).toBe(true);
    expect(w.randyMain629).toBeUndefined();
    expect(validateWorld(w)).toEqual([]);
    stepWorld(w,2);
    expect(w.randyMain629).toEqual({revision:1,adoptedAt:1,rng:w.randyMain629!.rng,nextCheck:RANDY_FIRST_CHECK,checks:0,rolls:0,
      fired:[0,0,0,0,0,0],lastThreatBigTick:-1,lastSmallTick:-1});
    expect(RANDY_FIRST_CHECK).toBe(DAY+RANDY_CHECK_INTERVAL);
    expect(validateWorld(w)).toEqual([]);
    // A Cassandra colony has none of it.
    const c=newColony629('cassandra');stepWorld(c,2);
    expect(c.gameProfile!.storyteller).toBe('cassandra-partial');expect(c.randyMain629).toBeUndefined();
  },600000);

  it('keeps Core minDaysPassed 1: nothing before the first interval after day 1',()=>{
    const w=landed();
    playComp(w,DAY);
    expect(w.randyMain629).toMatchObject({checks:0,rolls:0,fired:[0,0,0,0,0,0]});
    w.tick=DAY+RANDY_CHECK_INTERVAL;advanceRandyMain629(w);
    expect(w.randyMain629!.checks).toBe(1);
  },600000);
});

describe('Randy Aléatoire: the draw of the category',()=>{
  it('draws a category by Core weight (3.5, 1.4, 1.1, 2.4, 0.6, 0.22)',()=>{
    expect(RANDY_CATEGORIES.map(c=>[c.id,c.weight])).toEqual([['misc',3.5],['threat-big',1.4],['orbital-visitor',1.1],['faction-arrival',2.4],['threat-small',.6],['ship-chunk-drop',.22]]);
    const draw=seededDraw(629),counts=[0,0,0,0,0,0],n=200_000;
    for(let i=0;i<n;i++)counts[chooseRandyCategory629({tick:0},{lastThreatBigTick:0},new Set(),draw)]!++;
    RANDY_CATEGORIES.forEach((c,i)=>expect(Math.abs(counts[i]!/n-c.weight/WEIGHT_SUM)).toBeLessThan(.006));
  });

  it('skips a category already tried and draws again among the others',()=>{
    const draw=seededDraw(7),counts=[0,0,0,0,0,0],n=100_000,skip=new Set([MISC]);
    for(let i=0;i<n;i++)counts[chooseRandyCategory629({tick:0},{lastThreatBigTick:0},skip,draw)]!++;
    expect(counts[MISC]).toBe(0);
    const rest=WEIGHT_SUM-3.5;
    RANDY_CATEGORIES.forEach((c,i)=>{if(i!==MISC)expect(Math.abs(counts[i]!/n-c.weight/rest)).toBeLessThan(.008);});
  });

  it('forces a big threat once more than 13 days have passed since the last one, a longest interval and not a shortest',()=>{
    expect(RANDY_MAX_THREAT_BIG_TICKS).toBe(13*DAY);
    const draw=()=>0; // would be Misc
    expect(chooseRandyCategory629({tick:13*DAY},{lastThreatBigTick:0},new Set(),draw)).toBe(MISC);
    expect(chooseRandyCategory629({tick:13*DAY+1},{lastThreatBigTick:0},new Set(),draw)).toBe(THREAT_BIG);
    // A fresh game (never a big threat) is forced after the same 13 days.
    expect(chooseRandyCategory629({tick:13*DAY-2},{lastThreatBigTick:-1},new Set(),draw)).toBe(MISC);
    expect(chooseRandyCategory629({tick:13*DAY},{lastThreatBigTick:-1},new Set(),draw)).toBe(THREAT_BIG);
    // A big threat can also come at once by weight, even right after another: 13 days is not a minimum.
    expect(chooseRandyCategory629({tick:2*DAY},{lastThreatBigTick:2*DAY-100},new Set(),()=>.4)).toBe(THREAT_BIG);
    // Once the big threat category is skipped it is not forced again in the same interval.
    expect(chooseRandyCategory629({tick:20*DAY},{lastThreatBigTick:0},new Set([THREAT_BIG]),draw)).toBe(MISC);
  });

  it('rolls an incident one interval in 74 (mean time 1.35 days, 1000 Core ticks per interval)',()=>{
    const draw=seededDraw(135),n=1_000_000;let hits=0;
    for(let i=0;i<n;i++)if(mtbEventOccurs360(RANDY_MTB_DAYS,60000,1000,draw))hits++;
    const expected=n*MTB_CHANCE;
    expect(Math.abs(hits-expected)).toBeLessThan(4*Math.sqrt(expected));
    expect(MTB_CHANCE).toBeCloseTo(1/81,3);
  });
});

describe('Randy Aléatoire: 120 days of the calendar',()=>{
  it('fires incidents from every category, with a big threat at least every 13 days at the next incident',()=>{
    const w=landed();
    const bigTicks:number[]=[];let violations=0;
    const total=():number=>w.randyMain629!.fired.reduce((a,b)=>a+b,0);
    playComp(w,DAY,undefined);
    // Re-run interval by interval to observe each fire against the forced rule.
    for(let tick=DAY+RANDY_CHECK_INTERVAL;tick<=120*DAY;tick+=RANDY_CHECK_INTERVAL){
      const state=w.randyMain629!,last=state.lastThreatBigTick,before=total(),rollsBefore=state.rolls;
      w.tick=tick;advanceRandyMain629(w);
      if(state.lastThreatBigTick!==last)bigTicks.push(tick);
      if(state.rolls>rollsBefore&&total()>before&&tick-last>RANDY_MAX_THREAT_BIG_TICKS&&state.lastThreatBigTick!==tick)violations++;
    }
    const s=w.randyMain629!;
    expect(s.checks).toBe((120*DAY-RANDY_FIRST_CHECK)/RANDY_CHECK_INTERVAL+1);
    // About 120 days / 1.35 days, with the incidents that found no taker kept apart.
    expect(s.rolls).toBeGreaterThan(60);expect(s.rolls).toBeLessThan(125);
    expect(total()).toBeLessThanOrEqual(s.rolls);expect(total()).toBeGreaterThan(s.rolls*.8);
    for(const index of [MISC,THREAT_BIG,ORBITAL,ARRIVAL,SMALL,CHUNK])expect(s.fired[index],RANDY_CATEGORIES[index]!.id).toBeGreaterThan(0);
    // Misc is the first by weight.
    expect(s.fired[MISC]).toBeGreaterThan(s.fired[THREAT_BIG]!);
    expect(violations).toBe(0);
    expect(bigTicks.length).toBeGreaterThanOrEqual(9);
    // Every gap before a big threat stays near the 13 days: the forced draw waits for the next incident (mean 1.35 days).
    const gaps=bigTicks.map((t,i)=>t-(i?bigTicks[i-1]!:0));
    expect(Math.max(...gaps)).toBeLessThan(13*DAY+12*DAY);
    expect(validRandyMain629(JSON.parse(JSON.stringify({randyMain629:s})),629,{tick:w.tick,gameProfile:w.gameProfile})).toBe(true);
  },600000);

  it('replays byte for byte from the same save, and differs with another stream',()=>{
    const run=(seedShift=0):string=>{const w=landed();if(seedShift)w.randyMain629!.rng=seedShift;playComp(w,40*DAY);return JSON.stringify(w);};
    const a=run(),b=run(),c=run(streamFor(MISC));
    expect(a).toBe(b);
    expect(a).not.toBe(c);
  },600000);
});

describe('Randy Aléatoire: played, saved and resumed',()=>{
  it('fires a big threat through the engine, survives a save and resumes identically',()=>{
    const w=newColony629('randy');
    stepWorld(w,1);
    w.randyMain629!.rng=streamFor(THREAT_BIG);
    stepWorld(w,RANDY_FIRST_CHECK-w.tick);
    const s=w.randyMain629!;
    expect(w.tick).toBe(RANDY_FIRST_CHECK);
    expect(s).toMatchObject({checks:1,rolls:1});
    expect(s.fired[THREAT_BIG]).toBe(1);
    expect(s.lastThreatBigTick).toBe(RANDY_FIRST_CHECK);
    expect(validateWorld(w)).toEqual([]);
    const saved=serializeWorld(w),resumed=deserializeWorld(saved);
    expect(resumed.randyMain629).toEqual(s);
    stepWorld(w,300);stepWorld(resumed,300);
    expect(serializeWorld(resumed)).toBe(serializeWorld(w));
  },900000);
});

describe('Randy Aléatoire: the save refuses what is not his',()=>{
  const fresh=():Record<string,unknown>=>{const w=newColony629('randy');stepWorld(w,2);return JSON.parse(serializeWorld(w)) as Record<string,unknown>;};
  it('accepts its profile only from schema 629 and its field only for him, closed and bounded',()=>{
    const profile=(crashlandedProfile()),randy={...profile,storyteller:'randy-partial' as const};
    expect(validGameProfile(randy,629,{id:'crashlanded'})).toBe(true);
    expect(validGameProfile(randy,628,{id:'crashlanded'})).toBe(false);
    expect(validGameProfile({...randy,storyteller:'randy'},629,{id:'crashlanded'})).toBe(false);
    const raw=fresh();
    const bad=(change:(state:Record<string,unknown>)=>void,message='Randy')=>{
      const copy=JSON.parse(JSON.stringify(raw)) as Record<string,unknown>;change(copy.randyMain629 as Record<string,unknown>);
      expect(()=>deserializeWorld(JSON.stringify(copy))).toThrow(message);
    };
    bad(s=>{s.extra=1;});
    bad(s=>{delete s.rolls;});
    bad(s=>{s.nextCheck=(s.nextCheck as number)+1;});
    bad(s=>{s.checks=10;});
    bad(s=>{s.rolls=1;});
    bad(s=>{(s.fired as number[]).pop();});
    bad(s=>{s.lastThreatBigTick=999999999;});
    bad(s=>{s.rng=0;});
    // The field belongs to his game only.
    const cassandra=JSON.parse(JSON.stringify(raw)) as Record<string,unknown>;
    (cassandra.gameProfile as Record<string,unknown>).storyteller='cassandra-partial';
    expect(()=>deserializeWorld(JSON.stringify(cassandra))).toThrow('Randy');
    // Below its schema the field is refused, and so is the profile alone.
    const old=JSON.parse(JSON.stringify(raw)) as Record<string,unknown>;old.schemaVersion=628;
    expect(()=>deserializeWorld(JSON.stringify(old))).toThrow();
    expect(()=>deserializeWorld(asOldSchema(JSON.stringify(raw),628))).toThrow(); // the profile is future too
    // A real 628 save of another narrator migrates by its number and gains nothing.
    const other=newColony629('cassandra');stepWorld(other,2);
    const migrated=deserializeWorld(asOldSchema(serializeWorld(other),628));
    expect(migrated.schemaVersion).toBe(other.schemaVersion);
    expect(migrated.randyMain629).toBeUndefined();
    expect(migrated.gameProfile!.storyteller).toBe('cassandra-partial');
  },900000);
});

describe('Randy Aléatoire: a RimWorld game played with him',()=>{
  const fixture=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
  const asRandy=fixture.replace('<def>Cassandra</def><difficulty>Medium</difficulty>','<def>Randy</def><difficulty>Medium</difficulty>');
  it('keeps the profile and the last big threat of the map',()=>{
    const save=readRwsSave(asRandy),w=createWorld(42,16,16),notes=new ImportNotes();
    w.gameProfile=crashlandedProfile();w.tick=60500;
    adoptRwsProfile382({w,save,notes});
    expect(w.gameProfile!.storyteller).toBe('randy-partial');
    expect(validGameProfile(w.gameProfile,629,{id:'crashlanded'})).toBe(true);
    const ctx=(xml:string)=>({w,map:{node:parseXml(`<li>${xml}</li>`)},notes}) as unknown as ImportContext;
    // The map was saved at Core tick 605 003; the last big threat fell at Core tick 300 007.
    importRandyMain629(ctx('<storyState><lastThreatBigTick>300007</lastThreatBigTick></storyState>'),605003);
    expect(w.randyMain629).toEqual({revision:1,adoptedAt:60500,rng:w.randyMain629!.rng,nextCheck:60600,checks:0,rolls:0,fired:[0,0,0,0,0,0],lastThreatBigTick:30000,lastSmallTick:-1});
    expect(validRandyMain629({randyMain629:w.randyMain629},629,w)).toBe(true);
    // Never a big threat: Core saves -1.
    delete w.randyMain629;
    importRandyMain629(ctx('<storyState><lastThreatBigTick>-1</lastThreatBigTick></storyState>'),605000);
    expect(w.randyMain629!.lastThreatBigTick).toBe(-1);
    // A date in the future of the clock is refused, not trusted.
    delete w.randyMain629;
    importRandyMain629(ctx('<storyState><lastThreatBigTick>9999999999</lastThreatBigTick></storyState>'),605000);
    expect(w.randyMain629!.lastThreatBigTick).toBe(-1);
    // Another narrator keeps its own calendars.
    const cassandra=createWorld(43,16,16);cassandra.gameProfile=crashlandedProfile();
    importRandyMain629({w:cassandra,map:{node:parseXml('<li/>')},notes} as unknown as ImportContext,0);
    expect(cassandra.randyMain629).toBeUndefined();
  });
});
