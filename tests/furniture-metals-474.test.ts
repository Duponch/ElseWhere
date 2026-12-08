import {readFileSync} from 'node:fs';
import {expect,test} from 'vitest';
import {stuffCount554} from '../src/sim/stuff-volume-554';
import {applyCommand,stepWorld} from '../src/sim/engine';
import {constructionMaterials,constructionRecipe,validConstructionMaterial} from '../src/sim/construction-materials';
import {FURNITURE_METALS_474,materialAllowed,furnitureBeauty,furnitureWorkToBuildCore,isSculptureMaterial} from '../src/sim/furniture-stats';
import {structureMaxHp,structureFlammability} from '../src/sim/thing-damage-rules';
import {structureRoomMarketValue} from '../src/sim/room-market-value';
import {addGroundMaterial,refreshStock} from '../src/sim/materials';
import {validateWorld,serializeWorld,deserializeWorld} from '../src/sim/serialization';
import {buildingMaterialColor} from '../src/render/building-material-color';
import {constructionPreviewParts} from '../src/render/construction-preview-parts';
import {constructionThingLabel} from '../src/ui/construction-material-presentation';
import {placementMaterial} from '../src/ui/construction-controls';
import {convertRwsSave} from '../src/import/rimworld/convert';
import {readRwsSave} from '../src/import/rimworld/rws-save';
import {medicalCamp} from './scenarios/health';
import {asOldSchema,asNumberOnly,withoutFurnitureMetals474} from './scenarios/old-schema';
import type {Structure} from '../src/sim/types';

const table=(material:Structure['material']):Structure=>({id:1,kind:'table',x:10,z:10,orientation:0,footprint:'standard',material,quality:'normal'});

test('474 offers the Core metallic furniture choices and keeps Fabric, Leathery and fixed-cost gates',()=>{
  for(const kind of ['bed','double-bed','hospital-bed','table','table-square','table-long','table-large','stool','dining-chair','end-table','dresser','flower-pot','chess-table','shelf','small-shelf']){
    for(const metal of FURNITURE_METALS_474){
      expect(constructionMaterials(kind),kind).toContain(metal);
      expect(validConstructionMaterial(kind,metal,473),kind).toBe(false);
      expect(validConstructionMaterial(kind,metal,474),kind).toBe(true);
      expect(placementMaterial(kind,metal),kind).toBe(metal);
    }
  }
  for(const metal of FURNITURE_METALS_474){
    for(const kind of ['armchair','couch','bedroll','double-bedroll','animal-bed','standing-lamp','power-conduit','wall'])expect(validConstructionMaterial(kind,metal,474),kind).toBe(false);
    expect(isSculptureMaterial(metal)).toBe(true);
    expect(materialAllowed('hospital-bed',metal)).toBe(true);
  }
});

test.each([
  ['silver',52,.4,7,750],['gold',45,.4,22,675],['plasteel',210,0,0,1650],['uranium',188,0,0,1425],
] as const)('474 applies %s to HP, flammability, beauty, work, value, label and the resident preview', (metal,hp,fire,beauty,coreWork)=>{
  const s=table(metal),w=medicalCamp(0);
  expect(structureMaxHp(s)).toBe(hp);expect(structureFlammability(s)).toBe(fire);
  expect(furnitureBeauty(s)).toBe(beauty);expect(furnitureWorkToBuildCore('table',metal)).toBeCloseTo(coreWork,10);
  expect(constructionRecipe(s)).toEqual({ingredients:[{item:metal,quantity:stuffCount554(metal,28)}],coreWork,work:Math.ceil(coreWork/10)});
  const raw={silver:280+750*.0036,gold:2800+675*.0036,plasteel:252+1650*.0036,uranium:168+1425*.0036}[metal];
  const expectedValue=raw>200?Math.round(raw/5)*5:raw;
  expect(structureRoomMarketValue(s)).toBeCloseTo(expectedValue,10);
  expect(constructionThingLabel('Table',s)).toContain(' en ');
  const color=buildingMaterialColor(metal);
  expect(color).toBeTypeOf('number');
  expect(constructionPreviewParts(w,[s]).boxes.some(part=>part.color===color)).toBe(true);
});

