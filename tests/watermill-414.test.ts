import {readFileSync} from 'node:fs';
import {expect,test} from 'vitest';
import {convertRwsSave} from '../src/import/rimworld/convert.ts';
import {readRwsSave} from '../src/import/rimworld/rws-save.ts';
import {applyCommand,deserializeWorld,serializeWorld} from '../src/sim/index.ts';
import {constructionRecipe,constructionSkillRequired} from '../src/sim/construction-materials.ts';
import {footprintCells,footprintContains} from '../src/sim/definitions.ts';
import {newPowerState,powerPotential,powerWatts} from '../src/sim/power-rules.ts';
import {researchCost,selectResearch} from '../src/sim/research.ts';
import {markTerrainCellChanged} from '../src/sim/terrain-mutation-journal.ts';
import {watermillGroundCells414,watermillWaterCells414} from '../src/sim/watermill-content-414.ts';
import {appendStructureEntries} from '../src/sim/structure-navigation.ts';
import {SCHEMA_VERSION,type Structure,type World} from '../src/sim/types.ts';
import {medicalCamp} from './scenarios/health.ts';
import {asOldSchema} from './scenarios/old-schema.ts';

const kind='watermill-generator' as const;
function mill(w:World,x:number,z:number,orientation:Structure['orientation']=0):Structure {
 return {kind,x,z,orientation,id:w.nextId++,material:'steel',footprint:'standard',power:newPowerState(kind)};
}
function water(w:World,m:Structure):void {
 for(const {x,z} of watermillWaterCells414(m)){
  const i=z*w.width+x;w.tiles[i]={terrain:'river-shallow'};markTerrainCellChanged(w.tiles,i);
 }
}

test('requires electricity research, six heavy support cells and five moving water cells',()=>{
 const w=medicalCamp(0,32),m=mill(w,12,12,1),order={type:'designate',kind,x:m.x,z:m.z,orientation:m.orientation} as const;
 expect(applyCommand(w,order)).toMatchObject({ok:false,reason:expect.stringMatching(/Recherchez/)});
 w.research={project:null,points:0,electricity:{points:0},passiveCooler:{points:0}};
 expect(selectResearch(w,kind).ok).toBe(false);
 w.research={project:null,points:0,electricity:{points:researchCost('electricity'),completedAt:0},passiveCooler:{points:0}};
 expect(selectResearch(w,kind).ok).toBe(true);
 expect(researchCost(kind)).toBe(700*1_000_000);
 w.research.project=null;w.research.watermillGenerator={points:researchCost(kind),completedAt:w.tick};
 expect(applyCommand(w,order)).toMatchObject({ok:false,reason:expect.stringMatching(/eau courante/)});
 const ground=watermillGroundCells414(m)[0]!,i=ground.z*w.width+ground.x,old=w.tiles[i]!;
 water(w,m);w.tiles[i]={terrain:'river-shallow'};
 expect(applyCommand(w,order)).toMatchObject({ok:false,reason:expect.stringMatching(/six cases/)});
 w.tiles[i]=old;
 expect(applyCommand(w,order)).toMatchObject({ok:true});
 const frame=w.jobs.at(-1)!;
 expect(footprintCells(frame)).toHaveLength(30);
 expect(footprintCells(frame).every(c=>footprintContains(frame,c))).toBe(true);
 expect(constructionSkillRequired(kind)).toBe(6);
 expect(constructionRecipe(frame)).toEqual({ingredients:[{item:'wood',quantity:280},{item:'steel',quantity:80},{item:'component',quantity:3}],work:400,coreWork:4000});
 const saved=serializeWorld(w);
 for(const old of [411,412,413]){
  const previous=asOldSchema(saved,old);
  expect(serializeWorld(deserializeWorld(previous))).toBe(previous.replace(`"schemaVersion":${old}`,`"schemaVersion":${SCHEMA_VERSION}`));
 }
});

test('feeds real power and drops to 330 W on overlapping river use, then zero when the river is blocked',()=>{
 const w=medicalCamp(0,32),a=mill(w,10,12),b=mill(w,16,12);
 water(w,a);appendStructureEntries(w,a);
 expect(powerWatts(a,w)).toBe(1100);
 water(w,b);appendStructureEntries(w,b);
 expect(powerWatts(a,w)).toBe(330);
 expect(powerWatts(b,w)).toBe(330);
 const blocked=watermillWaterCells414(a)[0]!,i=blocked.z*w.width+blocked.x;
 w.tiles[i]={terrain:'river-shallow',bridge:true};markTerrainCellChanged(w.tiles,i);
 expect(powerPotential(a,w)).toBe(0);
 expect(powerPotential(b,w)).toBe(330);
});

test('imports the real mill footprint and keeps a dry mill idle',()=>{
 const base=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
 const source=base.replace('</things>','<thing Class="Building"><def>WatermillGenerator</def><id>WatermillGenerator858</id><map>0</map><pos>(13,0,5)</pos><health>384</health></thing></things>');
 const {world,notes}=convertRwsSave(readRwsSave(source),{planet:false});
 const native=world.structures.find(s=>s.kind===kind)!;
 expect(native,JSON.stringify([...notes.tallies.get('buildings')!.values()].filter(row=>row.def==='WatermillGenerator'))).toBeDefined();
 expect(native).toMatchObject({material:'steel',damage:16});
 expect(footprintCells(native)).toHaveLength(30);
 expect(powerWatts(native,world)).toBe(0);
 expect(serializeWorld(deserializeWorld(serializeWorld(world)))).toBe(serializeWorld(world));
});
