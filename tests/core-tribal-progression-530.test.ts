import {expect,test} from 'vitest';
import {applyCommand,canDesignate,stepWorld} from '../src/sim/engine.ts';
import {CORE_TRIBAL_PROGRESSION_SCHEMA_530} from '../src/sim/core-progression-530.ts';
import {furnitureResearchAt} from '../src/sim/furniture-stats.ts';
import {addGroundMaterial,refreshStock} from '../src/sim/materials.ts';
import {projectProgress,researchCost,researchPrerequisite,type ResearchProject} from '../src/sim/research.ts';
import {researchPrerequisitesAt} from '../src/sim/research-prerequisites.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import type {World} from '../src/sim/types.ts';
import {architectAvailabilityKey,architectToolAvailable} from '../src/ui/architect-availability.ts';
import {medicalCamp} from './scenarios/health.ts';
import {asNumberOnly,asOldSchema} from './scenarios/old-schema.ts';
import {fixtureBuilding} from './scenarios/deconstruction.ts';
import {crashlandedProfile} from '../src/sim/game-profile.ts';
import {enableCassandraRaids} from '../src/sim/cassandra-raids.ts';
import {adoptFluIncidents} from '../src/sim/flu-incidents.ts';
import {adoptMiscIncidents} from '../src/sim/cassandra-misc.ts';
import {adoptColonyEconomy} from '../src/sim/colony-economy.ts';

function camp():World {
  const world=medicalCamp();
  world.scenario={id:'lost-tribe',revision:1,landing:{x:16,z:16}};
  world.gameProfile=crashlandedProfile();enableCassandraRaids(world,true);
  adoptFluIncidents(world);adoptMiscIncidents(world);adoptColonyEconomy(world);
  world.research={project:null,points:0,electricity:{points:0}};
  complete(world,'passive-cooler');
  return world;
}
function complete(world:World,project:ResearchProject):void {
  Object.assign(projectProgress(world.research!,project),{points:researchCost(project),completedAt:0});
}

test('a bed requires Core furniture research while a ground spot and bedroll remain available',()=>{
  const world=camp(),command={type:'designate' as const,kind:'bed' as const,x:10,z:10,material:'wood' as const};
  const lockedKey=architectAvailabilityKey(world),saved=serializeWorld(world);
  expect(furnitureResearchAt('bed',world)).toBe('complex-furniture');
  expect(architectToolAvailable(world,'bed')).toBe(false);
  expect(applyCommand(world,command)).toMatchObject({ok:false,reason:'Recherchez Mobilier complexe pour construire ce meuble.'});
  expect(serializeWorld(world)).toBe(saved);
  expect(canDesignate(world,{...command,kind:'sleeping-spot',material:undefined}).ok).toBe(true);
  expect(canDesignate(world,{...command,kind:'bedroll',material:'cloth'}).ok).toBe(true);
  expect(architectToolAvailable(world,'sleeping-spot')).toBe(true);
  expect(architectToolAvailable(world,'bedroll')).toBe(true);
  const prototype=medicalCamp();
  expect(architectToolAvailable(prototype,'bed')).toBe(true);
  expect(canDesignate(prototype,command).ok).toBe(true);
  // A minified bed is already built. Core's installation order has no
  // research requirement for manufacturing that furniture again.
  expect(canDesignate(world,command,true).ok).toBe(true);
  complete(world,'complex-furniture');
  expect(architectAvailabilityKey(world)).not.toBe(lockedKey);
  expect(architectToolAvailable(world,'bed')).toBe(true);
  expect(applyCommand(world,command).ok).toBe(true);
});

test('research opens the bed order and the actual worker delivers and finishes its frame',()=>{
  const world=camp(),pawn=world.pawns[0]!;
  complete(world,'complex-furniture');
  pawn.priorities.haul=1;pawn.priorities.build=1;
  addGroundMaterial(world,'wood',45,{x:pawn.x+1,z:pawn.z},'wood');refreshStock(world);
  const position={x:pawn.x+2,z:pawn.z};
  expect(applyCommand(world,{type:'designate',kind:'bed',...position,material:'wood'}).ok).toBe(true);
  const jobId=world.jobs.at(-1)!.id;
  for(let ticks=0;ticks<1800&&!world.piles.some(pile=>pile.owner.type==='job'&&pile.owner.jobId===jobId);ticks++)stepWorld(world);
  const frame=world.jobs.find(job=>job.id===jobId)!;
  expect(frame.construction).toBe('frame');
  expect(world.piles.filter(pile=>pile.owner.type==='job'&&pile.owner.jobId===jobId).map(pile=>[pile.item,pile.quantity])).toEqual([['wood',45]]);
  const saved=serializeWorld(world),copy=deserializeWorld(saved);
  expect(serializeWorld(copy)).toBe(saved);
  for(let ticks=0;ticks<1800&&world.jobs.some(job=>job.id===jobId);ticks++){stepWorld(world);stepWorld(copy);}
  expect(world.jobs.some(job=>job.id===jobId)).toBe(false);
  expect(world.structures.find(building=>building.kind==='bed')).toMatchObject({...position,material:'wood'});
  expect(world.piles.some(pile=>pile.item==='wood')).toBe(false);
  expect(serializeWorld(copy)).toBe(serializeWorld(world));
  expect(validateWorld(world)).toEqual([]);
},60000);

