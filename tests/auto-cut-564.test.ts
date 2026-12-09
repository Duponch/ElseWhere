import {expect,test} from 'vitest';
import {forestryCamp471} from './scenarios/forestry-v471';
import {applyCommand,stepWorld} from '../src/sim/engine';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization';
import {windClearance} from '../src/sim/wind-rules';
import {newWindTurbineState} from '../src/sim/wind';
import {newPowerState} from '../src/sim/power-rules';
import {autoCutFixedFilter564,autoCutPlantLabel564,deliberatelyCultivated564,penCutDefault564,windCutDefault564} from '../src/sim/auto-cut-564';
import {advancePenCut407} from '../src/sim/pen-settings-407';
import {createPlantLife} from '../src/sim/plant-life';
import {FLORA_DEFINITIONS} from '../src/sim/biome-flora';
import {asNumberOnly,asOldSchema} from './scenarios/old-schema';
import type {Cell,Resource,Structure,World} from '../src/sim/types';

/* Core 1.6 CompAutoCut, shared by the wind turbine and the pen marker:
 * - what may be ticked is the wild plants of the map (its biome, the cave
 *   plants) that allowAutoCut, and the stumps;
 * - the default is copied into the building when it appears;
 * - a plant is spared when it is DeliberatelyCultivated: in a growing zone set
 *   to that plant, or on a hydroponics basin;
 * - every plant gets the CutPlant designation, saplings included;
 * - ITab: the filter, and "cut now" whatever the switch says. */

const site=(biome:string)=>({site:{revision:3,biome},schemaVersion:564}) as unknown as World;

test('the plants a building may cut are those of its map; both defaults are the ones Core saved in the witness',()=>{
  // Temperate forest of the imported witness: its turbine holds exactly these three, its pen these seven.
  expect(windCutDefault564(site('temperate-forest'))).toEqual(['Plant_Timbershroom','Plant_TreeOak','Plant_TreePoplar']);
  expect(penCutDefault564(site('temperate-forest'))).toEqual(['Bryolux','BurnedTree','ChoppedStump','Plant_Timbershroom','Plant_TreeOak','Plant_TreePoplar','SmashedStump']);
  const forest=autoCutFixedFilter564(site('temperate-forest'));
  expect(forest).toEqual(expect.arrayContaining(['Plant_Grass','Plant_Bush','Plant_Berry','Glowstool','Agarilux','ChoppedStump']));
  expect(forest).not.toContain('Plant_TreePine');expect(forest).not.toContain('Plant_SaguaroCactus');
  // allowAutoCut false in Core: never offered.
  for(const biome of ['temperate-forest','boreal-forest','desert','tropical-rainforest'])
    for(const def of ['Plant_HealrootWild','Plant_Ambrosia','Plant_Tinctoria'])expect(autoCutFixedFilter564(site(biome))).not.toContain(def);
  expect(windCutDefault564(site('desert'))).toEqual(['Plant_SaguaroCactus','Plant_Timbershroom','Plant_TreeDrago']);
  expect(windCutDefault564(site('ice-sheet'))).toEqual(['Plant_Timbershroom']);
  // A preset map (no generated planet) has no caves of its own generator.
  const preset=forestryCamp471(false);
  expect(windCutDefault564(preset)).toEqual(['Plant_TreeOak','Plant_TreePoplar']);
  expect(autoCutPlantLabel564('Plant_TreeOak')).toBe(FLORA_DEFINITIONS.oak.label);
});

function turbineCamp(research=false){
  const w=forestryCamp471(research);
  if(!w.climate)expect(applyCommand(w,{type:'climate-adopt'})).toMatchObject({ok:true});
  const turbine={id:w.nextId++,kind:'wind-turbine',x:22,z:22,orientation:1,footprint:'standard',material:'steel',
    power:newPowerState('wind-turbine'),wind:newWindTurbineState()} as Structure;
  w.structures.push(turbine);
  const lane=windClearance(turbine).filter(c=>c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height&&!w.resources.some(r=>r.x===c.x&&r.z===c.z)&&!w.structures.some(s=>s.x===c.x&&s.z===c.z)
    &&!w.growingZones.some(z=>z.cells.includes(c.z*w.width+c.x)));
  return {w,turbine,lane};
}
const plantAt=(w:World,cell:Cell,extra:Partial<Resource>)=>{
  const def=extra.species?FLORA_DEFINITIONS[extra.species]:undefined;
  const r={id:w.nextId++,kind:def?.kind??'tree',x:cell.x,z:cell.z,amount:def?.yield??12,growth:1,growthTick:w.tick,...extra} as Resource;
  r.plantLife=createPlantLife(w,r,r.sown291===true);
  w.resources=[...w.resources,r];if(r.species&&w.flora?.revision===1&&!r.sown291)w.flora.capacity++;
  return r;
};
const zoneAt=(w:World,cell:Cell,plant:World['growingZones'][number]['plant'])=>{w.growingZones=[...w.growingZones,{id:w.nextId++,plant,cells:[cell.z*w.width+cell.x],allowSow:false,allowCut:true}];};
const designation=(w:World,r:Resource)=>w.jobs.find(j=>j.x===r.x&&j.z===r.z&&(j.kind==='chop'||j.kind==='cut'||j.kind==='harvest'))?.kind;
function cycle(w:World,turbine:Structure){do stepWorld(w);while((w.tick+turbine.id)%200!==1);}

