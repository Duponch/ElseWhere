import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {foodWorkstationCamp} from './scenarios/food-workstations.ts';
import {fixturePower} from './scenarios/power.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {asOldSchema,asNumberOnly} from './scenarios/old-schema.ts';
import {CROP_KINDS,cropProduct,isCropKindInVersion} from '../src/sim/crops.ts';
import {STRAWBERRY_435,STRAWBERRY_VERSION_435} from '../src/sim/strawberry-435.ts';
import {PLANT_DEFINITIONS,plantGrowth,berryYield,harvestable} from '../src/sim/plants.ts';
import {annualGrowingLightIntegral} from '../src/sim/environment.ts';
import {gatherResource} from '../src/sim/gathering.ts';
import {jobDuration,sowingJobAllowed} from '../src/sim/farming.ts';
import {growingPlantSowSkill291,growingPlantSowTicks291} from '../src/sim/forestry-content-291.ts';
import {initializeHydroponicBasin,hydroponicFertility,hydroponicCropAllowed,hydroponicSowingAllowed} from '../src/sim/hydroponics.ts';
import {newPowerState} from '../src/sim/power-rules.ts';
import {reconcilePower} from '../src/sim/power.ts';
import {HYDROPONICS_RESEARCH_COST} from '../src/sim/research.ts';
import {resourceMaxHp} from '../src/sim/thing-damage-rules.ts';
import {plantHarvestWorkCore} from '../src/sim/construction-plants.ts';
import {plantNutrition} from '../src/sim/biome-flora.ts';
import {growingCultureChoices,growingCultureHelp} from '../src/ui/growing-controls.ts';
import {pictoSvg,pictoArtwork} from '../src/ui/picto-artwork.ts';
import {modelIconUrl} from '../src/ui/pictograms.ts';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {convertRwsSave,ImportContext} from '../src/import/rimworld/convert.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {importPlantCondition} from '../src/import/rimworld/convert-environment.ts';
import {adoptSiteClimate} from '../src/sim/site-climate.ts';
import {effectivePlantAgeCore256} from '../src/sim/initial-plant-age-256.ts';
import {infectCrop} from '../src/sim/plant-blight.ts';
import {validCropBlight} from '../src/sim/plant-blight-save.ts';
import {rawShortHash} from '../src/import/rimworld/short-hash.ts';
import {zonePlant} from '../src/import/rimworld/map-plants.ts';
import {elsewhereTargetLabel} from '../src/import/rimworld/labels-fr.ts';
import {SnapshotDecoder,SnapshotEncoder} from '../src/bridge/snapshots.ts';
import {appendFlora,hydroponicFloraHeight} from '../src/render/flora-presentation.ts';
import {NaturalAppearancePass} from '../src/render/natural-appearance-pass.ts';
import {TICKS_PER_DAY,type Resource,type Structure,type World} from '../src/sim/types.ts';

function camp(hydro=false,tick=2000){
 const w=foodWorkstationCamp(tick),p=w.pawns[0]!;delete p.background;delete p.traits;
 p.priorities.grow=1;p.priorities.gather=1;p.skills.plants={level:5,xp:0,dailyXp:0,passion:0};p.foodPolicyId=4;
 let zone;
 if(hydro){
  w.research={project:null,points:0,hydroponics:{points:HYDROPONICS_RESEARCH_COST,completedAt:w.tick}};
  fixturePower(w,'wood-generator',5,8);
  const b:Structure={id:w.nextId++,kind:'hydroponics-basin',x:8,z:8,orientation:0,footprint:'standard',material:'steel',power:newPowerState('hydroponics-basin')};
  w.structures.push(b);initializeHydroponicBasin(w,b);reconcilePower(w);zone=w.growingZones.find(z=>z.basinId===b.id)!;
 }else {
  expect(applyCommand(w,{type:'area',action:'growing',from:{x:8,z:8},to:{x:8,z:8}}).ok).toBe(true);zone=w.growingZones[0]!;
 }
 expect(applyCommand(w,{type:'growing-policy',zoneId:zone.id,plant:'strawberry',allowSow:true,allowCut:true}).ok).toBe(true);
 return {w,p,zone};
}
function until(w:World,done:()=>boolean,limit=240){for(let i=0;i<limit&&!done();i++)stepWorld(w);expect(done(),`Missing strawberry transition at ${w.tick}`).toBe(true);}
function valid(w:World){expect(validateWorld(w)).toEqual([]);const save=serializeWorld(w);expect(serializeWorld(deserializeWorld(save))).toBe(save);expect(new SnapshotDecoder().adopt(structuredClone(new SnapshotEncoder().encode(w,0,0,true))).status).toBe('applied');}
function crop(w:World,x:number,z:number,growth=1):Resource {const r:Resource={id:w.nextId++,kind:'strawberry',x,z,amount:8,growth,growthTick:w.tick};w.resources=[...w.resources,r];return r;}

