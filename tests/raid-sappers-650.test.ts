import {expect,test} from 'vitest';
import {at650,dropRegistry650,enemyRaid650,members650,raidCamp650,ringCells650,valid650} from './scenarios/raid-camp-650.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {injurePawn} from '../src/sim/health.ts';
import {rockMaxHP} from '../src/sim/mining-rules.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {raidEntries} from '../src/sim/raid-space.ts';
import {raidArrivalAllowed333,RAID_ARRIVAL_MODES_333} from '../src/sim/raid-arrival-333.ts';
import {smartRaid477} from '../src/sim/raid-smart-477.ts';
import {createMechanoidRaid,enableMechanoidRaids} from '../src/sim/mechanoid-raids.ts';
import {mechMiningSpeed650} from '../src/sim/mech-sap-650.ts';
import {sapperPath650,validSap638} from '../src/sim/raid-sapper-638.ts';
import {SAP_GIVE_UP_MIN_650,canBeSapper650,cheapestSapper650,chooseSapperComposition650,isBackupSapper650,minesReasonablyFast650,sapperAdjustedPoints650,sapperBirthAllowed650,sapperSelectionWeight650,sappingToil650,validSapperLord650} from '../src/sim/raid-sappers-650.ts';
import type {RaidGroup} from '../src/sim/raid-state.ts';
import type {MechanoidRaidGroup} from '../src/sim/mechanoid-raid-state.ts';
import type {Structure,World} from '../src/sim/types.ts';

const rockHp=(w:World)=>ringCells650().reduce((sum,c)=>{const t=w.tiles[at650(w,c.x,c.z)]!;return t.terrain==='rock'?sum+rockMaxHP(t)-(t.miningDamage??0):sum;},0);
const wallHp=(w:World)=>w.structures.filter(s=>s.kind==='wall').reduce((sum,s)=>sum+1000-(s.damage??0),0);
const setVersion=(x:World,v:number)=>{(x as {schemaVersion:number}).schemaVersion=v;};
const walking=(g:RaidGroup)=>!!g.sapper650&&!g.arrival333?.pods;
const camps=new Map<string,World>();
const camp=(ring:'rock'|'wall'|'none')=>{let w=camps.get(ring);if(!w){w=raidCamp650(ring);camps.set(ring,w);}return w;};

test('650: the sappers\' strategy has Core\'s weight, points, arrival modes and required member',()=>{
 // RaidStrategies_Sapper.xml: (700, 0) (1000, 0.4); factor (0, 0.85) (5000, 0.60).
 expect([500,700,850,1000,5000].map(p=>sapperSelectionWeight650(650,'pirate',p))).toEqual([0,0,Math.fround(.2),Math.fround(.4),Math.fround(.4)]);
 expect(sapperSelectionWeight650(649,'pirate',2000)).toBe(0);expect(sapperSelectionWeight650(650,undefined,2000)).toBe(0);
 expect(sapperAdjustedPoints650(1000,'pirate')).toBeCloseTo(800,2);expect(sapperAdjustedPoints650(5000,'tribe')).toBeCloseTo(3000,2);
 expect([cheapestSapper650('pirate'),cheapestSapper650('tribe'),cheapestSapper650('outlander')]).toEqual([50,50,70]);
 expect(sapperAdjustedPoints650(70,'outlander')).toBeCloseTo(73.5,3);
 // Edge arrivals only, and no industrial pod for a tribe.
 expect(RAID_ARRIVAL_MODES_333.filter(m=>raidArrivalAllowed333(m,'pirate','sapper')).sort()).toEqual(['edge-drop','edge-drop-groups','edge-walk-in','edge-walk-in-groups']);
 expect(RAID_ARRIVAL_MODES_333.filter(m=>raidArrivalAllowed333(m,'tribe','sapper')).sort()).toEqual(['edge-walk-in','edge-walk-in-groups']);
 for(const family of ['pirate','outlander','tribe'] as const)for(let seed=1;seed<=60;seed++){
  const a=chooseSapperComposition650(family,900,{rng:seed*7919}),b=chooseSapperComposition650(family,900,{rng:seed*7919});
  expect(a).toEqual(b);expect(canBeSapper650(a.roster[0])).toBe(true);expect(a.roster.length).toBeGreaterThan(0);
 }
 expect(()=>chooseSapperComposition650('pirate',10,{rng:1})).toThrow(RangeError);
});

