import {expect,test} from 'vitest';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {placeCollapsedRock256} from '../src/sim/collapsed-rocks-256.ts';
import {strikeMineable} from '../src/sim/mining.ts';
import {CORE_PICK_DAMAGE_SCHEMA_531} from '../src/sim/mining-rules.ts';
import {deserializeWorld,serializeWorld} from '../src/sim/serialization.ts';
import type {World} from '../src/sim/types.ts';
import {miningCamp} from './scenarios/mining.ts';
import {asNumberOnly,asOldSchema} from './scenarios/old-schema.ts';

test.each([['éboulis',40],['paroi lissée',40],['roche brute',80],['gisement',80]] as const)(
 'the first reserved stroke deals %s its exact damage at contact', (kind,damage)=>{
  const world=miningCamp(),pawn=world.pawns[0]!,cell={x:11,z:11};
  const index=cell.z*world.width+cell.x;
  if(kind==='éboulis')placeCollapsedRock256(world,index);
  else world.tiles[index]={terrain:'rock',stone:'granite',
    ...kind==='paroi lissée'?{smoothedWall367:true as const}:{},...kind==='gisement'?{ore:'steel' as const}:{}};
  expect(applyCommand(world,{type:'designate',kind:'mine',...cell}).ok).toBe(true);
  const order=world.jobs.find(j=>j.kind==='mine'&&j.x===cell.x&&j.z===cell.z)!;
  for(let n=0;n<80&&!world.tiles[index]!.miningDamage;n++)stepWorld(world);
  expect(order.reservedBy).toBe(pawn.id);
  expect(Math.max(Math.abs(pawn.x-cell.x),Math.abs(pawn.z-cell.z))).toBe(1);
  expect(world.tiles[index]!.miningDamage).toBe(damage);
  const saved=serializeWorld(world),reloaded=deserializeWorld(saved);
  expect(serializeWorld(reloaded)).toBe(saved);
  const historical=asOldSchema(saved,CORE_PICK_DAMAGE_SCHEMA_531-1);
  expect(serializeWorld(deserializeWorld(historical))).toBe(asNumberOnly(saved,CORE_PICK_DAMAGE_SCHEMA_531-1));
  const old=JSON.parse(historical) as World;
  expect(strikeMineable(old,old.pawns[0]!,cell)).toBe(false);
  expect(old.tiles[index]!.miningDamage).toBe(damage+80);
  stepWorld(world,25);stepWorld(reloaded,25);
  expect(serializeWorld(reloaded)).toBe(serializeWorld(world));
 });
