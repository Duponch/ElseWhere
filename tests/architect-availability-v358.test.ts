import {initializeSnowSurface} from '../src/sim/snow-surface';
import { expect,test } from 'vitest';
import { canDesignate } from '../src/sim/engine';
import { isBuildableFloor } from '../src/sim/flooring';
import { projectProgress,researchCost,type ResearchProject } from '../src/sim/research';
import type { CommandResult,DesignateCommand,JobKind,World } from '../src/sim/types';
import { architectAvailabilityKey,architectToolAvailable } from '../src/ui/architect-availability';
import { placementMaterial } from '../src/ui/construction-controls';
import type {Tool} from '../src/ui/layout';
import {toolDefinitions} from '../src/ui3d/native-catalog.ts';
import { researchProjects } from '../src/ui/research-projects';
import { deconstructionCamp,fixtureBuilding } from './scenarios/deconstruction';
import { watermillWaterCells414 } from '../src/sim/watermill-content-414';

const constructionTools=toolDefinitions.filter(tool=>tool.category!=='orders'&&tool.category!=='zones');
// Core hides these two build designators above the Neolithic tech level.
const tribeOnly=new Set<Tool>(['hoopstone-ring','game-of-ur-board']);

function complete(world:World,project:ResearchProject,at=0):void {
  world.research??={project:null,points:0};
  Object.assign(projectProgress(world.research,project),{points:researchCost(project),completedAt:at});
}
function camp(allResearch=false):World {
  const world=deconstructionCamp(0);world.research={project:null,points:0,electricity:{points:0},passiveCooler:{points:0}};
  if(world.roofing)world.roofing.constructed=[];
  if(allResearch)for(const project of researchProjects)complete(world,project.id);
  return world;
}
/** A fresh empty site per query. Hopper is physically adjacent to its real
 * dispenser; removing a floor starts with an existing wooden surface. */
function command(world:World,tool:Tool):DesignateCommand {
  world.structures=[];world.jobs=[];
  world.tiles[8*world.width+8]={terrain:'grass'};
  world.tiles[12*world.width+12]={terrain:'grass'};
  if(tool==='smooth-floor'||tool==='smooth-wall'){
    world.tiles[12*world.width+12]={terrain:tool==='smooth-floor'?'rough-stone':'rock',stone:'granite'};
    return {type:'designate',kind:tool,x:12,z:12,orientation:0};
  }
  if(tool==='ship-cryptosleep-casket')
    Object.assign(fixtureBuilding(world,'ship-beam',8,7),{material:'steel',orientation:1});
  if(tool==='transport-pod')
    Object.assign(fixtureBuilding(world,'pod-launcher',9,8),{material:'steel'});
  if(tool==='wall-lamp'||tool==='wall-torch')
    Object.assign(fixtureBuilding(world,'wall',8,9),{material:'wood'});
  if(tool==='build-bridge'||tool==='remove-bridge'||tool==='waterproof-conduit')world.tiles[8*world.width+8]={terrain:'marsh',...(tool==='remove-bridge'?{bridge:true}:{})};
  if(tool==='hopper')Object.assign(fixtureBuilding(world,'nutrient-paste-dispenser',10,8),{material:'steel',power:{on:true,parentId:null}});
  if(tool==='remove-floor')world.tiles[8*world.width+8]!.floor='wood-planks';
  if(isBuildableFloor(tool))return {type:'designate',kind:'lay-floor',floor:tool,x:8,z:8,orientation:0};
  // The current selection starts with sheep wool. The historical bedroll
  // designator was already available with cloth before that textile arrived.
  const material=tool==='bedroll'&&world.schemaVersion<454?'cloth':placementMaterial(tool,'wood');
  return {type:'designate',kind:tool as JobKind,x:8,z:8,orientation:0,...material?{material}:{}};
}
function engineAdmission(world:World,tool:Tool):CommandResult {
  if(tool==='geothermal-generator'){
    // Declared isolated admission site, matching V440's fixed natural anchor.
    // This does not claim geographic generation or a constructed generator.
    const site=world.site,geysers=world.geysers,nextId=world.nextId;
    world.site={revision:3,tileId:0,mapSeed:world.seed,biome:'temperate-forest',hilliness:'flat',river:'none',stones:['granite','slate'],coastAngle:null,mutatorCode:0};
    world.geysers={revision:1,atTick:world.tick,items:[{id:world.nextId++,x:10,z:10,ticksUntilSpray:500,sprayTicksLeft:0}]};
    try{return canDesignate(world,command(world,tool));}
    finally{if(site)world.site=site;else delete world.site;if(geysers)world.geysers=geysers;else delete world.geysers;world.nextId=nextId;}
  }
  if(tool==='watermill-generator'){
    // Declared shallow river under the five wheel cells, restored after the query.
    const cells=watermillWaterCells414({x:8,z:8,orientation:0}),saved=cells.map(c=>world.tiles[c.z*world.width+c.x]);
    for(const c of cells)world.tiles[c.z*world.width+c.x]={terrain:'river-shallow'};
    try{return canDesignate(world,command(world,tool));}
    finally{cells.forEach((c,i)=>{world.tiles[c.z*world.width+c.x]=saved[i]!;});}
  }
  return canDesignate(world,command(world,tool));
}
function freeze(value:unknown,seen=new WeakSet<object>()):void {
  if(!value||typeof value!=='object'||seen.has(value))return;
  seen.add(value);for(const child of Object.values(value))freeze(child,seen);Object.freeze(value);
}

