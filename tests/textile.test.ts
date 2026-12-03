import { writeTestFileSync } from './test-output.ts';
import { asOldSchema,numberOnlyWorld,readHistoricalSave } from './scenarios/old-schema';
import { setDeclaredSubsystemTick297 } from './scenarios/initial-core-clock-v492';
import { expect,test } from 'vitest';
import * as THREE from 'three/webgpu';
import { createWorld,applyCommand,stepWorld,serializeWorld,deserializeWorld,validateWorld } from '../src/sim/index';
import { addGroundMaterial,refreshStock } from '../src/sim/materials';
import { gatherResource } from '../src/sim/gathering';
import { plantGrowth,harvestRoll,harvestable } from '../src/sim/plants';
import { growingLightIntegral } from '../src/sim/environment';
import { availableNutrition } from '../src/sim/items';
import { CropLayer } from '../src/render/CropLayer';
import { RESIDENT_CROP_KINDS } from '../src/render/flora-presentation';

import type { World,Resource } from '../src/sim/types';
import { SCHEMA_VERSION } from '../src/sim/types';

function camp():World {
  const w=createWorld(42,16,16);w.resources=[];w.piles=[];w.tiles=w.tiles.map(()=>({terrain:'grass'}));w.pawns=w.pawns.slice(0,1);
  const p=w.pawns[0]!;Object.assign(p,{x:5,z:5,hunger:100,rest:100});p.priorities={handle:0,clean:0,firefight:0,warden:0,basic:3,hunt:0,research:0,patient:0,bedrest:0,doctor:0,gather:0,build:0,mine:0,grow:1,haul:2,cook:0,art:0,craft:0};refreshStock(w);return w;
}
function command(w:World,c:Parameters<typeof applyCommand>[1]):void {expect(applyCommand(w,c)).toMatchObject({ok:true});}
function until(w:World,done:()=>boolean,limit=1000):void {for(let i=0;i<limit&&!done();i++)stepWorld(w);expect(done(),`tick ${w.tick}`).toBe(true);expect(validateWorld(w)).toEqual([]);}
const validationVersion=process.env.VALIDATION_VERSION??`v${SCHEMA_VERSION}`;
const cloth=(w:World)=>w.piles.reduce((n,p)=>n+(p.item==='cloth'?p.quantity:0),0);

