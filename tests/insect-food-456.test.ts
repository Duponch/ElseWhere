import {readFileSync} from 'node:fs';
import {expect,test} from 'vitest';
import {SnapshotDecoder,SnapshotEncoder} from '../src/bridge/snapshots.ts';
import {convertRwsSave} from '../src/import/rimworld/convert.ts';
import {readRwsSave} from '../src/import/rimworld/rws-save.ts';
import {applyCommand,createWorld,deserializeWorld,serializeWorld,stepWorld,validateWorld} from '../src/sim/index.ts';
import {foodMoodOptimality} from '../src/sim/food-ingestion-thoughts.ts';
import {pileFoodScore} from '../src/sim/food-selection.ts';
import {INSECT_FOOD_SCHEMA,INSECT_MEAT_ITEM} from '../src/sim/insect-food-456.ts';
import {addMaterial,refreshStock,reservedSource,transferPile} from '../src/sim/materials.ts';
import {copyPileCondition} from '../src/sim/pile-condition.ts';
import {moodPoolMemoryThoughts350} from '../src/sim/mood-pool-memories-350.ts';
import type {MaterialPile,Structure,World} from '../src/sim/types.ts';
import {itemInformation} from '../src/ui/item-information.ts';
import {asNumberOnly,asOldSchema,withHistoricalVersion} from './scenarios/old-schema.ts';

function camp(){
 const w=createWorld(581101,16,16);w.tiles=w.tiles.map(()=>({terrain:'grass'}));w.resources=[];w.jobs=[];w.piles=[];w.structures=[];w.stockpiles=[];
 delete w.wildlife;
 const p=w.pawns[0]!;w.pawns=[p];delete p.traits;delete p.background;
 Object.assign(p,{x:3,z:4,hunger:100,rest:100});p.schedule.fill('work');
 for(const name of Object.keys(p.priorities))p.priorities[name as keyof typeof p.priorities]=0;
 p.skills.cooking={level:8,xp:0,dailyXp:0,passion:1};
 refreshStock(w);return {w,p};
}
function until(w:World,done:()=>boolean,max=500){for(let i=0;i<max&&!done();i++)stepWorld(w);expect(done()).toBe(true);expect(validateWorld(w)).toEqual([]);}

test('a human remembers the real bite of insect meat, then the meal made from actual insect ingredients',()=>{
 const {w,p}=camp();addMaterial(w,'food',15,{type:'ground',x:7,z:4},INSECT_MEAT_ITEM);
 const meat=w.piles[0]!;
 expect(applyCommand(w,{type:'order-consume',pawnId:p.id,pileId:meat.id,queue:false}).ok).toBe(true);
 expect(reservedSource(w,meat.id)).toBeGreaterThan(0);expect(p.roomMemories).toBeUndefined();
 until(w,()=>!!p.roomMemories?.some(m=>m.kind==='ate-insect-raw'));
 const direct=p.roomMemories!.find(m=>m.kind==='ate-insect-raw')!;
 expect(direct.expiresAt-w.tick).toBe(6000);
 expect(moodPoolMemoryThoughts350(p.roomMemories!,w.tick)).toContainEqual(expect.objectContaining({id:'mood350-ate-insect-raw',offset:-6}));

 p.priorities.cook=1;
 const fire:Structure={id:w.nextId++,kind:'campfire',x:11,z:8,orientation:0,footprint:'standard',fuel:{ticks:12000,burned:0,autoRefuel:false},bills:[]};
 w.structures.push(fire);expect(applyCommand(w,{type:'bill-add',structureId:fire.id}).ok).toBe(true);
 const bill=fire.bills![0]!;
 expect(bill.filters[INSECT_MEAT_ITEM]).toBe(false);
 expect(applyCommand(w,{type:'bill-update',structureId:fire.id,billId:bill.id,settings:{...bill,filters:{...bill.filters,[INSECT_MEAT_ITEM]:true},mode:'times',target:1,destination:'drop'}}).ok).toBe(true);
 until(w,()=>w.piles.some(q=>q.item==='simple-meal'&&q.owner.type==='ground'));
 const meal=w.piles.find(q=>q.item==='simple-meal')!;
 expect(meal.insectIngredient456).toBe(true);expect(p.roomMemories!.some(m=>m.kind==='ate-insect-cooked')).toBe(false);
 expect(itemInformation(meal,w).rows).toContainEqual(expect.objectContaining({label:'Ingrédient',value:'Viande d’insecte'}));
 expect(applyCommand(w,{type:'order-consume',pawnId:p.id,pileId:meal.id,queue:false}).ok).toBe(true);
 until(w,()=>!!p.roomMemories!.some(m=>m.kind==='ate-insect-cooked'));
 expect(moodPoolMemoryThoughts350(p.roomMemories!,w.tick)).toEqual(expect.arrayContaining([expect.objectContaining({id:'mood350-ate-insect-cooked',offset:-3})]));
 const saved=serializeWorld(w);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
});

