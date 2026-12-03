import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {foodWorkstationCamp} from './scenarios/food-workstations.ts';
import {asOldSchema,asNumberOnly} from './scenarios/old-schema.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {SnapshotEncoder,SnapshotDecoder} from '../src/bridge/snapshots.ts';
import {DAYLILY_455,validDaylilyResource455} from '../src/sim/daylily-455.ts';
import {CROP_KINDS,cropProduct,isCropKindInVersion} from '../src/sim/crops.ts';
import {jobDuration} from '../src/sim/farming.ts';
import {growingPlantSowSkill291,growingPlantSowTicks291} from '../src/sim/forestry-content-291.ts';
import {plantGrowth,harvestable} from '../src/sim/plants.ts';
import {plantNutrition} from '../src/sim/biome-flora.ts';
import {cropBlightable} from '../src/sim/plant-blight.ts';
import {resourceMaxHp} from '../src/sim/thing-damage-rules.ts';
import {plantHarvestWorkCore} from '../src/sim/construction-plants.ts';
import {damageResource} from '../src/sim/thing-damage.ts';
import {validFireResourceLosses} from '../src/sim/fire-save.ts';
import {createPlantLife} from '../src/sim/plant-life.ts';
import {effectivePlantAgeCore256} from '../src/sim/initial-plant-age-256.ts';
import {adoptSiteClimate} from '../src/sim/site-climate.ts';
import {tinctoriaGrowingLightIntegral382} from '../src/sim/environment.ts';
import {markTerrainCellChanged} from '../src/sim/terrain-mutation-journal.ts';
import {markResourceArrayChanged} from '../src/sim/resource-mutation-journal.ts';
import {withJournalTerrainReadScope} from '../src/sim/terrain-read-scope.ts';
import {worldBeautyInput} from '../src/sim/beauty-need.ts';
import {decorativePlants455} from '../src/sim/decorative-plants-441.ts';
import {hydroponicCropAllowed} from '../src/sim/hydroponics.ts';
import {sowDaylily,createFlowerPotState,daylilyBeauty} from '../src/sim/flower-pot.ts';
import {growingCultureChoices,growingCultureHelp} from '../src/ui/growing-controls.ts';
import {pictoSvg,pictoArtwork} from '../src/ui/picto-artwork.ts';
import {modelIconUrl} from '../src/ui/pictograms.ts';
import {plantInspection} from '../src/ui/plant-inspection.ts';
import {resourceNeverMultiSelect4871} from '../src/ui/map-plant-multiselect-facts.ts';
import {appendFlora} from '../src/render/flora-presentation.ts';
import {NaturalAppearancePass} from '../src/render/natural-appearance-pass.ts';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {convertRwsSave} from '../src/import/rimworld/convert.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {zonePlant} from '../src/import/rimworld/map-plants.ts';
import {rawShortHash} from '../src/import/rimworld/short-hash.ts';
import {elsewhereTargetLabel} from '../src/import/rimworld/labels-fr.ts';
import {TICKS_PER_DAY,type Resource,type Structure,type World} from '../src/sim/types.ts';

function camp(tick=2000){
 const w=foodWorkstationCamp(tick),p=w.pawns[0]!;delete p.background;delete p.traits;
 p.priorities.grow=1;p.priorities.gather=1;p.skills.plants={level:0,xp:0,dailyXp:0,passion:0};p.foodPolicyId=4;
 return {w,p};
}
function field(w:World){
 expect(applyCommand(w,{type:'area',action:'growing',from:{x:8,z:8},to:{x:8,z:8}}).ok).toBe(true);
 const zone=w.growingZones[0]!;expect(applyCommand(w,{type:'growing-policy',zoneId:zone.id,plant:'daylily',allowSow:true,allowCut:true}).ok).toBe(true);return zone;
}
function valid(w:World){
 expect(validateWorld(w)).toEqual([]);const save=serializeWorld(w);expect(serializeWorld(deserializeWorld(save))).toBe(save);
 expect(new SnapshotDecoder().adopt(structuredClone(new SnapshotEncoder().encode(w,0,0,true))).status).toBe('applied');
}
function until(w:World,test:()=>boolean,max=400){for(let i=0;i<max&&!test();i++)stepWorld(w);expect(test(),`Missing daylily transition at ${w.tick}`).toBe(true);}
function plant(w:World,x=8,z=8,growth=1):Resource {
 const r:Resource={id:w.nextId++,kind:'daylily',x,z,amount:0,growth,growthTick:w.tick};if(w.climate)r.plantLife=createPlantLife(w,r);
 const before=w.resources;w.resources=[...before,r];markResourceArrayChanged(w,before,[r],[]);return r;
}

