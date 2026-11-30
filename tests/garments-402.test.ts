import {expect,it} from 'vitest';
import {applyCommand,validateWorld} from '../src/sim/index.ts';
import {addGroundMaterial,addMaterial} from '../src/sim/materials.ts';
import {APPAREL} from '../src/sim/apparel-definitions.ts';
import {coreRecipe} from '../src/import/rimworld/convert-production.ts';
import {newCookingBill,validBillSettings} from '../src/sim/cooking-bills.ts';
import {stationAccepts} from '../src/sim/production-recipes.ts';
import {equippedMedicalStatus402} from '../src/sim/health-rules.ts';
import {createMedicalRecord} from '../src/sim/injury-state.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {advanceUntil} from './scenarios/machining-v101.ts';
import type {Structure} from '../src/sim/types.ts';

it('makes a war veil at a craft spot and a robe at a tailor bench',()=>{
 const w=deconstructionCamp(),pawn=w.pawns[0]!;
 const spot:Structure={id:w.nextId++,kind:'crafting-spot',x:13,z:8,orientation:0,footprint:'standard',bills:[]};
 const bench:Structure={id:w.nextId++,kind:'tailor-bench',x:17,z:8,orientation:0,footprint:'standard',material:'wood',bills:[]};
 w.structures.push(spot,bench);
 pawn.skills.crafting={level:10,xp:0,dailyXp:0,passion:1};pawn.schedule.fill('work');
 addGroundMaterial(w,'textile',75,{x:8,z:10},'cloth');
 addGroundMaterial(w,'textile',25,{x:9,z:10},'cloth');
 const veil=coreRecipe('Make_Apparel_WarVeil')!,robe=coreRecipe('Make_Apparel_Robe')!;
 expect([veil,robe]).toEqual(['war-veil','robe']);
 expect(stationAccepts(spot,robe)).toBe(false);
 expect(applyCommand(w,{type:'bill-add',structureId:spot.id,recipe:veil}).ok).toBe(true);
 expect(applyCommand(w,{type:'bill-add',structureId:bench.id,recipe:robe}).ok).toBe(true);
 const keepWorking=()=>{pawn.rest=100;pawn.hunger=100;pawn.recreation.level=100;};
 advanceUntil(w,()=>w.piles.some(p=>p.item==='cloth-war-veil')&&w.piles.some(p=>p.item==='cloth-robe'),1900,keepWorking);
 expect(w.piles.some(p=>p.item==='cloth')).toBe(false);
 expect(APPAREL['cloth-war-veil'].coverage.parts).toContain('left-eye');
 expect(APPAREL['cloth-robe'].coverage.parts).toContain('left-leg');
 expect(validateWorld(w)).toEqual([]);
});

it('applies the war veil pain threshold only to its wearer',()=>{
 const w=deconstructionCamp(),pawn=w.pawns[0]!;
 pawn.health={...createMedicalRecord(w.tick),wimp362:true,nextInjuryId:2,
   injuries:[{id:1,part:'torso',kind:'bruise',severity:25_600,bornAt:w.tick}]};
 expect(equippedMedicalStatus402(w,pawn)).toBe('downed');
 addMaterial(w,'apparel',1,{type:'apparel',pawnId:pawn.id},'cloth-war-veil');
 expect(equippedMedicalStatus402(w,pawn)).toBe('mobile');
});

it('preserves old apparel burning filters through the number-only transition',()=>{
 const bill=newCookingBill(1,'burn-apparel',401);
 expect(bill.filters).not.toHaveProperty('cloth-war-veil');
 expect(validBillSettings(bill,'burn-apparel',401)).toBe(true);
 expect(validBillSettings(bill,'burn-apparel',402)).toBe(true);
 expect(validBillSettings({...bill,filters:{...bill.filters,'cloth-war-veil':true}},'burn-apparel',401)).toBe(false);
});
