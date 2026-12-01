import {readFileSync} from 'node:fs';
import {expect,test} from 'vitest';
import {convertRwsSave} from '../src/import/rimworld/convert.ts';
import {readRwsSave} from '../src/import/rimworld/rws-save.ts';
import {applyCommand,deserializeWorld,serializeWorld} from '../src/sim/index.ts';
import {constructionRecipe,constructionSkillRequired} from '../src/sim/construction-materials.ts';
import {footprintCells} from '../src/sim/definitions.ts';
import {builtDoorState,doorAt,doorOpenTicks} from '../src/sim/door-rules.ts';
import {advancePhysicalDoors297,readyDoorEntry} from '../src/sim/doors.ts';
import {ornateDoorSecondCell414} from '../src/sim/ornate-door-414.ts';
import {blockedCells} from '../src/sim/pathfinding.ts';
import {researchCost} from '../src/sim/research.ts';
import {structureMaxHp} from '../src/sim/thing-damage-rules.ts';
import {SCHEMA_VERSION,type Structure} from '../src/sim/types.ts';
import {medicalCamp} from './scenarios/health.ts';
import {asOldSchema} from './scenarios/old-schema.ts';

const kind='ornate-door' as const;
test('requires the real research, rotates its two passage cells and charges the gilded recipe',()=>{
 const w=medicalCamp(0,32),command={type:'designate',kind,x:12,z:12,orientation:1,material:'gold'} as const;
 expect(applyCommand(w,command)).toMatchObject({ok:false,reason:expect.stringMatching(/Recherchez/)});
 w.research={project:null,points:0,complexFurniture:{points:researchCost('complex-furniture'),completedAt:w.tick}};
 expect(applyCommand(w,command)).toMatchObject({ok:true});
 const job=w.jobs.at(-1)!;
 expect(constructionRecipe(job)).toEqual({ingredients:[{item:'gold',quantity:125}],work:1350,coreWork:13500});
 expect(constructionSkillRequired(kind)).toBe(5);
 expect(footprintCells(job)).toEqual([{x:12,z:12},{x:12,z:11}]);
 const save=serializeWorld(w);
 for(const old of [411,412,413]){
  const previous=asOldSchema(save,old);
  expect(serializeWorld(deserializeWorld(previous))).toBe(previous.replace(`"schemaVersion":${old}`,`"schemaVersion":${SCHEMA_VERSION}`));
 }
});

test('both cells open, close and forbid passage through a single physical door owner',()=>{
 const w=medicalCamp(1,32),p=w.pawns[0]!;
 const door:Structure={id:w.nextId++,kind,x:12,z:12,orientation:1,material:'wood',footprint:'standard'};
 door.door=builtDoorState(w,door);w.structures.push(door);
 const second=ornateDoorSecondCell414(door);
 expect(structureMaxHp(door)).toBe(162);
 expect(doorOpenTicks(door)).toBe(3.8);
 expect(doorAt(w,door)).toBe(door);
 expect(doorAt(w,second)).toBe(door);
 expect(readyDoorEntry(w,p,second)).toBe(false);
 expect(door.door.open).toBe(true);
 w.tick+=24;
 Object.assign(p,second);
 door.door.closeAt=w.tick;
 advancePhysicalDoors297(w);
 expect(door.door.open).toBe(true);
 p.x+=2;w.tick+=12;door.door.closeAt=w.tick;
 advancePhysicalDoors297(w);
 expect(door.door.open).toBe(false);
 door.door.forbidden=true;
 const blocked=blockedCells(w);
 expect(footprintCells(door).map(c=>blocked[c.z*w.width+c.x])).toEqual([1,1]);
});

test('imports the Core shared door state instead of separate fake door owners',()=>{
 const base=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
 const raw='<thing Class="Building_MultiTileDoor"><def>OrnateDoor</def><id>OrnateDoor858</id><map>0</map><pos>(17,0,9)</pos><stuff>WoodLog</stuff><health>162</health><open>True</open><ticksOpen>38</ticksOpen><ticksUntilClose>117</ticksUntilClose></thing>';
 const w=convertRwsSave(readRwsSave(base.replace('</things>',raw+'</things>')),{planet:false}).world;
 const door=w.structures.find(s=>s.kind===kind)!;
 expect(door).toMatchObject({material:'wood',door:{open:true,from:1}});
 expect(door.damage).toBeUndefined();
 expect(footprintCells(door)).toHaveLength(2);
 expect(serializeWorld(deserializeWorld(serializeWorld(w)))).toBe(serializeWorld(w));
});