test('a turbine takes its own copy of the default, cuts wild trees and saplings, and spares only what a zone cultivates',()=>{
  const {w,turbine,lane}=turbineCamp(true);expect(lane.length).toBeGreaterThanOrEqual(7);
  const wild=plantAt(w,lane[0]!,{species:'oak'}),sapling=plantAt(w,lane[1]!,{species:'poplar',growth:.08});
  const cultivated=plantAt(w,lane[2]!,{species:'oak',growth:.4,sown291:true});zoneAt(w,lane[2]!,'oak');
  const leftover=plantAt(w,lane[3]!,{species:'oak',growth:.4,sown291:true}); // sown, its zone since removed
  const otherZone=plantAt(w,lane[4]!,{species:'oak',growth:.4,sown291:true});zoneAt(w,lane[4]!,'poplar');
  const bush=plantAt(w,lane[5]!,{species:'bush'}),stump=plantAt(w,lane[6]!,{species:'chopped-stump'});
  expect(deliberatelyCultivated564(w,cultivated)).toBe(true);expect(deliberatelyCultivated564(w,leftover)).toBe(false);expect(deliberatelyCultivated564(w,otherZone)).toBe(false);
  expect(validateWorld(w)).toEqual([]);
  expect(turbine.wind!.allowed562).toBeUndefined();
  stepWorld(w);
  expect(turbine.wind!.allowed562).toEqual(['Plant_TreeOak','Plant_TreePoplar']);
  expect(applyCommand(w,{type:'wind-auto-cut',structureId:turbine.id,enabled:true})).toMatchObject({ok:true});
  cycle(w,turbine);
  for(const plant of [wild,sapling,leftover,otherZone])expect(designation(w,plant),String(plant.id)).toBe('cut');
  for(const plant of [cultivated,bush,stump])expect(designation(w,plant),String(plant.id)).toBeUndefined();
  expect(validateWorld(w)).toEqual([]);
  const copy=deserializeWorld(serializeWorld(w));for(let n=0;n<30;n++){stepWorld(w);stepWorld(copy);}expect(serializeWorld(copy)).toBe(serializeWorld(w));
});

test('the filter is edited from the building, and "cut now" works with the switch off',()=>{
  const {w,turbine,lane}=turbineCamp();
  const oak=plantAt(w,lane[0]!,{species:'oak'}),bush=plantAt(w,lane[1]!,{species:'bush'}),stump=plantAt(w,lane[2]!,{species:'chopped-stump'});
  const send=(command:Parameters<typeof applyCommand>[1])=>applyCommand(w,command).ok;
  expect(send({type:'wind-auto-cut-filter',structureId:turbine.id,defs:['Plant_Bush','ChoppedStump'],allowed:true})).toBe(false); // the bush is not a plant of this map
  expect(send({type:'wind-auto-cut-filter',structureId:turbine.id,defs:['ChoppedStump','Plant_Grass'],allowed:true})).toBe(true);
  expect(send({type:'wind-auto-cut-filter',structureId:turbine.id,defs:['Plant_TreeOak'],allowed:false})).toBe(true);
  expect(turbine.wind!.allowed562).toEqual(['ChoppedStump','Plant_Grass','Plant_TreePoplar']);
  for(const bad of [[],['Plant_TreeOak','Plant_TreeOak'],['Plant_TreePine'],['Plant_HealrootWild']])
    expect(send({type:'wind-auto-cut-filter',structureId:turbine.id,defs:bad,allowed:true}),bad.join()).toBe(false);
  expect(send({type:'wind-auto-cut-filter',structureId:oak.id,defs:['Plant_TreeOak'],allowed:true})).toBe(false);
  expect(turbine.wind!.autoCut).toBe(false);
  expect(send({type:'wind-auto-cut-now',structureId:turbine.id})).toBe(true);
  expect(designation(w,stump)).toBe('cut');expect(designation(w,oak)).toBeUndefined();expect(designation(w,bush)).toBeUndefined();
  // Already designated: a second pass adds nothing.
  const jobs=w.jobs.length;expect(send({type:'wind-auto-cut-now',structureId:turbine.id})).toBe(true);expect(w.jobs.length).toBe(jobs);
  expect(validateWorld(w)).toEqual([]);
  const raw=serializeWorld(w);expect(serializeWorld(deserializeWorld(raw))).toBe(raw);
});

