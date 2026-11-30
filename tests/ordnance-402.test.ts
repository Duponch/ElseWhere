import {expect,it} from 'vitest';
import {applyCommand,deserializeWorld,serializeWorld,stepWorld,validateWorld} from '../src/sim/index.ts';
import {addGroundMaterial,addMaterial} from '../src/sim/materials.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {bombDetonationCore,bombWaveRadius} from '../src/sim/bomb-state.ts';
import {newBuildingFuel} from '../src/sim/fuel.ts';
import {newPowerState} from '../src/sim/power-rules.ts';
import {researchCost} from '../src/sim/research.ts';
import {coreRecipe} from '../src/import/rimworld/convert-production.ts';
import {meleeTools} from '../src/sim/melee-statistics.ts';
import {smithingProduct267,smithingUnits267,smithingWorkTicks267} from '../src/sim/smithing-content-267.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {firingCamp} from './scenarios/shooting.ts';
import {advanceUntil} from './scenarios/machining-v101.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {blindSmokeOnLine402} from '../src/sim/blind-smoke-402.ts';
import {SCHEMA_VERSION,type Structure} from '../src/sim/types.ts';

it('advances a thrown grenade through flight and a saved 100-Core fuse',()=>{
 const w=firingCamp(),shooter=w.pawns[0]!,target=w.pawns[1]!;
 const previous=(save:string)=>asOldSchema(save,401);
 const original=previous(serializeWorld(w)),migrated=deserializeWorld(original);
 expect(serializeWorld(migrated)).toBe(original.replace('"schemaVersion":401',`"schemaVersion":${SCHEMA_VERSION}`));
 w.piles=[];addMaterial(w,'weapon',1,{type:'equipment',pawnId:shooter.id},'frag-grenades');
 expect(()=>deserializeWorld(previous(serializeWorld(w)))).toThrow(/version401/);
 expect(applyCommand(w,{type:'shoot',pawnIds:[shooter.id],targetId:target.id}).ok).toBe(true);
 advanceUntil(w,()=>!!w.bombWaves?.length,30);
 const wave=w.bombWaves![0]!;
 expect(wave.ordnance402?.weapon).toBe('frag-grenades');
 expect(bombWaveRadius(wave)).toBe(1.9);
 expect(bombDetonationCore(wave)-wave.startedAtCore).toBe(100);
 expect(wave.nextCell).toBe(0);
 const saved=serializeWorld(w),restored=deserializeWorld(saved);
 expect(serializeWorld(restored)).toBe(saved);
 stepWorld(w,5);stepWorld(restored,5);
 expect(wave.nextCell).toBe(0);
 expect(effectiveCore297(w)).toBeLessThan(bombDetonationCore(wave));
 stepWorld(w,7);stepWorld(restored,7);
 expect(wave.nextCell).toBe(wave.cells.length);
 expect(w.piles.some(p=>p.item==='frag-grenades'&&p.owner.type==='equipment')).toBe(true);
 expect(validateWorld(w)).toEqual([]);
 expect(serializeWorld(restored)).toBe(serializeWorld(w));
});

it('publishes blind smoke at impact, preserves it through save and dissipates it',()=>{
 const w=firingCamp(),shooter=w.pawns[0]!,target=w.pawns[2]!;
 w.piles=[];addMaterial(w,'weapon',1,{type:'equipment',pawnId:shooter.id},'smoke-launcher');
 expect(applyCommand(w,{type:'shoot',pawnIds:[shooter.id],targetId:target.id}).ok).toBe(true);
 advanceUntil(w,()=>!!w.blindSmoke402,36);
 const index=Number(Object.keys(w.blindSmoke402!)[0]),cell={x:index%w.width,z:Math.floor(index/w.width)};
 expect(blindSmokeOnLine402(w,cell,cell)).toBe(true);
 expect(target.health?.injuries??[]).toEqual([]);
 const saved=serializeWorld(w),copy=deserializeWorld(saved);
 expect(copy.blindSmoke402).toEqual(w.blindSmoke402);
 stepWorld(copy,7);
 expect(copy.blindSmoke402?.[index]).toBeLessThan(w.blindSmoke402![index]!);
});