test('474 hospital Stuff stays distinct from the fixed80 steel and five components',()=>{
  expect(constructionRecipe({kind:'hospital-bed',material:'gold'})).toEqual({
    ingredients:[{item:'gold',quantity:400},{item:'steel',quantity:80},{item:'component',quantity:5}],coreWork:2520,work:252,
  });
  expect(constructionRecipe({kind:'hospital-bed',material:'steel'})).toEqual({
    ingredients:[{item:'steel',quantity:120},{item:'component',quantity:5}],coreWork:2800,work:280,
  });
});

test('474 carries and consumes the actual plasteel, reloads the frame and completes the same table',()=>{
  const w=medicalCamp(),p=w.pawns[0]!,x=p.x+2,z=p.z;
  p.priorities.haul=1;p.priorities.build=1;p.recreation.level=100;
  addGroundMaterial(w,'plasteel',28,{x:p.x+1,z:p.z},'plasteel');refreshStock(w);
  expect(applyCommand(w,{type:'designate',kind:'table',x,z,material:'plasteel'}).ok).toBe(true);
  const id=w.jobs.at(-1)!.id;
  for(let n=0;n<1000&&!w.piles.some(pile=>pile.owner.type==='job'&&pile.owner.jobId===id);n++)stepWorld(w);
  const frame=w.jobs.find(job=>job.id===id)!;
  expect(frame).toMatchObject({kind:'table',material:'plasteel',construction:'frame'});
  expect(w.piles.filter(pile=>pile.owner.type==='job'&&pile.owner.jobId===id).map(pile=>[pile.item,pile.quantity])).toEqual([['plasteel',28]]);
  expect(validateWorld(w)).toEqual([]);
  const saved=serializeWorld(w),copy=deserializeWorld(saved);expect(serializeWorld(copy)).toBe(saved);
  for(let n=0;n<3000&&w.jobs.some(job=>job.id===id);n++){stepWorld(w);stepWorld(copy);}
  expect(w.jobs.some(job=>job.id===id)).toBe(false);
  expect(w.structures.find(s=>s.x===x&&s.z===z)).toMatchObject({kind:'table',material:'plasteel',x,z});
  expect(w.piles.some(pile=>pile.item==='plasteel')).toBe(false);
  expect(serializeWorld(copy)).toBe(serializeWorld(w));expect(validateWorld(w)).toEqual([]);
},60000);

test('474 validates473 strictly and migrates an old prepared material by its number alone',()=>{
  const w=medicalCamp();expect(applyCommand(w,{type:'designate',kind:'table',x:10,z:10,material:'gold'}).ok).toBe(true);
  const saved=serializeWorld(w),old=asOldSchema(saved,473);
  expect(()=>deserializeWorld(old)).toThrow(/Invalid version473.*material/);
  const historical=withoutFurnitureMetals474(saved);
  const source=asOldSchema(historical,473);
  expect(serializeWorld(deserializeWorld(source))).toBe(asNumberOnly(historical,473));
});

test('474 imports Core Stuff on an installed table and a partially delivered frame',()=>{
  const source=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
  const additions='<thing Class="Building"><def>Table1x2c</def><id>MetalTable474</id><map>0</map><pos>(3, 0, 3)</pos><rot>0</rot><stuff>Plasteel</stuff><quality>Normal</quality><health>200</health></thing>'
    +'<thing Class="Frame"><def>Frame_Table1x2c</def><id>MetalFrame474</id><map>0</map><pos>(5, 0, 3)</pos><rot>0</rot><stuff>Gold</stuff><workDone>100</workDone><resourceContainer><innerList><li><def>Gold</def><stackCount>14</stackCount></li></innerList></resourceContainer></thing>';
  const result=convertRwsSave(readRwsSave(source.replace('</things>',additions+'</things>')),{planet:false});
  const installed=result.world.structures.find(s=>s.id===result.thingIds.get('MetalTable474'));
  expect(installed).toMatchObject({kind:'table',material:'plasteel',damage:10});
  const frame=result.world.jobs.find(job=>job.id===result.thingIds.get('MetalFrame474'));
  expect(frame).toMatchObject({kind:'table',material:'gold',construction:'frame'});
  expect(result.world.piles.filter(pile=>pile.owner.type==='job'&&pile.owner.jobId===frame!.id).map(pile=>[pile.item,pile.quantity])).toEqual([['gold',14]]);
  expect(validateWorld(result.world)).toEqual([]);
  expect(serializeWorld(deserializeWorld(serializeWorld(result.world)))).toBe(serializeWorld(result.world));
},60000);
