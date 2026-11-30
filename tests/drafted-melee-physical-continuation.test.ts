import {expect,test} from 'vitest';
import {applyCommand,advanceWorldCore297} from '../src/sim/engine.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {processMelee} from '../src/sim/melee.ts';
import {blockedCells} from '../src/sim/pathfinding.ts';
import {LightEnvironmentCache} from '../src/sim/light-environment.ts';
import {validateWorld} from '../src/sim/serialization.ts';
import {medicalCamp} from './scenarios/health.ts';

function orderedApproach(targetX:number,needsRoute=false){
  const world=medicalCamp(2);
  const attacker=world.pawns[0]!,target=world.pawns[1]!;
  Object.assign(attacker,{x:12,z:16});
  Object.assign(target,{x:targetX,z:16});
  expect(applyCommand(world,{type:'draft',pawnIds:[attacker.id,target.id],enabled:true}).ok).toBe(true);
  expect(applyCommand(world,{type:'melee',pawnIds:[attacker.id],targetId:target.id}).ok).toBe(true);
  // Declare an ordered attack with no cached approach before its first step.
  if(needsRoute)attacker.path=[];
  const budget={remaining:1,pairs:32768},light=new LightEnvironmentCache();
  processMelee(world,attacker,()=>blockedCells(world),budget,()=>light.read(world));
  return {world,attacker,target};
}

test('an ordered melee approach starts its next edge before the next military decision',()=>{
  const {world,attacker,target}=orderedApproach(20);
  const first=attacker.motion,next=attacker.path[0];
  expect(first).toBeDefined();expect(next).toBeDefined();
  expect(attacker.draft?.target).toBeNull();
  const arrived=Math.ceil(first!.end*10);
  expect(arrived%10).not.toBe(0);
  for(let core=effectiveCore297(world);core<arrived;core++)advanceWorldCore297(world);
  expect(effectiveCore297(world)).toBe(arrived);
  expect(attacker.motion?.from).toEqual(first!.to);
  expect(attacker.motion?.to).toEqual(next);
  expect(attacker.motion!.start-first!.end).toBeLessThanOrEqual(.1);
  expect(attacker.melee?.order?.targetId).toBe(target.id);
  expect(validateWorld(world)).toEqual([]);
});

test('physical consumption of a successful melee route releases its search cooldown',()=>{
  const {world,attacker,target}=orderedApproach(16,true);
  expect(attacker.path).toHaveLength(2);
  expect(attacker.planCooldown).toBe(20);
  for(let core=0;core<60&&attacker.path.length;core++)advanceWorldCore297(world);
  expect(attacker.path).toHaveLength(0);
  expect(effectiveCore297(world)%10).not.toBe(0);
  expect(attacker.motion?.to).toEqual({x:target.x-1,z:target.z});
  expect(attacker.melee?.order?.targetId).toBe(target.id);
  expect(attacker.planCooldown).toBe(0);
  expect(validateWorld(world)).toEqual([]);
});