test('survival research needs nutrient paste and the hospital checks visible then hidden Core prerequisites',()=>{
  const world=camp();
  expect(researchPrerequisitesAt('packaged-survival-meals',world.schemaVersion)).toEqual({visible:['nutrient-paste'],hidden:[]});
  expect(researchPrerequisite(world,'packaged-survival-meals')).toBe('Pâte nutritive');
  expect(applyCommand(world,{type:'research-project',project:'packaged-survival-meals'})).toMatchObject({ok:false,reason:'Recherchez Pâte nutritive d’abord.'});
  complete(world,'electricity');complete(world,'nutrient-paste');
  expect(researchPrerequisite(world,'packaged-survival-meals')).toBeUndefined();
  expect(applyCommand(world,{type:'research-project',project:'packaged-survival-meals'}).ok).toBe(true);
  expect(researchPrerequisite(world,'hospital-bed')).toBe('Microélectronique');
  complete(world,'microelectronics');
  expect(researchPrerequisite(world,'hospital-bed')).toBe('Matériaux stériles');
  expect(applyCommand(world,{type:'research-project',project:'hospital-bed'})).toMatchObject({ok:false,reason:'Recherchez Matériaux stériles d’abord.'});
  complete(world,'sterile-materials');
  expect(researchPrerequisite(world,'hospital-bed')).toBe('Mobilier complexe');
  complete(world,'complex-furniture');
  expect(researchPrerequisite(world,'hospital-bed')).toBeUndefined();
  expect(applyCommand(world,{type:'research-project',project:'hospital-bed'}).ok).toBe(true);
});

test('historical construction and research stay valid before the number-only migration',()=>{
  const world=camp(),previous=CORE_TRIBAL_PROGRESSION_SCHEMA_530-1;
  complete(world,'complex-furniture');complete(world,'electricity');complete(world,'microelectronics');
  expect(applyCommand(world,{type:'designate',kind:'bed',x:10,z:10,material:'wood'}).ok).toBe(true);
  Object.assign(fixtureBuilding(world,'bed',8,8),{material:'wood'});
  delete world.research!.complexFurniture;
  complete(world,'packaged-survival-meals');
  const saved=serializeWorld(world),historical=asOldSchema(saved,previous),old=JSON.parse(historical) as World;
  expect(furnitureResearchAt('bed',old)).toBeNull();
  expect(canDesignate(old,{type:'designate',kind:'bed',x:12,z:10,material:'wood'}).ok).toBe(true);
  expect(researchPrerequisite(old,'packaged-survival-meals')).toBeUndefined();
  complete(old,'complex-furniture');
  expect(researchPrerequisite(old,'hospital-bed')).toBeUndefined();
  const migrated=deserializeWorld(historical);
  expect(serializeWorld(migrated)).toBe(asNumberOnly(saved,previous));
  expect(migrated.structures.find(building=>building.kind==='bed')).toMatchObject({x:8,z:8});
  expect(migrated.jobs.find(job=>job.kind==='bed')).toBeDefined();
  expect(migrated.research!.packagedSurvivalMeals).toEqual(world.research!.packagedSurvivalMeals);
  expect(validateWorld(migrated)).toEqual([]);
});

test('historical hospital progress keeps its exact saved ownership without gaining sterile materials',()=>{
  const world=camp(),previous=CORE_TRIBAL_PROGRESSION_SCHEMA_530-1;
  complete(world,'electricity');complete(world,'microelectronics');complete(world,'complex-furniture');
  world.research!.hospitalBed={points:123};world.research!.project='hospital-bed';
  const saved=serializeWorld(world),historical=asOldSchema(saved,previous),migrated=deserializeWorld(historical);
  expect(serializeWorld(migrated)).toBe(asNumberOnly(saved,previous));
  expect(migrated.research!.hospitalBed).toEqual({points:123});
  expect(migrated.research!.sterileMaterials).toBeUndefined();
  expect(researchPrerequisite(migrated,'hospital-bed')).toBe('Matériaux stériles');
  expect(validateWorld(migrated)).toEqual([]);
});