test('650: a sappers\' raid digs its way to the colony; duties, save, reload, replay and refusal before 650',()=>{
 const {w,group}=enemyRaid650(camp('rock'),'pirate',1500,walking);
 const lord=group.sapper650!;
 expect(canBeSapper650(group.composition!.roster[0])).toBe(true);
 expect(group.deadline!-group.startedAt).toBeGreaterThanOrEqual(SAP_GIVE_UP_MIN_650);
 const people=members650(w,group);
 expect(smartRaid477(w,people[0]!)).toBe(group);
 // CanUsePawn: the first member can mine at level 4; a sapper kind with a destroyer too.
 expect(isBackupSapper650(people[0]!)).toBe(true);
 expect(sapperBirthAllowed650(people[0]!,0,true)).toBe(true);
 expect(w.events.at(-1)!.message.length).toBeLessThanOrEqual(240);expect(w.events.at(-1)!.message).toContain('Leurs sapeurs');
 valid650(w);
 stepWorld(w,1);
 expect(lord.dest).not.toBeNull();expect(lord.duties.map(d=>d.id)).toEqual([...people.map(p=>p.id)].sort((a,b)=>a-b));
 const sappers=lord.duties.filter(d=>d.kind==='sap'),escorts=lord.duties.filter(d=>d.kind==='escort');
 expect(sappers.length).toBeGreaterThan(0);expect(sappers.length+escorts.length).toBe(people.length);
 for(const d of sappers)expect(minesReasonablyFast650(people.find(p=>p.id===d.id)!)).toBe(true);
 for(const d of escorts)expect(sappers.some(s=>s.id===d.escortee)).toBe(true);
 const before=rockHp(w);let digging=false;
 for(let i=0;i<3500&&!(digging&&rockHp(w)<before-200);i++){
  stepWorld(w);
  const digger=people.find(p=>p.raid?.sap638?.hitAt!==undefined);
  if(digger&&!digging){
   digging=true;valid650(w);
   const text=serializeWorld(w),copy=deserializeWorld(text);
   stepWorld(w,40);stepWorld(copy,40);expect(serializeWorld(copy)).toBe(serializeWorld(w));
   const old=structuredClone(w);setVersion(old,649);
   expect(validSapperLord650(old,old.raids!.active!)).toBe(false);expect(validateWorld(old).length).toBeGreaterThan(0);
   const past=deserializeWorld(asOldSchema(text,649));
   expect(past.raids!.active!.sapper650).toBeUndefined();
  }
  if(i%500===0)valid650(w);
 }
 expect(digging).toBe(true);expect(rockHp(w)).toBeLessThan(before);
 valid650(w);
});

test('650: a sapper mines a built wall, 40 damage a hit, or throws its grenades at it',()=>{
 const {w,group}=enemyRaid650(camp('wall'),'pirate',1500,walking);
 const before=wallHp(w);let mined=false,thrown=false;
 for(let i=0;i<3500&&!((mined||thrown)&&wallHp(w)<before);i++){
  stepWorld(w);
  for(const p of members650(w,group)){
   const job=p.raid!.sap638;
   if(job?.structureId!==undefined&&job.hitAt!==undefined&&!mined){
    mined=true;expect(w.structures.find(s=>s.id===job.structureId)?.kind).toBe('wall');valid650(w);
    const old=structuredClone(w);setVersion(old,649);expect(validSap638(old,old.pawns.find(q=>q.id===p.id)!,job)).toBe(false);
    const copy=deserializeWorld(serializeWorld(w));stepWorld(w,30);stepWorld(copy,30);expect(serializeWorld(copy)).toBe(serializeWorld(w));
    expect(()=>deserializeWorld(asOldSchema(serializeWorld(w),649))).not.toThrow();
   }
   if(p.raid!.trash581?.giver==='sapper650'&&!thrown){thrown=true;expect(p.raid!.trash581.act).toBe('throw');valid650(w);}
  }
 }
 expect(mined||thrown).toBe(true);expect(wallHp(w)).toBeLessThan(before);
 valid650(w);
});