it('keeps the triple rocket equipment through the salvo and consumes it on the third shot',()=>{
 const w=firingCamp(),shooter=w.pawns[0]!,target=w.pawns[2]!;
 w.piles=[];addMaterial(w,'weapon',1,{type:'equipment',pawnId:shooter.id},'triple-rocket-launcher');
 expect(applyCommand(w,{type:'shoot',pawnIds:[shooter.id],targetId:target.id}).ok).toBe(true);
 advanceUntil(w,()=>shooter.shooting?.stance?.phase==='cooldown',35);
 expect(shooter.shooting?.stance).toMatchObject({burst:{shotsLeft:2}});
 // The triple launcher continues its committed volley through newly blocked LOS.
 w.structures.push({id:w.nextId++,kind:'wall',x:shooter.x+3,z:shooter.z,orientation:0,footprint:'standard',material:'wood'});
 const copy=deserializeWorld(serializeWorld(w));
 stepWorld(w,4);stepWorld(copy,4);
 expect(w.piles.some(p=>p.item==='triple-rocket-launcher')).toBe(false);
 expect(serializeWorld(copy)).toBe(serializeWorld(w));
 expect(w.projectiles?.filter(p=>p.weaponItem==='triple-rocket-launcher').length).toBeGreaterThan(0);
});

it('makes the metal breach axe distinct from a mace and gives it the short Demolish verb',()=>{
 const w=firingCamp(),pawn=w.pawns[0]!,recipe=coreRecipe('Make_MeleeWeapon_BreachAxe')!;
 expect(recipe).toBe('make-breach-axe');
 const axe=smithingProduct267('make-breach-axe','steel');
 expect(axe).toBe('steel-breach-axe');
 expect(smithingUnits267('make-breach-axe','steel')).toBe(50);
 expect(smithingWorkTicks267('make-breach-axe','steel')).toBe(500);
 w.piles=[];addMaterial(w,'weapon',1,{type:'equipment',pawnId:pawn.id},axe);
 expect(meleeTools(w,pawn)).toEqual(expect.arrayContaining([expect.objectContaining({
   id:'steel-breach-axe-demolish',damage:7.5,cooldownCore:60,
 })]));
 expect(validateWorld(w)).toEqual([]);
});

it('reserves and consumes physical Core grenade materials at a native machining table',()=>{
 const w=deconstructionCamp(),pawn=w.pawns[0]!,recipe=coreRecipe('Make_Weapon_GrenadeFrag')!;
 pawn.skills.crafting={level:8,xp:0,dailyXp:0,passion:1};pawn.schedule.fill('work');
 w.structures.push({id:w.nextId++,kind:'wood-generator',x:12,z:8,orientation:0,footprint:'standard',material:'steel',
   power:newPowerState('wood-generator'),fuel:{...newBuildingFuel('wood-generator'),ticks:45_000,autoRefuel:false}});
 const table:Structure={id:w.nextId++,kind:'machining-table',x:16,z:8,orientation:0,footprint:'standard',material:'steel',
   power:newPowerState('machining-table'),bills:[]};
 w.structures.push(table);
 expect(applyCommand(w,{type:'bill-add',structureId:table.id,recipe}).ok).toBe(false);
 w.research={project:null,points:0,smithing:{points:researchCost('smithing'),completedAt:0},
   machining:{points:researchCost('machining'),completedAt:0}};
 addGroundMaterial(w,'steel',20,{x:8,z:10});
 addGroundMaterial(w,'chemfuel',80,{x:9,z:10});
 expect(applyCommand(w,{type:'bill-add',structureId:table.id,recipe}).ok).toBe(true);
 const keepWorking=()=>{pawn.rest=100;pawn.hunger=100;pawn.recreation.level=100;};
 advanceUntil(w,()=>w.piles.some(p=>p.gunWork?.recipe===recipe),200,keepWorking);
 expect(validateWorld(w)).toEqual([]);
 const work=w.piles.find(p=>p.gunWork?.recipe===recipe)!.gunWork!;
 expect(work.parts).toEqual(expect.arrayContaining([{item:'steel',quantity:20},{item:'chemfuel',quantity:80}]));
 advanceUntil(w,()=>w.piles.some(p=>p.item==='frag-grenades'),1700,keepWorking);
 expect(w.piles.some(p=>p.item==='steel'||p.item==='chemfuel')).toBe(false);
 expect(validateWorld(w)).toEqual([]);
});
