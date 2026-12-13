import {expect,test,vi} from 'vitest';
import {createWorld,stepWorld} from '../src/sim/engine.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {startBedroomTantrum,startSadisticRage,startTantrum,startTargetedTantrum,updateMentalBreak} from '../src/sim/mental-break.ts';
import {mentalState} from '../src/sim/mental-state.ts';
import {MENTAL_CRISIS_CATALOG} from '../src/sim/mental-catalog.ts';
import {mentalCrisisView} from '../src/sim/mental-presentation.ts';
import {SCHEMA_TANTRUMS,TARGETED_TANTRUM_MIN_VALUE,chooseSocialFightTool,structureTantrumValue,tantrumVariantAdmission,tantrumVariantCandidates} from '../src/sim/tantrum-variants.ts';
import {createPrisonerState} from '../src/sim/prisoner-state.ts';
import {newDoorState} from '../src/sim/door-rules.ts';
import {refreshStock} from '../src/sim/materials.ts';
import {fixtureBuilding} from './scenarios/deconstruction.ts';
import {recruitmentUiFixture} from './scenarios/prison-camp.ts';
import {SCHEMA_VERSION,type Pawn,type Structure,type World} from '../src/sim/types.ts';
import type {MeleeTool} from '../src/sim/melee-statistics.ts';
/** The save renumbered below the schema, unstripped: strictly refused. */
const older=(w:World,version:number)=>JSON.stringify({...JSON.parse(serializeWorld(w)),schemaVersion:version});

vi.mock('../src/ui/pawn-portrait', () => ({portraitDataUrl:()=>'data:image/svg+xml,%3Csvg/%3E',portraitExpressionOf:()=>'awake'}));

const valid=(w:World)=>expect(validateWorld(w),`tick ${w.tick}`).toEqual([]);
const idle={handle:0,clean:0,firefight:0,warden:0,basic:0,hunt:0,research:0,patient:0,bedrest:0,doctor:0,art:0,craft:0,mine:0,gather:0,build:0,haul:0,grow:0,cook:0} as Pawn['priorities'];
const reload=(w:World)=>deserializeWorld(serializeWorld(w));

/** Prepared fixture: grass, three idle adults, a walled and roofed 5×5
 * bedroom with a door around (20..24, 20..24) holding the first pawn's bed,
 * a hospital bed (worth 400) and a stool outside it. */
function camp():World {
 const w=createWorld(597,40,40);
 w.tiles=w.tiles.map(()=>({terrain:'grass'}));w.resources=[];w.piles=[];w.jobs=[];w.structures=[];w.stockpiles=[];
 w.pawns=w.pawns.slice(0,3);expect(w.pawns).toHaveLength(3);
 const xs=[10,12,14];
 w.pawns.forEach((p,i)=>{Object.assign(p,{hunger:100,rest:100,x:xs[i],z:10});p.priorities={...idle};delete p.background;delete p.traits;});
 for(let x=19;x<=25;x++)for(let z=19;z<=25;z++){
  if(x>=20&&x<=24&&z>=20&&z<=24)continue;
  if(x===22&&z===19)w.structures.push({id:w.nextId++,kind:'door',x,z,orientation:0,footprint:'standard',material:'wood',door:newDoorState(w.tick)});
  else w.structures.push({id:w.nextId++,kind:'wall',x,z,orientation:0,footprint:'standard'});
 }
 const roof:number[]=[];for(let z=20;z<=24;z++)for(let x=20;x<=24;x++)roof.push(z*w.width+x);
 w.roofing={constructed:roof,build:[],remove:[],cursor:0};
 const bed:Structure=fixtureBuilding(w,'bed',22,22);bed.material='wood';w.pawns[0]!.bedId=bed.id;
 (fixtureBuilding(w,'hospital-bed',12,16) as Structure).material='steel';
 const stool:Structure=fixtureBuilding(w,'stool',8,14);stool.material='wood';
 refreshStock(w);return w;
}
function until(w:World,done:()=>boolean,limit:number,what:string){for(let i=0;i<limit&&!done();i++)stepWorld(w);expect(done(),`${what} by tick ${w.tick}`).toBe(true);}
/** States of the mental stream whose first draw passes the major break MTB. */
function majorSeeds(count:number):number[] {
 const chance=150/(.8*60000),seeds:number[]=[];
 for(let s=1;seeds.length<count;s++){let n=s;n^=n<<13;n^=n>>>17;n^=n<<5;if((n>>>0)/0x100000000<chance)seeds.push(s);}
 return seeds;
}

