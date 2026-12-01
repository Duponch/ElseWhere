import {readFileSync} from 'node:fs';
import {expect,test} from 'vitest';
import {readRwsSave} from '../src/import/rimworld/rws-save.ts';
import {convertRwsSave} from '../src/import/rimworld/convert.ts';
import {applyCommand,deserializeWorld,serializeWorld} from '../src/sim/index.ts';
import {constructionRecipe,constructionSkillRequired} from '../src/sim/construction-materials.ts';
import {footprintCells} from '../src/sim/definitions.ts';
import {powerDemand} from '../src/sim/power-rules.ts';
import {needsHighTechBench,researchCost,selectResearch} from '../src/sim/research.ts';
import {isTelevisionCell,televisionGain,televisionWatchCells,tvActive} from '../src/sim/television-recreation.ts';
import {recreationSiteValid} from '../src/sim/recreation-space.ts';
import {processPatientRest} from '../src/sim/patient-rest.ts';
import {appendStructureEntries} from '../src/sim/structure-navigation.ts';
import {SCHEMA_VERSION,type Structure} from '../src/sim/types.ts';
import {controlledInjury,medicalCamp} from './scenarios/health.ts';
import {asOldSchema} from './scenarios/old-schema.ts';

const kind='flatscreen-television' as const;
test('requires both Core prerequisites and a high-tech bench before introducing the widescreen blueprint',()=>{
 const w=medicalCamp(0,32),command={type:'designate',kind,x:16,z:9,orientation:3} as const;
 expect(applyCommand(w,command)).toMatchObject({ok:false,reason:expect.stringMatching(/Recherchez/)});
 const done=(project:Parameters<typeof researchCost>[0])=>({points:researchCost(project),completedAt:0});
 w.research={project:null,points:0,electricity:done('electricity'),passiveCooler:{points:0},complexFurniture:done('complex-furniture'),tubeTelevision:done('tube-television')};
 expect(selectResearch(w,kind).ok).toBe(false);
 w.research.microelectronics=done('microelectronics');
 expect(selectResearch(w,kind).ok).toBe(true);
 expect(researchCost(kind)).toBe(2000*1_000_000);
 expect(needsHighTechBench(kind)).toBe(true);
 w.research.project=null;w.research.flatscreenTelevision=done(kind);
 expect(applyCommand(w,command)).toMatchObject({ok:true});
 expect(constructionRecipe(w.jobs.at(-1)!)).toEqual({ingredients:[{item:'steel',quantity:140},{item:'component',quantity:16}],work:4000,coreWork:40000});
 expect(constructionSkillRequired(kind)).toBe(8);
 expect(footprintCells(w.jobs.at(-1)!)).toEqual([{x:16,z:9},{x:16,z:10}]);
 const save=serializeWorld(w);
 for(const schema of [410,411,412])expect(deserializeWorld(asOldSchema(save,schema)).jobs.some(j=>j.kind===kind)).toBe(false);
});

test('admits standing viewers at the rotation-aware Core distances only while powered',()=>{
 const w=medicalCamp(0,32);
 const screen:Structure={id:w.nextId++,kind,x:12,z:12,orientation:0,footprint:'standard',material:'steel',power:{on:false,parentId:null,switchOn:true}};
 w.structures.push(screen);
 const cells=televisionWatchCells(screen);
 expect(cells).toHaveLength(30);
 expect(cells.every(c=>isTelevisionCell(screen,c))).toBe(true);
 expect(isTelevisionCell(screen,{x:15,z:18})).toBe(true);
 expect(isTelevisionCell(screen,{x:9,z:18})).toBe(false);
 expect(isTelevisionCell(screen,{x:12,z:19})).toBe(false);
 const task={activity:'watch-television',buildingId:screen.id,target:{x:12,z:18},phase:'travel',elapsed:0} as const;
 expect(powerDemand(screen)).toBe(330);
 expect(televisionGain(kind)).toBe(1.4);
 expect(recreationSiteValid(w,task)).toBe(false);
 screen.power!.on=true;
 expect(recreationSiteValid(w,task)).toBe(true);
 screen.power!.switchOn=false;
 expect(tvActive(screen)).toBe(false);
});

test('imports the original two-cell flatscreen through the strict current owner',()=>{
 const base=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
 const source=base.replace('</things>','<thing Class="Building"><def>FlatscreenTelevision</def><id>FlatscreenTelevision858</id><map>0</map><pos>(17,0,9)</pos><health>64</health><rot>1</rot></thing></things>');
 const world=convertRwsSave(readRwsSave(source),{planet:false}).world;
 const screen=world.structures.find(s=>s.kind===kind)!;
 expect(screen).toMatchObject({orientation:1,damage:16,material:'steel'});
 expect(footprintCells(screen)).toHaveLength(2);
 expect(deserializeWorld(serializeWorld(world)).schemaVersion).toBe(SCHEMA_VERSION);
});

test('a patient watches a powered set ahead of the bed without giving up the bed',()=>{
 const w=medicalCamp(1,32),p=w.pawns[0]!;
 const bed:Structure={id:w.nextId++,kind:'hospital-bed',x:10,z:10,orientation:0,footprint:'standard',medical:true,material:'steel'};
 const tv:Structure={id:w.nextId++,kind,x:10,z:17,orientation:0,footprint:'standard',material:'steel',power:{on:true,parentId:null}};
 w.structures=[];appendStructureEntries(w,bed,tv);
 Object.assign(p,{x:10,z:10,state:'resting',path:[],priorities:{...p.priorities,bedrest:1},
  need:{kind:'sleep',phase:'sleep',target:{x:10,z:10},bedId:bed.id,medical:'bedrest'}});
 controlledInjury(w,p,'left-arm',5000);
 p.recreation.level=10;
 const context={release:()=>false,search:()=>null,move:()=>{throw Error('The patient left the bed');},event:()=>{}};
 expect(processPatientRest(w,p,context)).toBe(true);
 expect(p.recreation.level).toBeGreaterThan(10);
 expect(p).toMatchObject({state:'resting',need:{bedId:bed.id,medical:'bedrest'}});
 const watched=p.recreation.level;
 tv.power!.on=false;
 expect(processPatientRest(w,p,context)).toBe(true);
 expect(p.recreation.level).toBe(watched);
 tv.power!.on=true;bed.orientation=2;
 expect(processPatientRest(w,p,context)).toBe(true);
 expect(p.recreation.level).toBe(watched);
});
