import {readFileSync} from 'node:fs';
import {expect,test} from 'vitest';
import {convertRwsSave} from '../src/import/rimworld/convert.ts';
import {readRwsSave} from '../src/import/rimworld/rws-save.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {rocketswarmExplosive414} from '../src/sim/bomb-eligibility.ts';
import {bombWaveRadius} from '../src/sim/bomb-state.ts';
import {constructionRecipe,constructionSkillRequired} from '../src/sim/construction-materials.ts';
import {fuelCapacity,newBuildingFuel} from '../src/sim/fuel.ts';
import {newPowerState,powerDemand} from '../src/sim/power-rules.ts';
import {reconcilePower} from '../src/sim/power.ts';
import {researchCost} from '../src/sim/research.ts';
import {researchParentProjects} from '../src/sim/research-prerequisites.ts';
import {serializeWorld,deserializeWorld} from '../src/sim/serialization.ts';
import {appendStructureEntries} from '../src/sim/structure-navigation.ts';
import {damageStructure} from '../src/sim/thing-damage.ts';
import {SCHEMA_VERSION,type Structure,type World} from '../src/sim/types.ts';
import {medicalCamp} from './scenarios/health.ts';
import {asOldSchema} from './scenarios/old-schema.ts';

const kind='rocket-swarm-turret';
function launcher(w:World,x:number,z:number):Structure {
  return {id:w.nextId++,kind,material:'steel',orientation:0,footprint:'standard',x,z,
    rocketSwarm414:{},fuel:newBuildingFuel(kind),power:newPowerState(kind)};
}

test('Core build requires the advanced research and a full set of rockets',()=>{
  const w=medicalCamp(0,40);
  expect(researchParentProjects(kind,SCHEMA_VERSION)).toEqual(expect.arrayContaining(['multi-analyzer','autocannon-turret']));
  expect(researchCost(kind)).toBe(3000*1_000_000);
  expect(constructionSkillRequired(kind)).toBe(5);
  expect(constructionRecipe({kind,material:'steel'})).toEqual({ingredients:[
    {item:'steel',quantity:200},{item:'plasteel',quantity:20},{item:'component',quantity:2},{item:'chemfuel',quantity:180}
  ],work:1000,coreWork:10000});
  expect(applyCommand(w,{type:'designate',kind,x:6,z:6}).ok).toBe(false);
  const s=launcher(w,6,6);appendStructureEntries(w,s);
  expect(powerDemand(s)).toBe(150);
  const before=asOldSchema(serializeWorld(w),413);
  expect(JSON.parse(before).structures.some((s:Structure)=>s.kind===kind)).toBe(false);
  expect(JSON.parse(serializeWorld(deserializeWorld(before)))).toEqual({...JSON.parse(before),schemaVersion:SCHEMA_VERSION});
});

test('manual arming persists and twelve projectiles consume twelve rockets, followed by cooldown',()=>{
  let w=medicalCamp(1,48),p=w.pawns[0]!;
  w.resources=[];w.structures=[];w.piles=[];w.jobs=[];
  const s=launcher(w,12,12);
  appendStructureEntries(w,s,{id:w.nextId++,kind:'wood-generator',footprint:'standard',orientation:0,material:'steel',
    power:newPowerState('wood-generator'),fuel:{...newBuildingFuel('wood-generator'),ticks:45000,autoRefuel:false},x:7,z:12});
  reconcilePower(w);
  expect(s.power?.parentId).not.toBeNull();
  s.power!.on=true;
  Object.assign(p,{x:11,z:12,path:[],state:'idle'});delete p.motion;
  expect(applyCommand(w,{type:'draft',pawnIds:[p.id],enabled:true}).ok).toBe(true);
  expect(applyCommand(w,{type:'rocket-swarm-fire',structureId:s.id,target:{x:46,z:12}}).ok).toBe(false);
  expect(applyCommand(w,{type:'rocket-swarm-fire',structureId:s.id,target:{x:27,z:12}}).ok).toBe(true);
  stepWorld(w,4);
  expect(w.projectiles??[]).toHaveLength(0);
  expect(s.fuel).toEqual({ticks:108000,burned:0,autoRefuel:true});
  expect(s.rocketSwarm414?.order?.nextCore).toBeGreaterThan(w.tick*10);
  const arming=serializeWorld(w);
  w=deserializeWorld(arming);
  expect(serializeWorld(w)).toBe(arming);
  stepWorld(w,5);
  expect(w.projectiles?.some(q=>q.rocketSwarm414&&q.flight.speedPerCoreTick===38/60)).toBe(true);
  let live=w.structures.find(q=>q.id===s.id)!;
  expect(live.fuel?.burned).toBeGreaterThan(0);
  const mid=serializeWorld(w);
  w=deserializeWorld(mid);
  expect(serializeWorld(w)).toBe(mid);
  let waves=false;
  for(let n=0;n<27;n++){stepWorld(w);waves ||= !!w.bombWaves?.some(wave=>wave.rocketSwarm414);}
  live=w.structures.find(q=>q.id===s.id)!;
  expect(waves).toBe(true);
  expect(live.fuel).toMatchObject({ticks:0,burned:108000});
  expect(live.rocketSwarm414?.order).toBeUndefined();
  expect(fuelCapacity(w,live.id,undefined,true)).toBe(0);
  expect(serializeWorld(deserializeWorld(serializeWorld(w)))).toBe(serializeWorld(w));
});