it('declares Core strawberry facts, existing berries output, both selectors and original icon',()=>{
 expect(CROP_KINDS).toContain('strawberry');expect(cropProduct('strawberry')).toBe('berries');
 expect(PLANT_DEFINITIONS.strawberry).toMatchObject({growDays:4.6,minFertility:.7,sensitivity:1,yield:8,afterHarvest:0});
 expect(STRAWBERRY_435.lifespanDays).toBe(4.6*8);expect(growingPlantSowSkill291('strawberry')).toBe(5);expect(growingPlantSowTicks291('strawberry')).toBe(17);
 expect(isCropKindInVersion('strawberry',STRAWBERRY_VERSION_435-1)).toBe(false);expect(isCropKindInVersion('strawberry',STRAWBERRY_VERSION_435)).toBe(true);expect(hydroponicCropAllowed('strawberry')).toBe(true);
 const {w}=camp();for(const zone of [{},{basinId:1}]){expect(growingCultureChoices(zone,w)).toContain('strawberry');const old=JSON.parse(asOldSchema(serializeWorld(w),STRAWBERRY_VERSION_435-1)) as World;expect(growingCultureChoices(zone,old)).not.toContain('strawberry');}
 expect(growingCultureHelp('strawberry')).toContain('Plantes 5');expect(elsewhereTargetLabel('plants','strawberry')).toBe('Fraisier');
 const svg=pictoSvg('resource-strawberry')!;expect(svg).toContain('data-pictogram="resource-strawberry"');expect(pictoArtwork('crop-strawberry')!.strokes).toEqual(pictoArtwork('resource-strawberry')!.strokes);
 expect(svg.trim()).toBe(readFileSync('public/assets/ui/elsewhere/pictograms-20261107/resource-strawberry.svg','utf8').trim());expect(modelIconUrl('resource-strawberry')).toContain('resource-strawberry.svg');
});

it.each([false,true])('sows physically on soil/hydro=%s at Plants5 and resumes actual paid sow work',hydro=>{
 const {w,p,zone}=camp(hydro);p.skills.plants!.level=4;
 stepWorld(w,30);expect(w.resources.some(r=>r.kind==='strawberry')).toBe(false);
 const sow=w.jobs.find(j=>j.kind==='sow'&&j.growingZoneId===zone.id)!;expect(sow).toBeDefined();expect(sowingJobAllowed(w,p,sow)).toBe(false);expect(jobDuration(w,sow)).toBe(17);
 p.skills.plants!.level=5;expect(sowingJobAllowed(w,p,sow)).toBe(true);
 until(w,()=>w.jobs.some(j=>j.kind==='sow'&&j.reservedBy===p.id&&j.progress>0));
 const save=serializeWorld(w),restored=deserializeWorld(save);expect(serializeWorld(restored)).toBe(save);
 for(const state of [w,restored])until(state,()=>state.resources.some(r=>r.kind==='strawberry'));
 expect(serializeWorld(restored)).toBe(serializeWorld(w));expect(w.resources.find(r=>r.kind==='strawberry')).toMatchObject({amount:8,growth:.0001});valid(w);
});

it('uses 4.6 weighted days with fertility70/100/140/280%, preserving growth anchors',()=>{
 // The existing fixture clock helper declares the final observation instant
 // before commands and owner capture. The plants below are explicit earlier
 // growth checkpoints, not a colony fast-forward or a reset of live credits.
 const anchor=2000,{w,zone}=camp(true,anchor+TICKS_PER_DAY/2);zone.allowSow=false;
 const soil=[.7,1,1.4].map((fertility,i)=>{const x=15+i,z=15;w.tiles[z*w.width+x]={terrain:i===0?'gravel':i===1?'grass':'rich-soil'};return {r:crop(w,x,z,.1),fertility};});
 const first=zone.cells[0]!,hydro=crop(w,first%w.width,Math.floor(first/w.width),.1);
 for(const {r} of [...soil,{r:hydro}])r.growthTick=anchor;
 expect(hydroponicFertility(w,hydro)).toBe(2.8);
 const elapsed=annualGrowingLightIntegral(w)-annualGrowingLightIntegral(w,anchor);
 for(const {r,fertility} of [...soil,{r:hydro,fertility:2.8}])expect(plantGrowth(w,r)).toBeCloseTo(.1+elapsed*fertility/(4.6*TICKS_PER_DAY),12);
 expect(resourceMaxHp(hydro)).toBe(85);expect(plantNutrition(hydro,1)).toBe(.2);expect(plantHarvestWorkCore(hydro)).toBe(200);
 const checkpoint=plantGrowth(w,hydro);hydro.growth=checkpoint;hydro.growthTick=w.tick;const restored=deserializeWorld(serializeWorld(w));
 stepWorld(w,17);stepWorld(restored,17);expect(plantGrowth(restored,restored.resources.at(-1)!)).toBe(plantGrowth(w,hydro));valid(w);
});