test('Core ordinary stacks merge compatible meals, keep insect provenance and transmit it',()=>{
 const {w,p}=camp();const first:MaterialPile={id:w.nextId++,item:'simple-meal',kind:'food',quantity:1,owner:{type:'ground',x:7,z:7}};
 const tagged:MaterialPile={id:w.nextId++,item:'simple-meal',kind:'food',quantity:1,owner:{type:'pawn',pawnId:p.id},insectIngredient456:true};
 p.interruptedCargo=true;w.piles.push(first,tagged);refreshStock(w);
 expect(copyPileCondition(tagged)).toEqual({insectIngredient456:true});
 const difference=pileFoodScore(w,tagged,0,p)-pileFoodScore(w,first,0,p);expect(difference).toBe(foodMoodOptimality(-3));
 expect(transferPile(w,tagged,first.owner)).toBe(true);delete p.interruptedCargo;refreshStock(w);
 expect(w.piles).toEqual([expect.objectContaining({quantity:2,insectIngredient456:true})]);
 const sender=new SnapshotEncoder(),receiver=new SnapshotDecoder();
 const packet=sender.encode(w,0,0,true),received=receiver.adopt(structuredClone(packet));
 expect(received).toMatchObject({status:'applied'});
 const saved=serializeWorld(w);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
 const old=asOldSchema(saved,INSECT_FOOD_SCHEMA-1);
 expect(serializeWorld(deserializeWorld(old))).toBe(asNumberOnly(old,INSECT_FOOD_SCHEMA-1));
 expect(()=>deserializeWorld(withHistoricalVersion(JSON.parse(saved),INSECT_FOOD_SCHEMA-1))).toThrow(/insect meal ingredient/i);
});

test('imports recorded meal ingredients and leaves jelly and ordinary meals outside the insect memory',()=>{
 const fixture=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
 const source=fixture.replace('</things>',`<thing Class="ThingWithComps"><def>MealSimple</def><id>MealInsect900</id><pos>(17,0,9)</pos><stackCount>3</stackCount><ingredients><li>Meat_Megaspider</li><li>Rice</li></ingredients></thing>
 <thing Class="ThingWithComps"><def>MealSimple</def><id>MealJelly901</id><pos>(17,0,10)</pos><stackCount>2</stackCount><ingredients><li>InsectJelly</li><li>Rice</li></ingredients></thing></things>`);
 const {world:w,thingIds}=convertRwsSave(readRwsSave(source),{planet:false});
 const meal=(id:string)=>w.piles.find(q=>q.id===thingIds.get(id))!;
 expect(meal('MealInsect900')).toMatchObject({quantity:3,insectIngredient456:true});
 expect(meal('MealJelly901').insectIngredient456).toBeUndefined();
 const raw=serializeWorld(w);expect(serializeWorld(deserializeWorld(raw))).toBe(raw);
});
