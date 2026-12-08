import {readFileSync} from 'node:fs';
import {expect,test} from 'vitest';
import {readRwsSave} from '../src/import/rimworld/rws-save.ts';
import {convertRwsSave} from '../src/import/rimworld/convert.ts';
import {applyCommand,deserializeWorld,serializeWorld,stepWorld} from '../src/sim/index.ts';
import {constructionRecipe} from '../src/sim/construction-materials.ts';
import {fuelCapacity} from '../src/sim/fuel.ts';
import {lightSources} from '../src/sim/light-sources.ts';
import {sharesConstructionLayer} from '../src/sim/power-grid.ts';
import {structureMaxHp} from '../src/sim/thing-damage-rules.ts';
import {SCHEMA_VERSION} from '../src/sim/types.ts';
import {mapObjectsAt} from '../src/ui/map-object-selection.ts';
import {torchWorkshopV390} from './scenarios/torch-v390.ts';
import {asOldSchema,withoutSleepClamor545} from './scenarios/old-schema.ts';

test('builds a working wood torch only on a supported face, with its own Core cost',()=>{
 const f=torchWorkshopV390(),w=f.world,at=f.torchCell;
 w.structures=[];
 const command={type:'designate',kind:'wall-torch',...at,orientation:0} as const;
 expect(applyCommand(w,command)).toMatchObject({ok:false,reason:expect.stringMatching(/mur|roche/)});
 w.structures.push({id:w.nextId++,kind:'wall',x:at.x,z:at.z+1,orientation:0,footprint:'standard',material:'wood'});
 expect(applyCommand(w,command).ok).toBe(true);
 expect(constructionRecipe(w.jobs.at(-1)!)).toEqual({ingredients:[{item:'wood',quantity:15}],work:10,coreWork:100});
 expect(deserializeWorld(serializeWorld(w)).jobs.some(j=>j.kind==='wall-torch')).toBe(true);
 expect(sharesConstructionLayer('wall-torch','wall-lamp',SCHEMA_VERSION,0,0)).toBe(true);
 expect(sharesConstructionLayer('wall-torch','wall-lamp',SCHEMA_VERSION,0,1)).toBe(false);
 for(let i=0;i<500&&!w.structures.some(s=>s.kind==='wall-torch');i++)stepWorld(w);
 const torch=w.structures.find(s=>s.kind==='wall-torch')!;
 expect(torch.fuel).toMatchObject({ticks:9000,autoRefuel:true});
 expect(structureMaxHp(torch)).toBe(50);
 expect(mapObjectsAt(w,{x:at.x,z:at.z+1})[0]).toEqual({kind:'structure',id:torch.id});
 expect(lightSources(w)).toContainEqual({cell:at.z*w.width+at.x,radius:9,red:184,green:136,blue:83});
 torch.fuel!.ticks=8999;
 expect(fuelCapacity(w,torch.id,undefined,true)).toBe(1);
 torch.fuel!.ticks=1;
 torch.fuel!.burnRemainder=4;
 stepWorld(w);
 expect(torch.fuel!.ticks).toBe(0);
 expect(lightSources(w).some(s=>s.cell===at.z*w.width+at.x)).toBe(false);
 const actual=serializeWorld(w);
 expect(serializeWorld(deserializeWorld(actual))).toBe(actual);
 for(const old of [410,411,412]){
  const previous=asOldSchema(withoutSleepClamor545(actual),old);
  expect(serializeWorld(deserializeWorld(previous))).toBe(previous.replace(`"schemaVersion":${old}`,`"schemaVersion":${SCHEMA_VERSION}`));
 }
});

test('keeps the saved wood reserve, rotation and disabled automatic refill from Core',()=>{
 const base=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
 const buildings='<thing Class="Building"><def>Wall</def><id>Wall850</id><map>0</map><pos>(18,0,8)</pos><stuff>WoodLog</stuff></thing>'+
  '<thing Class="Building"><def>TorchWallLamp</def><id>TorchWallLamp851</id><map>0</map><pos>(17,0,8)</pos><rot>1</rot><fuel>6.25</fuel></thing>';
 const w=convertRwsSave(readRwsSave(base.replace('</things>',buildings+'</things>')),{planet:false}).world;
 const torch=w.structures.find(s=>s.kind==='wall-torch')!;
 expect(torch).toMatchObject({x:17,orientation:1,material:'wood',fuel:{ticks:3750,autoRefuel:false,burnRemainder:0}});
 expect(w.structures.some(s=>s.kind==='wall'&&s.x===18&&s.z===torch.z)).toBe(true);
 expect(serializeWorld(deserializeWorld(serializeWorld(w)))).toBe(serializeWorld(w));
});