test('ordinary grower builds, grows, stores and replants cotton, then crafts and wears its first garment over real simulated days',()=>{
  const w=camp(),p=w.pawns[0]!;p.priorities.build=1;addGroundMaterial(w,'wood',140,{x:2,z:5});addGroundMaterial(w,'food',50,{x:2,z:7},'survival-meal');
  for(const [kind,x,z] of [['bed',3,3],['table',3,8],['stool',4,8],['horseshoes',6,3]] as const)command(w,{type:'designate',kind,material:'wood',x,z});
  command(w,{type:'area',action:'growing',from:{x:8,z:5},to:{x:10,z:6}});
  command(w,{type:'growing-policy',zoneId:w.growingZones[0]!.id,plant:'cotton',allowSow:true,allowCut:true});
  command(w,{type:'stockpile',enabled:true,x:12,z:8,filters:{wood:false,food:false,textile:true}});
  const days:object[]=[],initialIds=new Set<number>();let firstHarvest=0,slept=false,ate=false;
  for(let tick=0;tick<120000;tick++){
    stepWorld(w);slept ||= p.state==='sleeping';ate ||= p.state==='eating';
    if(!firstHarvest)for(const r of w.resources)if(r.kind==='cotton')initialIds.add(r.id);
    if(!firstHarvest&&cloth(w))firstHarvest=w.tick;
    if(w.tick%6000===0){expect(validateWorld(w)).toEqual([]);days.push({day:w.tick/6000,food:w.stock.food,cloth:cloth(w),hunger:p.hunger,rest:p.rest,plants:w.resources.length});}
    if(cloth(w)===60&&w.piles.some(i=>i.item==='cloth'&&i.quantity===60&&i.owner.type==='ground'&&i.owner.x===12&&i.owner.z===8)&&w.resources.filter(r=>r.kind==='cotton'&&!initialIds.has(r.id)).length===6)break;
  }
  writeTestFileSync(`artifacts/cotton-colony-${validationVersion}.json`,JSON.stringify({firstHarvest,endTick:w.tick,days,slept,ate,cloth:cloth(w),plants:w.resources.filter(r=>r.kind==='cotton').length,structures:w.structures.map(s=>s.kind)},null,2));
  expect(firstHarvest).toBeGreaterThan(16*6000);expect(firstHarvest).toBeLessThan(20*6000);expect(cloth(w)).toBe(60);expect(initialIds.size).toBe(6);
  expect(w.resources.filter(r=>r.kind==='cotton'&&!initialIds.has(r.id))).toHaveLength(6);expect(w.piles.some(i=>i.item==='cloth'&&i.quantity===60&&i.owner.type==='ground'&&i.owner.x===12&&i.owner.z===8)).toBe(true);
  expect(slept&&ate).toBe(true);expect(p.state).not.toBe('dead');expect(w.structures).toHaveLength(4);expect(validateWorld(w)).toEqual([]);
  writeTestFileSync(`artifacts/tailoring-cotton-checkpoint-${validationVersion}.json`,serializeWorld(w));
  command(w,{type:'priority',pawnId:p.id,work:'craft',value:1});
  command(w,{type:'designate',kind:'crafting-spot',x:8,z:10});const spot=w.structures.find(s=>s.kind==='crafting-spot')!;
  command(w,{type:'bill-add',structureId:spot.id});
  until(w,()=>w.piles.some(i=>i.item==='cloth-tribalwear'&&i.owner.type==='ground'),6000);
  const garment=w.piles.find(i=>i.item==='cloth-tribalwear')!;
  command(w,{type:'order-equipment',pawnId:p.id,itemId:garment.id,action:'wear',queue:false});until(w,()=>garment.owner.type==='apparel',1000);
  expect(w.tailoring?.completed).toBe(1);expect(cloth(w)).toBe(0);expect(garment.apparel!.hitPoints).toBe(100);
  writeTestFileSync(`artifacts/tailoring-colony-${validationVersion}.json`,JSON.stringify({firstHarvest,endTick:w.tick,days,slept,ate,garment,tailoring:w.tailoring,crafting:p.skills.crafting},null,2));
},120_000);

test('cotton growth uses species, fertility, light and saved thermal intervals; harvest transaction refuses a full floor',()=>{
  const w=camp(),cotton:Resource={id:w.nextId++,kind:'cotton' as const,x:8,z:8,amount:10,growth:0,growthTick:0};w.resources=[cotton];
  for(const tick of [1499,3000,6000,17000,48000]){setDeclaredSubsystemTick297(w,tick);expect(plantGrowth(w,cotton)).toBeCloseTo(growingLightIntegral(tick)/48000,12);}
  const grass=plantGrowth(w,cotton);w.tiles[8*16+8]={terrain:'soil'};expect(plantGrowth(w,cotton)).toBeCloseTo(grass*.7,12);
  cotton.growth=.3;cotton.growthTick=w.tick;setDeclaredSubsystemTick297(w,w.tick+3000);cotton.growthThermalFactor=0;
  expect(plantGrowth(w,cotton)).toBe(.3);delete cotton.growthThermalFactor;w.roofing={constructed:[8*16+8],build:[],remove:[],cursor:0};expect(plantGrowth(w,cotton)).toBe(.3);w.roofing!.constructed=[];
  cotton.growth=.65;cotton.growthTick=w.tick;expect(harvestable(w,cotton)).toBe(false);expect(gatherResource(w,cotton,'harvest')).toBeNull();
  cotton.growth=.8;const roll=harvestRoll(w,cotton);expect([7,8]).toContain(roll.quantity);
  for(let z=0;z<16;z++)for(let x=0;x<16;x++)addGroundMaterial(w,'wood',75,{x,z});
  const before=serializeWorld(w);expect(gatherResource(w,cotton,'harvest')).toBeNull();expect(serializeWorld(w)).toBe(before);
  w.piles=[];refreshStock(w);expect(gatherResource(w,cotton,'harvest')).toBe(roll.quantity);expect(w.resources).toEqual([]);expect(cloth(w)).toBe(roll.quantity);expect(w.rng).toBe(roll.rng);expect(availableNutrition(w)).toBe(0);expect(w.piles[0]!.rot).toBeUndefined();
});

