import {expect,test} from 'vitest';
import {applyCommand,createWorld,deserializeWorld,serializeWorld,stepWorld,validateWorld} from '../src/sim/index';
import {addGroundMaterial,refreshStock} from '../src/sim/materials';
import {validUnfinishedShape} from '../src/sim/unfinished';
import {ITEM_DEFINITIONS} from '../src/sim/items';
import type {World} from '../src/sim/types';

const command=(world:World,action:Parameters<typeof applyCommand>[1])=>expect(applyCommand(world,action)).toMatchObject({ok:true});
function until(world:World,done:()=>boolean,limit=3000):void {
  for(let i=0;i<limit&&!done();i++)stepWorld(world);
  expect(done(),JSON.stringify(world.pawns.map(p=>({state:p.state,cooking:p.cooking})))).toBe(true);
  expect(validateWorld(world)).toEqual([]);
}

/* Core WoolBase stackLimit is 100 (ResourceBase, cloth and leathers 75). A
 * parka from 75 + 5 bison wool stages the second trip onto the first stack:
 * one part of 80, which the unfinished work keeps and a save accepts. */
test('a wool parka keeps an incorporated stack above 75 up to the wool stack limit, and saves',()=>{
  const world=createWorld(1201,16,16);world.resources=[];world.piles=[];world.jobs=[];world.structures=[];world.stockpiles=[];
  world.tiles=world.tiles.map(()=>({terrain:'grass'}));world.pawns=world.pawns.slice(0,1);
  const pawn=world.pawns[0]!;Object.assign(pawn,{x:4,z:4,hunger:100,rest:100});pawn.schedule.fill('work');
  for(const key of Object.keys(pawn.priorities))pawn.priorities[key as keyof typeof pawn.priorities]=0;
  pawn.priorities.craft=1;pawn.skills.crafting={level:8,xp:0,dailyXp:0,passion:1};
  expect(ITEM_DEFINITIONS['bison-wool'].stackLimit).toBe(100);
  addGroundMaterial(world,'textile',75,{x:2,z:4},'bison-wool');addGroundMaterial(world,'textile',5,{x:2,z:10},'bison-wool');refreshStock(world);
  const bench={id:world.nextId++,kind:'tailor-bench',x:8,z:8,orientation:0,footprint:'standard',material:'wood',bills:[]} as World['structures'][number];
  world.structures.push(bench);
  command(world,{type:'bill-add',structureId:bench.id,recipe:'parka'});
  const bill=bench.bills![0]!;bill.destination='drop';for(const k of Object.keys(bill.filters) as (keyof typeof bill.filters)[])bill.filters[k]=k==='bison-wool';
  until(world,()=>world.piles.some(p=>p.unfinished),6000);
  const work=world.piles.find(p=>p.unfinished)!;
  expect(work.unfinished).toMatchObject({recipe:'parka',material:'bison-wool',units:80});
  expect(work.unfinished!.parts.reduce((a,b)=>a+b,0)).toBe(80);
  const raw=serializeWorld(world);expect(serializeWorld(deserializeWorld(raw))).toBe(raw);
  const shape=(parts:number[],material='bison-wool')=>validUnfinishedShape({...work,unfinished:{...work.unfinished!,material,parts}} as unknown as Record<string,unknown>,world.schemaVersion);
  expect(shape([80])).toBe(true);expect(shape([100])).toBe(false); // the sum must stay 80
  expect(shape([75,5])).toBe(true);expect(shape([79,1])).toBe(true);
  expect(shape([76,4],'cloth')).toBe(false);expect(shape([75,5],'cloth')).toBe(true);
});