test('accepts a partly spent imported launcher without refilling it',()=>{
  const base=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
  const xml='<thing Class="Building_TurretRocket"><def>Turret_RocketswarmLauncher</def><id>Turret_RocketswarmLauncher858</id><map>0</map><pos>(13,0,5)</pos><health>184</health><fuel>4</fuel><allowAutoRefuel>False</allowAutoRefuel></thing>';
  const {world}=convertRwsSave(readRwsSave(base.replace('</things>',xml+'</things>')),{planet:false});
  expect(world.structures.find(s=>s.kind===kind)).toMatchObject({damage:16,rocketSwarm414:{},fuel:{ticks:36000,autoRefuel:false}});
});

test('a selected colonist walks into contact and arms the reserved launcher after reloading',()=>{
  let w=medicalCamp(1,48);
  w.resources=[];w.structures=[];w.piles=[];w.jobs=[];
  const s=launcher(w,12,12);
  appendStructureEntries(w,s,{id:w.nextId++,kind:'wood-generator',footprint:'standard',orientation:0,material:'steel',
    power:newPowerState('wood-generator'),fuel:{...newBuildingFuel('wood-generator'),ticks:45000,autoRefuel:false},x:7,z:12});
  reconcilePower(w);s.power!.on=true;
  const p=w.pawns[0]!;
  Object.assign(p,{x:12,z:22,path:[],state:'idle'});delete p.motion;
  const fire={type:'rocket-swarm-fire',structureId:s.id,target:{x:27,z:12}} as const;
  expect(applyCommand(w,{...fire,pawnId:9999}).ok).toBe(false);
  expect(applyCommand(w,{...fire,pawnId:p.id}).ok).toBe(true);
  expect(s.rocketSwarm414?.order).toMatchObject({operatorId:p.id,approach415:{x:12,z:14},nextCore:0});
  expect(w.projectiles??[]).toHaveLength(0);
  const travelling=serializeWorld(w);
  const historical=asOldSchema(travelling,414),future:World=JSON.parse(historical);
  const oldLauncher=deserializeWorld(historical).structures.find(building=>building.id===s.id)!;
  expect(oldLauncher.rocketSwarm414!.order?.approach415).toBeUndefined();
  future.structures.find(building=>building.id===s.id)!.rocketSwarm414!.order=structuredClone(s.rocketSwarm414!.order!);
  expect(()=>deserializeWorld(JSON.stringify(future))).toThrow(/414|rocket/i);
  w=deserializeWorld(travelling);
  const live=w.structures.find(q=>q.id===s.id)!,operator=w.pawns[0]!;
  for(let i=0;i<120&&live.rocketSwarm414?.order?.approach415;i++)stepWorld(w);
  expect(operator).toMatchObject({x:12,z:14});
  expect(live.rocketSwarm414?.order).toMatchObject({operatorId:p.id,fired:0});
  expect(live.rocketSwarm414?.order?.approach415).toBeUndefined();
  expect(live.fuel?.burned).toBe(0);
  stepWorld(w,7);
  expect(live.fuel?.burned).toBeGreaterThan(0);
});

test('a vulnerable launcher saves its 240-tick wick and explodes in the 6.9-cell wave',()=>{
  let w=medicalCamp(0,40);
  while(!rocketswarmExplosive414(w.nextId))w.nextId++;
  const s=launcher(w,12,12);
  appendStructureEntries(w,s);
  expect(damageStructure(w,s,160)).toBe(true);
  expect(s.rocketSwarm414?.wick).toMatchObject({startedAtCore:w.tick*10,endCore:w.tick*10+240});
  w=deserializeWorld(serializeWorld(w));
  stepWorld(w,24);
  expect(w.structures.some(t=>t.id===s.id)).toBe(false);
  const wave=w.bombWaves?.find(q=>q.sourceId===s.id)!;
  expect(wave.rocketTurret414).toBe(true);
  expect(bombWaveRadius(wave)).toBe(6.9);
  const saved=serializeWorld(w);
  expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
  const old=asOldSchema(saved,413);
  expect(serializeWorld(deserializeWorld(old))).toBe(old.replace('"schemaVersion":413',`"schemaVersion":${SCHEMA_VERSION}`));
});
