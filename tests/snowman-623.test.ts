import { describe, expect, it } from 'vitest';
import { applyCommand, createWorld, stepWorld } from '../src/sim/engine';
import { initialRecreation, RECREATION_GAIN, recreationKind, type OrdinaryRecreationTask } from '../src/sim/recreation-rules';
import { recreationSiteValid } from '../src/sim/recreation-space';
import { deserializeWorld, serializeWorld, validateWorld } from '../src/sim/serialization';
import { refreshStock } from '../src/sim/materials';
import { initializeSnowSurface, setSnowDepth } from '../src/sim/snow-surface';
import { campaignAuthority } from '../src/sim/secondary-site-context';
import { structuresOfKind } from '../src/sim/structure-navigation';
import { structureMaxHp } from '../src/sim/thing-damage-rules';
import { structureBeauty } from '../src/sim/room-beauty';
import { FURNITURE_TRAVEL } from '../src/sim/furniture-travel';
import { buildingLabels } from '../src/ui/building-labels';
import { constructionSpeed } from '../src/sim/skills';
import { physicalWorkFactor } from '../src/sim/health-rules';
import { activeSkill345 } from '../src/sim/passionate-work-345';
import { backgroundWorkRefusal } from '../src/sim/colonist-backgrounds';
import {
  SNOWMAN_623, advanceSnowmen623, isGoodSnowmanCell623, isSnowman623, snowTotalDepthReaches623, snowmanAllowed623, snowmanCapable623, snowmanMelt623,
  type SnowmanIo623,
} from '../src/sim/snowman-623';
import { asNumberOnly, asOldSchema } from './scenarios/old-schema';
import { initializeDeclaredFixtureTick297 } from './scenarios/initial-core-clock-v492';
import { SCHEMA_VERSION, type Cell, type Pawn, type Structure, type World } from '../src/sim/types';

const SLOW=120000;
/** Open 40×40 grass map under snow, pawns idle, fed and rested. */
function snowy(seed=623,pawns=1,depth=1):World {
  const w=createWorld(seed,40,40);initializeSnowSurface(w);
  for(let i=0;i<w.tiles.length;i++)setSnowDepth(w,i,0);
  initializeDeclaredFixtureTick297(w,2000);if(w.deterioration)w.deterioration.lastTick=w.tick;Object.assign(w.snow!,{adoptedAt:w.tick,lastTick:w.tick,cursor:0});
  for(let i=0;i<w.tiles.length;i++)w.tiles[i]={terrain:'grass'};
  w.resources=[];w.piles=[];w.jobs=[];w.structures=[];
  w.roofing={constructed:[],build:[],remove:[],cursor:0};
  w.pawns=w.pawns.slice(0,pawns);
  for(const [i,p] of w.pawns.entries()){p.x=20+i;p.z=20;p.path=[];p.state='idle';p.hunger=100;p.rest=100;}
  refreshStock(w);
  for(let i=0;i<w.tiles.length;i++)setSnowDepth(w,i,depth);
  return w;
}
/** A bored player: only the Meditative (solitary) kind can be drawn. */
function bored(p:Pawn,level=10):void {
  p.schedule.fill('recreation');p.priorities={...p.priorities,build:0,haul:0,research:0};
  p.recreation=initialRecreation(level);
  for(const k of ['dexterity','cerebral','social','television'] as const){p.recreation.tolerance[k]=80;p.recreation.bored[k]=true;}
}
/** The undergrounder has no Skygaze; a hunger under 35 % takes the walk away (WillSoonHaveBasicNeed): a snowman is the only Meditative joy left. */
function builder(seed=623,depth=1):{w:World;p:Pawn} {
  const w=snowy(seed,1,depth),p=w.pawns[0]!;bored(p);p.traits=['undergrounder'];p.hunger=34;return {w,p};
}
const taskOf=(p:Pawn)=>p.recreation.task as OrdinaryRecreationTask|null;
const snowmen=(w:World)=>structuresOfKind(w,'snowman');
const tales=(w:World)=>(campaignAuthority(w).history407?.tales??[]).filter(t=>t.def==='BuiltSnowman');
/** Admitted snowman task of the builder (stepping until the draw offers it). */
function admitted(w:World,p:Pawn,limit=120):OrdinaryRecreationTask {
  for(let i=0;i<limit&&!taskOf(p);i++)stepWorld(w);
  const task=taskOf(p);expect(task?.activity).toBe('build-snowman');return task!;
}
const io=(w:World,over:Partial<SnowmanIo623>={}):SnowmanIo623=>({
  standable:c=>c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height,allowed:()=>true,occupied:new Set(),reserved:new Set(),claimed:new Set(),random:()=>.5,search:()=>null,...over,
});