test('650: a lost sapper hands over to the next best miner, and without any the raid attacks as usual',()=>{
 const {w,group}=enemyRaid650(camp('rock'),'pirate',1800,g=>walking(g)&&g.members.length>=5);
 stepWorld(w,1);
 const lord=group.sapper650!,dest={...lord.dest!};
 for(let k=0;k<12&&lord.duties.some(d=>d.kind==='sap');k++){
  for(const d of lord.duties.filter(d=>d.kind==='sap'))injurePawn(w,w.pawns.find(p=>p.id===d.id)!,'brain','crush',99000);
  if(group.phase!=='assault')break;
  stepWorld(w,1);
  if(sappingToil650(group)&&lord.duties.length)for(const d of lord.duties)expect(w.pawns.find(p=>p.id===d.id)!.state).not.toBe('dead');
 }
 if(group.phase==='assault'&&lord.duties.length){expect(lord.duties.every(d=>d.kind==='assault')||lord.duties.some(d=>d.kind==='sap')).toBe(true);expect(lord.dest).toEqual(dest);}
 expect(lord.duties.some(d=>d.kind==='sap')&&group.phase==='assault').toBe(false);
 valid650(w);
});

test('650: the sapper path takes diagonals, turns around a turret\'s cells and opens the cheapest blocker',()=>{
 const w=structuredClone(camp('none'));
 for(let z=0;z<w.height;z++)w.tiles[at650(w,20,z)]={terrain:'rock',stone:'sandstone'};
 const goal=new Set([at650(w,30,40)]);
 const straight=sapperPath650(w,{x:10,z:30},goal)!;
 expect(straight.blocker!.rock!.x).toBe(20);expect(straight.goal).toEqual({x:30,z:40});
 // The rock is entered from its side, never through a corner.
 expect(straight.blocker!.before).toEqual({x:19,z:straight.blocker!.rock!.z});
 // One gate of wood in the ridge costs less than sandstone.
 w.tiles[at650(w,20,35)]={terrain:'soil'} as World['tiles'][number];
 w.structures.push({id:w.nextId++,kind:'wall',x:20,z:35,orientation:0,footprint:'standard',material:'wood'} as Structure);
 expect(sapperPath650(w,{x:10,z:30},goal)!.blocker!.structure?.x).toBe(20);
 // The avoid grid of the smart Lord moves the crossing.
 const avoided=sapperPath650(w,{x:10,z:30},goal,i=>Math.floor(i/w.width)>=33&&Math.floor(i/w.width)<=37?400:0)!;
 expect(avoided.blocker!.at.z<33||avoided.blocker!.at.z>37).toBe(true);
 // An open ridge leaves no blocker.
 w.structures.pop();expect(sapperPath650(w,{x:10,z:30},goal)!.blocker).toBeUndefined();
});

test('650: a raid of machines digs the rock closing the colony; save, reload and refusal before 650',()=>{
 const w=structuredClone(camp('rock'));expect(enableMechanoidRaids(w)).toBe(true);
 let group:MechanoidRaidGroup|null=null;
 for(let seed=1;seed<60&&!group;seed++){const sites=raidEntries(w,seed,2,{x:w.width-1,z:0});if(sites)group=createMechanoidRaid(w,{budget:300,roster:['scyther','scyther']},{rng:seed*31},sites,false,undefined,300);}
 dropRegistry650(w);
 const before=rockHp(w);let digging=false;
 for(let i=0;i<3500&&!(digging&&rockHp(w)<before-150);i++){
  stepWorld(w);
  const m=w.mechanoids!.find(q=>q.sap650?.hitAt!==undefined);
  if(m&&!digging){
   digging=true;expect(mechMiningSpeed650(m)).toBeGreaterThanOrEqual(.6);valid650(w);
   // One machine to a rock.
   expect(w.mechanoids!.filter(q=>q.sap650?.hitAt!==undefined&&q.sap650.x===m.sap650!.x&&q.sap650.z===m.sap650!.z).length).toBe(1);
   const text=serializeWorld(w),copy=deserializeWorld(text);stepWorld(w,40);stepWorld(copy,40);expect(serializeWorld(copy)).toBe(serializeWorld(w));
   const old=structuredClone(w);setVersion(old,649);expect(validateWorld(old).length).toBeGreaterThan(0);
   expect(deserializeWorld(asOldSchema(text,649)).mechanoids!.every(q=>q.sap650===undefined)).toBe(true);
  }
  if(i%500===0)valid650(w);
 }
 expect(digging).toBe(true);expect(rockHp(w)).toBeLessThan(before);
 // Natural rock takes 80 damage a hit.
 expect((before-rockHp(w))%80).toBe(0);
 valid650(w);
});
