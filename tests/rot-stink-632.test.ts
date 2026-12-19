import {describe,expect,test} from 'vitest';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {moodThoughts} from '../src/sim/mood.ts';
import {createMedicalRecord,medicalPain,reconcileMedicalDeath} from '../src/sim/injury-state.ts';
import {pawnBody} from '../src/sim/health-rules.ts';
import {reconcilePawnHealth} from '../src/sim/health.ts';
import {newDoorState} from '../src/sim/door-rules.ts';
import {BLOOD_UNIT} from '../src/sim/injury-rules.ts';
import {advanceHumanCorpses} from '../src/sim/human-corpses.ts';
import {CORPSE_ROT_TICKS} from '../src/sim/corpses.ts';
import {addMaterial,refreshStock} from '../src/sim/materials.ts';
import {ROT_DAYS} from '../src/sim/food-preservation.ts';
import {treatmentTargets} from '../src/sim/care-rules.ts';
import {addRotStink632,advanceRotStink632,rotStinkAt632,rotStinkForCorpse632,rotStinkWanderAvoid632} from '../src/sim/rot-stink-632.ts';
import {acquireLungRot632} from '../src/sim/lung-rot-632.ts';
import {EXPOSURE_UNIT632,LUNG_ROT_UNIT632,lungRotModifiers632,lungRotMtbHours632,lungRotStage632} from '../src/sim/lung-rot-state-632.ts';
import {mapHoverLines} from '../src/ui/map-hover-readout.ts';
import {lungRotRows632} from '../src/ui/lung-rot-inspection.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {medicalCamp} from './scenarios/health.ts';
import {fixtureBuilding} from './scenarios/deconstruction.ts';
import {TICKS_PER_DAY,type Pawn,type World} from '../src/sim/types.ts';

const valid=(w:World)=>expect(validateWorld(w),`tick ${w.tick}`).toEqual([]);
const reload=(w:World)=>deserializeWorld(serializeWorld(w));
const at=(w:World,x:number,z:number)=>z*w.width+x;
const cells=(w:World)=>Object.keys(w.rotStink632??{}).map(Number);
function until(w:World,done:()=>boolean,limit:number,what:string){for(let i=0;i<limit&&!done();i++)stepWorld(w);expect(done(),`${what} by tick ${w.tick}`).toBe(true);}
const stink=(w:World,p:Pawn)=>moodThoughts(w,p).find(t=>t.id.startsWith('rot-stink'));
const INSIDE={x0:10,x1:14,z0:5,z1:9};
const inside=(w:World,index:number)=>{const x=index%w.width,z=Math.floor(index/w.width);return x>=INSIDE.x0&&x<=INSIDE.x1&&z>=INSIDE.z0&&z<=INSIDE.z1;};
/** Prepared: a roofed closed room of 5x5 with a wooden door on its south side. */
function room(w:World):void {
  for(let x=INSIDE.x0-1;x<=INSIDE.x1+1;x++)for(const z of [INSIDE.z0-1,INSIDE.z1+1])
    if(!(x===12&&z===INSIDE.z1+1))fixtureBuilding(w,'wall',x,z);
  for(let z=INSIDE.z0;z<=INSIDE.z1;z++)for(const x of [INSIDE.x0-1,INSIDE.x1+1])fixtureBuilding(w,'wall',x,z);
  const door=fixtureBuilding(w,'door',12,INSIDE.z1+1) 
  Object.assign(door,{door:newDoorState(0),material:'wood'});
  const roof:number[]=[];for(let z=INSIDE.z0;z<=INSIDE.z1;z++)for(let x=INSIDE.x0;x<=INSIDE.x1;x++)roof.push(at(w,x,z));
  w.roofing={constructed:roof,build:[],remove:[],cursor:0};
}
/** Prepared death, then the real corpse producer; the corpse is aged to rot. */
function rottingCorpse(w:World,p:Pawn,x:number,z:number){
  p.x=x;p.z=z;
  const died=w.tick-CORPSE_ROT_TICKS,health=p.health=createMedicalRecord(died);health.bloodLoss=BLOOD_UNIT;reconcileMedicalDeath(health);reconcilePawnHealth(w,p);
  advanceHumanCorpses(w);
  const pile=w.piles.find(i=>i.humanCorpse?.pawnId===p.id)!;expect(pile.owner.type).toBe('ground');
  p.body!.observedAt=died;
  pile.rot={progress:CORPSE_ROT_TICKS,atTick:w.tick,...pile.rot?.rate!==undefined?{rate:pile.rot.rate}:{}};
  return pile;
}

