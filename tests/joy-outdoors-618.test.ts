import { describe, expect, it } from 'vitest';
import { createWorld, stepWorld } from '../src/sim/engine';
import { footprintCells } from '../src/sim/definitions';
import { initialRecreation, RECREATION_DURATION, RECREATION_GAIN, recreationKind, type OrdinaryRecreationTask } from '../src/sim/recreation-rules';
import { recreationSiteValid } from '../src/sim/recreation-space';
import { deserializeWorld, serializeWorld, validateWorld } from '../src/sim/serialization';
import { refreshStock } from '../src/sim/materials';
import { inJoyTableRing354 } from '../src/sim/joy-tables-354';
import { createMedicalRecord, reconcileMedicalDeath } from '../src/sim/injury-state';
import { reconcilePawnHealth } from '../src/sim/health';
import { BLOOD_UNIT } from '../src/sim/injury-rules';
import { advanceHumanCorpses } from '../src/sim/human-corpses';
import { initialGrave } from '../src/sim/burial';
import {
  GO_FOR_WALK_618, VISIT_GRAVE_618, avoidWander618, findWalkPath618, graveGainFactor618, graveRoomFactor618, graveVisitCandidates618,
  graveWeight618, isJoyOutdoors618, willSoonHaveBasicNeed618,
} from '../src/sim/joy-outdoors-618';
import { asNumberOnly, asOldSchema } from './scenarios/old-schema';
import { initializeDeclaredFixtureTick297 } from './scenarios/initial-core-clock-v492';
import { allowCorpsePiles579 } from './scenarios/corpse-permission-579';
import { enclosedRoom } from './scenarios/cleanliness';
import { SCHEMA_VERSION, type Cell, type Pawn, type Structure, type World } from '../src/sim/types';

const SLOW=120000;
/** Open 40×40 grass map, pawns idle, fed and rested. */
function open(seed=618,pawns=1):World {
  const w=createWorld(seed,40,40);initializeDeclaredFixtureTick297(w,2000);
  if(w.deterioration)w.deterioration.lastTick=w.tick;
  w.tiles=w.tiles.map(()=>({terrain:'grass'}));w.resources=[];w.piles=[];w.jobs=[];w.structures=[];
  w.roofing={constructed:[],build:[],remove:[],cursor:0};
  w.pawns=w.pawns.slice(0,pawns);
  for(const [i,p] of w.pawns.entries()){p.x=20+i;p.z=20;p.path=[];p.state='idle';p.hunger=100;p.rest=100;}
  refreshStock(w);return w;
}
/** A walled 13×13 room around (10,10), its inside roofed: no sky, no outdoors to walk. */
function roofedRoom(w:World,origin={x:4,z:4},size=13):number[] {
  const room=enclosedRoom(w,origin,size);
  w.roofing={constructed:[...new Set([...(w.roofing?.constructed??[]),...room.cells])].sort((a,b)=>a-b),build:[],remove:[],cursor:0};
  return room.cells;
}
/** A bored player: only the Meditative (solitary) kind can be drawn. */
function bored(p:Pawn,level=10):void {
  p.schedule.fill('recreation');p.priorities={...p.priorities,build:0,haul:0,research:0};
  p.recreation=initialRecreation(level);
  for(const k of ['dexterity','cerebral','social','television'] as const){p.recreation.tolerance[k]=80;p.recreation.bored[k]=true;}
}
function place(w:World,kind:Structure['kind'],x:number,z:number,extra:Partial<Structure>={}):Structure {
  const s:Structure={id:w.nextId++,kind,x,z,orientation:0,footprint:'standard',...kind==='grave'?{}:{material:'wood'},...extra};
  w.structures.push(s);return s;
}
/** The undergrounder has no outdoors preference (CanBeGivenTo): no Skygaze, so a walk is the only Meditative joy left. */
function walker(seed=618):{w:World;p:Pawn} {
  const w=open(seed);const p=w.pawns[0]!;bored(p);p.traits=['undergrounder'];return {w,p};
}
/** A roofed room around a colonist who buried another colonist in a grave inside it. */
function graveyard(kind:'grave'|'sarcophagus'='grave',quality?:Structure['quality']){
  const w=open(618,3);w.pawns=[w.pawns[0]!,w.pawns[2]!];
  const [p,body]=w.pawns as [Pawn,Pawn];
  roofedRoom(w);p.x=10;p.z=10;body.x=6;body.z=6;
  body.health=createMedicalRecord(w.tick);body.health.bloodLoss=BLOOD_UNIT;reconcileMedicalDeath(body.health);reconcilePawnHealth(w,body);
  advanceHumanCorpses(w);allowCorpsePiles579(w);refreshStock(w);
  const tomb=place(w,kind,13,8,{...(quality?{quality}:{})});tomb.grave=initialGrave();
  const pile=w.piles.find(i=>i.id===body.body!.pileId)!;pile.owner={type:'grave',graveId:tomb.id};tomb.grave.corpseId=pile.id;
  bored(p);
  return {w,p,body,tomb,pile};
}
const cellOf=(w:World,index:number):Cell=>({x:index%w.width,z:Math.floor(index/w.width)});
/** The ordinary (not reading) recreation task of a pawn. */
const taskOf=(p:Pawn)=>p.recreation.task as OrdinaryRecreationTask|null;