function penCamp(){
  const w=forestryCamp471(false);
  const building=(kind:Structure['kind'],x:number,z:number)=>{const s={id:w.nextId++,kind,x,z,orientation:0,footprint:'standard',...(kind==='fence'?{material:'wood'}:{})} as Structure;w.structures.push(s);return s;};
  for(const r of w.resources.filter(r=>r.x>=19&&r.x<=26&&r.z>=19&&r.z<=26))w.resources=w.resources.filter(x=>x!==r);
  const fences:Structure[]=[];
  for(let z=20;z<=25;z++)for(let x=20;x<=25;x++)if(x===20||x===25||z===20||z===25)fences.push(building('fence',x,z));
  const marker=building('pen-marker',22,22);marker.pen={accepted:[]};
  return {w,marker,fences};
}

test('a pen marker is reviewed once per 2 000 Core ticks at its own phase, with its own copy of the default',()=>{
  const {w,marker}=penCamp();
  const oak=plantAt(w,{x:23,z:23},{species:'oak'}),grass=plantAt(w,{x:21,z:23},{species:'grass'}),outside=plantAt(w,{x:27,z:23},{species:'oak'});
  expect(applyCommand(w,{type:'pen-auto-cut',markerId:marker.id,enabled:true}).ok).toBe(true);
  const reviews:number[]=[];
  for(let n=0;n<420;n++){
    const before=w.jobs.length;w.tick++;advancePenCut407(w,cell=>{w.jobs=[...w.jobs,{id:w.nextId++,kind:'cut',x:cell.x,z:cell.z} as World['jobs'][number]];});
    if(w.jobs.length>before)reviews.push(w.tick);
  }
  expect(reviews.length).toBeGreaterThanOrEqual(2);expect(reviews[1]!-reviews[0]!).toBe(200);expect(reviews[0]!%200).toBe(marker.id%200);
  expect(marker.pen!.cut407).toEqual({enabled:true,allowed:['BurnedTree','ChoppedStump','Plant_TreeOak','Plant_TreePoplar','SmashedStump']});
  expect(w.jobs.some(j=>j.x===oak.x&&j.z===oak.z)).toBe(true);
  expect(w.jobs.some(j=>j.x===grass.x&&j.z===grass.z)).toBe(false);expect(w.jobs.some(j=>j.x===outside.x&&j.z===outside.z)).toBe(false);
});

test('the pen filter and "cut now" are commands; an open pen cuts nothing',()=>{
  const {w,marker,fences}=penCamp();
  const oak=plantAt(w,{x:23,z:23},{species:'oak'}),grass=plantAt(w,{x:21,z:23},{species:'grass'});
  const send=(command:Parameters<typeof applyCommand>[1])=>applyCommand(w,command);
  expect(send({type:'pen-auto-cut-filter',markerId:marker.id,defs:['Plant_Grass'],allowed:true}).ok).toBe(true);
  expect(send({type:'pen-auto-cut-filter',markerId:marker.id,defs:['Plant_TreeOak'],allowed:false}).ok).toBe(true);
  expect(marker.pen!.cut407).toEqual({enabled:false,allowed:['BurnedTree','ChoppedStump','Plant_Grass','Plant_TreePoplar','SmashedStump']});
  expect(send({type:'pen-auto-cut-filter',markerId:marker.id,defs:['Plant_TreePine'],allowed:true}).ok).toBe(false);
  expect(send({type:'pen-auto-cut-now',markerId:marker.id}).ok).toBe(true);
  expect(designation(w,grass)).toBe('cut');expect(designation(w,oak)).toBeUndefined();
  expect(validateWorld(w)).toEqual([]);
  const raw=serializeWorld(w);expect(serializeWorld(deserializeWorld(raw))).toBe(raw);
  // One fence removed: ITab_PenAutoCut shows no button for an unenclosed pen.
  w.jobs=w.jobs.filter(j=>j.kind!=='cut');w.structures=w.structures.filter(s=>s!==fences[1]);
  expect(send({type:'pen-auto-cut-now',markerId:marker.id})).toMatchObject({ok:false});
  expect(designation(w,grass)).toBeUndefined();
});

test('saves 562 and 563 migrate by their number: filters were already theirs to keep',()=>{
  const {w,turbine}=turbineCamp();turbine.wind!.allowed562=['Plant_TreeOak'];turbine.wind!.autoCut=true;
  const raw=serializeWorld(w);
  for(const version of [562,563])expect(serializeWorld(deserializeWorld(asOldSchema(raw,version)))).toBe(asNumberOnly(raw,version));
});
