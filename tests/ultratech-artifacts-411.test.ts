import {describe,expect,it} from 'vitest';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {createMedicalRecord} from '../src/sim/injury-state.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {researchCost,researchUnlocked} from '../src/sim/research.ts';
import {deserializeWorld,serializeWorld} from '../src/sim/serialization.ts';
import {SCHEMA_VERSION} from '../src/sim/types.ts';
import type {UltratechArtifact411} from '../src/sim/ultratech-artifacts-411.ts';
import {medicalCamp} from './scenarios/health.ts';
import {asOldSchema} from './scenarios/old-schema.ts';

function fixture(item:UltratechArtifact411){
 const world=medicalCamp(),pawn=world.pawns[0]!;
 addMaterial(world,'artifact',1,{type:'ground',x:pawn.x+1,z:pawn.z},item);
 const pile=world.piles.find(p=>p.item===item)!;
 const use=()=>applyCommand(world,{type:'order-equipment',pawnId:pawn.id,itemId:pile.id,action:'use-artifact411',queue:false});
 return {world,pawn,pile,use};
}

describe('Core ultratech artifacts',()=>{
 it('finishes the actual research project after 100 Core ticks without a bench',()=>{
  const {world,pawn,pile,use}=fixture('techprof-subpersona-core');
  expect(use().ok).toBe(false);
  expect(applyCommand(world,{type:'research-project',project:'carpet-making'}).ok).toBe(true);
  expect(use().ok).toBe(true);
  for(let n=0;n<5;n++)stepWorld(world);
  expect(pawn.equipmentTask?.progress).toBe(50);
  expect(researchUnlocked(world,'carpet-making')).toBe(false);
  const restored=deserializeWorld(serializeWorld(world));
  for(let n=0;n<5;n++)stepWorld(restored);
  expect(restored.research?.carpetMaking).toEqual({points:researchCost('carpet-making'),completedAt:restored.tick});
  expect(restored.research?.project).toBeNull();
  expect(restored.piles.some(p=>p.id===pile.id)).toBe(false);
 });

 it('targets a permanent brain injury ahead of a missing limb and consumes a serum after 600 Core ticks',()=>{
  const {world,pawn,pile,use}=fixture('healer-mech-serum');
  const health=pawn.health=createMedicalRecord(world.tick);
  health.injuries.push({id:health.nextInjuryId++,part:'brain',kind:'gunshot',severity:2000,bornAt:world.tick,scar:{threshold:2000,pain:0}});
  health.missing.push({part:'left-hand',bornAt:world.tick,tended:true});
  expect(use().ok).toBe(true);
  stepWorld(world,59);
  expect(pawn.equipmentTask?.progress).toBe(590);
  expect(health.injuries).toHaveLength(1);
  const restored=deserializeWorld(serializeWorld(world));
  stepWorld(restored);
  expect(restored.piles.some(p=>p.id===pile.id)).toBe(false);
  expect(restored.pawns[0]?.health?.injuries).toEqual([]);
  expect(restored.pawns[0]?.health?.missing).toMatchObject([{part:'left-hand'}]);
 });

 it.each([408,409,410])('strips prospective items when preparing a valid schema %s fixture',version=>{
  const {world}=fixture('techprof-subpersona-core');
  const current=serializeWorld(world);
  const prospective=current.replace(`"schemaVersion":${SCHEMA_VERSION}`,`"schemaVersion":${version}`);
  expect(()=>deserializeWorld(prospective)).toThrow(/Invalid (historical|version)/);
  const old=asOldSchema(current,version),next=deserializeWorld(old);
  expect(next.schemaVersion).toBe(SCHEMA_VERSION);
  expect(next.piles.some(p=>p.item==='techprof-subpersona-core')).toBe(false);
  if(version===410)expect(serializeWorld(next)).toBe(JSON.stringify({...JSON.parse(old),schemaVersion:SCHEMA_VERSION}));
 });
});