describe('schema 618: walks and grave visits (Core 1.6 JoyGiver_GoForWalk, JoyGiver_VisitGrave)', () => {
 it('takes every number from JoyGivers, Jobs_Joy and the room stat', () => {
  expect(isJoyOutdoors618(617)).toBe(false);expect(isJoyOutdoors618(618)).toBe(true);
  expect(GO_FOR_WALK_618).toEqual({baseChance:1,duration:800}); // baseChance 1, joyDuration 8000 Core ticks
  expect(VISIT_GRAVE_618).toEqual({baseChance:1,duration:400}); // baseChance 1, joyDuration 4000 Core ticks
  expect(RECREATION_DURATION).toBe(400);
  expect(recreationKind('go-for-walk')).toBe('solitary');expect(recreationKind('visit-grave')).toBe('solitary'); // Meditative
  // PawnUtility.WillSoonHaveBasicNeed: rest under 0.28 + 0.05, food under 0.3 + 0.05.
  expect(willSoonHaveBasicNeed618({rest:32.9,hunger:100})).toBe(true);expect(willSoonHaveBasicNeed618({rest:33,hunger:100})).toBe(false);
  expect(willSoonHaveBasicNeed618({rest:100,hunger:34.9})).toBe(true);expect(willSoonHaveBasicNeed618({rest:100,hunger:35})).toBe(false);
  // VisitGrave draws a grave by max(150 - horizontal distance, 5).
  expect(graveWeight618({x:10,z:10},{x:10,z:10})).toBe(150);expect(graveWeight618({x:10,z:10},{x:20,z:10})).toBe(140);expect(graveWeight618({x:10,z:10},{x:300,z:10})).toBe(5);
  // GraveVisitingJoyGainFactor: (-150, 1), (0, 1), (150, 1.4) over the room's Impressiveness; 1 without a room.
  expect(graveRoomFactor618(undefined)).toBe(1);expect(graveRoomFactor618(-150)).toBe(1);expect(graveRoomFactor618(0)).toBe(1);
  expect(graveRoomFactor618(75)).toBeCloseTo(1.2,12);expect(graveRoomFactor618(150)).toBe(1.4);expect(graveRoomFactor618(400)).toBe(1.4);
 });

 it('WalkPathFinder: eight cells of the radial ring 2 to 14, then the root again, without sharp turns', () => {
  const root={x:100,z:100},path=findWalkPath618(root,()=>true)!;
  expect(path).toHaveLength(10);expect(path[0]).toEqual(root);expect(path[9]).toEqual(root);
  for(let i=1;i<9;i++){
   const d=Math.hypot(path[i]!.x-path[i-1]!.x,path[i]!.z-path[i-1]!.z);
   expect(d).toBeGreaterThan(2);expect(d).toBeLessThanOrEqual(14.05);
  }
  // The clockwise turn from one leg to the next stays under 110 degrees (a sharper one is scored down by 100).
  const angle=(a:Cell,b:Cell)=>((Math.atan2(b.x-a.x,b.z-a.z)*180/Math.PI)%360+360)%360;
  for(let i=2;i<9;i++){
   const before=angle(path[i-2]!,path[i-1]!),after=angle(path[i-1]!,path[i]!);
   expect(after>before?after-before:after-(before-360)).toBeLessThanOrEqual(110.0001);
  }
  // The same open ground gives the same path; the Manhattan distance to the root is never more than 40 + one step away.
  expect(findWalkPath618(root,()=>true)).toEqual(path);
  // No valid cell at all, or none in sight of a given point: no walk.
  expect(findWalkPath618(root,()=>false)).toBeNull();
  expect(findWalkPath618(root,(cell,from)=>from===root&&cell.x>root.x+3)).toBeNull(); // the second step has nowhere to go
  // Cells left of the root only: every step stays left of it, the path still closes.
  const left=findWalkPath618(root,(cell)=>cell.x<=root.x)!;
  expect(left.slice(1,9).every(c=>c.x<=root.x)).toBe(true);
 });

 it('terrain.avoidWander: water, marsh and mud, unless a floor or a bridge covers them', () => {
  const w=open();
  const set=(i:number,tile:object)=>{w.tiles[i]={terrain:'grass',...tile} as typeof w.tiles[number];};
  set(0,{terrain:'mud'});set(1,{terrain:'marsh'});set(2,{terrain:'water-shallow'});set(3,{terrain:'mud',bridge:true});set(4,{terrain:'marsh',floor:'wood-floor'});
  expect([0,1,2,3,4,5].map(i=>avoidWander618(w,i))).toEqual([true,true,true,false,false,false]);
 });

 it('a bored undergrounder goes for a walk through real ticks: nine legs, joy paid on every tick, no decay on the way', () => {
  const {w,p}=walker();
  expect(w.schemaVersion).toBe(SCHEMA_VERSION);
  let task=taskOf(p);
  for(let i=0;i<80&&!task;i++){stepWorld(w);task=taskOf(p);}
  expect(task?.activity).toBe('go-for-walk');expect(p.state).toBe('moving');
  expect(taskOf(p)!.walk618!.rest).toHaveLength(9);expect(task!.buildingId).toBeNull();expect(task!.phase).toBe('travel');
  const route=[task!.target,...task!.walk618!.rest];
  expect(route[0]).toEqual(route[9]);
  expect(validateWorld(w)).toEqual([]);
  const since=task!.walk618!.since;
  let last=p.recreation.level,legs=new Set<string>(),ticks=0;
  for(let i=0;i<1100&&taskOf(p)?.activity==='go-for-walk';i++){
   stepWorld(w);ticks++;const t=taskOf(p);if(!t)break;
   legs.add(`${t.target.x},${t.target.z}`);
   // No fall while walking: the level never goes under what it was.
   expect(p.recreation.level).toBeGreaterThanOrEqual(last-1e-9);last=Math.max(last,p.recreation.level);
   if(i%40===0){expect(validateWorld(w)).toEqual([]);expect(recreationSiteValid(w,t)).toBe(true);expect(t.elapsed).toBe(Math.min(799,t.walk618!.last-t.walk618!.since));}
  }
  expect(taskOf(p)?.activity).not.toBe('go-for-walk');
  expect(legs.size).toBeGreaterThanOrEqual(5);
  expect(p.recreation.level).toBeGreaterThan(10+RECREATION_GAIN*100*.4);
  expect(p.recreation.tolerance.solitary).toBeGreaterThan(0);
  // Over by its own clock (8000 Core ticks), by the last cell or by a full need.
  expect(w.tick-since).toBeLessThanOrEqual(GO_FOR_WALK_618.duration+200);
  expect(w.events.some(e=>e.message.includes('se promener'))).toBe(true);
  expect(ticks).toBeGreaterThan(40);
 },SLOW);

 it('the weather decides: rain, or a pawn about to need food or rest, takes no walk and no sky', () => {
  const {w,p}=walker();
  w.weather={...w.weather!,previous:'rain',current:'rain',ageCore:10000};
  for(let i=0;i<150;i++){stepWorld(w);expect(taskOf(p)).toBeNull();}
  expect(p.recreation.level).toBeLessThan(10);
  w.weather={...w.weather!,previous:'clear',current:'clear',ageCore:10000};
  for(let i=0;i<80&&!taskOf(p);i++)stepWorld(w);
  expect(taskOf(p)?.activity).toBe('go-for-walk');
  const {w:hungry,p:q}=walker();q.hunger=34;q.rest=100;
  // A hungry walker is not offered a walk; no other Meditative joy exists for it here.
  for(let i=0;i<150;i++){stepWorld(hungry);expect(taskOf(q)?.activity).not.toBe('go-for-walk');}
 },SLOW);

 it('a walk stays inside the allowed area, away from roofs and traps', () => {
  const {w,p}=walker();
  const cells:number[]=[];for(let z=12;z<=28;z++)for(let x=12;x<=28;x++)cells.push(z*w.width+x);
  const id=w.nextId++;w.allowedAreas=[{id,label:'Cour',color:0x88aa66,cells}];p.allowedAreaId=id;
  expect(validateWorld(w)).toEqual([]);
  const trap=place(w,'spike-trap',16,16);
  const roof=[];for(let z=14;z<=26;z++)for(let x=14;x<=26;x++)if(x!==16||z!==16)roof.push(z*w.width+x);
  w.roofing={constructed:roof.filter(i=>(i%w.width)<=18).sort((a,b)=>a-b),build:[],remove:[],cursor:0};
  let walks=0;
  for(let i=0;i<500;i++){
   stepWorld(w);const t=taskOf(p);
   if(t?.activity!=='go-for-walk')continue;
   walks++;
   for(const c of [t.target,...t.walk618!.rest]){
    expect(cells.includes(c.z*w.width+c.x)).toBe(true);
    expect(w.roofing!.constructed.includes(c.z*w.width+c.x)).toBe(false);
    expect(c.x===trap.x&&c.z===trap.z).toBe(false);
   }
   if(walks>3)break;
  }
  expect(walks).toBeGreaterThan(0);
 },SLOW);

 it('Skygaze: needs sight and the outdoors, the rain stops it, an aurora multiplies the joy by five', () => {
  // The joy of a first gazing tick, with and without an aurora.
  const gain=(aurora:boolean)=>{
   const w=open();const p=w.pawns[0]!;bored(p);
   if(aurora)w.worldIncidents={...(w.worldIncidents??{}),aurora:{start:w.tick-1,endCore:w.tick*10+100000}} as World['worldIncidents'];
   p.recreation.task={activity:'skygaze',buildingId:null,target:{x:p.x,z:p.z},phase:'travel',elapsed:0};p.state='moving';
   stepWorld(w);
   expect(taskOf(p)?.activity).toBe('skygaze');expect(taskOf(p)?.phase).toBe('active');
   return p.recreation.tolerance.solitary/.65;
  };
  expect(gain(false)).toBeCloseTo(RECREATION_GAIN,10);
  expect(gain(true)).toBeCloseTo(RECREATION_GAIN*5,10);
  // JobDriver_Skygaze FailOn(!EnjoyableOutsideNow): the rain ends the gazing within ten ticks.
  const w=open();const p=w.pawns[0]!;bored(p);
  p.recreation.task={activity:'skygaze',buildingId:null,target:{x:p.x,z:p.z},phase:'travel',elapsed:0};p.state='moving';
  stepWorld(w,3);expect(taskOf(p)?.activity).toBe('skygaze');
  w.weather={...w.weather!,previous:'rain',current:'rain',ageCore:10000};
  stepWorld(w,12);expect(taskOf(p)).toBeNull();
 });

 it('VisitGrave: a bored colonist visits the grave of one of its own, gains by room and quality, and records the tale', () => {
  const {w,p,body,tomb}=graveyard();
  expect(graveVisitCandidates618(w,p,()=>true)?.map(s=>s.id)).toEqual([tomb.id]);
  let task=taskOf(p);
  for(let i=0;i<80&&!task;i++){stepWorld(w);task=taskOf(p);}
  expect(task?.activity).toBe('visit-grave');expect(task!.buildingId).toBe(tomb.id);
  expect(inJoyTableRing354(footprintCells(tomb),task!.target)).toBe(true);
  expect(task!.graveFactor618).toBeUndefined();
  expect(validateWorld(w)).toEqual([]);
  let active=0,factor:number|undefined;
  for(let i=0;i<500;i++){
   stepWorld(w);const t=taskOf(p);
   if(t?.activity!=='visit-grave'){if(active>0)break;continue;}
   if(t.phase==='active'){
    active++;
    if(active===1){
     factor=t.graveFactor618!;
     expect(factor).toBe(graveGainFactor618(w,p,tomb));
     // The bare room has no beauty to speak of: the room factor stays at 1 and a plain grave has no quality.
     expect(factor).toBe(1);
     expect(p.recreation.tolerance.solitary/.65).toBeCloseTo(RECREATION_GAIN,10);
    }
    expect(p.x).toBe(t.target.x);expect(p.z).toBe(t.target.z);
    if(active%60===0)expect(validateWorld(w)).toEqual([]);
   }
  }
  expect(active).toBeGreaterThan(40);
  // Over after its 4000 Core ticks, or once the joy is full; the tale VisitedGrave names the visitor then the dead.
  const tale=w.history407?.tales.find(t=>t.def==='VisitedGrave');
  expect(tale?.actors.map(a=>a.name)).toEqual([p.name,body.name]);
  expect(w.events.some(e=>e.message.includes('se recueillir sur une tombe'))).toBe(true);
  expect(validateWorld(w)).toEqual([]);
 },SLOW);

 it('a sarcophagus of legendary quality multiplies the joy of the visit by 1.8 (JoyGainFactor)', () => {
  const {w,p,tomb}=graveyard('sarcophagus','legendary');
  let factor:number|undefined;
  for(let i=0;i<400&&factor===undefined;i++){stepWorld(w);const t=taskOf(p);if(t?.activity==='visit-grave'&&t.phase==='active')factor=t.graveFactor618;}
  expect(factor).toBeCloseTo(1.8,12);
  expect(graveGainFactor618(w,p,tomb)).toBeCloseTo(1.8,12);
  expect(p.recreation.tolerance.solitary/.65).toBeCloseTo(RECREATION_GAIN*1.8,10);
 },SLOW);

 it('Core validator: a grave of the colony with one of its own, in the open only if the outdoors are enjoyable, free, in the allowed area', () => {
  const {w,p,body,tomb,pile}=graveyard();
  const all=()=>true,ids=()=>graveVisitCandidates618(w,p,all)?.map(s=>s.id);
  expect(ids()).toEqual([tomb.id]);
  // Not the colony's: another faction's grave, a stranger or a prisoner inside.
  tomb.factionId=null;expect(ids()).toEqual([]);delete tomb.factionId;
  (body as {prisoner?:unknown}).prisoner=true;expect(ids()).toEqual([]);delete (body as {prisoner?:unknown}).prisoner;
  // Under the fog.
  w.tiles[tomb.z*w.width+tomb.x]={...w.tiles[tomb.z*w.width+tomb.x]!,fogged:true};expect(ids()).toEqual([]);w.tiles[tomb.z*w.width+tomb.x]={terrain:'grass'};
  // Outside the allowed area.
  expect(graveVisitCandidates618(w,p,()=>false)).toEqual([]);
  // One visitor per grave (Reserve).
  const other=w.pawns[1]!;
  other.recreation.task={activity:'visit-grave',buildingId:tomb.id,target:{x:14,z:8},phase:'travel',elapsed:0};
  expect(ids()).toEqual([]);other.recreation.task=null;
  // An empty grave, and a body that lies elsewhere.
  delete tomb.grave!.corpseId;expect(ids()).toEqual([]);tomb.grave!.corpseId=pile.id;
  // Outside: only while the weather is enjoyable; a roofed grave is visited in the rain.
  const open1=place(w,'grave',30,30);open1.grave=initialGrave();
  w.weather={...w.weather!,previous:'rain',current:'rain',ageCore:10000};
  expect(ids()).toEqual([tomb.id]);
  expect(graveVisitCandidates618(w,p,all)?.includes(open1)).toBe(false);
  // Below 618 the giver does not exist.
  (w as {schemaVersion:number}).schemaVersion=617;expect(graveVisitCandidates618(w,p,all)).toBeUndefined();
 },SLOW);

 it('a save in the middle of a walk or of a visit reloads exactly and continues identically', () => {
  const {w,p}=walker();
  for(let i=0;i<300&&!(taskOf(p)?.activity==='go-for-walk'&&taskOf(p)!.walk618!.rest.length<=6);i++)stepWorld(w);
  expect(taskOf(p)?.walk618!.rest.length).toBeLessThanOrEqual(6);
  const saved=serializeWorld(w),a=deserializeWorld(saved);
  expect(validateWorld(a)).toEqual([]);expect(a).toEqual(w);
  stepWorld(a,60);stepWorld(w,60);expect(serializeWorld(a)).toBe(serializeWorld(w));
  const grave=graveyard();
  for(let i=0;i<300&&!(taskOf(grave.p)?.activity==='visit-grave'&&taskOf(grave.p)?.phase==='active'&&taskOf(grave.p)!.elapsed>5);i++)stepWorld(grave.w);
  expect(taskOf(grave.p)?.graveFactor618).toBeGreaterThan(0);
  const savedGrave=serializeWorld(grave.w),b=deserializeWorld(savedGrave);
  expect(validateWorld(b)).toEqual([]);expect(b).toEqual(grave.w);
  stepWorld(b,60);stepWorld(grave.w,60);expect(serializeWorld(b)).toBe(serializeWorld(grave.w));
 },SLOW);

 it('corrupt walks and visits are refused', () => {
  const {w,p}=walker();
  for(let i=0;i<300&&taskOf(p)?.activity!=='go-for-walk';i++)stepWorld(w);
  const raw=JSON.parse(serializeWorld(w));
  const walk=()=>raw.pawns[0].recreation.task;
  const broken=(edit:(r:typeof raw)=>void,pattern:RegExp)=>{const c=structuredClone(raw);edit(c);expect(()=>deserializeWorld(JSON.stringify(c))).toThrow(pattern);};
  broken(r=>{delete r.pawns[0].recreation.task.walk618;},/Invalid walk record/);
  broken(r=>{r.pawns[0].recreation.task.walk618.rest.push({x:1,z:1},{x:2,z:2},{x:3,z:3},{x:4,z:4},{x:5,z:5},{x:6,z:6},{x:7,z:7},{x:8,z:8},{x:9,z:9},{x:10,z:10});},/Invalid walk record/);
  broken(r=>{r.pawns[0].recreation.task.walk618.rest[0]={x:-1,z:3};},/Invalid walk record/);
  broken(r=>{r.pawns[0].recreation.task.walk618.last=r.tick+1;},/Invalid walk record/);
  broken(r=>{r.pawns[0].recreation.task.elapsed=799;},/Invalid walk record/);
  broken(r=>{r.pawns[0].recreation.task.buildingId=5;},/Invalid walk phase or claim/);
  broken(r=>{r.pawns[0].recreation.task.graveFactor618=1;},/Invalid recreation activity/);
  expect(walk().walk618).toBeDefined();
  const {w:g,p:q}=graveyard();
  for(let i=0;i<300&&!(taskOf(q)?.activity==='visit-grave'&&taskOf(q)?.phase==='active');i++)stepWorld(g);
  const rawGrave=JSON.parse(serializeWorld(g));
  const brokenGrave=(edit:(r:typeof rawGrave)=>void,pattern:RegExp)=>{const c=structuredClone(rawGrave);edit(c);expect(()=>deserializeWorld(JSON.stringify(c))).toThrow(pattern);};
  brokenGrave(r=>{delete r.pawns[0].recreation.task.graveFactor618;},/Invalid grave visit factor/);
  brokenGrave(r=>{r.pawns[0].recreation.task.graveFactor618=9;},/Invalid grave visit factor/);
  brokenGrave(r=>{r.pawns[0].recreation.task.graveFactor618='1';},/Invalid grave visit factor/);
  brokenGrave(r=>{r.pawns[0].recreation.task.buildingId=r.structures.find((s:{kind:string})=>s.kind==='wall').id;},/Invalid grave visit source or place/);
  brokenGrave(r=>{r.pawns[0].recreation.task.walk618={since:0,last:0,rest:[]};},/Invalid recreation activity/);
 },SLOW);

 it('below 618 neither a walk nor a grave visit exists; 617 migrates by number only and refuses them', () => {
  // A 617 game never offers either giver, though a grave of the colony stands in its room.
  const old=graveyard().w;stepWorld(old,2);
  const stripped=JSON.parse(asOldSchema(serializeWorld(old),617)) as World;
  expect(stripped.schemaVersion).toBe(617);
  for(let i=0;i<300;i++){stepWorld(stripped);const a=stripped.pawns[0]!.recreation.task?.activity;expect(a).not.toBe('visit-grave');expect(a).not.toBe('go-for-walk');}
  // Number only: a 617 save without a walk migrates to the current schema unchanged.
  const idle=open();bored(idle.pawns[0]!);const current=serializeWorld(idle),migrated=deserializeWorld(asOldSchema(current,617));
  expect(migrated.schemaVersion).toBe(SCHEMA_VERSION);
  expect(serializeWorld(migrated)).toBe(asNumberOnly(current,617));
  // A 617 save holding a walk or a visit is refused (and asOldSchema removes both).
  const {w,p}=walker();
  for(let i=0;i<300&&taskOf(p)?.activity!=='go-for-walk';i++)stepWorld(w);
  expect(taskOf(p)?.activity).toBe('go-for-walk');
  const renumbered=JSON.parse(serializeWorld(w));renumbered.schemaVersion=617;
  expect(()=>deserializeWorld(JSON.stringify(renumbered))).toThrow();
  const cleaned=JSON.parse(asOldSchema(serializeWorld(w),617));expect(cleaned.pawns[0].recreation.task).toBeNull();
  const {w:g,p:q}=graveyard();
  for(let i=0;i<300&&taskOf(q)?.activity!=='visit-grave';i++)stepWorld(g);
  expect(taskOf(q)?.activity).toBe('visit-grave');
  const renumberedGrave=JSON.parse(serializeWorld(g));renumberedGrave.schemaVersion=617;
  expect(()=>deserializeWorld(JSON.stringify(renumberedGrave))).toThrow();
  expect(cellOf(g,5)).toEqual({x:5,z:0});
 },SLOW);
});