describe('rot stink gas (GasGrid)',()=>{
 test('amounts of GasUtility and CompRottable',()=>{
  expect(rotStinkForCorpse632(1,true,21)).toBe(60);       // ceil(1 x 1.15 x 52)
  expect(rotStinkForCorpse632(1,false,21)).toBe(52);
  expect(rotStinkForCorpse632(.2,false,21)).toBe(11);
  expect(rotStinkForCorpse632(1,true,.5)).toBe(0);
  expect(rotStinkForCorpse632(1,true,.6)).toBe(60);
  expect(lungRotMtbHours632(.5)).toBe(8);expect(lungRotMtbHours632(.75)).toBe(4.25);expect(lungRotMtbHours632(1)).toBe(.5);
 });
 test('a rotting corpse fills its closed room; walls and a closed door hold the gas, which fades once the corpse is gone',()=>{
  const w=medicalCamp(2,32,20000),dead=w.pawns[1]!;room(w);
  const pile=rottingCorpse(w,dead,12,7);
  until(w,()=>cells(w).length>=5,600,'gas spreads in the room');
  expect(cells(w).every(i=>inside(w,i))).toBe(true);
  expect(Math.max(...Object.values(w.rotStink632!))).toBeLessThanOrEqual(255);
  expect(mapHoverLines(w,{x:cells(w)[0]!%w.width,z:Math.floor(cells(w)[0]!/w.width)}).some(line=>line.startsWith('Puanteur de pourriture '))).toBe(true);
  valid(w);
  // Identical continuation after a reload.
  const copy=reload(w);for(let i=0;i<200;i++){stepWorld(w);stepWorld(copy);}
  expect(copy.rotStink632).toEqual(w.rotStink632);expect(serializeWorld(copy)).toBe(serializeWorld(w));
  // Prepared removal of the corpse: the grid empties by itself and the field goes.
  w.piles=w.piles.filter(i=>i!==pile);dead.body!.lostAt=w.tick;delete dead.body!.pileId;
  until(w,()=>w.rotStink632===undefined,4000,'the gas fades');
  valid(w);
 });
 test('a frozen or fresh corpse emits nothing, and no gas enters a wall',()=>{
  const w=medicalCamp(2,32,20000),dead=w.pawns[1]!;
  const pile=rottingCorpse(w,dead,12,7);pile.rot={progress:0,atTick:w.tick};
  for(let i=0;i<100;i++)stepWorld(w);
  expect(w.rotStink632).toBeUndefined();
  fixtureBuilding(w,'wall',4,4);addRotStink632(w,at(w,4,4),200);expect(w.rotStink632).toBeUndefined();
  addRotStink632(w,at(w,5,4),600);
  expect(rotStinkAt632(w,at(w,5,4))).toBe(255);expect(rotStinkAt632(w,at(w,4,4))).toBe(0);
  expect(Object.values(w.rotStink632!).reduce((a,b)=>a+b,0)).toBe(600); // overflow flooded around
 });
 test('open air fades twice as fast as under a roof',()=>{
  const w=medicalCamp(1);room(w);
  addRotStink632(w,at(w,12,7),16);addRotStink632(w,at(w,24,24),16);
  for(let i=0;i<20;i++){w.tick++;advanceRotStink632(w);}
  const under=rotStinkAt632(w,at(w,12,7)),open=rotStinkAt632(w,at(w,24,24));
  expect(16-under).toBeGreaterThan(0);expect(16-open).toBeGreaterThanOrEqual(2*(16-under)-4);expect(open).toBeLessThan(under);
 });
 test('an open vent shares the gas of its two faces; a closed one does not',()=>{
  const w=medicalCamp(1);
  for(let x=2;x<=8;x++)if(x!==5)fixtureBuilding(w,'wall',x,20);
  const vent=fixtureBuilding(w,'vent',5,20);Object.assign(vent,{vent:{open:false},material:'steel'});
  // Below the diffusion threshold the gas only moves through the vent.
  addRotStink632(w,at(w,5,19),16);
  for(let i=0;i<30;i++){w.tick++;advanceRotStink632(w);if(rotStinkAt632(w,at(w,5,19))<4)addRotStink632(w,at(w,5,19),12);}
  expect(rotStinkAt632(w,at(w,5,21))).toBe(0);
  Object.assign(vent,{vent:{open:true}});
  let seen=0;for(let i=0;i<30;i++){w.tick++;advanceRotStink632(w);if(rotStinkAt632(w,at(w,5,19))<8)addRotStink632(w,at(w,5,19),12);seen=Math.max(seen,rotStinkAt632(w,at(w,5,21)));}
  expect(seen).toBeGreaterThan(0);
 });
 test('raw meat that rots leaves twice its count of gas',()=>{
  const w=medicalCamp(1);
  addMaterial(w,'food',10,{type:'ground',x:20,z:20},'hare-meat');refreshStock(w);
  const meat=w.piles.find(i=>i.item==='hare-meat')!;meat.rot={progress:ROT_DAYS['hare-meat']*TICKS_PER_DAY-1,atTick:w.tick};
  until(w,()=>!w.piles.includes(meat),50,'the meat rots away');
  const total=Object.values(w.rotStink632??{}).reduce((a,b)=>a+b,0);
  expect(total).toBeGreaterThan(10);expect(total).toBeLessThanOrEqual(20);
  valid(w);
 });
});

