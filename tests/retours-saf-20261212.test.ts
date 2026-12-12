/** Saf's play feedback of 12 December 2026 (eleven items). Presentation, UI
 * and commands only: no World change, no schema. Note:
 * docs/development/retours-saf-20261212.md */
import {afterEach,describe,expect,test,vi} from 'vitest';
import * as THREE from 'three/webgpu';
import {uniform} from 'three/tsl';
import {applyCommand,createWorld} from '../src/sim/index';
import {jobDuration} from '../src/sim/farming';
import type {Job,World} from '../src/sim/types';
import {WORLD_SCALE} from '../src/world/scale';
import {ResourceLayer} from '../src/render/ResourceLayer';
import type {ResourceRangeData} from '../src/render/StaticGeometry';
import {WORK_SWING,WORK_POSE,pawnWorkPose,workStrokeSeed} from '../src/render/work-presentation';
import {actionProgress} from '../src/render/action-feedback';
import {ACTION_BAR_CLEARANCE,actionProgressAnchor} from '../src/render/action-progress-anchor';
import {ActionFeedbackLayer} from '../src/render/ActionFeedbackLayer';
import {buildingModelTop,resourceModelTop} from '../src/render/map-model-pick';
import {GROUND_OVERLAY_RENDER_ORDER} from '../src/render/ground-overlay-surfaces';
import {DesignationIconLayer} from '../src/render/DesignationIconLayer';
import {ConstructionGhosts,constructionGhostSpec} from '../src/render/construction-ghosts';
import {treeModelPlacements,TREE_MODEL_SPECIES} from '../src/render/models/TreeModels';
import {withAssetSet} from '../src/render/asset-set';
import {ROTATABLE_TOOLS} from '../src/ui/placement-rotation';
import {researchProjects} from '../src/ui/research-projects';
import {researchUnlocks} from '../src/ui3d/native-research-unlocks';
import {buildNativeResearch,resetNativeResearch} from '../src/ui3d/native-research';
import {buildNativeInspector,setNativeInspectorTab} from '../src/ui3d/native-inspector';
import {layoutNativePage} from '../src/ui3d/native-layout';
import type {NativePage,NativeUiActions,NativeUiState} from '../src/ui3d/native-contract';

const noop=()=>{};
function bareWorld(seed:number,size=24):World {
  const world=createWorld(seed,size,size);
  world.tiles=world.tiles.map(()=>({terrain:'grass'}));
  world.resources=[];world.structures=[];world.jobs=[];world.piles=[];world.stockpiles=[];world.packed=[];world.growingZones=[];
  return world;
}
function job(world:World,kind:Job['kind'],x:number,z:number,extra:Partial<Job>={}):Job {
  const j:Job={id:world.nextId++,kind,x,z,orientation:0,footprint:'standard',status:'pending',reservedBy:null,progress:0,escrow:{wood:0,food:0},...extra};
  world.jobs.push(j);return j;
}

describe('1. tree canopies rest on their trunks, old and new models',()=>{
  test('no canopy floats above the top of its trunk, for every species and both model sets',()=>{
    const floating:string[]=[];
    for(const set of ['classic','new'] as const)for(const variant of ['broadleaf','conical'] as const)for(const species of TREE_MODEL_SPECIES){
      const rows=withAssetSet(set,()=>treeModelPlacements({id:1,kind:'tree',species,x:0,z:0,amount:1,growth:1},0,1,variant));
      const trunks=rows.filter(row=>row.primitiveKind==='trunk'),canopy=rows.filter(row=>row.canopy);
      if(!trunks.length||!canopy.length)continue;
      const top=Math.max(...trunks.map(row=>row.item.y+(row.item.sy??1)/2));
      // A broadleaf crown is a dome whose origin sits at its base.
      const bottom=Math.min(...canopy.map(row=>row.item.y-(row.primitiveKind==='crown'&&variant==='broadleaf'?(row.item.sy??1):(row.item.sy??1)/2)));
      if(bottom>top+.02)floating.push(`${set}/${variant}/${species}: ${(bottom-top).toFixed(2)}`);
    }
    expect(floating).toEqual([]);
  });
});