test('switching an active sow is physical; mature cotton yields cloth, hauling survives interruption and exact replay',()=>{
  const w=camp();command(w,{type:'area',action:'growing',from:{x:6,z:5},to:{x:7,z:5}});const zone=w.growingZones[0]!;
  until(w,()=>w.jobs.some(j=>j.kind==='sow'&&j.progress>0));
  command(w,{type:'growing-policy',zoneId:zone.id,plant:'cotton',allowSow:true,allowCut:true});expect(w.resources).toEqual([]);expect(w.jobs).toEqual([]);
  const before=serializeWorld(w);expect(applyCommand(w,{type:'growing-policy',zoneId:zone.id,plant:'unknown' as 'cotton',allowSow:true,allowCut:true}).ok).toBe(false);expect(serializeWorld(w)).toBe(before);
  until(w,()=>w.resources.filter(r=>r.kind==='cotton').length===2);
  command(w,{type:'growing-policy',zoneId:zone.id,allowSow:false,allowCut:false});expect(w.growingZones[0]!.plant).toBe('cotton');
  for(const plant of w.resources){plant.growth=1;plant.growthTick=w.tick;}
  command(w,{type:'stockpile',enabled:true,x:10,z:8,filters:{wood:false,food:false,textile:true}});
  const phases=new Map<string,string>();
  until(w,()=>{
    const p=w.pawns[0]!;if(p.haul)phases.set(p.haul.phase,phases.get(p.haul.phase)??serializeWorld(w));
    return !w.resources.length&&cloth(w)===20&&w.piles.every(p=>p.owner.type==='ground'&&p.owner.x===10&&p.owner.z===8);
  });
  expect(w.stock.food).toBe(0);expect([...phases.keys()].sort()).toEqual(['deliver','pickup']);
  for(const saved of phases.values()){const a=deserializeWorld(saved),b=deserializeWorld(saved);stepWorld(a,120);stepWorld(b,120);expect(serializeWorld(a)).toBe(serializeWorld(b));expect(cloth(a)).toBe(20);}
  const interrupted=deserializeWorld(phases.get('deliver')!),p=interrupted.pawns[0]!,beforeCloth=cloth(interrupted);
  command(interrupted,{type:'priority',pawnId:p.id,work:'haul',value:0});expect(p.haul).toBeNull();expect(cloth(interrupted)).toBe(beforeCloth);expect(validateWorld(interrupted)).toEqual([]);
  command(interrupted,{type:'stockpile',enabled:true,x:10,z:8,filters:{wood:false,food:true,textile:false}});command(interrupted,{type:'priority',pawnId:p.id,work:'haul',value:2});stepWorld(interrupted,200);
  expect(cloth(interrupted)).toBe(20);expect(interrupted.piles.some(i=>i.item==='cloth'&&i.owner.type==='ground'&&i.owner.x===10&&i.owner.z===8)).toBe(false);
  // Different existing species survives with cutting disabled; changing policy never transmutes it.
  command(w,{type:'growing-policy',zoneId:zone.id,plant:'cotton',allowSow:true,allowCut:false});until(w,()=>w.resources.length===2);
  const ids=w.resources.map(r=>r.id);command(w,{type:'growing-policy',zoneId:zone.id,plant:'rice',allowSow:true,allowCut:false});stepWorld(w,100);expect(w.resources.map(r=>r.id)).toEqual(ids);expect(w.resources.every(r=>r.kind==='cotton')).toBe(true);
  command(w,{type:'growing-policy',zoneId:zone.id,plant:'rice',allowSow:true,allowCut:true});until(w,()=>w.resources.length===2&&w.resources.every(r=>r.kind==='rice'));expect(cloth(w)).toBe(20);
});

