import {expect,test,vi} from 'vitest';
import {buildNativeWorld,resetNativeWorldSession,syncNativeWorldState} from '../src/ui3d/native-world';
import type {NativePage,NativeUiActions,NativeUiState} from '../src/ui3d/native-contract';
import {campaignPresentation} from '../src/sim/secondary-site-presentation';
import {bindPlanetGeography256} from '../src/sim/planet-geography-256';
import {preparePlanetNavigation256} from '../src/sim/planet-route-256';
import {stepWorld} from '../src/sim/index';
import {createPawnsUiHarness} from './helpers/native-pregame-pawns-harness';
import {actualPlanetGroupRuntime} from './helpers/planet-cache-registry-v217';
import {command as apply,registryCamp} from './helpers/world-maps-v255';

test('previews the selected group, submits an existing order on confirmation and rejects a stale menu',async()=>{
 const root=registryCamp(),runtime=actualPlanetGroupRuntime(root);
 apply(root,{type:'group-start',originMapId:root.worldMaps!.rootMapId!,memberIds:[root.pawns[0]!.id],sources:[],destination:52});
 const id=root.worldGroups!.selectedGroupId!;
 const departed=()=>root.worldGroups!.groups[0]?.localMapId===null;
 for(let tick=0;tick<1500&&!departed();tick++)stepWorld(root,1,undefined,runtime);
 expect(departed()).toBe(true);
 const view=campaignPresentation(root),geography=createPawnsUiHarness().geography;
 const projection=view.campaignMap;
 if(projection?.revision!==2)throw Error('Missing campaign presentation');
 const group=projection.groups[0]!,home=group.tile!;
 const tile=geography.surface.tiles[home]!.neighbours[0]!;
 // A reduced presentation fixture with a genuine group identity and adjacent geography.
 // The host spy captures the command. The native Chrome check exercises the real Worker.
 view.planet=bindPlanetGeography256({revision:3,adoptedAt:0,generationSeed:geography.surface.generationSeed,
  homeTile:home,civilianTile:null,nextGroupId:root.planet!.nextGroupId},geography);
 preparePlanetNavigation256(view.planet);
 let page:NativePage;
 let live:NativeUiState={world:view,panel:'world',category:'orders',tool:'select',orientation:0,selectedPawnIds:[],selectedObjects:[],
  constructionMaterial:'wood',creationStorage:{filters:{wood:true,food:true},priority:0},speed:0,hasGame:true,busy:false,saves:[],epoch:1};
 const command=vi.fn(async()=>({ok:true}));
 const actions:NativeUiActions={command,panel:vi.fn(),category:vi.fn(),tool:vi.fn(),selectPawn:vi.fn(),speed:vi.fn(),rotate:vi.fn(),
  material:vi.fn(),creationStorage:vi.fn(),front:vi.fn(),save:vi.fn(),exportSave:vi.fn(),refresh:vi.fn(),readState:()=>live,showPage:next=>{page=next;}};
 resetNativeWorldSession();
 page=buildNativeWorld(live,actions);
 const world=()=>page.visual!.world!;
 const marker=world().markers.find(marker=>marker.key===`caravan:${id}`)!;
 world().onSelection([marker.key],null);
 const preview=world().preview(tile);
 expect(preview.reachable).toEqual([id]);
 expect(preview.paths[0]?.at(-1)).toBe(tile);
 expect(preview.durationCore).toBeGreaterThan(0);
 const menu=world().onOrder(tile,undefined,{x:10,y:20},preview)!;
 expect(menu.floatMenu).toEqual({x:10,y:20});
 const go=menu.rows.flatMap(row=>row.controls??[]).find(control=>control.id==='world-order-travel')!;
 expect(go.disabled).toBe(false);
 expect(go.label).toMatch(/Aller ici · .+ j/);
 expect(command).not.toHaveBeenCalled();
 await go.onActivate();
 expect(command).toHaveBeenCalledExactlyOnceWith({type:'caravan-order',groupId:id,destination:tile,action:null});
 live={...live,epoch:2};
 syncNativeWorldState(live,actions);
 await expect(go.onActivate()).rejects.toThrow('La sélection a changé.');
 expect(command).toHaveBeenCalledTimes(1);
 page=buildNativeWorld(live,actions);
 world().onSelection([marker.key],null);
 await page.rows.find(row=>row.id==='world-tile')!.input!.onCommit(String(tile));
 expect(world().selection).toEqual([]);
 expect(page.visual!.selected).toBe(tile);
 await page.rows.flatMap(row=>row.controls??[]).find(control=>control.id===`world-route-group-${id}`)!.onActivate();
 expect(page.id).toBe(`route-${id}`);
 resetNativeWorldSession();
},15000);
