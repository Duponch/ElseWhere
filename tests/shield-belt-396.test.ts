import {expect,test} from 'vitest';
import {applyCommand,deserializeWorld,serializeWorld,stepWorld,validateWorld} from '../src/sim/index.ts';
import {damageUnarmoredPawnWithBullet} from '../src/sim/bullet-damage.ts';
import {createBulletFlight} from '../src/sim/bullet-flight.ts';
import {newCorePathBudget297} from '../src/sim/core-path-budget-297.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {advanceWorldCore297} from '../src/sim/engine.ts';
import {validFlakIngredients} from '../src/sim/machining.ts';
import {addGroundMaterial,addMaterial,transferPile} from '../src/sim/materials.ts';
import {newPowerState} from '../src/sim/power-rules.ts';
import {registerWorldProjectile} from '../src/sim/projectile-system.ts';
import {productionWorkTotal} from '../src/sim/production-recipes.ts';
import {researchCost,selectResearch} from '../src/sim/research.ts';
import {receiveShieldHit396,shieldBubbleEnergy396,wornShield396} from '../src/sim/shield-belt-396.ts';
import {maxShieldEnergy396,projectedShield396,shieldRechargePerTick396} from '../src/sim/shield-belt-content-396.ts';
import {shootingQueries,shotPlan} from '../src/sim/shooting.ts';
import {tradeCatalogueEntry} from '../src/sim/trade-catalogue.ts';
import type {Structure,World} from '../src/sim/types.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {createMachiningFixture} from './scenarios/machining-v101.ts';
import {asOldSchema,numberOnlyWorld} from './scenarios/old-schema.ts';

function advance(world:World,done:()=>boolean,limit:number):void {
  for(let i=0;i<limit&&!done();i++){
    for(const pawn of world.pawns){pawn.hunger=100;pawn.rest=100;pawn.recreation.level=100;}
    stepWorld(world);
  }
  expect(done()).toBe(true);
}

function giveBelt(world:World,pawnId:number) {
  addMaterial(world,'apparel',1,{type:'apparel',pawnId},'shield-belt');
  return wornShield396(world,world.pawns.find(p=>p.id===pawnId)!)!;
}

function jumpTicks(world:World,ticks:number):void {
  world.tick+=ticks;
  world.corePathBudget297=newCorePathBudget297(world.tick);
  world.deterioration!.lastTick=world.tick;
}

test('crafts and equips the shield in a native colony with the Core ingredients and prerequisites',()=>{
  const {world,pawn}=createMachiningFixture();
  jumpTicks(world,0);
  pawn.schedule.fill('work');
  pawn.skills.crafting!.level=12;
  const research=world.research!;
  expect(selectResearch(world,'shield-belts').ok).toBe(false);
  research.points=researchCost('complex-clothing');research.completedAt=world.tick;
  research.electricity={points:researchCost('electricity'),completedAt:world.tick};
  research.passiveCooler={points:0};
  research.microelectronics={points:researchCost('microelectronics'),completedAt:world.tick};
  research.machining={points:researchCost('machining'),completedAt:world.tick};
  expect(selectResearch(world,'shield-belts').ok).toBe(true);
  const bench:Structure={id:world.nextId++,kind:'machining-table',x:15,z:8,orientation:0,footprint:'standard',material:'steel',power:newPowerState('machining-table'),bills:[]};
  world.structures.push(bench);
  expect(applyCommand(world,{type:'bill-add',structureId:bench.id,recipe:'make-shield-belt'}).ok).toBe(false);
  research.shieldBelts={points:researchCost('shield-belts'),completedAt:world.tick};
  research.project=null;
  expect(applyCommand(world,{type:'bill-add',structureId:bench.id,recipe:'make-shield-belt'}).ok).toBe(true);
  bench.bills![0]!.mode='times';bench.bills![0]!.target=1;
  addGroundMaterial(world,'steel',50,{x:9,z:12});
  addGroundMaterial(world,'plasteel',20,{x:8,z:13},'plasteel');
  addGroundMaterial(world,'component',2,{x:9,z:13},'component');
  const unfinished=()=>world.piles.find(p=>p.flakWork?.recipe==='make-shield-belt');
  advance(world,()=>!!unfinished()?.flakWork?.progress,2000);
  expect(validFlakIngredients('make-shield-belt',unfinished()!.flakWork!.parts)).toBe(true);
  expect(productionWorkTotal('make-shield-belt')).toBe(14_000_000);
  expect(tradeCatalogueEntry('shield-belt')?.baseMarketValue).toBeCloseTo(389.4);
  const product=()=>world.piles.find(p=>p.item==='shield-belt');
  advance(world,()=>product()?.owner.type==='ground',4000);
  expect(applyCommand(world,{type:'order-equipment',pawnId:pawn.id,itemId:product()!.id,action:'wear',queue:false}).ok).toBe(true);
  advance(world,()=>wornShield396(world,pawn)?.id===product()?.id,400);
  expect(validateWorld(world)).toEqual([]);
  expect(deserializeWorld(serializeWorld(world))).toEqual(world);
});