describe('2. the information card closes while drawn as the inspector page',()=>{
  test('Retour, the close cross and the search act on the card main.ts rebuilds as its base inspector page',async()=>{
    const world=createWorld(6120,16,16),pawn=world.pawns[0]!;setNativeInspectorTab('needs');
    const state:NativeUiState={world,epoch:6120,panel:null,category:'orders',tool:'select',orientation:0,selectedPawnIds:[pawn.id],selectedObjects:[],constructionMaterial:'wood',creationStorage:{priority:3,filters:{wood:true,food:true}},speed:0,hasGame:true,busy:false,saves:[]};
    // main.ts: showPage pushes a window, refresh rebuilds the base inspector
    // page (nativeBaseInspector), and isCurrentPage accepts both.
    let current:NativePage|undefined,base:NativePage;
    const actions:NativeUiActions={command:vi.fn(async command=>applyCommand(world,command)),panel:noop,category:noop,tool:noop,selectPawn:vi.fn(),speed:noop,rotate:noop,material:noop,creationStorage:noop,front:noop,save:noop,exportSave:noop,
      showPage:next=>{current=next;},refresh:()=>{base=buildNativeInspector(state,actions)!;},readState:()=>state,
      isCurrentPage:page=>page===current||page===base,closePage:()=>{current=undefined;base=buildNativeInspector(state,actions)!;}};
    base=buildNativeInspector(state,actions)!;
    const controls=(page:NativePage)=>[...page.actions??[],...page.rows.flatMap(row=>row.controls??[])];
    const click=async(page:NativePage,id:string)=>{const control=controls(page).find(entry=>entry.id===id);expect(control,id).toBeDefined();await control!.onActivate();};
    await click(base,'inspect-info');
    // The card is both the pushed window and the rebuilt base page.
    expect(current?.layout).toBe('info');expect(base.layout).toBe('info');expect(base).not.toBe(current);
    expect(current!.rows.find(row=>row.id==='info-search')!.input!.onChange?.('humeur')).toBe(true);
    current!.onClose?.();expect(current).toBeUndefined();expect(base.layout).toBe('inspector');expect(base.inspectTab?.id).toBe('needs');
    await click(base,'inspect-info');await click(current!,'info-back');
    expect(current).toBeUndefined();expect(base.layout).toBe('inspector');
    expect(actions.command).not.toHaveBeenCalled();
  });
});

describe('4. rotation before placement follows Core ThingDef.rotatable',()=>{
  test('the billiards table, the couch and the shelf turn; the square table, doors and turrets do not',()=>{
    for(const tool of ['billiards-table','couch','armchair','shelf','bed','table-long'] as const)expect(ROTATABLE_TOOLS.has(tool),tool).toBe(true);
    for(const tool of ['table-large','door','mini-turret','standing-lamp','mortar'] as const)expect(ROTATABLE_TOOLS.has(tool),tool).toBe(false);
  });
});

describe('5. the Research window lists what a project unlocks',()=>{
  afterEach(()=>resetNativeResearch());
  test('Core UnlockedDefs: buildings, recipes, sown plants and their « unlocked with » groups',()=>{
    const world=createWorld(6125,16,16),ids=researchProjects.map(project=>project.id);
    const furniture=researchUnlocks(world,'complex-furniture',ids);
    expect(furniture.map(entry=>entry.id)).toEqual(expect.arrayContaining(['couch','billiards-table']));
    expect(furniture.every(entry=>entry.kind==='building')).toBe(true);
    const electricSmithy=researchUnlocks(world,'electricity',ids).find(entry=>entry.id==='electric-smithy');
    expect(electricSmithy?.with).toEqual(['smithing']);
    expect(researchUnlocks(world,'smithing',ids).some(entry=>entry.kind==='recipe')).toBe(true);
    expect(researchUnlocks(world,'tree-sowing',ids).filter(entry=>entry.kind==='plant').length).toBeGreaterThan(5);
    expect(researchUnlocks(world,'complex-furniture',ids)).toBe(furniture);
    world.research={project:'complex-furniture',points:0};
    const actions={command:vi.fn(),refresh:vi.fn()} as unknown as NativeUiActions;
    const page=buildNativeResearch(world,actions);
    const heading=page.rows.find(row=>row.id==='research-unlocks-0');
    expect(heading?.label).toBe('Débloque');
    expect(page.rows.some(row=>row.id.startsWith('research-unlock-0-building-')&&row.label===furniture.find(entry=>entry.id==='couch')!.label)).toBe(true);
  });
});