test('Core catalogue: the three tantrum variants of the major pool',()=>{
 expect(SCHEMA_TANTRUMS).toBe(599);
 expect(MENTAL_CRISIS_CATALOG['targeted-tantrum']).toMatchObject({intensity:1,weight:.333,minCore:40000,maxCore:60000,recoveryMtb:.166});
 expect(MENTAL_CRISIS_CATALOG['bedroom-tantrum']).toMatchObject({intensity:1,weight:.333,minCore:8000,maxCore:12000,recoveryMtb:.033});
 expect(MENTAL_CRISIS_CATALOG['sadistic-rage']).toMatchObject({intensity:1,weight:1,minCore:8000,maxCore:30000,recoveryMtb:.033});
 // TryGetRandomVerbForSocialFight: never a weapon, damage x chanceFactor.
 const tool=(id:MeleeTool['id'],damage:number):MeleeTool=>({id,damage,penetration:0,kind:'blunt',cooldownCore:120,weight:1});
 const tools=[tool('knife-blade',13),tool('left-fist',8.2),tool('right-fist',8.2),tool('teeth',8.2),tool('head',5),tool('left-bionic-fist',12)];
 const seen=new Map<string,number>();for(let i=0;i<2000;i++){const t=chooseSocialFightTool(tools,()=>(i+.5)/2000)!;seen.set(t.id,(seen.get(t.id)??0)+1);}
 expect([...seen.keys()].sort()).toEqual(['head','left-fist','right-fist','teeth']);
 const total=8.2+8.2+8.2*.07+5*.2;
 expect(seen.get('head')!/2000).toBeCloseTo(1/total,2);expect(seen.get('teeth')!/2000).toBeCloseTo(.574/total,2);
 expect(chooseSocialFightTool([tool('knife-blade',13)],()=>.5)).toBeNull();
});

test('admissions: a building worth 300, the own room, a standing prisoner',()=>{
 const w=camp(),[owner,other,third]=w.pawns as [Pawn,Pawn,Pawn];
 const hospital=w.structures.find(s=>s.kind==='hospital-bed')!,bed=w.structures.find(s=>s.kind==='bed')!;
 expect(structureTantrumValue(hospital)).toBeGreaterThanOrEqual(TARGETED_TANTRUM_MIN_VALUE);
 expect(structureTantrumValue(bed)).toBeLessThan(TARGETED_TANTRUM_MIN_VALUE);
 expect(tantrumVariantCandidates(w,owner,'targeted-tantrum')).toEqual([hospital.id]);
 // ContainedAndAdjacentThings: the bed, the walls and the door, nothing outside.
 const room=tantrumVariantCandidates(w,owner,'bedroom-tantrum')!;
 expect(room).toContain(bed.id);expect(room).not.toContain(hospital.id);
 expect(room.every(id=>{const s=w.structures.find(x=>x.id===id)!;return s.x>=19&&s.x<=25&&s.z>=19&&s.z<=25;})).toBe(true);
 // Walls hold the roof: a corner wall touches the room diagonally (IsConsideredEdificeForCornerTouch).
 expect(room.length).toBe(w.structures.filter(s=>s.x>=19&&s.x<=25&&s.z>=19&&s.z<=25).length);
 expect(tantrumVariantAdmission(w,other,'bedroom-tantrum')).toBeUndefined();
 expect(tantrumVariantAdmission(w,owner,'sadistic-rage')).toBeUndefined();
 Object.assign(third,{faction:'outlaws'});third.prisoner=createPrisonerState(w,third);
 expect(tantrumVariantAdmission(w,owner,'sadistic-rage')).toMatchObject({targetIds:[third.id]});
 third.state='downed';expect(tantrumVariantAdmission(w,owner,'sadistic-rage')).toBeUndefined();
});

test('the major pool draws the variants after Tantrum with Core weights over many real decisions',()=>{
 const w=camp(),[p,,third]=w.pawns as [Pawn,Pawn,Pawn];
 Object.assign(third,{faction:'outlaws',x:16,z:12});third.prisoner=createPrisonerState(w,third);
 valid(w);
 while((w.tick+p.id)%15!==0)stepWorld(w);
 const base=serializeWorld(w),counts=new Map<string,number>(),seeds=majorSeeds(900);
 for(const seed of seeds){
  const copy=deserializeWorld(base),q=copy.pawns.find(x=>x.id===p.id)!;
  const m=mentalState(q);m.below=[2100,2100,0];m.cooldown=0;q.mood=1;copy.rng=seed;
  updateMentalBreak(copy,q);const kind=q.mental?.crisis?.kind??'none';counts.set(kind,(counts.get(kind)??0)+1);
 }
 // Psychotic wander 1, tantrum 0.333, targeted 0.333, bedroom 0.333, sadistic rage 1.
 expect([...counts.keys()].sort()).toEqual(['bedroom-tantrum','psychotic-wander','sadistic-rage','tantrum','targeted-tantrum']);
 const share=(k:string)=>counts.get(k)!/seeds.length;
 for(const k of ['tantrum','targeted-tantrum','bedroom-tantrum'])expect(share(k)).toBeGreaterThan(.07),expect(share(k)).toBeLessThan(.16);
 for(const k of ['psychotic-wander','sadistic-rage'])expect(share(k)).toBeGreaterThan(.27),expect(share(k)).toBeLessThan(.4);
});