it('declares the Core Ground/Decorative flower with its own selector, SVG and no harvest or hydroponic tag',()=>{
 expect(DAYLILY_455).toMatchObject({beauty:18,maxHitPoints:85,nutrition:.05,sowWorkCore:540,minGlow:.3,growDays:1.5,lifespanDays:4.5,minFertility:.7,yield:0});
 expect(CROP_KINDS).toContain('daylily');expect(cropProduct('daylily')).toBeNull();expect(growingPlantSowSkill291('daylily')).toBe(0);expect(growingPlantSowTicks291('daylily')).toBe(54);
 expect(isCropKindInVersion('daylily',454)).toBe(false);expect(isCropKindInVersion('daylily',455)).toBe(true);expect(hydroponicCropAllowed('daylily')).toBe(false);
 const {w}=camp();expect(growingCultureChoices({},w)).toContain('daylily');expect(growingCultureChoices({basinId:1},w)).not.toContain('daylily');
 const old=JSON.parse(asOldSchema(serializeWorld(w),454)) as World;expect(growingCultureChoices({},old)).not.toContain('daylily');
 expect(growingCultureHelp('daylily')).toContain('beauté 18');expect(elsewhereTargetLabel('plants','daylily')).toBe('Hémérocalle');expect(zonePlant('Plant_Daylily')).toMatchObject({to:'daylily'});
 const svg=pictoSvg('resource-daylily')!;expect(svg).toContain('data-pictogram="resource-daylily"');expect(pictoArtwork('crop-daylily')!.strokes).toEqual(pictoArtwork('resource-daylily')!.strokes);
 expect(readFileSync('public/assets/ui/elsewhere/pictograms-20261107/resource-daylily.svg','utf8')).toBe(svg+'\n');expect(modelIconUrl('resource-daylily')).toContain('resource-daylily.svg');
});

it('sows through the native grower for 54 work ticks, saves paid progress and never creates a harvest',()=>{
 const {w,p}=camp(),zone=field(w);
 until(w,()=>w.jobs.some(j=>j.growingZoneId===zone.id&&j.reservedBy===p.id&&j.progress>0));
 const sow=w.jobs.find(j=>j.growingZoneId===zone.id)!;expect(jobDuration(w,sow)).toBe(54);
 // Plants 0 is eligible, but its real PlantWorkSpeed floor is 0.1: 54
 // neutral work ticks need roughly 540 executed ticks, before light effects.
 const copy=deserializeWorld(serializeWorld(w));for(const state of [w,copy])until(state,()=>state.resources.some(r=>r.kind==='daylily'),800);
 expect(serializeWorld(copy)).toBe(serializeWorld(w));const r=w.resources.find(r=>r.kind==='daylily')!;
 expect(r.amount).toBe(0);expect(resourceMaxHp(r)).toBe(85);expect(plantHarvestWorkCore(r)).toBe(200);expect(plantNutrition(r,1)).toBe(.05);expect(cropBlightable(w,r)).toBe(false);
 expect(harvestable(w,{...r,growth:1})).toBe(false);r.growth=1;stepWorld(w,30);expect(w.jobs.some(j=>j.kind==='harvest'&&j.x===r.x&&j.z===r.z)).toBe(false);
 expect(worldBeautyInput(w).objects!.find(o=>o.id===r.id)?.beauty).toBe(18);expect(resourceNeverMultiSelect4871(r)).toBe(true);expect(plantInspection(w,r)).toContain('aucune récolte');valid(w);
});

it.each(['sand','floor'] as const)('keeps new daylily sowing off %s substrate',kind=>{
 const {w}=camp(),zone=field(w),cell=zone.cells[0]!;
 w.tiles[cell]=kind==='sand'?{terrain:'sand'}:{terrain:'grass',floor:'wood-planks'};markTerrainCellChanged(w.tiles,cell);
 stepWorld(w,50);expect(w.resources.some(r=>r.kind==='daylily')).toBe(false);expect(w.jobs.some(j=>j.kind==='sow'&&j.growingZoneId===zone.id)).toBe(false);valid(w);
});

it('uses the 30-percent light integral, real fertility and due-plant senescence after 4.5 days',()=>{
 const anchor=2000,{w}=camp(anchor+TICKS_PER_DAY/2),r=plant(w,8,8,.1);r.growthTick=anchor;
 const elapsed=tinctoriaGrowingLightIntegral382(w)-tinctoriaGrowingLightIntegral382(w,anchor);expect(plantGrowth(w,r)).toBeCloseTo(.1+elapsed/(1.5*TICKS_PER_DAY),12);
 adoptSiteClimate(w);r.growth=1;r.growthTick=w.tick;r.plantLife={...createPlantLife(w,r),initialAgeCore:270001};
 const rose:Resource={id:w.nextId++,kind:'rose',x:10,z:8,amount:0,growth:1,growthTick:w.tick};rose.plantLife={...createPlantLife(w,rose),initialAgeCore:270001};w.resources=[...w.resources,rose];
 valid(w);const copy=deserializeWorld(serializeWorld(w));for(const state of [w,copy])until(state,()=>!!state.resources.find(p=>p.id===r.id)?.damage,220);
 expect(serializeWorld(copy)).toBe(serializeWorld(w));expect(r.damage).toBeGreaterThan(0);expect(rose.damage).toBeUndefined();expect(effectivePlantAgeCore256(r.plantLife!)).toBeGreaterThan(270000);
 until(w,()=>!w.resources.some(q=>q.id===r.id),1900);expect(w.piles).toEqual([]);expect(w.resources.some(q=>q.id===rose.id)).toBe(true);valid(w);
});

