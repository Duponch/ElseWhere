import {expect,it} from 'vitest';
import {applyCommand,deserializeWorld,serializeWorld,stepWorld,validateWorld} from '../src/sim/index.ts';
import {FIREARMS_401,FIREARM_ITEMS_401} from '../src/sim/firearms-401.ts';
import {rangedWeaponProfile} from '../src/sim/ranged-statistics.ts';
import {needsHighTechBench,needsResearchAnalyzer,projectProgress,researchCost,type ResearchProject} from '../src/sim/research.ts';
import {researchParentProjects} from '../src/sim/research-prerequisites.ts';
import {addGroundMaterial,addMaterial} from '../src/sim/materials.ts';
import {tradeCatalogueEntry} from '../src/sim/trade-catalogue.ts';
import {stationAccepts} from '../src/sim/production-recipes.ts';
import {newPowerState} from '../src/sim/power-rules.ts';
import {validShootingShape} from '../src/sim/shooting-save.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {apparelMoveFactor} from '../src/sim/apparel-rules.ts';
import {weaponVisual} from '../src/render/weapon-shape.ts';
import {itemCargoKind} from '../src/render/item-presentation.ts';
import {advanceUntil} from './scenarios/machining-v101.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {newBuildingFuel} from '../src/sim/fuel.ts';
import {firingCamp} from './scenarios/shooting.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {SCHEMA_VERSION,type Structure} from '../src/sim/types.ts';

it('matches Core projectiles, quality, mass and workstation data',()=>{
 expect(rangedWeaponProfile('charge-rifle','normal')).toMatchObject({damage:16,armorPenetration:.35,range:27.9,warmupCoreTicks:60,cooldownCoreTicks:120,accuracy:[.55,.64,.55,.45],burst:{shots:3,ticksBetween:12}});
 expect(rangedWeaponProfile('charge-lance','normal')).toMatchObject({damage:30,range:32.9,warmupCoreTicks:102,cooldownCoreTicks:162,stoppingPower:1.5});
 expect(rangedWeaponProfile('charge-lance','normal')!.armorPenetration).toBeCloseTo(.45);
 expect(rangedWeaponProfile('minigun','normal')).toMatchObject({damage:10,armorPenetration:.15,range:30.9,warmupCoreTicks:150,cooldownCoreTicks:90,burst:{shots:25,ticksBetween:5}});
 expect(rangedWeaponProfile('charge-rifle','legendary')?.damage).toBe(24);
 expect(researchCost('charged-shot')).toBe(3_000_000_000);
 expect(needsHighTechBench('multibarrel-weapons')).toBe(true);
 expect(needsResearchAnalyzer('charged-shot')).toBe(true);
 expect(researchParentProjects('charged-shot',401)).toEqual(['fabrication','precision-rifling']);
 expect(researchParentProjects('multibarrel-weapons',401)).toEqual(['microelectronics','gas-operation']);
 expect(stationAccepts({kind:'machining-table'},'make-charge-rifle')).toBe(false);
 expect(stationAccepts({kind:'fabrication-bench'},'make-charge-lance')).toBe(true);
 expect(stationAccepts({kind:'machining-table'},'make-minigun')).toBe(true);
 for(const item of FIREARM_ITEMS_401){
  expect(weaponVisual(item)?.parts.length).toBeGreaterThan(3);
  expect(tradeCatalogueEntry(item)?.baseMarketValue).toBeCloseTo(FIREARMS_401[item].baseValue);
 }
 expect(itemCargoKind('minigun')).toBe(itemCargoKind('lmg'));
});

it('crafts the charge rifle with plasteel and advanced components after Charged Shot',()=>{
 const w=deconstructionCamp(),pawn=w.pawns[0]!,recipe='make-charge-rifle';
 pawn.skills.crafting={level:10,xp:0,dailyXp:0,passion:1};pawn.schedule.fill('work');
 w.structures.push({id:w.nextId++,kind:'wood-generator',x:12,z:8,orientation:0,footprint:'standard',material:'steel',power:newPowerState('wood-generator'),fuel:{...newBuildingFuel('wood-generator'),ticks:45_000,autoRefuel:false}});
 const s:Structure={id:w.nextId++,kind:'fabrication-bench',x:16,z:8,orientation:0,footprint:'standard',material:'steel',power:newPowerState('fabrication-bench'),bills:[]};
 w.structures.push(s);w.research={project:null,points:0};
 expect(applyCommand(w,{type:'bill-add',structureId:s.id,recipe}).ok).toBe(false);
 const complete=(project:ResearchProject)=>{
  for(const parent of researchParentProjects(project,w.schemaVersion))complete(parent);
  Object.assign(projectProgress(w.research!,project),{points:researchCost(project),completedAt:0});
 };
 complete('charged-shot');
 if(w.research.electricity)w.research.passiveCooler={points:0};
 addGroundMaterial(w,'plasteel',50,{x:9,z:9});
 addGroundMaterial(w,'advanced-component',2,{x:10,z:10});
 expect(applyCommand(w,{type:'bill-add',structureId:s.id,recipe})).toMatchObject({ok:true});
 const keepWorking=()=>{pawn.hunger=100;pawn.rest=100;pawn.recreation.level=100;};
 advanceUntil(w,()=>w.piles.some(p=>p.gunWork?.recipe===recipe),180,keepWorking);
 expect(w.piles.find(p=>p.gunWork?.recipe===recipe)?.gunWork?.parts).toEqual(expect.arrayContaining([{item:'plasteel',quantity:50},{item:'advanced-component',quantity:2}]));
 expect(validateWorld(w)).toEqual([]);
 const save=serializeWorld(w);
 expect(serializeWorld(deserializeWorld(save))).toBe(save);
 advanceUntil(w,()=>w.piles.some(p=>p.item==='charge-rifle'),9000,keepWorking);
 expect(w.piles.find(p=>p.item==='charge-rifle')?.weapon).toMatchObject({hitPoints:100});
 expect(validateWorld(w)).toEqual([]);
});

it('retains a minigun burst on save and rejects it in schema 400',()=>{
 const w=firingCamp(),shooter=w.pawns[0]!,target=w.pawns[2]!;
 const legacy=asOldSchema(serializeWorld(w),400);
 expect(serializeWorld(deserializeWorld(legacy))).toBe(legacy.replace('"schemaVersion":400',`"schemaVersion":${SCHEMA_VERSION}`));
 w.piles=[];addMaterial(w,'weapon',1,{type:'equipment',pawnId:shooter.id},'minigun');
 expect(apparelMoveFactor(w,shooter)).toBeCloseTo((4.6-.25)/4.6);
 expect(applyCommand(w,{type:'shoot',pawnIds:[shooter.id],targetId:target.id})).toMatchObject({ok:true});
 advanceUntil(w,()=>shooter.shooting?.stance?.phase==='cooldown',24);
 const stance=shooter.shooting?.stance;
 expect(stance).toMatchObject({phase:'cooldown',burst:{targetId:target.id}});
 expect(validShootingShape(shooter.shooting,401,w.tick,effectiveCore297(w))).toBe(true);
 expect(validShootingShape(shooter.shooting,400,w.tick,effectiveCore297(w))).toBe(false);
 const saved=serializeWorld(w),copy=deserializeWorld(saved);
 expect(()=>deserializeWorld(asOldSchema(saved,400))).toThrow(/version400/);
 stepWorld(w,6);stepWorld(copy,6);
 expect(serializeWorld(copy)).toBe(serializeWorld(w));
});