test('V70 is strictly validated before a neutral migration; new plants/items/filters cannot hide in an old save',()=>{
  // The released V71 camp contains none of the new textile content.
  const legacy=readHistoricalSave(new URL('./fixtures/legacy-tailoring-71.json.gz',import.meta.url));
  const old=JSON.parse(asOldSchema(legacy,70));
  old.growingZones.push({id:old.nextId++,cells:[5*old.width+6],plant:'rice',allowSow:true,allowCut:true});
  old.stockpiles.push({id:old.nextId++,x:10,z:8,filters:{wood:true,food:true},priority:2,capacity:75});
  expect(deserializeWorld(JSON.stringify(old))).toEqual(numberOnlyWorld(old));
  for(const [mutate,rejection] of [
    [(s:World)=>{s.growingZones[0]!.plant='cotton';},/Future or invalid forestry data/],
    [(s:World)=>{s.resources.push({id:s.nextId++,kind:'cotton',x:7,z:7,amount:10});},/Invalid version 70.*resource/i],
    [(s:World)=>{s.stockpiles[0]!.filters.textile=false;},/Invalid version 70.*storage policy/i],
    [(s:World)=>{s.piles.push({id:s.nextId++,kind:'textile',item:'cloth',quantity:1,owner:{type:'ground',x:7,z:7}});},/Invalid version 70.*material pile/i],
  ] as const){const bad=structuredClone(old);mutate(bad);expect(()=>deserializeWorld(JSON.stringify(bad))).toThrow(rejection);}
  const w=camp();
  addGroundMaterial(w,'textile',75,{x:7,z:7},'cloth');const saved=serializeWorld(w);expect(deserializeWorld(saved)).toEqual(w);
  for(const mutate of [(s:World)=>{s.piles[0]!.quantity=76;},(s:World)=>{s.piles[0]!.kind='food';},(s:World)=>{s.piles[0]!.rot={progress:0,atTick:s.tick};}]){const bad=JSON.parse(saved);mutate(bad);expect(()=>deserializeWorld(JSON.stringify(bad))).toThrow();}
});

test('cultivated species have separate resident shapes; rice and cotton retain stable slots after sow/harvest/reload',()=>{
  const w=camp(),material=new THREE.MeshStandardNodeMaterial({vertexColors:true}),layer=new CropLayer(material);
  const eager=RESIDENT_CROP_KINDS.filter(kind=>kind!=='haygrass'&&kind!=='devilstrand');
  // The initial capacity allocation can append a resized mesh after the smaller hops batch.
  const geometries=(layer.group.children as THREE.InstancedMesh[]).map(mesh=>mesh.geometry);
  expect(new Set(geometries).size).toBe(eager.length);
  const meshesBySpecies=()=>{
    const children=layer.group.children as THREE.InstancedMesh[];
    expect(children).toHaveLength(eager.length);
    return geometries.map(geometry=>{
      const mesh=children.find(child=>child.geometry===geometry);
      expect(mesh).toBeDefined();
      return mesh!;
    });
  };
  layer.update(w,true);
  const meshes=meshesBySpecies(),buffers=meshes.map(m=>m.instanceMatrix);
  const restore=layer.prepareForCompile();expect(meshes.map(m=>m.count)).toEqual(eager.map(()=>1));restore();
  w.resources=[{id:w.nextId++,kind:'cotton',x:7,z:7,amount:10,growth:1,growthTick:0},{id:w.nextId++,kind:'rice',x:8,z:7,amount:6,growth:.5,growthTick:0}];
  const counts=eager.map(kind=>kind==='rice'||kind==='cotton'?1:0);
  const saved=serializeWorld(w);layer.update(w,false);expect(meshes.map(m=>m.count)).toEqual(counts);expect(serializeWorld(w)).toBe(saved);
  w.resources=[];layer.update(w,false);expect(meshes.map(m=>m.count)).toEqual(eager.map(()=>0));layer.update(deserializeWorld(saved),true);
  const reloaded=meshesBySpecies();expect(reloaded.map(m=>m.count)).toEqual(counts);
  reloaded.forEach((m,i)=>{expect(m).toBe(meshes[i]);expect(m.instanceMatrix).toBe(buffers[i]);expect(m.geometry).toBe(geometries[i]);expect(m.instanceMatrix.usage).toBe(THREE.StaticDrawUsage);expect(m.instanceColor!.usage).toBe(THREE.StaticDrawUsage);});
  layer.dispose();material.dispose();
});