test('absorbs bullets including the breaking shot, bypasses armor on an absorb, and blocks firing while broken',()=>{
  const world=deconstructionCamp(2),[pawn,target]=world.pawns;
  const belt=giveBelt(world,pawn!.id);
  jumpTicks(world,60);
  const core=effectiveCore297(world),before=pawn!.health;
  expect(projectedShield396(belt.apparel!.shield396!,'normal',core).energy).toBe(maxShieldEnergy396('normal'));
  expect(damageUnarmoredPawnWithBullet(world,pawn!,{damage:20})).toBeNull();
  expect(pawn!.health).toBe(before);
  expect(shieldBubbleEnergy396(pawn!,belt,core)).toBeCloseTo(.44);
  expect(damageUnarmoredPawnWithBullet(world,pawn!,{damage:20})).toBeNull();
  expect(belt.apparel!.shield396!.resetTicks).toBe(3200);
  expect(shieldBubbleEnergy396(pawn!,belt,core)).toBeUndefined();
  expect(damageUnarmoredPawnWithBullet(world,pawn!,{damage:3})).not.toBeNull();
  expect(applyCommand(world,{type:'draft',pawnIds:[pawn!.id],enabled:true}).ok).toBe(true);
  expect(shotPlan(world,pawn!,target!.id,shootingQueries(world))).toMatchObject({reason:expect.stringMatching(/ceinture/)});
});

test('EMP, exact reset boundary and quality recharge survive drop, re-equip and loading',()=>{
  const world=deconstructionCamp(),pawn=world.pawns[0]!;
  const belt=giveBelt(world,pawn.id);
  belt.apparel!.quality='good';
  jumpTicks(world,30);
  expect(receiveShieldHit396(world,pawn,10,'emp')).toBe('emp-break');
  jumpTicks(world,100);
  expect(transferPile(world,belt,{type:'ground',x:pawn.x,z:pawn.z})).toBe(true);
  expect(belt.apparel!.shield396).toEqual({energy:0,resetTicks:2200});
  jumpTicks(world,350);
  expect(transferPile(world,belt,{type:'apparel',pawnId:pawn.id})).toBe(true);
  const loaded=deserializeWorld(serializeWorld(world)),saved=loaded.piles.find(p=>p.id===belt.id)!.apparel!.shield396!;
  const core=effectiveCore297(world)+2200;
  expect(projectedShield396(saved,'good',core-1)).toEqual({energy:0,resetTicks:1});
  expect(projectedShield396(saved,'good',core)).toEqual({energy:Math.fround(.2),resetTicks:0});
  expect(projectedShield396(saved,'good',core+1).energy).toBe(Math.fround(Math.fround(.2)+shieldRechargePerTick396('good')));
  expect(receiveShieldHit396(world,pawn,100,'blast',core)).toBe('absorbed');
});

test('validates 395 before changing the version number and rejects 396 gear in 395',()=>{
  const world=deconstructionCamp();
  const old=asOldSchema(serializeWorld(world),395);
  expect(deserializeWorld(old)).toEqual(numberOnlyWorld(JSON.parse(old)));
  addGroundMaterial(world,'apparel',1,world.pawns[0]!,'shield-belt');
  expect(()=>deserializeWorld(asOldSchema(serializeWorld(world),395))).toThrow(/historical|version395/);
});

test('the real EMP projectile passes through flesh and shuts down a shield on the wave',()=>{
  const world=deconstructionCamp(2),[launcher,target]=world.pawns;
  launcher!.x-=3;
  jumpTicks(world,60);
  const belt=giveBelt(world,target!.id),center={x:target!.x+.5,z:target!.z+.5};
  const before=structuredClone(target!.health),core=effectiveCore297(world);
  const flight=createBulletFlight({launcherKey:`pawn:${launcher!.id}`,equipmentKey:'pile:1',intendedKey:`pawn:${target!.id}`,usedKey:`pawn:${target!.id}`,
    flags:7,preventFriendlyFire:false,origin:{x:center.x-.2,z:center.z},destination:center,speedPerCoreTick:.4});
  const projectile=registerWorldProjectile(world,flight,'normal',{friendlyPawnIds:[],friendlyFireFactor:1},world.rng,core,'emp-launcher');
  for(let i=0;i<7&&!belt.apparel!.shield396!.resetTicks;i++)advanceWorldCore297(world);
  expect(projectile.arrival?.kind).toBe('impact');
  expect(belt.apparel!.shield396!.resetTicks).toBe(3200);
  expect(target!.health).toEqual(before);
});
