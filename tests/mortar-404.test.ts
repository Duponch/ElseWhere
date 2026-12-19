import {expect,it} from 'vitest';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {footprintCells,footprintContains} from '../src/sim/definitions.ts';
import {startFire} from '../src/sim/fire.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {newMortar404,mortarContact404} from '../src/sim/mortar-404.ts';
import {MORTAR_SHELLS_404} from '../src/sim/mortar-shells-404.ts';
import {stationAccepts} from '../src/sim/production-recipes.ts';
import {productionResearchUnlocked} from '../src/sim/machining.ts';
import {newPowerState} from '../src/sim/power-rules.ts';
import {newBuildingFuel} from '../src/sim/fuel.ts';
import {projectProgress,researchCost,type ResearchProject} from '../src/sim/research.ts';
import {researchParentProjects} from '../src/sim/research-prerequisites.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {validShellIngredients401} from '../src/sim/shell-production-401.ts';
import {BUILDING_MAP} from '../src/import/rimworld/map-buildings.ts';
import {RwsLocalCoordinates,placeRwsFootprint} from '../src/import/rimworld/local-coordinates.ts';
import {coreRecipe} from '../src/import/rimworld/convert-production.ts';
import {medicalCamp} from './scenarios/health.ts';
import {advanceUntil} from './scenarios/machining-v101.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {SCHEMA_VERSION,type Structure,type World} from '../src/sim/types.ts';

function camp(){
  const w=medicalCamp(1,60),p=w.pawns[0]!;
  w.piles=[];w.jobs=[];w.structures=[];w.resources=[];
  if(w.fires)w.fires.clockCore=w.tick*10;
  const mortar:Structure={id:w.nextId++,kind:'mortar',x:6,z:6,orientation:0,material:'steel',footprint:'standard',mortar404:newMortar404()};
  expect(footprintCells(mortar)).toEqual([{x:6,z:6},{x:7,z:6},{x:6,z:7},{x:7,z:7}]);
  expect(footprintContains(mortar,{x:7,z:7})).toBe(true);
  expect(footprintContains(mortar,{x:6,z:8})).toBe(false);
  w.structures.push(mortar);
  Object.assign(p,mortarContact404(mortar),{path:[],state:'idle'});
  delete p.motion;
  expect(applyCommand(w,{type:'draft',pawnIds:[p.id],enabled:true}).ok).toBe(true);
  // Schema 649: the mortar fires only while a colonist mans it (JobDriver_ManTurret);
  // every shell is allowed here so the manual load keeps its chamber.
  expect(applyCommand(w,{type:'mortar-man',structureId:mortar.id,pawnId:p.id}).ok).toBe(true);
  expect(applyCommand(w,{type:'mortar-shells',structureId:mortar.id,shells:Object.keys(MORTAR_SHELLS_404) as (keyof typeof MORTAR_SHELLS_404)[]}).ok).toBe(true);
  return {w,p,mortar};
}

it('retains the real Core recipes and refuses future stock in a 403 envelope',()=>{
  const w=medicalCamp(1);
  expect(BUILDING_MAP.Turret_Mortar).toMatchObject({to:{kind:'mortar',size:[2,2]}});
  for(const rot of [0,1,2,3])expect(placeRwsFootprint(new RwsLocalCoordinates(60,60),'mortar',{x:20,z:20},rot,[2,2])?.exact).toBe(true);
  expect(stationAccepts({kind:'machining-table'},'make-shell-emp')).toBe(true);
  expect(productionResearchUnlocked(w,'make-shell-emp')).toBe(false);
  expect(coreRecipe('Make_Shell_Firefoam')).toBe('make-shell-firefoam');
  expect(coreRecipe('Make_Shell_AntigrainWarhead')).toBeUndefined();
  expect(validShellIngredients401('make-shell-emp',[{item:'steel',quantity:15},{item:'component',quantity:2}])).toBe(true);
  expect(validShellIngredients401('make-shell-smoke',[{item:'steel',quantity:25},{item:'chemfuel',quantity:1}])).toBe(false);
  const save=asOldSchema(serializeWorld(w),403);
  expect(serializeWorld(deserializeWorld(save))).toBe(save.replace('"schemaVersion":403',`"schemaVersion":${SCHEMA_VERSION}`));
  addMaterial(w,'shell',1,{type:'ground',x:5,z:5},'shell-emp');
  expect(()=>deserializeWorld(asOldSchema(serializeWorld(w),403))).toThrow(/403/);
});

