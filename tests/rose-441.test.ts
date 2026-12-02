import {withJournalTerrainReadScope} from '../src/sim/terrain-read-scope';
import {markResourceArrayChanged} from '../src/sim/resource-mutation-journal';
import {cropBlightable} from '../src/sim/plant-blight';
﻿import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {foodWorkstationCamp} from './scenarios/food-workstations';
import {applyCommand,stepWorld} from '../src/sim/engine';
import {validateWorld,serializeWorld,deserializeWorld} from '../src/sim/serialization';
import {SnapshotEncoder,SnapshotDecoder} from '../src/bridge/snapshots';
import {ROSE_441} from '../src/sim/rose-441';
import {sowPottedFlower441,advanceDaylily,daylilyBeauty,validateFlowerPotState,createFlowerPotState} from '../src/sim/flower-pot';
import {CROP_KINDS,cropProduct,isCropKindInVersion} from '../src/sim/crops';
import {jobDuration} from '../src/sim/farming';
import {harvestable,plantGrowth} from '../src/sim/plants';
import {createPlantLife} from '../src/sim/plant-life';
import {adoptSiteClimate} from '../src/sim/site-climate';
import {growingPlantSowSkill291} from '../src/sim/forestry-content-291';
import {resourceMaxHp} from '../src/sim/thing-damage-rules';
import {plantNutrition} from '../src/sim/biome-flora';
import {furnitureDelay,navigationCosts,navigationSearchCosts379,animalNavigationCosts} from '../src/sim/furniture-travel';
import {growingCultureChoices} from '../src/ui/growing-controls';
import {pictoSvg} from '../src/ui/picto-artwork';
import {appendFlora} from '../src/render/flora-presentation';
import {worldBeautyInput} from '../src/sim/beauty-need';
import {habitatParts} from '../src/render/habitat-parts';
import {StructurePresentationSignature} from '../src/render/presentation-signatures';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save';
import {convertRwsSave} from '../src/import/rimworld/convert';
import {parseXml} from '../src/import/rimworld/xml';
import type {World,Resource,Structure} from '../src/sim/types';

function camp(){const w=foodWorkstationCamp(),p=w.pawns[0]!;delete p.background;delete p.traits;p.priorities.grow=1;p.priorities.gather=1;p.skills.plants={level:5,xp:0,dailyXp:0,passion:0};p.foodPolicyId=4;return {w,p};}
function until(w:World,done:()=>boolean,max=400){for(let i=0;i<max&&!done();i++)stepWorld(w);expect(done(),`Missing rose transition at ${w.tick}`).toBe(true);}
function valid(w:World){expect(validateWorld(w)).toEqual([]);const save=serializeWorld(w);expect(serializeWorld(deserializeWorld(save))).toBe(save);expect(new SnapshotDecoder().adopt(structuredClone(new SnapshotEncoder().encode(w,0,0,true))).status).toBe('applied');}
function pot(w:World,x=8,z=8):Structure {const b:Structure={id:w.nextId++,kind:'flower-pot',x,z,orientation:0,footprint:'standard',material:'wood',quality:'normal',flower:createFlowerPotState()};w.structures.push(b);return b;}

it('uses Core rose beauty and seven-and-a-half-day lifespan with no harvest item or hydroponic planting',()=>{
 expect(ROSE_441).toMatchObject({beauty:14,sowWorkCore:750,growDays:1.5,lifespanCoreTicks:450000,maxHitPoints:85,minGlow:.3});
 expect(growingPlantSowSkill291('rose')).toBe(0);
 expect(CROP_KINDS).toContain('rose');expect(cropProduct('rose')).toBeNull();expect(isCropKindInVersion('rose',440)).toBe(false);
 const {w}=camp();expect(growingCultureChoices({},w)).toContain('rose');expect(growingCultureChoices({basinId:1},w)).not.toContain('rose');
 const plant=sowPottedFlower441(0,'rose');expect(daylilyBeauty(plant)).toBe(14);expect(advanceDaylily(plant,45000,{growthFactor:1,glow:1}).hitPoints).toBe(85);
 expect(advanceDaylily(plant,45010,{growthFactor:1,glow:1}).hitPoints).toBeCloseTo(84.5);expect(daylilyBeauty({...plant,hitPoints:0})).toBe(0);
 const raw={allowSow:true,selectedSpecies:'rose',plant};expect(validateFlowerPotState(raw,0,440).length).toBeGreaterThan(0);expect(validateFlowerPotState(raw,0,441)).toEqual([]);
});

it('sows a decorative field crop through the actual grower and resumes paid sow work',()=>{
 const {w,p}=camp();expect(applyCommand(w,{type:'area',action:'growing',from:{x:8,z:8},to:{x:8,z:8}}).ok).toBe(true);const zone=w.growingZones[0]!;
 expect(applyCommand(w,{type:'growing-policy',zoneId:zone.id,plant:'rose',allowSow:true,allowCut:true}).ok).toBe(true);
 until(w,()=>w.jobs.some(j=>j.growingZoneId===zone.id&&j.reservedBy===p.id&&j.progress>0));const sow=w.jobs.find(j=>j.growingZoneId===zone.id)!;expect(jobDuration(w,sow)).toBe(75);
 const copy=deserializeWorld(serializeWorld(w));for(const state of [w,copy])until(state,()=>state.resources.some(r=>r.kind==='rose'));
 expect(serializeWorld(copy)).toBe(serializeWorld(w));const r=w.resources.find(r=>r.kind==='rose')!;expect(r.amount).toBe(0);expect(resourceMaxHp(r)).toBe(85);expect(plantNutrition(r,plantGrowth(w,r))).toBeGreaterThan(0);expect(harvestable(w,{...r,growth:1})).toBe(false);expect(cropBlightable(w,r)).toBe(false);
 expect(worldBeautyInput(w).objects!.some(o=>o.id===r.id&&o.beauty===14)).toBe(true);valid(w);
});