test('V358 complete catalogue agrees with physical command research gates on admissible sites',()=>{
  expect(new Set(toolDefinitions.map(tool=>tool.id)).size).toBe(toolDefinitions.length);
  const locked=camp(),known=camp(true),hidden:Tool[]=[];
  for(const tool of constructionTools){
    const initial=engineAdmission(locked,tool.id).ok,completed=engineAdmission(known,tool.id);
    expect(completed.ok,`${tool.id}: ${completed.reason??'fixture must admit the unlocked command'}`).toBe(true);
    const availableToThisColony=!tribeOnly.has(tool.id);
    expect(architectToolAvailable(locked,tool.id),tool.id).toBe(initial&&availableToThisColony);
    expect(architectToolAvailable(known,tool.id),tool.id).toBe(completed.ok&&availableToThisColony);
    if(!initial||!availableToThisColony)hidden.push(tool.id);
  }
  expect(hidden).toContain('vent');
  expect(hidden).toEqual(constructionTools.filter(tool=>!architectToolAvailable(locked,tool.id)).map(tool=>tool.id));
});

test('V358 each completed project unlocks exactly its real construction commands, not its prerequisites',()=>{
  const locked=camp();
  for(const project of researchProjects){
    const known=camp();complete(known,project.id);
    for(const tool of constructionTools)
      expect(architectToolAvailable(known,tool.id),`${project.id} / ${tool.id}`).toBe(engineAdmission(known,tool.id).ok&&!tribeOnly.has(tool.id));
    const changed=constructionTools.some(tool=>architectToolAvailable(known,tool.id)!==architectToolAvailable(locked,tool.id));
    expect(architectAvailabilityKey(known)!==architectAvailabilityKey(locked),project.id).toBe(changed);
  }
});

test('V358 selecting a project and accumulating its entire cost never unlocks it without completion',()=>{
  const world=camp(),key=architectAvailabilityKey(world),initial=toolDefinitions.map(tool=>architectToolAvailable(world,tool.id));
  for(const project of researchProjects){
    world.research!.project=project.id;
    Object.assign(projectProgress(world.research!,project.id),{points:researchCost(project.id)});
    expect(architectAvailabilityKey(world),project.id).toBe(key);
    expect(toolDefinitions.map(tool=>architectToolAvailable(world,tool.id)),project.id).toEqual(initial);
  }
});

