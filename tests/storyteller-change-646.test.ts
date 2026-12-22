import {expect,test} from 'vitest';
import {applyCommand,stepWorld} from '../src/sim/engine';
import {homeThreatCycle382} from '../src/sim/game-profile';
import {INTRO_RAID_TICK} from '../src/sim/cassandra-raids';
import {changeStoryteller646} from '../src/sim/storyteller-change-646';
import {adoptSmallIncidents} from '../src/sim/cassandra-small';
import {adoptWorldIncidents} from '../src/sim/cassandra-world';
import {adoptRandyMain629} from '../src/sim/randy-main-629';
import {deserializeWorld,serializeWorld} from '../src/sim/serialization';
import {TICKS_PER_DAY,type World} from '../src/sim/types';
import {newColony629} from './helpers/randy-world-629';

// Page_SelectStorytellerInGame: Storyteller.Notify_DefChanged builds the new
// comps, which read the date; Elsewhere brings its calendars to that date.
type Teller='cassandra'|'phoebe'|'randy';
const choose=(w:World,storyteller:Teller)=>applyCommand(w,{type:'set-storyteller-646',storyteller});
const reload=(w:World)=>{const json=serializeWorld(w),back=deserializeWorld(json);expect(serializeWorld(back)).toBe(json);return back;};

test('every change of storyteller keeps a valid game that reloads and replays identically',()=>{
 for(const [from,to] of [['cassandra','phoebe'],['cassandra','randy'],['phoebe','cassandra'],['phoebe','randy'],['randy','cassandra'],['randy','phoebe']] as const){
  const w=newColony629(from);stepWorld(w,300);
  const difficulty=w.gameProfile!.difficulty;
  expect(choose(w,to),`${from} → ${to}`).toEqual({ok:true});
  expect(w.gameProfile).toMatchObject({storyteller:`${to}-partial`,difficulty,saveMode:'reloadable'});
  expect(!!w.randyMain629).toBe(to==='randy');
  const a=reload(w),b=reload(w);stepWorld(a,400);stepWorld(b,400);expect(serializeWorld(a)).toBe(serializeWorld(b));
  // And back, still from the same date.
  expect(choose(a,from)).toEqual({ok:true});reload(a);
 }
},240_000);

test('the threat windows are the new storyteller’s at the current date, nothing past is replayed',()=>{
 const w=newColony629('cassandra');stepWorld(w,200);
 // Before the introductory raid of day 5.4, its date stays.
 const intro=w.raids!.cassandra!;expect(intro.cycle).toBe(-1);
 choose(w,'phoebe');expect(w.raids!.cassandra).toEqual(intro);
 choose(w,'cassandra');
 // Day 40, in the middle of a Cassandra game: the agendas as play would have left them.
 const raids=w.raids!,classic=homeThreatCycle382(w);
 for(const days of [40,45,52]){
  const now=days*TICKS_PER_DAY,view={...w,tick:now,raids:{...raids,nextCheck:raids.nextCheck,cassandra:{...intro,cycle:2,pending:[classic.start+2*classic.cycle]}},smallIncidents:undefined} as unknown as World;
  adoptSmallIncidents(view);changeStoryteller646(view,'phoebe');
  const rule=homeThreatCycle382(view),agenda=view.raids!.cassandra!;
  expect(rule).not.toBe(classic);expect(agenda.pending).toHaveLength(1);
  expect(agenda.pending[0]!).toBeGreaterThan(now);expect(view.raids!.nextCheck).toBe(agenda.pending[0]);
  const start=rule.start+agenda.cycle*rule.cycle;
  expect(agenda.pending[0]!).toBeGreaterThanOrEqual(start);expect(agenda.pending[0]!).toBeLessThan(start+rule.active);
  // The current cycle if its hit is still ahead, else the next one: never a later one.
  expect(agenda.cycle-Math.max(0,Math.floor((now-rule.start)/rule.cycle))).toBeLessThanOrEqual(1);
  expect(view.smallIncidents!.adoptedAt).toBe(now);expect(view.smallIncidents!.pending.every(time=>time>now)).toBe(true);
 }
});

test('StoryState stays: the last big threat and the lone mad animal are not forgotten',()=>{
 const w=newColony629('cassandra');stepWorld(w,100);adoptSmallIncidents(w);adoptWorldIncidents(w);
 w.raids!.last={id:1,tick:80,reason:'withdrawn',killed:0,downed:0,escaped:1} as never;
 w.smallIncidents!.lastIncidentTick=60;
 choose(w,'randy');
 expect(w.randyMain629).toMatchObject({adoptedAt:w.tick,lastThreatBigTick:80,lastSmallTick:60,checks:0});
 w.randyMain629!.lastSmallTick=90;
 choose(w,'phoebe');expect(w.randyMain629).toBeUndefined();expect(w.smallIncidents).toMatchObject({lastIncidentTick:90,incidents:0,opportunities:0});
 choose(w,'randy');expect(adoptRandyMain629(w)!.lastSmallTick).toBe(90);
});

test('the first checks move to the new storyteller’s, and an early incident of Randy stays valid with another',()=>{
 const w=newColony629('randy');stepWorld(w,100);
 const randyFlu=w.fluIncidents!.nextCheck,randyWorld=w.worldIncidents!.nextCheck;
 choose(w,'cassandra');
 expect(w.fluIncidents!.nextCheck).toBe(9*TICKS_PER_DAY+100);expect(w.worldIncidents!.nextCheck).toBe(15*TICKS_PER_DAY+100);
 choose(w,'phoebe');expect(w.fluIncidents!.nextCheck).toBe(12*TICKS_PER_DAY+100);
 choose(w,'randy');expect([w.fluIncidents!.nextCheck,w.worldIncidents!.nextCheck]).toEqual([randyFlu,randyWorld]);
 // Randy checked diseases since the first interval: the count stays true for Cassandra.
 stepWorld(w,300);expect(w.fluIncidents!.checks).toBeGreaterThan(0);
 choose(w,'cassandra');reload(w);
},120_000);

test('refuses a bad choice, an older format and the tutorial; the same storyteller changes nothing',()=>{
 const w=newColony629('cassandra');stepWorld(w,100);const before=serializeWorld(w);
 for(const command of [{type:'set-storyteller-646',storyteller:'tutor'},{type:'set-storyteller-646'},{type:'set-storyteller-646',storyteller:'randy',difficulty:'peaceful'}])
  expect(applyCommand(w,command as never).ok).toBe(false);
 expect(choose(w,'cassandra')).toEqual({ok:true});expect(serializeWorld(w)).toBe(before);
});

test('the lone intro raider of Cassandra stays valid once Randy tells the story',()=>{
 const w=newColony629('cassandra'),floor=homeThreatCycle382(w).start;
 // The dated facts alone: the raid record of day 5.4 read with every storyteller.
 expect(INTRO_RAID_TICK).toBeLessThan(floor);
 stepWorld(w,INTRO_RAID_TICK-w.tick+1);
 const intro=w.raids!.active;expect(intro?.startedAt).toBe(INTRO_RAID_TICK);expect(intro!.composition).toBeUndefined();
 for(const to of ['randy','phoebe','cassandra'] as const){choose(w,to);reload(w);}
},600_000);
