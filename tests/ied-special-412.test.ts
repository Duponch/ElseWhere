import {expect,test} from 'vitest';
import {applyCommand,deserializeWorld,serializeWorld} from '../src/sim/index.ts';
import {constructionRecipe,validConstructionMaterial} from '../src/sim/construction-materials.ts';
import {registerBombWave} from '../src/sim/bomb-creation.ts';
import {advanceBombWave} from '../src/sim/bomb-system.ts';
import {bombWaveRadius,validBombWaveShape} from '../src/sim/bomb-state.ts';
import {startFire} from '../src/sim/fire.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {IED_SPECIAL_412,IED_SPECIAL_KINDS_412,type IedSpecial412} from '../src/sim/ied-special-412.ts';
import {researchCost} from '../src/sim/research.ts';
import {SCHEMA_VERSION,type Structure,type World} from '../src/sim/types.ts';
import {medicalCamp} from './scenarios/health.ts';
import {asOldSchema} from './scenarios/old-schema.ts';

const cell={x:14,z:14};
function blast(w:World,kind:IedSpecial412){
 const source:Structure={id:w.nextId++,kind,...cell,orientation:0,footprint:'standard',material:'steel'};
 return registerBombWave(w,source,w.nextId++,w.tick*10);
}
test.each(IED_SPECIAL_KINDS_412)('builds %s with its matching loaded shell and persists the actual blast profile',kind=>{
 const w=medicalCamp(0,32),facts=IED_SPECIAL_412[kind];
 expect(validConstructionMaterial(kind,'steel',SCHEMA_VERSION-1)).toBe(false);
 expect(applyCommand(w,{type:'designate',kind,...cell}).ok).toBe(false);
 w.research={project:null,points:0,ieds:{points:researchCost('ieds'),completedAt:w.tick}};
 expect(applyCommand(w,{type:'designate',kind,...cell}).ok).toBe(true);
 expect(constructionRecipe(w.jobs.at(-1)!)).toMatchObject({ingredients:[{item:facts.shell,quantity:facts.shellCount}],coreWork:1400});
 const previous=SCHEMA_VERSION-1,old=asOldSchema(serializeWorld(w),previous);
 expect(serializeWorld(deserializeWorld(old))).toBe(old.replace(`"schemaVersion":${previous}`,`"schemaVersion":${SCHEMA_VERSION}`));
 const wave=blast(w,kind);
 expect(wave.ied357).toEqual({special412:kind,damage:facts.damage});
 expect(bombWaveRadius(wave)).toBe(facts.radius);
 expect(validBombWaveShape(wave,SCHEMA_VERSION)).toBe(true);
 expect(validBombWaveShape(wave,previous)).toBe(false);
});

test('shares the smoke and extinguishing pipelines at their device radii',()=>{
 const smokeWorld=medicalCamp(0,32),smoke=blast(smokeWorld,'ied-smoke');
 for(let c=1;c<=16;c++)advanceBombWave(smokeWorld,smoke,smoke.startedAtCore+c);
 expect(smokeWorld.blindSmoke402?.[cell.z*smokeWorld.width+cell.x+8]).toBe(255);
 const foamWorld=medicalCamp(0,32),distant={x:cell.x+8,z:cell.z};
 addMaterial(foamWorld,'wood',3,{type:'ground',...distant},'wood');
 expect(startFire(foamWorld,distant)).toBe(true);
 const foam=blast(foamWorld,'ied-firefoam');
 for(let c=1;c<=16;c++)advanceBombWave(foamWorld,foam,foam.startedAtCore+c);
 expect(foamWorld.fires?.items).toHaveLength(0);
 expect(foamWorld.filth?.items.some(f=>f.x===distant.x&&f.z===distant.z&&f.kind==='firefoam')).toBe(true);
});