test('V358 zero completion dates are real unlocks and date changes do not churn the catalogue key',()=>{
  const world=camp(),before=architectAvailabilityKey(world);complete(world,'complex-clothing',0);
  expect(architectToolAvailable(world,'tailor-bench')).toBe(true);
  expect(architectAvailabilityKey(world)).not.toBe(before);
  const key=architectAvailabilityKey(world);world.research!.completedAt=12345;
  expect(architectAvailabilityKey(world)).toBe(key);
  world.research!.project=null;world.research!.points++;
  expect(architectAvailabilityKey(world)).toBe(key);
});

test('V358 historical format boundaries agree with command and canonical-material admission',()=>{
  const world=camp(true);
  // Before and at every current construction-format boundary; these worlds
  // test pure admission, not adoption of impossible future records in a save.
  const epochs=[1,39,40,41,42,72,73,74,75,83,84,85,86,87,88,89,90,100,101,103,104,118,119,121,122,123,142,143,176,177,186,187,188,189,190,192,193,202,203,205,206,210,211,214,215,216,217,218,220,221,222,223,224,225,226,228,229,231,232,236,246,247,248,249,255,256];
  for(const schemaVersion of epochs){
    Object.assign(world,{schemaVersion});
    for(const tool of constructionTools)
      expect(architectToolAvailable(world,tool.id),`${schemaVersion} / ${tool.id}`).toBe(engineAdmission(world,tool.id).ok);
  }
  const latest=architectAvailabilityKey(world);Object.assign(world,{schemaVersion:235});
  expect(architectAvailabilityKey(world)).not.toBe(latest);
});

test('V358 preserved adaptations and all order/zone tools remain available without research',()=>{
  const world=camp();
  for(const id of ['snow-clear','remove-snow-clear'] as const)expect(architectToolAvailable(world,id)).toBe(false);
  initializeSnowSurface(world);
  for(const id of ['bed','table','table-square','table-long','stool','research-bench'] as const)
    expect(architectToolAvailable(world,id),id).toBe(true);
  // Schema 584: TableStonecutter needs Stonecutting research, as in Core.
  expect(architectToolAvailable(world,'stonecutter')).toBe(false);complete(world,'stonecutting');expect(architectToolAvailable(world,'stonecutter')).toBe(true);
  const electrical=['chemfuel-generator','electric-crematorium','electric-smelter'] as const;
  for(const id of electrical)expect(architectToolAvailable(world,id),id).toBe(false);
  complete(world,'electricity');
  for(const id of electrical)expect(architectToolAvailable(world,id),id).toBe(true);
  for(const tool of toolDefinitions.filter(tool=>tool.category==='orders'||tool.category==='zones'))
    expect(architectToolAvailable(world,tool.id),tool.id).toBe(true);
  for(const id of ['install','replant-tree','allowed-expand','allowed-shrink'] as const)
    expect(architectToolAvailable(world,id),id).toBe(true);
  expect(architectToolAvailable(world,'burned-wood' as Tool)).toBe(false);
});

test('V358 availability ignores terrain, stock, skills, roofs and physical neighbours',()=>{
  const world=camp(true),key=architectAvailabilityKey(world),initial=toolDefinitions.map(tool=>architectToolAvailable(world,tool.id));
  world.tiles=world.tiles.map(()=>({terrain:'water'}));world.piles=[];world.pawns=[];
  if(world.roofing)world.roofing.constructed=world.tiles.map((_,index)=>index);
  fixtureBuilding(world,'wall',8,8);
  expect(canDesignate(world,{type:'designate',kind:'ground-scanner',x:8,z:8,orientation:0,material:'steel'}).ok).toBe(false);
  expect(architectAvailabilityKey(world)).toBe(key);
  expect(toolDefinitions.map(tool=>architectToolAvailable(world,tool.id))).toEqual(initial);
});

test('V358 reads absent and frozen research without initializing any progress or other world state',()=>{
  for(const present of [false,true]){
    const world=camp();if(!present)delete world.research;
    const before=JSON.stringify(world);freeze(world);
    const key=architectAvailabilityKey(world);
    for(const tool of toolDefinitions)architectToolAvailable(world,tool.id);
    expect(architectAvailabilityKey(world)).toBe(key);expect(JSON.stringify(world)).toBe(before);
  }
});