it('updates ornamental membership through the existing journal and persists the new destruction loss only from 455',()=>{
 const {w}=camp(),owner={},r=plant(w);withJournalTerrainReadScope(owner,()=>expect([...decorativePlants455(w)]).toContain(r));
 expect(damageResource(w,r,85,'fire')).toBe(true);expect(w.fires?.ledger.resources.daylily).toBe(1);
 withJournalTerrainReadScope(owner,()=>expect([...decorativePlants455(w)]).not.toContain(r));expect(validFireResourceLosses({daylily:1},455)).toBe(true);expect(validFireResourceLosses({daylily:1},454)).toBe(false);
 valid(w);expect(()=>deserializeWorld(asOldSchema(serializeWorld(w),454))).toThrow();
});

it('rejects future ground crops and malformed checkpoint/delta stock, while historical potted daylily migrates by number only',()=>{
 const {w}=camp(),pot:Structure={id:w.nextId++,kind:'flower-pot',x:7,z:7,orientation:0,footprint:'standard',material:'wood',quality:'normal',flower:{...createFlowerPotState(),plant:sowDaylily(w.tick)}};w.structures.push(pot);
 const before=serializeWorld(w);expect(serializeWorld(deserializeWorld(asOldSchema(before,454)))).toBe(asNumberOnly(before,454));expect(daylilyBeauty(pot.flower!.plant)).toBe(18);
 const encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder(),initial=encoder.encode(w,0,0,true);expect(decoder.adopt(structuredClone(initial)).status).toBe('applied');
 const r=plant(w);expect(validDaylilyResource455(r,455)).toBe(true);expect(validDaylilyResource455(r,454)).toBe(false);expect(validDaylilyResource455({...r,amount:1},455)).toBe(false);
 expect(()=>deserializeWorld(asOldSchema(serializeWorld(w),454))).toThrow();
 const full=new SnapshotEncoder().encode(w,0,0,true);if(full.kind!=='checkpoint')throw Error('Missing checkpoint');const malformed=structuredClone(full);malformed.world.resources.find(p=>p.id===r.id)!.amount=1;
 expect(new SnapshotDecoder().adopt(malformed).status).toBe('resync');
 const delta=encoder.encode(w,0,0);if(delta.kind!=='delta'||!delta.resources)throw Error('Missing resource delta');const badDelta=structuredClone(delta);badDelta.resources!.upserted.find(p=>p.id===r.id)!.amount=1;
 expect(decoder.adopt(badDelta).status).toBe('resync');expect(decoder.adopt(structuredClone(delta)).status).toBe('applied');valid(w);
});

it('imports separate Core ground and potted daylilies, native zone policy, original health and age',()=>{
 const source=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),map=source.maps[0]!;
 map.things.splice(0,map.things.length,...map.things.filter(t=>t.cls==='Pawn'));map.zones.splice(0);map.grids.terrainTop?.fill(rawShortHash('Soil'));map.grids.roofs?.fill(0);
 map.zones.push(parseXml('<li Class="Zone_Growing"><ID>77</ID><plantDefToGrow>Plant_Daylily</plantDefToGrow><cells><li>(2,0,2)</li></cells></li>'));
 map.things.push(readThing(parseXml('<thing Class="Building_PlantGrower"><def>PlantPot</def><id>PlantPot900</id><pos>(13,0,13)</pos><stuff>WoodLog</stuff><quality>Normal</quality><plantDefToGrow>Plant_Daylily</plantDefToGrow></thing>')));
 for(const [id,x,z] of [[901,13,13],[902,2,2]] as const)map.things.push(readThing(parseXml(`<thing Class="Plant"><def>Plant_Daylily</def><id>Plant_Daylily${id}</id><pos>(${x},0,${z})</pos><growth>0.6</growth><age>12000</age><health>83</health></thing>`)));
 const {world:w,thingIds,notes}=convertRwsSave(source,{planet:false}),pot=w.structures.find(s=>s.kind==='flower-pot')!,r=w.resources.find(p=>p.kind==='daylily')!;
 expect(pot.flower).toMatchObject({plant:{species:'daylily',growth:.6,ageCore:12000,hitPoints:83}});expect(w.resources.filter(p=>p.kind==='daylily')).toHaveLength(1);
 expect(r).toMatchObject({amount:0,growth:.6,damage:2});expect(thingIds.get('Plant_Daylily902')).toBe(r.id);expect(w.growingZones.some(z=>z.plant==='daylily')).toBe(true);expect(notes.after.get('plants')).toBe(2);valid(w);
 const parts={trunks:[],crowns:[],cones:[],bushes:[],blades:[],cacti:[],fruit:[]};appendFlora(parts,w,r,0);expect(parts.blades.length).toBeGreaterThan(2);expect(parts.bushes).toHaveLength(7);expect(parts.fruit).toHaveLength(0);
 expect(new NaturalAppearancePass(w).read(r).size).toBe(.3+.7*3/4);
});
