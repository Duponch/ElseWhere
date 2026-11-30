import {expect,it} from 'vitest';
import {applyCommand,validateWorld} from '../src/sim/index.ts';
import {addGroundMaterial} from '../src/sim/materials.ts';
import {newPowerState} from '../src/sim/power-rules.ts';
import {newBuildingFuel} from '../src/sim/fuel.ts';
import {researchCost} from '../src/sim/research.ts';
import {coreRecipe} from '../src/import/rimworld/convert-production.ts';
import {productionWorkTotal} from '../src/sim/production-recipes.ts';
import {validShellIngredients401} from '../src/sim/shell-production-401.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {advanceUntil} from './scenarios/machining-v101.ts';
import type {Structure} from '../src/sim/types.ts';

it('makes an explosive and an incendiary shell from their own fixed Core quotas',()=>{
 const w=deconstructionCamp(),p=w.pawns[0]!;
 p.skills.crafting={level:6,xp:0,dailyXp:0,passion:1};p.schedule.fill('work');
 w.structures.push({id:w.nextId++,kind:'wood-generator',x:12,z:8,orientation:0,footprint:'standard',material:'steel',power:newPowerState('wood-generator'),fuel:{...newBuildingFuel('wood-generator'),ticks:45_000,autoRefuel:false}});
 const table:Structure={id:w.nextId++,kind:'machining-table',x:16,z:8,orientation:0,footprint:'standard',material:'steel',power:newPowerState('machining-table'),bills:[]};
 w.structures.push(table);
 const he=coreRecipe('Make_Shell_HighExplosive'),fire=coreRecipe('Make_Shell_Incendiary');
 expect(he).toBe('make-shell-high-explosive');expect(fire).toBe('make-shell-incendiary');
 expect(productionWorkTotal(he!)).toBe(800_000);
 expect(applyCommand(w,{type:'bill-add',structureId:table.id,recipe:he}).ok).toBe(false);
 w.research={project:null,points:0,smithing:{points:researchCost('smithing'),completedAt:0},
  machining:{points:researchCost('machining'),completedAt:0},gunsmithing:{points:researchCost('gunsmithing'),completedAt:0},mortars:{points:researchCost('mortars'),completedAt:0}};
 addGroundMaterial(w,'steel',25,{x:8,z:10});
 addGroundMaterial(w,'chemfuel',35,{x:9,z:10});
 expect(validShellIngredients401('make-shell-high-explosive',[{item:'steel',quantity:30}])).toBe(false);
 expect(applyCommand(w,{type:'bill-add',structureId:table.id,recipe:he}).ok).toBe(true);
 expect(applyCommand(w,{type:'bill-add',structureId:table.id,recipe:fire}).ok).toBe(true);
 const shells=()=>w.piles.filter(i=>i.kind==='shell');
 advanceUntil(w,()=>shells().length===2,800,()=>{p.rest=100;p.hunger=100;p.recreation.level=100;});
 expect(shells().map(i=>[i.item,i.quantity])).toEqual([['shell-high-explosive',1],['shell-incendiary',1]]);
 expect(w.piles.some(i=>i.item==='steel'||i.item==='chemfuel')).toBe(false);
 expect(validateWorld(w)).toEqual([]);
});
