import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {applyCommand,createWorld,deserializeWorld,serializeWorld,stepWorld,validateWorld} from '../src/sim/index.ts';
import {artWorkTotal} from '../src/sim/art-rules.ts';
import {addGroundMaterial,refreshStock} from '../src/sim/materials.ts';
import {cookingSpot,newCookingBill,ingredientPlaceFree,validBillSettings} from '../src/sim/cooking-bills.ts';
import {footprintCells,footprintContains} from '../src/sim/definitions.ts';
import {sculptureBeauty,sculptureMaxHitPoints} from '../src/sim/furniture-stats.ts';
import {validArtWorkShape} from '../src/sim/art-work.ts';
import {createDeteriorationState} from '../src/sim/deterioration-content.ts';
import {artParts} from '../src/render/art-parts.ts';
import {convertRwsSave} from '../src/import/rimworld/convert.ts';
import {readRwsSave} from '../src/import/rimworld/rws-save.ts';
import {initializeDeclaredFixtureTick297} from './scenarios/initial-core-clock-v492.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import type {World,Pawn,Structure,Command} from '../src/sim/types.ts';

const command=(w:World,c:Command)=>expect(applyCommand(w,c)).toMatchObject({ok:true});
function camp(){
 const w=createWorld(104,32,32);initializeDeclaredFixtureTick297(w,2000);w.deterioration=createDeteriorationState(w.seed,w.tick);
 w.tiles=w.tiles.map(()=>({terrain:'grass'}));w.resources=[];w.jobs=[];w.structures=[];w.piles=[];w.stockpiles=[];w.packed=[];
 w.pawns=w.pawns.slice(0,1);if(w.wildlife)w.wildlife.animals=[];delete w.arrivals;delete w.raids;
 const p=w.pawns[0]!;p.x=8;p.z=8;p.hunger=100;p.rest=100;p.recreation.level=100;p.schedule.fill('work');
 for(const key of Object.keys(p.priorities) as (keyof Pawn['priorities'])[])p.priorities[key]=0;
 p.priorities.art=1;p.priorities.build=1;p.skills.artistic={level:8,xp:0,dailyXp:0,passion:1};p.skills.construction.level=8;
 const bench:Structure={id:w.nextId++,kind:'art-bench',x:12,z:12,orientation:0,footprint:'standard',material:'wood',bills:[]};w.structures.push(bench);
 command(w,{type:'bill-add',structureId:bench.id,recipe:'grand-sculpture'});
 const bill=bench.bills![0]!;bill.destination='drop';for(const key of Object.keys(bill.filters) as (keyof typeof bill.filters)[])bill.filters[key]=key==='wood';
 return {w,p,bench,bill};
}
function until(w:World,done:()=>boolean,limit:number){
 for(let i=0;i<limit&&!done();i++){for(const p of w.pawns){p.hunger=100;p.rest=100;p.recreation.level=100;}stepWorld(w);if(i%100===0)expect(validateWorld(w)).toEqual([]);}
 expect(done()).toBe(true);
}
it('gathers and incorporates all400 physical units, reloads paid work and installs the same2x2 object',()=>{
 const {w,p,bench}=camp();
 for(let i=0;i<6;i++)addGroundMaterial(w,'wood',i===5?25:75,{x:6+i,z:15},'wood');refreshStock(w);
 until(w,()=>!!w.piles.find(i=>i.artWork?.recipe==='grand-sculpture'),2000);
 const work=w.piles.find(i=>i.artWork?.recipe==='grand-sculpture')!;
 expect(work.artWork!.parts.reduce((sum,n)=>sum+n,0)).toBe(400);expect(work.artWork!.parts.length).toBeGreaterThanOrEqual(6);
 expect(w.piles.filter(i=>i.item==='wood').reduce((sum,i)=>sum+i.quantity,0)).toBe(0);
 expect(artWorkTotal('grand-sculpture','steel')).toBe(105000000);
 until(w,()=>!!p.cooking&&p.cooking.phase==='work',50);
 const text=serializeWorld(w),copy=deserializeWorld(text);expect(serializeWorld(copy)).toBe(text);
 // Exercise the long project's last real work boundary after verifying its
 // complete work target; no shortcut is introduced in the game runtime.
 const artist=copy.pawns[0]!,piece=copy.piles.find(i=>i.id===work.id)!;
 piece.artWork!.progress=artWorkTotal('grand-sculpture','wood')-10000;artist.cooking!.progress=piece.artWork!.progress;
 until(copy,()=>copy.packed.some(i=>i.building.kind==='grand-sculpture'&&i.owner.type==='ground'),200);
 const packed=copy.packed.find(i=>i.building.kind==='grand-sculpture')!,id=packed.building.id,provenance=structuredClone(packed.building.art);
 expect(packed.building).toMatchObject({material:'wood',art:{authorId:p.id}});expect(copy.piles.some(i=>i.id===work.id)).toBe(false);
 command(copy,{type:'install',structureId:id,x:20,z:20,orientation:0});
 until(copy,()=>copy.structures.some(i=>i.id===id),500);
 const built=copy.structures.find(i=>i.id===id)!;
 expect(footprintCells(built)).toEqual([{x:20,z:20},{x:21,z:20},{x:20,z:21},{x:21,z:21}]);
 expect(footprintCells(built).every(c=>footprintContains(built,c))).toBe(true);expect(footprintContains(built,{x:22,z:20})).toBe(false);
 expect(built.art).toEqual(provenance);expect(copy.structures.find(i=>i.id===bench.id)).toBeDefined();expect(validateWorld(copy)).toEqual([]);
});
it('retains the400-unit requirement when only399 are available and restricts staging to the real neighbouring ring',()=>{
 const {w,p,bench}=camp();
 for(let i=0;i<6;i++)addGroundMaterial(w,'wood',i===5?24:75,{x:6+i,z:15},'wood');refreshStock(w);
 for(let i=0;i<50;i++)stepWorld(w);
 expect(w.piles.some(i=>i.artWork?.recipe==='grand-sculpture')).toBe(false);expect(p.cooking).toBeNull();
 const spot=cookingSpot(bench),diagonal={x:spot.x+1,z:spot.z-1};
 expect(ingredientPlaceFree(w,diagonal,spot,'grand-sculpture',bench)).toBe(true);
 expect(ingredientPlaceFree(w,diagonal,spot,'large-sculpture',bench)).toBe(false);
 expect(ingredientPlaceFree(w,{x:spot.x+2,z:spot.z},spot,'grand-sculpture',bench)).toBe(false);
});
it('imports Grand as its own packed building and production bill with unchanged material and size',()=>{
 const base=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
 const extra=`<thing Class="MinifiedThing"><def>MinifiedThing</def><id>MinifiedThing801</id><pos>(17,0,8)</pos><innerContainer><innerList><li Class="Building_Art"><def>SculptureGrand</def><id>SculptureGrand802</id><pos>(17,0,9)</pos><stuff>BlocksGranite</stuff><quality>Normal</quality><health>300</health></li></innerList></innerContainer></thing>
 <thing Class="Building_WorkTable"><def>TableSculpting</def><id>TableSculpting803</id><pos>(14,0,7)</pos><stuff>WoodLog</stuff><billStack><bills><li Class="Bill_ProductionWithUft"><recipe>Make_SculptureGrand</recipe><loadID>77</loadID><repeatMode>RepeatCount</repeatMode><repeatCount>2</repeatCount></li></bills></billStack></thing>`;
 const {world:w,thingIds,notes}=convertRwsSave(readRwsSave(base.replace('</things>',extra+'</things>')),{planet:false});
 const packed=w.packed.find(i=>i.building.id===thingIds.get('SculptureGrand802'))!;
 expect(packed.building).toMatchObject({kind:'grand-sculpture',material:'granite-blocks',quality:'normal'});expect(footprintCells(packed.building)).toHaveLength(4);
 expect(w.structures.find(i=>i.id===thingIds.get('TableSculpting803'))!.bills).toEqual([expect.objectContaining({recipe:'grand-sculpture',target:2})]);
 expect([...notes.tallies.get('items')!.values()].some(i=>i.def==='MinifiedThing (SculptureGrand)'&&i.status!=='dropped')).toBe(true);
 expect(validateWorld(w)).toEqual([]);
});
it('keeps prospective objects, bills and workpieces out of426 and reuses the resident art renderer',()=>{
 const {w,p}=camp(),b:Structure={id:w.nextId++,kind:'grand-sculpture',x:20,z:20,orientation:0,footprint:'standard',material:'wood',quality:'normal',art:{authorId:p.id,createdAt:w.tick}};
 w.structures.push(b);expect(sculptureMaxHitPoints('grand-sculpture','steel')).toBe(300);expect(sculptureMaxHitPoints('grand-sculpture','wood')).toBe(195);expect(sculptureBeauty(b)).toBe(400);
 expect(artParts(w).filter(i=>i.targetId===b.id).length).toBeGreaterThan(0);
 expect(()=>deserializeWorld(asOldSchema(serializeWorld(w),426))).toThrow();
 const bill=newCookingBill(1,'grand-sculpture',427);expect(validBillSettings(bill,bill.recipe,426)).toBe(false);
 const work={item:'unfinished-sculpture',kind:'unfinished',quantity:1,owner:{type:'ground',x:10,z:10},artWork:{recipe:'grand-sculpture',authorId:p.id,progress:0,material:'wood',parts:[75,75,75,75,75,25]}};
 expect(validArtWorkShape(work,427)).toBe(true);expect(validArtWorkShape(work,426)).toBe(false);
 expect(validArtWorkShape({...work,artWork:{...work.artWork,parts:[75,75,75,75,75,24]}},427)).toBe(false);
});