it('changes pot species through cutting and paid sowing, preserving identity and reloading the current work',()=>{
 const {w,p}=camp(),b=pot(w);b.flower={allowSow:true,plant:sowPottedFlower441(w.tick)};const old=b.flower.plant;
 expect(applyCommand(w,{type:'flower-pot-plant',structureId:b.id,species:'rose'}).ok).toBe(true);expect(b.flower.plant).toBe(old);
 until(w,()=>w.jobs.some(j=>j.flowerPotId===b.id&&j.kind==='sow'&&j.progress>0));const sow=w.jobs.find(j=>j.flowerPotId===b.id&&j.kind==='sow')!;expect(sow.reservedBy).toBe(p.id);expect(jobDuration(w,sow)).toBe(75);
 const copy=deserializeWorld(serializeWorld(w));for(const state of [w,copy])until(state,()=>state.structures.find(s=>s.id===b.id)?.flower?.plant?.species==='rose');
 expect(serializeWorld(copy)).toBe(serializeWorld(w));expect(b.flower!.selectedSpecies).toBe('rose');expect(daylilyBeauty(b.flower!.plant)).toBe(14);valid(w);
 const signature=new StructurePresentationSignature(),before=signature.read(w.structures,'','');b.flower={...b.flower!,plant:{...b.flower!.plant!,species:'daylily'}};expect(signature.read(w.structures,'','')).not.toBe(before);
});

it('applies ground rose senescence on the real due-plant phase and keeps its non-yielding mature plant',()=>{
 const {w}=camp();adoptSiteClimate(w);const r:Resource={id:w.nextId++,kind:'rose',x:8,z:8,amount:0,growth:1,growthTick:w.tick};r.plantLife={...createPlantLife(w,r),initialAgeCore:450001};w.resources.push(r);
 valid(w);until(w,()=>!!r.damage,220);expect(r.damage).toBeGreaterThan(0);expect(w.resources.includes(r)).toBe(true);valid(w);
});

it('charges Strawberry Core path14 on consecutive entries and keeps full and lazy search readings equal',()=>{
 const {w,p}=camp();w.resources=[7,8].map(x=>({id:w.nextId++,kind:'strawberry' as const,x,z:8,amount:8,growth:.1,growthTick:w.tick}));
 expect(furnitureDelay(w,{x:6,z:8},{x:7,z:8})).toBe(1.4);expect(furnitureDelay(w,{x:7,z:8},{x:8,z:8})).toBe(1.4);
 const owner={};const [full,human,animal]=withJournalTerrainReadScope(owner,()=>[navigationCosts(w,p),navigationSearchCosts379(w,p),animalNavigationCosts(w,{x:6,z:8})]);
 expect(full.costs!.get(8*w.width+7)).toBe(14);expect(human.costs!.get(8*w.width+7)).toBe(full.costs!.get(8*w.width+7));expect(animal.costs!.get(8*w.width+7)).toBe(467);
 const before=w.resources;w.resources=[];markResourceArrayChanged(w,before,[],before);
 withJournalTerrainReadScope(owner,()=>{expect(furnitureDelay(w,{x:6,z:8},{x:7,z:8})).toBe(.2);expect(navigationSearchCosts379(w,p).costs!.get(8*w.width+7)).toBe(2);});
 expect(human.costs!.get(8*w.width+7)).toBe(14);expect(furnitureDelay(w,{x:6,z:8},{x:7,z:8})).toBe(.2);expect(navigationCosts(w,p).costs!.get(8*w.width+7)).toBe(2);
});

it('imports Core roses in a pot and in soil, including chosen species, growth, age and exact native rendering',()=>{
 const save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),map=save.maps[0]!;
 map.things.push(readThing(parseXml('<thing Class="Building_PlantGrower"><def>PlantPot</def><id>PlantPot900</id><pos>(13,0,13)</pos><stuff>WoodLog</stuff><quality>Normal</quality><plantDefToGrow>Plant_Rose</plantDefToGrow></thing>')));
 for(const [id,x] of [['Plant_Rose901',13],['Plant_Rose902',15]] as const)map.things.push(readThing(parseXml(`<thing Class="Plant"><def>Plant_Rose</def><id>${id}</id><pos>(${x},0,13)</pos><health>83</health><growth>0.6</growth><age>12000</age></thing>`)));
 const {world:w}=convertRwsSave(save,{planet:false}),b=w.structures.find(s=>s.kind==='flower-pot')!,r=w.resources.find(r=>r.kind==='rose')!;
 expect(b.flower).toMatchObject({selectedSpecies:'rose',plant:{species:'rose',growth:.6,ageCore:12000,hitPoints:83}});expect(r).toBeDefined();expect(r.damage).toBe(2);valid(w);
 const svg=pictoSvg('resource-rose')!;expect(svg).toContain('data-pictogram="resource-rose"');expect(readFileSync('public/assets/ui/elsewhere/pictograms-20261107/resource-rose.svg','utf8')).toBe(svg+'\n');
 const parts={trunks:[],crowns:[],cones:[],bushes:[],blades:[],cacti:[],fruit:[]};appendFlora(parts,w,r,0);expect(parts.bushes.length).toBeGreaterThan(3);expect(habitatParts(w).some(p=>p.targetId===b.id&&p.color===0xb45461)).toBe(true);
});