describe('breathing the stink',()=>{
 test('thought in the gas, lingering thought after a real walk out, then nothing; exposure rises and falls',()=>{
  const w=medicalCamp(2,32,20000),dead=w.pawns[1]!,p=w.pawns[0]!;delete p.traits;room(w);
  rottingCorpse(w,dead,12,7);p.x=12;p.z=7;
  expect(applyCommand(w,{type:'draft',pawnIds:[p.id],enabled:true})).toEqual({ok:true});
  until(w,()=>rotStinkAt632(w,at(w,p.x,p.z))>0&&p.health?.rotExposure632!==undefined,300,'exposure starts');
  expect(stink(w,p)!.offset).toBe(rotStinkAt632(w,at(w,p.x,p.z))>127?-16:-10);
  const early=p.health!.rotExposure632!;
  for(let i=0;i<120;i++)stepWorld(w);
  expect(p.health!.rotExposure632!).toBeGreaterThan(early);expect(p.rotStinkAt632).toBeDefined();valid(w);
  expect(applyCommand(w,{type:'draft-move',pawnIds:[p.id],target:{x:12,z:24},queue:false})).toEqual({ok:true});
  until(w,()=>p.x===12&&p.z===24,900,'walks out');
  expect(rotStinkAt632(w,at(w,p.x,p.z))).toBe(0);
  if(w.tick-p.rotStinkAt632!<=180)expect(stink(w,p)).toMatchObject({id:'rot-stink-lingering',offset:-6});
  const peak=p.health!.rotExposure632!;
  for(let i=0;i<300;i++)stepWorld(w);
  expect(stink(w,p)).toBeUndefined();expect(p.rotStinkAt632).toBeUndefined();
  expect(p.health?.rotExposure632??0).toBeLessThan(peak);
  valid(w);
 });
 test('serious exposure in the gas gives lung rot to both lungs; a doctor tends it; saves are strict below 632',()=>{
  const w=medicalCamp(3,32,20000),dead=w.pawns[2]!,p=w.pawns[1]!,doctor=w.pawns[0]!;delete p.traits;room(w);
  rottingCorpse(w,dead,12,7);p.x=12;p.z=7;
  expect(applyCommand(w,{type:'draft',pawnIds:[p.id],enabled:true})).toEqual({ok:true});
  // Prepared: a long exposure already near its ceiling.
  p.health=createMedicalRecord(w.tick);p.health.rotExposure632=EXPOSURE_UNIT632-1;reconcilePawnHealth(w,p);
  until(w,()=>!!p.health!.lungRot632,900,'lung rot');
  expect(Object.keys(p.health!.lungRot632!).sort()).toEqual(['left','right']);
  expect(JSON.stringify(w.letters352?.archive)).toContain('Pourriture des poumons');
  expect(lungRotStage632(p.health!.lungRot632!.left!.severity)).toBe('minor');
  expect(lungRotModifiers632(p.health!)).toMatchObject({breathingOffset:-.1,consciousnessOffset:0});
  expect(medicalPain(p.health!)).toBeCloseTo(.1,6);
  expect(pawnBody(p).capacities.breathing).toBeLessThan(1);
  expect(moodThoughts(w,p).some(t=>t.id==='sick')).toBe(true);
  expect(treatmentTargets(p).filter(t=>'disease' in t&&String(t.disease).startsWith('lung-rot'))).toHaveLength(2);
  expect(lungRotRows632(p.health).map(r=>r.id)).toEqual(['lung-rot-left','lung-rot-right']);
  valid(w);
  const json=serializeWorld(w);
  const copy=reload(w);expect(copy.pawns[1]!.health!.lungRot632).toEqual(p.health!.lungRot632);
  const old=deserializeWorld(asOldSchema(json,631));
  expect(old.rotStink632).toBeUndefined();expect(old.pawns[1]!.health?.lungRot632).toBeUndefined();expect(old.pawns[1]!.rotStinkAt632).toBeUndefined();
  for(const keep of ['rotStink632','rotStinkAt632','lungRot632','rotExposure632'] as const){
   const raw=JSON.parse(asOldSchema(json,631)),source=JSON.parse(json);
   if(keep==='rotStink632')raw.rotStink632=source.rotStink632;
   else if(keep==='rotStinkAt632')raw.pawns[1].rotStinkAt632=1;
   else{raw.pawns[1].health??=createMedicalRecord(raw.tick);raw.pawns[1].health[keep]=source.pawns[1].health[keep]??1000;}
   expect(()=>deserializeWorld(JSON.stringify(raw)),keep).toThrow();
  }
  // Real care: out of the room, in bed, tended by the doctor.
  doctor.priorities.doctor=1;p.priorities.patient=1;p.priorities.bedrest=1;
  fixtureBuilding(w,'bed',11,6);
  expect(applyCommand(w,{type:'draft',pawnIds:[p.id],enabled:false})).toEqual({ok:true});
  until(w,()=>!!p.health!.lungRot632?.left?.tend||!!p.health!.lungRot632?.right?.tend,4000,'tended');
  valid(w);
 });
 test('lung rot grows untreated, turns extreme and kills at full severity',()=>{
  const w=medicalCamp(1),p=w.pawns[0]!;
  const record=p.health=createMedicalRecord(w.tick);
  expect(acquireLungRot632(record,w.seed,p.id)).toBe(true);reconcilePawnHealth(w,p);
  const first=record.lungRot632!.left!.severity;
  for(let i=0;i<600;i++)stepWorld(w);
  expect(record.lungRot632!.left!.severity-first).toBe(600*300);
  record.lungRot632!.left!.severity=record.lungRot632!.right!.severity=Math.round(LUNG_ROT_UNIT632*.9);
  expect(lungRotModifiers632(record)).toMatchObject({pain:.2,breathingOffset:-.3,consciousnessOffset:-.2});
  record.lungRot632!.left!.severity=LUNG_ROT_UNIT632-300;
  until(w,()=>p.state==='dead',20,'death');
  expect(p.health!.death!.cause).toBe('lung-rot');
  valid(w);
 });
 test('wanderers refuse gas cells unless fully protected',()=>{
  const w=medicalCamp(1),p=w.pawns[0]!;
  expect(rotStinkWanderAvoid632(w,p)).toBeUndefined();
  addRotStink632(w,at(w,20,20),50);
  expect(rotStinkWanderAvoid632(w,p)!(at(w,20,20))).toBe(true);
  expect(rotStinkWanderAvoid632(w,p)!(at(w,21,20))).toBe(false);
 });
});
