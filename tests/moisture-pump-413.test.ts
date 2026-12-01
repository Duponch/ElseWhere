import {readFileSync} from 'node:fs';
import {expect,test} from 'vitest';
import {convertRwsSave} from '../src/import/rimworld/convert.ts';
import {readRwsSave} from '../src/import/rimworld/rws-save.ts';
import {applyCommand,deserializeWorld,serializeWorld} from '../src/sim/index.ts';
import {constructionRecipe,constructionSkillRequired} from '../src/sim/construction-materials.ts';
import {advanceMoisturePumps413} from '../src/sim/moisture-pump-413.ts';
import {isFlickable,powerDemand} from '../src/sim/power-rules.ts';
import {needsHighTechBench,researchCost,selectResearch} from '../src/sim/research.ts';
import {SCHEMA_VERSION,type Structure,type World} from '../src/sim/types.ts';
import {medicalCamp} from './scenarios/health.ts';
import {asOldSchema} from './scenarios/old-schema.ts';

const cell={x:14,z:14};
const index=(w:World,x:number,z:number)=>z*w.width+x;

test('requires the real Core research at a high-tech bench and the paid steel blueprint',()=>{
 const w=medicalCamp(0,32),command={type:'designate',kind:'moisture-pump',...cell} as const;
 expect(applyCommand(w,command)).toMatchObject({ok:false,reason:expect.stringMatching(/Recherchez/)});
 expect(selectResearch(w,'moisture-pump').ok).toBe(false);
 w.research={project:null,points:0,
  electricity:{points:researchCost('electricity'),completedAt:0},
  passiveCooler:{points:0},
  smithing:{points:researchCost('smithing'),completedAt:0},
  machining:{points:researchCost('machining'),completedAt:0},
  microelectronics:{points:researchCost('microelectronics'),completedAt:0}};
 expect(selectResearch(w,'moisture-pump').ok).toBe(true);
 expect(needsHighTechBench('moisture-pump')).toBe(true);
 expect(researchCost('moisture-pump')).toBe(1200*1_000_000);
 w.research.project=null;w.research.moisturePump={points:researchCost('moisture-pump'),completedAt:w.tick};
 expect(applyCommand(w,command)).toMatchObject({ok:true});
 expect(constructionRecipe(w.jobs.at(-1)!)).toEqual({ingredients:[{item:'steel',quantity:75},{item:'component',quantity:4}],work:150,coreWork:1500});
 expect(constructionSkillRequired('moisture-pump')).toBe(6);
 const actual=serializeWorld(w);
 for(const schema of [410,411,412]){
  const previous=asOldSchema(actual,schema);
  expect(serializeWorld(deserializeWorld(previous))).toBe(previous.replace(`"schemaVersion":${schema}`,`"schemaVersion":${SCHEMA_VERSION}`));
 }
});

test('updates real terrain and the substrate under bridges only in the powered radius',()=>{
 const w=medicalCamp(0,32);
 const pump:Structure={id:w.nextId++,kind:'moisture-pump',...cell,orientation:0,footprint:'standard',material:'steel',
  power:{on:false,parentId:null},moistureProgress413:521600};
 w.structures.push(pump);
 const mud=index(w,15,14),shallows=index(w,14,15),deep=index(w,14,13),far=index(w,14,16);
 w.tiles[mud]={terrain:'mud'};
 w.tiles[shallows]={terrain:'water-shallow',bridge:true};
 w.tiles[deep]={terrain:'water-deep'};
 w.tiles[far]={terrain:'marsh'};
 advanceMoisturePumps413(w);
 expect(pump.moistureProgress413).toBe(521600);
 expect(w.tiles[mud]?.terrain).toBe('mud');
 pump.power!.on=true;
 expect(powerDemand(pump)).toBe(150);
 expect(isFlickable(pump.kind)).toBe(false);
 advanceMoisturePumps413(w);
 expect(w.tiles[mud]?.terrain).toBe('soil-natural');
 expect(w.tiles[shallows]).toEqual({terrain:'gravel',bridge:true});
 expect(w.tiles[deep]?.terrain).toBe('water-deep');
 expect(w.tiles[far]?.terrain).toBe('marsh');
 pump.power!.on=false;
 expect(deserializeWorld(serializeWorld(w)).structures.find(s=>s.id===pump.id)?.moistureProgress413).toBe(521850);
});

test('resumes the saved Core CompTerrainPump clock with an actual building owner',()=>{
 const base=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
 const source=base.replace('</things>','<thing Class="Building"><def>MoisturePump</def><id>MoisturePump858</id><map>0</map><pos>(17,0,9)</pos><progressTicks>416000</progressTicks></thing></things>');
 const world=convertRwsSave(readRwsSave(source),{planet:false}).world;
 const pump=world.structures.find(s=>s.kind==='moisture-pump');
 expect(pump).toMatchObject({material:'steel',moistureProgress413:416000,power:{on:false}});
 expect(serializeWorld(deserializeWorld(serializeWorld(world)))).toBe(serializeWorld(world));
});