describe('6 and 10. pictograms and bars stay readable above ghosts',()=>{
  test('designation icons and progress bars draw after ghosts and frames',()=>{
    const order=GROUND_OVERLAY_RENDER_ORDER;
    expect(order.icons).toBeGreaterThan(Math.max(order.ghost,order.frame));
    expect(order.bars).toBeGreaterThan(order.icons);
    const icons=new DesignationIconLayer(()=>undefined),bars=new ActionFeedbackLayer({blend:uniform(1),travelTime:uniform(0)});
    try{expect(icons.mesh.renderOrder).toBe(order.icons);expect(bars.bars.renderOrder).toBe(order.bars);}
    finally{icons.dispose();bars.dispose();}
  });
  test('every bar sits above the model it measures: tree, wall frame, bed plan, mined rock',()=>{
    const world=bareWorld(6126),pawn=world.pawns[0]!;pawn.x=4;pawn.z=6;pawn.state='working';
    const tree={id:world.nextId++,kind:'tree' as const,species:'oak' as const,x:5,z:6,amount:30,growth:1};world.resources=[tree];
    const chop=job(world,'chop',5,6,{status:'active',reservedBy:pawn.id,progress:30});pawn.jobId=chop.id;
    const chopAnchor=actionProgressAnchor(world,pawn,actionProgress(world,pawn)!);
    expect(chopAnchor.height).toBeCloseTo(resourceModelTop(world,tree)+ACTION_BAR_CLEARANCE);
    expect(chopAnchor.height).toBeGreaterThan(WORLD_SCALE.humanHeight);
    world.jobs=[];world.resources=[];
    for(const kind of ['wall','bed'] as const){
      const build=job(world,kind,5,6,{status:'active',reservedBy:pawn.id,progress:10,material:'wood',construction:'frame'});pawn.jobId=build.id;
      const progress=actionProgress(world,pawn);expect(progress,kind).toMatchObject({kind:'job',completed:10,total:jobDuration(world,build)});
      expect(actionProgressAnchor(world,pawn,progress!).height,kind).toBeCloseTo(buildingModelTop(world,kind,false)+ACTION_BAR_CLEARANCE);
      world.jobs=[];
    }
    world.tiles[6*world.width+5]={terrain:'rock',stone:'granite',miningDamage:100};
    const mine=job(world,'mine',5,6,{status:'active',reservedBy:pawn.id,progress:10});pawn.jobId=mine.id;
    expect(actionProgressAnchor(world,pawn,actionProgress(world,pawn)!).height).toBeCloseTo(WORLD_SCALE.wallHeight+ACTION_BAR_CLEARANCE);
  });
});

describe('8. a tree being cleared for a construction answers each strike',()=>{
  function treeVertices(group:THREE.Group,id:number):number[] {
    const result:number[]=[];
    group.traverse(object=>{
      if(!(object instanceof THREE.Mesh))return;
      const data=object.userData.resourceRanges as ResourceRangeData|undefined;if(!data)return;
      const positions=object.geometry.getAttribute('position');
      for(const range of data.ranges)if(range.id===id||Math.floor(-range.id/2)===id)for(let vertex=range.vertexStart;vertex<range.vertexStart+range.vertexCount;vertex++)
        result.push(positions.getX(vertex),positions.getY(vertex),positions.getZ(vertex));
    });
    return result;
  }
  test('clearance progress bends the cleared tree, not its neighbour, then restores it',()=>{
    const world=createWorld(6128,20,20),pawn=world.pawns[0]!;
    world.resources=[{id:9201,kind:'tree',species:'oak',x:8,z:8,amount:30,growth:1},{id:9202,kind:'tree',species:'oak',x:10,z:8,amount:30,growth:1}];
    pawn.x=7;pawn.z=8;pawn.state='working';pawn.jobId=9300;
    world.jobs=[{id:9300,kind:'wall',x:8,z:9,orientation:0,footprint:'standard',status:'active',reservedBy:pawn.id,progress:0,escrow:{wood:0,food:0},clearance:{resourceId:9201,progress:0}}];
    const cycle=(tick:number)=>Math.floor((WORK_SWING.rate*tick/6+workStrokeSeed(pawn.id)-WORK_SWING.contact)/(2*Math.PI));
    let crossing=2;while(cycle(crossing)<=cycle(crossing-1))crossing++;
    world.tick=crossing-1;
    const group=new THREE.Group(),material=new THREE.MeshStandardNodeMaterial({vertexColors:true}),layer=new ResourceLayer(group,material);
    try{
      layer.update(world,true);
      const before=treeVertices(group,9201),other=treeVertices(group,9202);
      const next=structuredClone(world);next.tick++;next.jobs[0]!.clearance!.progress=1;
      layer.adoptChopWork(world,next);
      const phase=workStrokeSeed(pawn.id)-WORK_SWING.contact,contact=(Math.floor((WORK_SWING.rate*next.tick/6+phase)/(2*Math.PI))*2*Math.PI-phase)/WORK_SWING.rate;
      layer.presentChop(contact+.09);
      expect(treeVertices(group,9201)).not.toEqual(before);
      expect(treeVertices(group,9202)).toEqual(other);
      layer.presentChop(contact+.6);
      expect(treeVertices(group,9201)).toEqual(before);
    }finally{layer.clear();material.dispose();}
  });
  test('the chop bar measures the tree actually felled',()=>{
    const world=bareWorld(6129),pawn=world.pawns[0]!;pawn.x=4;pawn.z=6;pawn.state='working';
    world.resources=[{id:world.nextId++,kind:'tree',species:'oak',x:5,z:6,amount:30,growth:.4}];
    const chop=job(world,'chop',5,6,{status:'active',reservedBy:pawn.id,progress:12});pawn.jobId=chop.id;
    const layer=new ActionFeedbackLayer({blend:uniform(1),travelTime:uniform(0)}),g=new THREE.InstancedBufferGeometry();
    for(const name of ['aFrom','aTo','aTravel'])g.setAttribute(name,new THREE.InstancedBufferAttribute(new Float32Array(world.pawns.length*4),4));
    try{
      layer.update(world,new Set(),g);
      expect(layer.bars.geometry.getAttribute('aAction').getX(0)).toBe(Math.fround(actionProgress(world,pawn)!.fraction));
      expect(actionProgress(world,pawn)).toMatchObject({completed:12,total:jobDuration(world,chop)});
    }finally{layer.dispose();g.dispose();}
  });
});