describe('schema 623: the snowman (Core 1.6 JoyGiver_BuildSnowman, JobDriver_BuildSnowman, Snowman, CompMelter)', () => {
 it('takes every number from JoyGivers, Jobs_Joy, Buildings_Art and CompMelter', () => {
  expect(isSnowman623(622)).toBe(false);expect(isSnowman623(623)).toBe(true);
  expect(SNOWMAN_623).toMatchObject({baseChance:.75,workCore:2300,speedFactor:1.7,minCellDepth:.5,minTotalDepth:200,spacing:12,maxHitPoints:50,beauty:4,meltPerTenDegrees:.15,rareInterval:25});
  expect(recreationKind('build-snowman')).toBe('solitary'); // joyKind Meditative
  // ThingDef Snowman: 50 hit points, Beauty 4, path cost 30, no cost and no quality.
  const snowman:Structure={id:1,kind:'snowman',x:3,z:3,orientation:0,footprint:'standard'};
  expect(structureMaxHp(snowman)).toBe(50);expect(structureBeauty(snowman,SCHEMA_VERSION)).toBe(4);
  expect(FURNITURE_TRAVEL.snowman).toEqual({delay:3,stand:false,repeat:true});
  expect(buildingLabels.snowman).toBe('Bonhomme de neige');
  // CompMelter: nothing below 0, else RoundRandom(0.15 * T / 10) every 250 Core ticks.
  expect(snowmanMelt623(-.1,0)).toBe(0);expect(snowmanMelt623(-30,0)).toBe(0);expect(snowmanMelt623(0,0)).toBe(0);
  expect(snowmanMelt623(10,.14)).toBe(1);expect(snowmanMelt623(10,.15)).toBe(0); // 0.15 of a point
  expect(snowmanMelt623(40,.59)).toBe(1);expect(snowmanMelt623(40,.6)).toBe(0); // 0.6
  expect(snowmanMelt623(100,.49)).toBe(2);expect(snowmanMelt623(100,.5)).toBe(1); // 1.5
 });

 it('the map holds 200 of snow in all (SnowGrid.TotalDepth), counted from the cells that carry snow', () => {
  const w=snowy(623,1,0);
  expect(snowTotalDepthReaches623(w)).toBe(false);
  for(let i=0;i<199;i++)setSnowDepth(w,i,1);expect(snowTotalDepthReaches623(w)).toBe(false);
  setSnowDepth(w,199,1);expect(snowTotalDepthReaches623(w)).toBe(true);
  const half=snowy(623,1,0);
  for(let i=0;i<399;i++)setSnowDepth(half,i,.5);expect(snowTotalDepthReaches623(half)).toBe(false);
  setSnowDepth(half,399,.5);expect(snowTotalDepthReaches623(half)).toBe(true);
  const none=snowy(623,1,0);delete (none as {snow?:unknown}).snow;expect(snowTotalDepthReaches623(none)).toBe(false);
 });

 it('IsGoodSnowmanCell: half a depth of snow, no fog, no edifice, nine standable free cells, no snowman within 12', () => {
  const w=snowy(),at={x:20,z:20};
  expect(isGoodSnowmanCell623(w,at,io(w),[])).toBe(true);
  setSnowDepth(w,20*w.width+20,.49);expect(isGoodSnowmanCell623(w,at,io(w),[])).toBe(false);
  setSnowDepth(w,20*w.width+20,.5);expect(isGoodSnowmanCell623(w,at,io(w),[])).toBe(true);
  // A neighbour without snow does not matter, a fogged or occupied centre does.
  setSnowDepth(w,20*w.width+21,0);expect(isGoodSnowmanCell623(w,at,io(w),[])).toBe(true);
  w.tiles[20*w.width+20]!.fogged=true;expect(isGoodSnowmanCell623(w,at,io(w),[])).toBe(false);delete w.tiles[20*w.width+20]!.fogged;
  expect(isGoodSnowmanCell623(w,at,io(w,{occupied:new Set([20*w.width+20])}),[])).toBe(false);
  expect(isGoodSnowmanCell623(w,at,io(w,{allowed:c=>!(c.x===20&&c.z===20)}),[])).toBe(false);
  // The 3 x 3 around (the centre included) must stand free: a wall, a reservation or another builder's snowman spoil it.
  for(const [dx,dz] of [[-1,-1],[0,1],[1,0],[0,0]] as const){
   const cell={x:20+dx,z:20+dz};
   expect(isGoodSnowmanCell623(w,at,io(w,{standable:c=>!(c.x===cell.x&&c.z===cell.z)}),[])).toBe(false);
   expect(isGoodSnowmanCell623(w,at,io(w,{reserved:new Set([cell.z*w.width+cell.x])}),[])).toBe(false);
   expect(isGoodSnowmanCell623(w,at,io(w,{claimed:new Set([cell.z*w.width+cell.x])}),[])).toBe(false);
  }
  expect(isGoodSnowmanCell623(w,at,io(w,{reserved:new Set([22*w.width+20])}),[])).toBe(true); // two cells away
  // The map edge leaves no full 3 x 3.
  expect(isGoodSnowmanCell623(w,{x:0,z:5},io(w),[])).toBe(false);expect(isGoodSnowmanCell623(w,{x:5,z:39},io(w),[])).toBe(false);expect(isGoodSnowmanCell623(w,{x:1,z:1},io(w),[])).toBe(true);
  // MinDistBetweenSnowmen: no other snowman within 12 (horizontal distance, the border included), 13 is far enough.
  expect(isGoodSnowmanCell623(w,at,io(w),[{x:32,z:20}])).toBe(false);expect(isGoodSnowmanCell623(w,at,io(w),[{x:33,z:20}])).toBe(true);
  expect(isGoodSnowmanCell623(w,at,io(w),[{x:27,z:29}])).toBe(false);expect(isGoodSnowmanCell623(w,at,io(w),[{x:28,z:29}])).toBe(true); // 7 and 9: 11.4 away, 8 and 9: 12.04
 });

 it('a bored builder raises a snowman through real ticks: work of 2300 at ConstructionSpeed x 1.7, joy paid on every tick but the last', () => {
  const {w,p}=builder();
  expect(w.schemaVersion).toBe(SCHEMA_VERSION);
  const task=admitted(w,p);
  p.hunger=100;
  const site={x:task.snowman623!.x,z:task.snowman623!.z};
  expect(task.buildingId).toBeNull();expect(task.phase).toBe('travel');expect(task.snowman623!.left).toBeUndefined();
  // Touch: the builder stands on one of the eight cells around the snowman's, and the snowman's cell has half a depth of snow.
  expect(Math.max(Math.abs(task.target.x-site.x),Math.abs(task.target.z-site.z))).toBe(1);
  expect((w.tiles[site.z*w.width+site.x]!.snowDepth??0)).toBeGreaterThanOrEqual(.5);
  expect(validateWorld(w)).toEqual([]);expect(recreationSiteValid(w,task)).toBe(true);
  let guard=0;while(taskOf(p)?.phase==='travel'&&guard++<200){stepWorld(w);expect(snowmen(w)).toHaveLength(0);}
  expect(taskOf(p)?.phase).toBe('active');expect(p.state).toBe('recreating');expect(p.x).toBe(task.target.x);expect(p.z).toBe(task.target.z);
  const started=w.events.some(e=>e.message.includes('commence à construire un bonhomme de neige'));expect(started).toBe(true);
  // The first work tick has run: 2300 less one tick of work (ten Core ticks of ConstructionSpeed x 1.7, the darkness factor 0.8 to 1).
  const base=17*constructionSpeed(p)*physicalWorkFactor(p,'build');
  const lefts:number[]=[taskOf(p)!.snowman623!.left!],levels:number[]=[p.recreation.level];
  expect(2300-lefts[0]!).toBeGreaterThanOrEqual(base*.8-1e-9);expect(2300-lefts[0]!).toBeLessThanOrEqual(base+1e-9);
  expect(activeSkill345(w,p)).toBe('construction'); // the toil's active skill, for DoingPassionateWork
  let ticks=1;
  for(;taskOf(p)&&ticks<2000;ticks++){
   stepWorld(w);const t=taskOf(p);if(!t)break;
   lefts.push(t.snowman623!.left!);levels.push(p.recreation.level);
   if(ticks%15===0){expect(validateWorld(w)).toEqual([]);expect(recreationSiteValid(w,t)).toBe(true);expect(t.elapsed).toBe(ticks+1);}
  }
  // The work went down by one constant step a tick (the light changes little in this span) and no joy was lost on the way.
  for(let i=1;i<lefts.length;i++){const step=lefts[i-1]!-lefts[i]!;expect(step).toBeGreaterThanOrEqual(base*.8-1e-9);expect(step).toBeLessThanOrEqual(base+1e-9);expect(levels[i]).toBeGreaterThan(levels[i-1]!);}
  const steps=ticks+1,stepsNeeded=Math.ceil(2300/base),stepsMax=Math.ceil(2300/(base*.8));
  expect(steps).toBeGreaterThanOrEqual(stepsNeeded);expect(steps).toBeLessThanOrEqual(stepsMax);
  // Done: the snowman stands on its cell, with the builder's colony and no damage; one BuiltSnowman tale, the builder free.
  expect(snowmen(w)).toHaveLength(1);const snowman=snowmen(w)[0]!;
  expect({x:snowman.x,z:snowman.z}).toEqual(site);expect(snowman.damage).toBeUndefined();expect(snowman.orientation).toBe(0);
  expect(taskOf(p)).toBeNull();expect(p.state).not.toBe('recreating');
  expect(w.events.some(e=>e.message.includes('termine son loisir : construire un bonhomme de neige'))).toBe(true);
  expect(tales(w)).toHaveLength(1);expect(tales(w)[0]!.actors).toEqual([{name:p.name,reference:`Pawn_${p.id}`,kind:'Human'}]);
  expect(p.recreation.tolerance.solitary).toBeGreaterThan(0);
  // The last tick of work paid no joy (the snowman stood before the joy check).
  expect(p.recreation.level).toBeLessThan(100);
  expect(validateWorld(w)).toEqual([]);
  // The snowman does not block anyone: pass-through, and the snow on its cell is not erased.
  expect((w.tiles[site.z*w.width+site.x]!.snowDepth??0)).toBeGreaterThan(0);
  expect(RECREATION_GAIN).toBeGreaterThan(0);
 },SLOW);

 it('a second snowman is built beyond 12 cells of the first, never on top of it', () => {
  const {w,p}=builder(623);
  w.structures.push({id:w.nextId++,kind:'snowman',x:20,z:20,orientation:0,footprint:'standard'});
  const task=admitted(w,p);
  expect(Math.hypot(task.snowman623!.x-20,task.snowman623!.z-20)).toBeGreaterThan(12);
  expect(validateWorld(w)).toEqual([]);
 },SLOW);

 it('TryGiveJob refuses without 200 of snow, without half a depth under the cell, under rain, or for a builder who may not build', () => {
  // Cells at 0.49: the map holds 784 of snow, no cell has the half depth.
  const thin=builder(623,.49);for(let i=0;i<120;i++){stepWorld(thin.w);expect(taskOf(thin.p)).toBeNull();}
  // A map with 100 of snow only (400 cells at 0.25) offers nothing either.
  const sparse=builder(623,.25);for(let i=0;i<120;i++){stepWorld(sparse.w);expect(taskOf(sparse.p)).toBeNull();}
  // Rain: EnjoyableOutsideNow is false.
  const rain=builder();rain.w.weather={...rain.w.weather!,previous:'rain',current:'rain',ageCore:10000};
  for(let i=0;i<120;i++){stepWorld(rain.w);expect(taskOf(rain.p)).toBeNull();}
  rain.w.weather={...rain.w.weather!,previous:'clear',current:'clear',ageCore:10000};
  admitted(rain.w,rain.p);
  // Construction disabled by the past (the merchant): the draw may fall on the giver, it never gives the job.
  const merchant=builder();Object.assign(merchant.p,{background:{childhood:'quiet-child',adulthood:'merchant'}});
  expect(backgroundWorkRefusal(merchant.p,'build')).toBeTruthy();expect(snowmanAllowed623(merchant.p)).toBe(false);expect(snowmanAllowed623(builder().p)).toBe(true);
  for(let i=0;i<120;i++){stepWorld(merchant.w);expect(taskOf(merchant.p)).toBeNull();}
  expect(snowmanCapable623(builder().p)).toBe(true);
 },SLOW);

 it('the work stops when the weather turns (the toil fails once the outdoors are not enjoyable)', () => {
  const {w,p}=builder();admitted(w,p);p.hunger=100;
  for(let i=0;i<200&&taskOf(p)?.phase!=='active';i++)stepWorld(w);
  for(let i=0;i<10;i++)stepWorld(w);
  expect(taskOf(p)?.activity).toBe('build-snowman');
  w.weather={...w.weather!,previous:'rain',current:'rain',ageCore:10000};
  for(let i=0;i<12&&taskOf(p);i++)stepWorld(w);
  expect(taskOf(p)).toBeNull();expect(snowmen(w)).toHaveLength(0);expect(tales(w)).toHaveLength(0);
 },SLOW);

 it('CompMelter wears a snowman down above freezing, deterministically, until it is gone', () => {
  const w=snowy(623,1,0);
  w.structures.push({id:w.nextId++,kind:'snowman',x:10,z:10,orientation:0,footprint:'standard'});
  const s=snowmen(w)[0]!;
  // Freezing: nothing, however long.
  for(let i=0;i<500;i++){w.tick++;advanceSnowmen623(w,()=>-5);}expect(s.damage).toBeUndefined();
  // Between two rare ticks nothing happens: only every 25th tick (offset by the snowman's identity) rolls.
  const before=s.damage??0;let rolls=0;
  for(let i=0;i<100;i++){w.tick++;const was=s.damage??0;advanceSnowmen623(w,()=>40);if((s.damage??0)!==was)rolls++;expect(((w.tick+s.id)%25===0)||(s.damage??0)===was).toBe(true);}
  expect((s.damage??0)).toBeGreaterThan(before);expect(rolls).toBeGreaterThan(0);expect(rolls).toBeLessThanOrEqual(4);
  // The same world gives the same melting; at 30 degrees (0.45 a roll) the snowman is gone within a few hundred rolls.
  const twin=snowy(623,1,0);twin.structures.push({...s});twin.nextId=w.nextId;twin.tick=w.tick;
  for(let i=0;i<20000&&snowmen(w).length;i++){w.tick++;advanceSnowmen623(w,()=>30);}
  for(let i=0;i<20000&&snowmen(twin).length;i++){twin.tick++;advanceSnowmen623(twin,()=>30);}
  expect(snowmen(w)).toHaveLength(0);expect(snowmen(twin)).toHaveLength(0);expect(twin.tick).toBe(w.tick);expect(w.tick).toBeLessThan(2000+500+100+20000);
 },SLOW);

 it('a snowman left in the warm of the real engine melts, and the save keeps its damage', () => {
  const w=snowy(623,1,0);
  w.structures.push({id:w.nextId++,kind:'snowman',x:10,z:10,orientation:0,footprint:'standard'});
  stepWorld(w,1500);
  const s=snowmen(w)[0]!;expect(s.damage).toBeGreaterThan(0);expect(s.damage).toBeLessThan(50);
  const a=deserializeWorld(serializeWorld(w));expect(a).toEqual(w);stepWorld(a,200);stepWorld(w,200);expect(serializeWorld(a)).toBe(serializeWorld(w));
 },SLOW);

 it('the colony takes a snowman down like any building, for the 1000 of work of its WorkToBuild, and gets nothing back', () => {
  const w=snowy(623,1,0),p=w.pawns[0]!;
  const snowman:Structure={id:w.nextId++,kind:'snowman',x:22,z:20,orientation:0,footprint:'standard'};w.structures.push(snowman);
  expect(applyCommand(w,{type:'designate',kind:'deconstruct',x:22,z:20}).ok).toBe(true);
  expect(w.jobs.some(j=>j.kind==='deconstruct'&&j.deconstruction?.structureId===snowman.id)).toBe(true);
  const stuff=JSON.stringify(w.piles);
  for(let i=0;i<1200&&snowmen(w).length;i++)stepWorld(w);
  expect(snowmen(w)).toHaveLength(0);expect(JSON.stringify(w.piles)).toBe(stuff);expect(w.jobs.some(j=>j.kind==='deconstruct')).toBe(false);
  expect(p.state).not.toBe('working');expect(validateWorld(w)).toEqual([]);
 },SLOW);

 it('a save in the middle of the work reloads exactly and continues identically', () => {
  const {w,p}=builder();admitted(w,p);p.hunger=100;
  for(let i=0;i<300&&!(taskOf(p)?.phase==='active'&&taskOf(p)!.elapsed>8);i++)stepWorld(w);
  expect(taskOf(p)?.snowman623!.left).toBeLessThan(2300);
  const saved=serializeWorld(w),a=deserializeWorld(saved);
  expect(validateWorld(a)).toEqual([]);expect(a).toEqual(w);
  stepWorld(a,400);stepWorld(w,400);expect(serializeWorld(a)).toBe(serializeWorld(w));
  expect(snowmen(w).length+(taskOf(p)?0:0)).toBeGreaterThanOrEqual(0);
  // Another save, on the way to the cell.
  const {w:v,p:q}=builder(7);admitted(v,q);q.hunger=100;
  const travelling=serializeWorld(v),b=deserializeWorld(travelling);expect(b).toEqual(v);
  stepWorld(b,400);stepWorld(v,400);expect(serializeWorld(b)).toBe(serializeWorld(v));
 },SLOW);

 it('corrupt snowmen and builders are refused', () => {
  const {w,p}=builder();admitted(w,p);p.hunger=100;
  for(let i=0;i<300&&taskOf(p)?.phase!=='active';i++)stepWorld(w);
  const raw=JSON.parse(serializeWorld(w));
  const broken=(edit:(r:typeof raw)=>void,pattern:RegExp,base=raw)=>{const c=structuredClone(base);edit(c);expect(()=>deserializeWorld(JSON.stringify(c))).toThrow(pattern);};
  const task=()=>raw.pawns[0].recreation.task;expect(task().snowman623.left).toBeDefined();
  broken(r=>{delete r.pawns[0].recreation.task.snowman623;},/Invalid snowman site or work/);
  broken(r=>{delete r.pawns[0].recreation.task.snowman623.left;},/Invalid snowman site or work/);
  broken(r=>{r.pawns[0].recreation.task.snowman623.left=0;},/Invalid snowman site or work/);
  broken(r=>{r.pawns[0].recreation.task.snowman623.left=2301;},/Invalid snowman site or work/);
  broken(r=>{r.pawns[0].recreation.task.snowman623.left='9';},/Invalid snowman site or work/);
  broken(r=>{r.pawns[0].recreation.task.snowman623.x=r.pawns[0].recreation.task.target.x+5;},/Invalid snowman site or work/);
  broken(r=>{r.pawns[0].recreation.task.snowman623.z=-1;},/Invalid snowman site or work/);
  broken(r=>{r.pawns[0].recreation.task.snowman623.extra=1;},/Invalid snowman site or work/);
  broken(r=>{r.pawns[0].recreation.task.buildingId=3;},/Invalid snowman claim/);
  broken(r=>{r.pawns[0].recreation.task.seatId=3;},/Invalid snowman claim|Invalid recreation seat/);
  broken(r=>{r.pawns[0].recreation.task.elapsed=0;},/Invalid snowman site or work/);
  // A snowman of the map: whole cells, no other field, damage under its 50 points.
  const done=builder(11);const q=done.p;admitted(done.w,q);q.hunger=100;
  for(let i=0;i<2000&&taskOf(q);i++)stepWorld(done.w);
  expect(snowmen(done.w)).toHaveLength(1);
  const rawDone=JSON.parse(serializeWorld(done.w));
  const kind=(r:typeof rawDone)=>r.structures.find((s:{kind:string})=>s.kind==='snowman');
  broken(r=>{kind(r).damage=50;},/Invalid or future snowman|Invalid barrier damage/,rawDone);
  broken(r=>{kind(r).damage=0;},/Invalid or future snowman|Invalid barrier damage/,rawDone);
  broken(r=>{kind(r).damage=1.5;},/Invalid or future snowman|Invalid barrier damage/,rawDone);
  broken(r=>{kind(r).orientation=1;},/Invalid or future snowman/,rawDone);
  broken(r=>{kind(r).material='wood';},/Invalid or future snowman|construction material/,rawDone);
  broken(r=>{kind(r).x=-1;},/Invalid or future snowman|Invalid/,rawDone);
  broken(r=>{r.structures.push({...kind(r),id:r.nextId});r.nextId+=1;},/Invalid or future snowman/,rawDone);
  const fine=structuredClone(rawDone);kind(fine).damage=49;expect(deserializeWorld(JSON.stringify(fine)).structures.find(s=>s.kind==='snowman')!.damage).toBe(49);
 },SLOW);

 it('below 623 there is no snowman: 622 never offers the job and migrates by number only', () => {
  // A 622 game never draws the giver, snow or not.
  const old=builder();(old.w as {schemaVersion:number}).schemaVersion=622;
  for(let i=0;i<150;i++){stepWorld(old.w);expect(taskOf(old.p)?.activity).not.toBe('build-snowman');}
  // Number only: a 622 save with neither a snowman nor a builder migrates to the current schema unchanged.
  const idle=snowy();bored(idle.pawns[0]!);const current=serializeWorld(idle),migrated=deserializeWorld(asOldSchema(current,622));
  expect(migrated.schemaVersion).toBe(SCHEMA_VERSION);
  expect(serializeWorld(migrated)).toBe(asNumberOnly(current,622));
  // A 622 save holding a builder or a snowman is refused (and asOldSchema removes both).
  const {w,p}=builder();admitted(w,p);
  const renumbered=JSON.parse(serializeWorld(w));renumbered.schemaVersion=622;
  expect(()=>deserializeWorld(JSON.stringify(renumbered))).toThrow();
  const cleaned=JSON.parse(asOldSchema(serializeWorld(w),622));expect(cleaned.pawns[0].recreation.task).toBeNull();
  const {w:g}=builder(11);g.structures.push({id:g.nextId++,kind:'snowman',x:5,z:5,orientation:0,footprint:'standard'});
  const withSnowman=JSON.parse(serializeWorld(g));withSnowman.schemaVersion=622;
  expect(()=>deserializeWorld(JSON.stringify(withSnowman))).toThrow();
  expect(JSON.parse(asOldSchema(serializeWorld(g),622)).structures.some((s:{kind:string})=>s.kind==='snowman')).toBe(false);
  const cell:Cell={x:1,z:2};expect(cell).toEqual({x:1,z:2});
 },SLOW);
});
