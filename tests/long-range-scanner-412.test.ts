import {expect,test} from 'vitest';
import {applyCommand,deserializeWorld,serializeWorld} from '../src/sim/index.ts';
import {constructionRecipe,constructionSkillRequired} from '../src/sim/construction-materials.ts';
import {footprintCells} from '../src/sim/definitions.ts';
import {generateMineralLump412} from '../src/sim/mineral-site-412.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import type {AncientRect256} from '../src/sim/local-ancient-placement-256.ts';
import {researchCost} from '../src/sim/research.ts';
import {powerDemand} from '../src/sim/power-rules.ts';
import {validatePower} from '../src/sim/power-save.ts';
import {medicalCamp} from './scenarios/health.ts';
import {SCHEMA_VERSION,type Structure,type World} from '../src/sim/types.ts';
import {asOldSchema} from './scenarios/old-schema.ts';

test('requires the Core research before designating the steel machine and rejects a roof',()=>{
 const w=medicalCamp(),command={type:'designate',kind:'long-range-scanner',x:10,z:10,orientation:2} as const;
 expect(applyCommand(w,command)).toMatchObject({ok:false,reason:expect.stringMatching(/Recherchez/)});
 w.research={project:null,points:0,
  smithing:{points:researchCost('smithing'),completedAt:0},
  machining:{points:researchCost('machining'),completedAt:0},
  microelectronics:{points:researchCost('microelectronics'),completedAt:0},
  longRangeMineralScanner:{points:researchCost('long-range-mineral-scanner'),completedAt:w.tick}};
 w.roofing={constructed:[10*w.width+10],build:[],remove:[],cursor:0};
 expect(applyCommand(w,command)).toMatchObject({ok:false,reason:expect.stringMatching(/ciel ouvert/)});
 w.roofing.constructed=[];
 expect(applyCommand(w,command).ok).toBe(true);
 const plan=w.jobs.at(-1)!;
 expect(footprintCells(plan)).toHaveLength(9);
 expect(constructionRecipe(plan)).toEqual({ingredients:[{item:'steel',quantity:200},{item:'component',quantity:6},{item:'advanced-component',quantity:2}],work:1000,coreWork:10000});
 expect(constructionSkillRequired(plan.kind)).toBe(8);
 expect(powerDemand({kind:plan.kind} as Structure)).toBe(700);
 const previous=SCHEMA_VERSION-1,old=asOldSchema(serializeWorld(w),previous);
 expect(serializeWorld(deserializeWorld(old))).toBe(old.replace(`"schemaVersion":${previous}`,`"schemaVersion":${SCHEMA_VERSION}`));
});

test('the site generates actual natural Mineable owners with the Core market-value budget',()=>{
 const w=medicalCamp(0,32);
 w.site={revision:3} as World['site'];
 w.structures=[];w.tiles=w.tiles.map(()=>({terrain:'soil-natural'}));w.roofing={constructed:[],build:[],remove:[],cursor:0};
 const start=w.nextId,used:AncientRect256[]=[];
 generateMineralLump412(w,'jade',used,new WorldGenerationRandom(555));
 const ores=w.tiles.filter(t=>t.ore==='jade');
 expect(ores.length).toBeGreaterThanOrEqual(17);
 expect(ores.length).toBeLessThanOrEqual(25);
 expect(ores.every(tile=>tile.terrain==='rock'&&tile.mineable?.def==='MineableJade'&&tile.mineable.id>=start)).toBe(true);
 expect(new Set(ores.map(t=>t.mineable!.id)).size).toBe(ores.length);
 expect(w.piles.every(p=>p.item!=='jade')).toBe(true);
 expect(used).toHaveLength(1);
});

test('admits every physical scanner orientation in current power records and rejects them in the previous schema',()=>{
 const w=medicalCamp(0,32);
 const scanner:Structure={id:w.nextId++,kind:'long-range-scanner',x:10,z:10,orientation:0,footprint:'standard',material:'steel',power:{on:false,parentId:null}};
 w.structures.push(scanner);
 for(const orientation of [0,1,2,3] as const){
   scanner.orientation=orientation;
   expect(validatePower(w,SCHEMA_VERSION,'long-range-scanner')).toEqual([]);
   expect(validatePower(w,SCHEMA_VERSION-1,'long-range-scanner')).not.toEqual([]);
 }
});
