import {SCHEMA_VERSION} from '../src/sim/types.ts';
import {expect,it} from 'vitest';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {addGroundMaterial} from '../src/sim/materials.ts';
import {startFire} from '../src/sim/fire.ts';
import {activateFoamTurret406,newFoamTurret406} from '../src/sim/foam-turret-406.ts';
import {newBuildingFuel} from '../src/sim/fuel.ts';
import {constructionRecipe} from '../src/sim/construction-materials.ts';
import {powerDemand,newPowerState} from '../src/sim/power-rules.ts';
import {reconcilePower} from '../src/sim/power.ts';
import {researchParentProjects} from '../src/sim/research-prerequisites.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import type {Structure} from '../src/sim/types.ts';
import {medicalCamp} from './scenarios/health.ts';
import {fixturePower} from './scenarios/power.ts';
import {asOldSchema} from './scenarios/old-schema.ts';

function installation(){
  const w=medicalCamp(),p=w.pawns[0]!;
  w.structures=[];w.jobs=[];w.resources=[];
  w.tiles=w.tiles.map(t=>({...t,terrain:'grass'}));
  Object.assign(p,{x:10,z:10,state:'idle',path:[],hunger:100,rest:100});
  fixturePower(w,'wood-generator',7,10);
  const s:Structure={id:w.nextId++,kind:'foam-turret',x:11,z:10,orientation:0,footprint:'standard',material:'steel',
    foamTurret406:newFoamTurret406(),power:newPowerState('foam-turret'),fuel:newBuildingFuel('foam-turret')};
  w.structures.push(s);reconcilePower(w);
  for(let i=0;i<80&&!s.power!.on;i++)stepWorld(w);
  expect(s.power!.on).toBe(true);
  return {w,s,p};
}

it('admits a real build recipe, cost and research, and refuses a future building in 405',()=>{
  const empty=medicalCamp();
  const old=asOldSchema(serializeWorld(empty),405);
  expect(serializeWorld(deserializeWorld(old))).toBe(old.replace('"schemaVersion":405',`"schemaVersion":${SCHEMA_VERSION}`));
  const {w,s}=installation();
  expect(powerDemand(s)).toBe(80);
  s.material='plasteel';expect(validateWorld(w)).toEqual([]);
  expect(constructionRecipe({...s,material:'plasteel'}).ingredients).toEqual([
    {item:'steel',quantity:70},{item:'component',quantity:3},{item:'chemfuel',quantity:140},{item:'plasteel',quantity:30},
  ]);
  expect(researchParentProjects('foam-turret',406)).toEqual(['gun-turrets','firefoam']);
  expect(applyCommand(w,{type:'designate',kind:'foam-turret',x:18,z:18,material:'steel'}).ok).toBe(false);
  expect(()=>deserializeWorld(asOldSchema(serializeWorld(w),405))).toThrow(/405/);
});

it('requires a visible fire and local activation, then resumes a burst without spending fuel twice',()=>{
  const {w,p,s}=installation();
  expect(activateFoamTurret406(w,s)).toBe(false);
  const fire={x:19,z:10};addGroundMaterial(w,'wood',25,fire,'wood');expect(startFire(w,fire)).toBe(true);
  const result=applyCommand(w,{type:'firefoam-trigger',pawnId:p.id,structureId:s.id});
  expect(result.ok,result.reason).toBe(true);
  for(let i=0;i<80&&!s.foamTurret406!.burst;i++)stepWorld(w);
  expect(s.foamTurret406?.burst).toBeDefined();
  expect(s.fuel!.ticks).toBe(900);
  expect(validateWorld(w)).toEqual([]);
  const resumed=deserializeWorld(serializeWorld(w));
  for(let i=0;i<30;i++){stepWorld(w);stepWorld(resumed);}
  expect(serializeWorld(resumed)).toBe(serializeWorld(w));
  expect(s.foamTurret406?.burst).toBeUndefined();
  expect(w.fires!.items.some(f=>f.x===fire.x&&f.z===fire.z)).toBe(false);
  expect(w.filth!.items.some(f=>f.kind==='firefoam'&&f.x===fire.x&&f.z===fire.z)).toBe(true);
  expect(s.fuel?.ticks).toBe(900);
  expect(validateWorld(w)).toEqual([]);
});
