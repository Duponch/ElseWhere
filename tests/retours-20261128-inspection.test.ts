import {expect,test,vi} from 'vitest';
import {createWorld,applyCommand} from '../src/sim/engine';
import {newShelfStorage} from '../src/sim/shelf-storage';
import {WEAPON_QUALITIES} from '../src/sim/equipment-rules';
import type {Job,Structure,World} from '../src/sim/types';
import {buildNativeInspector,resetNativeInspectorSession,setNativeInspectorTab} from '../src/ui3d/native-inspector';
import {layoutNativePage} from '../src/ui3d/native-layout';
import {NATIVE_INSPECT_ACTIVITY,NATIVE_TEXT} from '../src/ui3d/native-ui-scale';
import {buildCopyJob346} from '../src/ui3d/native-build-copy-346';
import type {NativeUiActions,NativeUiState,NativePage} from '../src/ui3d/native-contract';

const measure=(s:string,size:number)=>Array.from(s).length*size*.54;
function fixture(world:World,part:Partial<NativeUiState>={}){
 resetNativeInspectorSession();
 const state:NativeUiState={world,epoch:38400,panel:null,category:'orders',tool:'select',orientation:0,selectedPawnIds:[],selectedObjects:[],constructionMaterial:'wood',creationStorage:{priority:3,filters:{wood:true,food:true}},speed:0,hasGame:true,busy:false,saves:[],...part};
 const noop=()=>{},tool=vi.fn(),material=vi.fn();let page:NativePage;
 const actions:NativeUiActions={command:vi.fn(async c=>applyCommand(world,c)),readState:()=>state,panel:noop,category:noop,tool,selectPawn:noop,speed:noop,rotate:noop,material,creationStorage:noop,front:noop,save:noop,exportSave:noop,showPage:p=>{page=p;},refresh:noop,pawnActivity:()=> 'Au travail · construction de l’étagère'};
 const build=()=>{page=buildNativeInspector(state,actions)!;return page;};return{state,actions,build,get page(){return page;}};
}

test('activity is a larger left-aligned line, spaced from gauges and orders, with no internal coordinate',()=>{
 const w=createWorld(384,16,16),pawn=w.pawns[0]!;pawn.state='working';pawn.priorityWork={cell:{x:5,z:6},work:'build',startedAt:w.tick};
 const f=fixture(w,{selectedPawnIds:[pawn.id]}),page=f.build();const box=layoutNativePage(page,{width:1440,height:1000},false,measure),parts=box.inspectorParts!;
 const activity=parts.lines!.find(l=>l.row.id==='pawn-action')!,orders=parts.lines!.find(l=>l.row.id==='pawn-orders')!;
 expect(activity.row.inspectInk).toBe('activity');expect(activity.textSize).toBeGreaterThan(NATIVE_TEXT.small);expect(activity.rect.x).toBe(orders.rect.x);
 expect(activity.rect.y-Math.max(...parts.gauges!.map(g=>g.rect.y+g.rect.height))).toBeGreaterThanOrEqual(NATIVE_INSPECT_ACTIVITY.before);
 expect(orders.rect.y-activity.rect.y-activity.rect.height).toBeGreaterThanOrEqual(NATIVE_INSPECT_ACTIVITY.after);expect(orders.row.value).not.toMatch(/Case|5, 6/);
});

test('finished shelf opens the unified storage layout with fixed settings/search and a separate catalogue, including narrow scroll',async()=>{
 const w=createWorld(385,16,16),s:Structure={id:w.nextId++,kind:'small-shelf',x:7,z:8,orientation:0,footprint:'standard',shelf:newShelfStorage([w.nextId++])};w.structures.push(s);delete w.tiles[s.z*w.width+s.x]!.fogged;
 const f=fixture(w,{selectedObjects:[{kind:'structure',id:s.id}]});setNativeInspectorTab('storage');const page=f.build();
 const geometry=()=>layoutNativePage(f.page,{width:1440,height:900},false,measure),box=geometry();
 expect(box.inspectorParts?.sheet.width).toBe(480);expect(box.regions.details).toBeDefined();expect(box.regions.toolbar).toBeDefined();expect(box.regions.catalogue).toBeDefined();
 const priority=box.rows.find(r=>r.row.id==='storage-priority')!,quality=box.rows.find(r=>r.row.id==='storage-quality')!;
 expect(priority.controls[0]!.y).toBe(priority.top);expect(quality.controls).toHaveLength(1);
 const range=quality.controls[0]!;
 expect(range.control.kind).toBe('range');expect(range.y).toBeGreaterThan(quality.top);expect(range.y+range.height).toBeLessThanOrEqual(quality.top+quality.height);
 expect(range.control.slider).toMatchObject({min:0,max:WEAPON_QUALITIES.length-1,step:1,value:[0,WEAPON_QUALITIES.length-1]});
 for(const r of box.rows.filter(r=>r.row.tree))expect(r.row.region).toBe('catalogue');
 const expand=page.rows.find(r=>r.tree?.branch&&!r.tree.expanded&&!r.controls?.[0]?.disabled)!.controls![0]!;await expand.onActivate();const after=geometry();
 expect(after.regions.details).toEqual(box.regions.details);expect(after.regions.toolbar).toEqual(box.regions.toolbar);expect(after.regions.catalogue!.contentHeight).toBeGreaterThan(box.regions.catalogue!.contentHeight);
 await f.page.rows.find(r=>r.id==='storage-priority')!.controls![0]!.select!.onChange('5');expect(s.shelf!.settings.priority).toBe(5);
 await f.page.rows.find(r=>r.id==='storage-quality')!.controls![0]!.slider!.update(1,4);
 expect(s.shelf!.settings.quality).toEqual({min:WEAPON_QUALITIES[1],max:WEAPON_QUALITIES[4]});
});

test('build copy is offered on a real plan and frame and preserves material without duplicating work',async()=>{
 const w=createWorld(386,32,32);w.structures=[];w.resources=[];w.jobs=[];w.tiles=w.tiles.map(()=>({terrain:'soil'}));
 const job:Job={id:w.nextId++,kind:'wall',material:'steel',x:12,z:12,orientation:1,footprint:'standard',construction:'blueprint',status:'pending',reservedBy:null,progress:0,escrow:{wood:0,food:0}};w.jobs.push(job);
 const f=fixture(w,{selectedObjects:[{kind:'job',id:job.id}]});for(const phase of ['blueprint','frame'] as const){job.construction=phase;const page=f.build();await page.actions!.find(c=>c.id==='object-action-copy')!.onActivate();expect(f.actions.tool).toHaveBeenLastCalledWith('wall');expect(f.actions.material).toHaveBeenLastCalledWith('steel');}
 expect(f.actions.command).not.toHaveBeenCalled();expect(w.jobs).toHaveLength(1);expect(buildCopyJob346(w,{...job,kind:'mine'})).toBeUndefined();
 expect(buildCopyJob346(w,{...job,kind:'lay-floor',floor:'wood-planks'})).toEqual({tool:'wood-planks'});
});