it('makes the EMP shell from steel and components at a powered machining table',()=>{
  const w=deconstructionCamp(),p=w.pawns[0]!,recipe='make-shell-emp';
  p.skills.crafting={level:10,xp:0,dailyXp:0,passion:1};p.schedule.fill('work');
  const generator:Structure={id:w.nextId++,kind:'wood-generator',x:12,z:8,orientation:0,footprint:'standard',material:'steel',
    power:newPowerState('wood-generator'),fuel:{...newBuildingFuel('wood-generator'),ticks:45_000,autoRefuel:false}};
  const s:Structure={id:w.nextId++,kind:'machining-table',x:16,z:8,orientation:0,footprint:'standard',
    material:'steel',power:newPowerState('machining-table'),bills:[]};
  w.structures.push(generator,s);w.research={project:null,points:0};
  expect(applyCommand(w,{type:'bill-add',structureId:s.id,recipe}).ok).toBe(false);
  const complete=(project:ResearchProject)=>{
    for(const parent of researchParentProjects(project,w.schemaVersion))complete(parent);
    Object.assign(projectProgress(w.research!,project),{points:researchCost(project),completedAt:0});
  };
  complete('microelectronics');
  if(w.research.electricity)w.research.passiveCooler={points:0};
  addMaterial(w,'steel',15,{type:'ground',x:9,z:9},'steel');
  addMaterial(w,'component',2,{type:'ground',x:10,z:10},'component');
  expect(applyCommand(w,{type:'bill-add',structureId:s.id,recipe}).ok).toBe(true);
  advanceUntil(w,()=>w.piles.some(pile=>pile.item==='shell-emp'),300,()=>{
    p.hunger=100;p.rest=100;p.recreation.level=100;
  });
  expect(w.piles.some(pile=>pile.item==='component'||pile.item==='steel')).toBe(false);
  expect(validateWorld(w)).toEqual([]);
});

it('loads a physical shell, persists aim and flight, and applies overhead smoke',()=>{
  const {w,p,mortar}=camp(),target={x:43,z:35};
  addMaterial(w,'shell',2,{type:'ground',x:p.x+1,z:p.z},'shell-smoke');
  expect(applyCommand(w,{type:'mortar-load',structureId:mortar.id,item:'shell-smoke'}).ok).toBe(true);
  expect(w.piles.find(q=>q.item==='shell-smoke')?.quantity).toBe(1);
  expect(applyCommand(w,{type:'mortar-fire',structureId:mortar.id,target:{x:8,z:8}}).ok).toBe(false);
  expect(applyCommand(w,{type:'mortar-fire',structureId:mortar.id,target}).ok).toBe(true);
  stepWorld(w,8);
  const restored=deserializeWorld(serializeWorld(w));
  const fire=(world:World)=>advanceUntil(world,()=>world.projectiles?.some(q=>q.mortarShell404==='shell-smoke'&&!q.arrival)===true,36);
  fire(w);fire(restored);
  expect(mortar.mortar404).toMatchObject({barrelShots:19,shell:null});
  expect(w.projectiles?.[0]?.flight).toMatchObject({equipmentKey:null,launcherKey:`structure:${mortar.id}`});
  expect(serializeWorld(restored)).toBe(serializeWorld(w));
  const inFlight=deserializeWorld(serializeWorld(w));
  advanceUntil(inFlight,()=>!!inFlight.blindSmoke402,80);
  expect(MORTAR_SHELLS_404['shell-smoke'].radius).toBe(7.2);
  expect(validateWorld(inFlight)).toEqual([]);
});

it.each(['shell-emp','shell-firefoam','shell-antigrain'] as const)('fires %s through the overhead and explosion owners',shell=>{
  const {w,p,mortar}=camp(),target={x:43,z:35};
  addMaterial(w,'shell',1,{type:'ground',x:p.x+1,z:p.z},shell);
  expect(applyCommand(w,{type:'mortar-load',structureId:mortar.id,item:shell}).ok).toBe(true);
  expect(applyCommand(w,{type:'mortar-fire',structureId:mortar.id,target}).ok).toBe(true);
  advanceUntil(w,()=>w.projectiles?.some(q=>q.mortarShell404===shell)===true,35);
  const {destination}=w.projectiles![0]!.flight,hit={x:Math.floor(destination.x),z:Math.floor(destination.z)};
  const victim:Structure={id:w.nextId++,kind:'mortar',...hit,orientation:0,material:'steel',footprint:'standard',mortar404:newMortar404()};
  if(shell==='shell-firefoam'){
    w.tiles[hit.z*w.width+hit.x]!.floor='wood-planks';
    expect(startFire(w,hit,.15)).toBe(true);
  }else w.structures=[...w.structures,victim];

  advanceUntil(w,()=>w.bombWaves?.some(wave=>wave.mortarShell404===shell&&wave.nextCell>0)===true,75);
  if(shell==='shell-emp')expect(victim.emp).toBeDefined();
  if(shell==='shell-firefoam'){
    expect(w.fires?.items.some(f=>f.x===hit.x&&f.z===hit.z)).toBe(false);
    expect(w.filth?.items.some(f=>f.x===hit.x&&f.z===hit.z&&f.kind==='firefoam'&&f.thickness===3)).toBe(true);
  }
  if(shell==='shell-antigrain')expect(w.structures.some(s=>s.id===victim.id)).toBe(false);
  expect(validateWorld(w)).toEqual([]);
});