it.each([false,true])('harvests soil/hydro=%s into eight existing berries and removes the plant',hydro=>{
 const {w,p,zone}=camp(hydro);zone.allowSow=false;p.skills.plants!.level=8;
 const cell=zone.cells[0]!,r=crop(w,cell%w.width,Math.floor(cell/w.width));
 expect(berryYield(w,r)).toBe(8);r.damage=34;expect(berryYield(w,r)).toBeCloseTo(6.4);delete r.damage;
 r.growth=.65;expect(harvestable(w,r)).toBe(false);expect(gatherResource(w,r,'harvest')).toBeNull();r.growth=1;
 until(w,()=>p.jobId!==null&&w.jobs.some(j=>j.id===p.jobId&&j.kind==='harvest'&&j.progress>0));
 const restored=deserializeWorld(serializeWorld(w));
 for(const state of [w,restored])until(state,()=>!state.resources.some(q=>q.id===r.id));
 expect(serializeWorld(restored)).toBe(serializeWorld(w));expect(w.piles.filter(q=>q.item==='berries').reduce((n,q)=>n+q.quantity,0)).toBe(8);valid(w);
});

it('imports actual strawberry plants, soil policy and hydroponic policy with growth and damage',()=>{
 const source=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),map=source.maps[0]!;
 map.things.splice(0,map.things.length,...map.things.filter(t=>t.cls==='Pawn'));map.zones.splice(0);map.grids.terrainTop?.fill(rawShortHash('Soil'));map.grids.roofs?.fill(0);
 map.zones.push(parseXml('<li Class="Zone_Growing"><ID>77</ID><plantDefToGrow>Plant_Strawberry</plantDefToGrow><cells><li>(2,0,2)</li></cells></li>'));
 map.things.push(readThing(parseXml('<thing Class="Building_PlantGrower"><def>HydroponicsBasin</def><id>HydroponicsBasin77</id><pos>(11,0,10)</pos><rot>0</rot><faction>Faction_1</faction><health>180</health><plantDefToGrow>Plant_Strawberry</plantDefToGrow></thing>')));
 for(const [id,x,z] of [[100,2,2],[101,11,10]])map.things.push(readThing(parseXml(`<thing Class="Plant"><def>Plant_Strawberry</def><id>Plant_Strawberry${id}</id><pos>(${x},0,${z})</pos><growth>0.41</growth><age>12345</age><health>70</health></thing>`)));
 const {world:w,thingIds,notes}=convertRwsSave(source,{planet:false});
 expect(zonePlant('Plant_Strawberry')).toMatchObject({to:'strawberry'});
 const imported=w.resources.filter(r=>r.kind==='strawberry');expect(imported).toHaveLength(2);expect(imported.every(r=>r.amount===8&&r.growth===.41&&r.damage===15)).toBe(true);
 expect(thingIds.get('Plant_Strawberry100')).toBe(imported[0]!.id);expect(w.growingZones.filter(z=>z.plant==='strawberry')).toHaveLength(2);expect(w.growingZones.some(z=>z.plant==='strawberry'&&z.basinId!==undefined)).toBe(true);
 expect(notes.after.get('plants')).toBe(2);valid(w);
 const parts={trunks:[],crowns:[],cones:[],bushes:[],blades:[],cacti:[],fruit:[]};const inBasin=imported.find(r=>hydroponicFertility(w,r)===2.8)!;
 expect(inBasin).toBeDefined();expect(hydroponicFloraHeight(w,inBasin)).toBeGreaterThan(0);appendFlora(parts,w,inBasin,0);expect(parts.bushes).not.toHaveLength(0);expect(parts.fruit).toHaveLength(4);
 const pass=new NaturalAppearancePass(w);expect(pass.read(inBasin).size).toBe(.3+.7*2/4);
 const raw=serializeWorld(w);expect(()=>deserializeWorld(asOldSchema(raw,STRAWBERRY_VERSION_435-1))).toThrow();
});

it('preserves imported plant age and existing blight and unpowered-basin rules',()=>{
 const {w,zone}=camp(true);zone.allowSow=false;
 const cell=zone.cells[0]!,r=crop(w,cell%w.width,Math.floor(cell/w.width),.41);
 expect(adoptSiteClimate(w)).toBe(true);
 const source=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),ctx=new ImportContext(source,source.maps[0]!,w,new ImportNotes(),false);
 importPlantCondition(ctx,r,readThing(parseXml('<thing Class="Plant"><def>Plant_Strawberry</def><age>12345</age><health>70</health></thing>')));
 expect(effectivePlantAgeCore256(r.plantLife!)).toBe(12345);expect(r.damage).toBe(15);
 expect(infectCrop(w,r,319)).toBe(true);expect(validCropBlight(r,STRAWBERRY_VERSION_435,w)).toBe(true);expect(validCropBlight(r,STRAWBERRY_VERSION_435-1,w)).toBe(false);valid(w);
 const generator=w.structures.find(s=>s.kind==='wood-generator')!;
 generator.power={...generator.power!,switchOn:false,on:false};reconcilePower(w);
 expect(hydroponicSowingAllowed(w,zone)).toBe(false);
 const damage=r.damage!;stepWorld(w,30);expect(r.damage).toBeGreaterThan(damage);valid(w);
});

it('migrates a colony without the new crop by its number alone',()=>{
 const w=foodWorkstationCamp(),current=serializeWorld(w);expect(serializeWorld(deserializeWorld(asOldSchema(current,STRAWBERRY_VERSION_435-1)))).toBe(asNumberOnly(current,STRAWBERRY_VERSION_435-1));
});