describe('9. the chop stroke goes from top to bottom',()=>{
  test('the axe winds up high and strikes low, like the pickaxe',()=>{
    expect(WORK_SWING.chop[0]).toBeLessThan(0);
    const world=bareWorld(6130),pawn=world.pawns[0]!;pawn.state='working';
    const chop=job(world,'chop',pawn.x+1,pawn.z,{status:'active',reservedBy:pawn.id});pawn.jobId=chop.id;
    expect(pawnWorkPose(pawn,chop)).toBe(WORK_POSE.chop);
  });
});

describe('11. placed floor blueprints tint the grass under them',()=>{
  test('a floor ghost gives one ground surface; a wall ghost gives none; clearing removes it',()=>{
    const world=bareWorld(6131),floor=job(world,'lay-floor',6,6,{floor:'granite-tile'}),wall=job(world,'wall',9,6,{material:'wood'});
    const ghosts=new ConstructionGhosts();
    try{
      ghosts.present(world,[constructionGhostSpec(floor,world)!],[],false);
      expect(ghosts.layer.surfaces).toHaveLength(1);
      const [surface]=ghosts.layer.surfaces;
      expect(surface).toMatchObject({minX:5.5,minZ:5.5,maxX:6.5,maxZ:6.5});
      ghosts.present(world,[constructionGhostSpec(wall,world)!],[],false);
      expect(ghosts.layer.surfaces).toHaveLength(0);
      ghosts.present(world,[constructionGhostSpec(floor,world)!,constructionGhostSpec(wall,world)!],[],false);
      expect(ghosts.layer.surfaces).toHaveLength(1);
      ghosts.clear();expect(ghosts.layer.surfaces).toHaveLength(0);
      // Planks are three boards: three strips that tile the cell.
      const planks=job(world,'lay-floor',12,6,{floor:'wood-planks'});
      ghosts.present(world,[constructionGhostSpec(planks,world)!],[],false);
      const strips=[...ghosts.layer.surfaces].sort((a,b)=>a.minX-b.minX);
      expect(strips).toHaveLength(3);expect(strips[0]!.minX).toBeCloseTo(11.5);expect(strips[2]!.maxX).toBeCloseTo(12.5);
      for(let i=1;i<strips.length;i++)expect(strips[i]!.minX).toBeCloseTo(strips[i-1]!.maxX,5);
    }finally{ghosts.dispose();}
  });
});

test('the layout keeps the research page drawable with its new rows',()=>{
  const world=createWorld(6132,16,16);world.research={project:'electricity',points:0};
  const page=buildNativeResearch(world,{command:vi.fn(),refresh:vi.fn()} as unknown as NativeUiActions);
  expect(()=>layoutNativePage(page,{width:1440,height:900},false,(text,size)=>text.length*size*.54)).not.toThrow();
  resetNativeResearch();
});