test('targeted tantrum: smashes its valuable building until destroyed, then recovers with catharsis',()=>{
 const w=camp(),p=w.pawns[0]!,hospital=w.structures.find(s=>s.kind==='hospital-bed')!;
 expect(startTargetedTantrum(w,p)).toBe(true);
 // MarketValue has StatPart_Health: chosen intact, then nearly broken.
 hospital.damage=140;
 expect(p.mental!.crisis).toMatchObject({kind:'targeted-tantrum',targetId:hospital.id,attempted:false});
 expect(mentalCrisisView(w,p)).toMatchObject({label:'Crise de destruction ciblée',symbol:'!',target:{type:'structure',id:hospital.id}});
 valid(w);const copy=reload(w);expect(serializeWorld(copy)).toBe(serializeWorld(w));
 expect(()=>deserializeWorld(older(w,SCHEMA_TANTRUMS-1))).toThrow();
 const strikes=new Set<number>();
 until(w,()=>{if(p.melee?.strike)strikes.add(p.melee.strike.atCore);return !p.mental?.crisis;},2000,'the targeted tantrum ends');
 expect(w.structures).not.toContain(hospital);
 // JobGiver_Tantrum attacks again after each attack (not once per 500 ticks).
 expect(strikes.size).toBeGreaterThanOrEqual(2);
 expect(p.mental!.catharsis.length).toBe(1);
 expect(w.events.some(e=>e.message.includes('Crise de destruction ciblée'.toLowerCase()))).toBe(true);
 valid(w);
});

test('bedroom tantrum: every blow lands in or around the own room',()=>{
 const w=camp(),p=w.pawns[0]!;
 const area=new Set(tantrumVariantCandidates(w,p,'bedroom-tantrum')!);
 expect(startBedroomTantrum(w,p)).toBe(true);
 expect(area.has((p.mental!.crisis as {targetId:number}).targetId)).toBe(true);
 const hit=new Set<number>();let saved=false;
 for(let i=0;i<600&&p.mental?.crisis;i++){
  stepWorld(w);
  const strike=p.melee?.strike;if(strike?.targetId!=null)hit.add(strike.targetId);
  if(!saved&&hit.size){valid(w);const copy=reload(w);expect(serializeWorld(copy)).toBe(serializeWorld(w));saved=true;}
 }
 expect(hit.size).toBeGreaterThan(0);
 expect([...hit].every(id=>area.has(id))).toBe(true);
 valid(w);
});

test('sadistic rage: attacks a standing prisoner with the body, seven attacks end it',()=>{
 const {world:w,patientId}=recruitmentUiFixture(),doctor=w.pawns[1]!,prisoner=w.pawns.find(p=>p.id===patientId)!;
 w.schemaVersion=SCHEMA_VERSION;
 expect(startSadisticRage(w,doctor)).toBe(true);
 expect(doctor.mental!.crisis).toMatchObject({kind:'sadistic-rage',targetId:prisoner.id,hits:0});
 expect(mentalCrisisView(w,doctor)).toMatchObject({label:'Rage sadique',target:{type:'pawn',id:prisoner.id}});
 valid(w);expect(serializeWorld(reload(w))).toBe(serializeWorld(w));
 expect(()=>deserializeWorld(older(w,SCHEMA_TANTRUMS-1))).toThrow();
 const attacks=new Set<number>(),tools=new Set<string>();
 until(w,()=>{
  const s=doctor.melee?.strike;if(s&&s.targetId===prisoner.id){attacks.add(s.atCore);tools.add(s.tool);}
  return !doctor.mental?.crisis||prisoner.state==='downed';
 },3000,'the sadistic rage ends or downs its prisoner');
 expect([...tools].every(t=>['left-fist','right-fist','teeth','head'].includes(t))).toBe(true);
 if(prisoner.state!=='downed'){expect(attacks.size).toBe(7);expect(doctor.mental!.catharsis.length).toBe(1);}
 else expect(attacks.size).toBeLessThanOrEqual(7);
 valid(w);
});

test('tantrum and variants survive a save in every phase; an older schema refuses them',()=>{
 for(const start of [startTantrum,startTargetedTantrum,startBedroomTantrum]){
  const w=camp(),p=w.pawns[0]!;
  expect(start(w,p)).toBe(true);
  for(let i=0;i<120&&p.mental?.crisis;i++){
   stepWorld(w);
   if(i%20===0){valid(w);const copy=reload(w);expect(serializeWorld(copy)).toBe(serializeWorld(w));for(let k=0;k<5;k++){stepWorld(w);stepWorld(copy);}expect(serializeWorld(copy)).toBe(serializeWorld(w));}
  }
 }
});
