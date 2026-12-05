import {expect,test} from 'vitest';
import {applyCommand,deserializeWorld,serializeWorld,stepWorld,validateWorld} from '../src/sim/index.ts';
import {newCookingBill,validBillSettings,countedProducts} from '../src/sim/cooking-bills.ts';
import {productionResearchUnlocked,productionWorkerQualified,validFlakIngredients} from '../src/sim/machining.ts';
import {FLAK_HELMET_CRAFTING_SCHEMA_508 as schema,flakHelmetProduct508,flakHelmetRequirements508,flakHelmetWork508,validFlakHelmetParts508} from '../src/sim/flak-helmet-crafting-508.ts';
import {productionTaskTotal} from '../src/sim/production-recipes.ts';
import {newPowerState} from '../src/sim/power-rules.ts';
import {addGroundMaterial,refreshStock,reservedSource} from '../src/sim/materials.ts';
import {CLOTHING_RESEARCH_COST,FLAK_ARMOR_RESEARCH_COST,MACHINING_RESEARCH_COST,PLATE_ARMOR_RESEARCH_COST,SMITHING_RESEARCH_COST} from '../src/sim/research.ts';
import {validFlakWorkShape} from '../src/sim/flak-work.ts';
import {configureImportedBill} from '../src/import/rimworld/convert-production.ts';
import {convertRwsSave} from '../src/import/rimworld/convert.ts';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {asOldSchema,numberOnlyWorld} from './scenarios/old-schema.ts';
import {createMachiningFixture} from './scenarios/machining-v101.ts';
import type {World,Structure} from '../src/sim/types.ts';
import type {FlakHelmetMetal503} from '../src/sim/metal-flak-helmet-503.ts';

const quantity=(world:World,item:string)=>world.piles.filter(p=>p.item===item).reduce((sum,p)=>sum+p.quantity,0);
function prepared(material:FlakHelmetMetal503){
 const {world,pawn}=createMachiningFixture();
 pawn.schedule.fill('work');pawn.hunger=100;pawn.rest=100;pawn.recreation.level=100;
 world.research={project:null,points:CLOTHING_RESEARCH_COST,completedAt:1000,smithing:{points:SMITHING_RESEARCH_COST,completedAt:1001},machining:{points:MACHINING_RESEARCH_COST,completedAt:1002},plateArmor:{points:PLATE_ARMOR_RESEARCH_COST,completedAt:1003},flakArmor:{points:FLAK_ARMOR_RESEARCH_COST,completedAt:1004}};
 const station:Structure={id:world.nextId++,kind:'machining-table',x:15,z:8,orientation:0,footprint:'standard',material:'steel',power:newPowerState('machining-table'),bills:[]};
 world.structures.push(station);
 world.piles=world.piles.filter(p=>!['steel','component','plasteel'].includes(p.item));
 const required=flakHelmetRequirements508(material);
 for(const [index,[item,amount]] of Object.entries(required).entries())addGroundMaterial(world,item as 'steel'|'silver'|'gold'|'uranium'|'component'|'plasteel',amount,{x:6+index*2,z:13},item as 'steel'|'silver'|'gold'|'uranium'|'component'|'plasteel');
 refreshStock(world);
 return {world,pawn,station};
}
function advance(world:World,done:()=>boolean,limit:number){
 for(let n=0;n<limit&&!done();n++){
  for(const pawn of world.pawns){pawn.hunger=100;pawn.rest=100;pawn.recreation.level=100;}
  stepWorld(world);
 }
 expect(done(),JSON.stringify(world.pawns.map(p=>({state:p.state,cooking:p.cooking})))).toBe(true);
}

test('one helmet bill keeps Core defaults, explicit Metallic selection and fixed ingredients, with strict historical filters',()=>{
 const {world,pawn}=prepared('steel'),fresh=newCookingBill(1,'make-flak-helmet');
 expect(fresh.filters).toEqual({steel:true,component:true,plasteel:false,silver:false,gold:false,uranium:false});
 expect(productionResearchUnlocked(world,'make-flak-helmet')).toBe(true);
 expect(productionWorkerQualified(pawn,'make-flak-helmet')).toBe(true);
 pawn.skills.crafting!.level=4;expect(productionWorkerQualified(pawn,'make-flak-helmet')).toBe(false);
 delete world.research!.flakArmor;expect(productionResearchUnlocked(world,'make-flak-helmet')).toBe(false);
 const old=newCookingBill(1,'make-flak-helmet',schema-1);
 expect(old.filters).toEqual({steel:true,component:true,plasteel:true});
 expect(validBillSettings(old,'make-flak-helmet',schema-1)).toBe(true);
 for(const material of ['silver','gold','uranium'] as const)expect(validBillSettings({...old,filters:{...old.filters,[material]:false}},'make-flak-helmet',schema-1)).toBe(false);
 const raw=asOldSchema(serializeWorld(world),schema-1);
 expect(deserializeWorld(raw)).toEqual(numberOnlyWorld(JSON.parse(raw)));
});

test.each([
 ['silver',400,8_000_000],['gold',400,7_200_000],['uranium',40,15_200_000],['plasteel',50,17_600_000],
] as const)('the crafter gathers %s, preserves authored work and finishes the exact helmet',(material,amount,work)=>{
 const {world,pawn,station}=prepared(material),item=flakHelmetProduct508(material);
 expect(applyCommand(world,{type:'bill-add',structureId:station.id,recipe:'make-flak-helmet'})).toMatchObject({ok:true});
 const bill=station.bills![0]!;
 expect(applyCommand(world,{type:'bill-update',structureId:station.id,billId:bill.id,settings:{...bill,mode:'until',target:1,destination:'drop',filters:{...bill.filters,steel:false,[material]:true}}})).toMatchObject({ok:true});
 advance(world,()=>!!pawn.cooking?.ingredients.some(i=>i.stage==='held'),1000);
 for(const ingredient of pawn.cooking!.ingredients)expect(reservedSource(world,ingredient.pileId)).toBeLessThanOrEqual(world.piles.find(p=>p.id===ingredient.pileId)!.quantity);
 const collecting=serializeWorld(world);expect(serializeWorld(deserializeWorld(collecting))).toBe(collecting);
 advance(world,()=>world.piles.some(p=>!!p.flakWork?.progress),2000);
 const piece=world.piles.find(p=>p.flakWork)!;
 expect(quantity(world,material)).toBe(0);expect(quantity(world,'component')).toBe(0);
 expect(piece.flakWork!.parts.filter(p=>p.item===material).reduce((n,p)=>n+p.quantity,0)).toBe(amount);
 expect(validFlakWorkShape(piece as unknown as Record<string,unknown>,schema)).toBe(true);
 expect(validFlakWorkShape(piece as unknown as Record<string,unknown>,schema-1)).toBe(false);
 expect(validFlakIngredients('make-flak-helmet',piece.flakWork!.parts,schema)).toBe(true);
 expect(validFlakHelmetParts508(piece.flakWork!.parts,schema-1)).toBe(false);
 expect(productionTaskTotal(world,pawn.cooking!)).toBe(work);expect(flakHelmetWork508(material)).toBe(work);
 const working=serializeWorld(world),copy=deserializeWorld(working);
 expect(serializeWorld(copy)).toBe(working);
 for(let n=0;n<12;n++){stepWorld(world);stepWorld(copy);}
 expect(serializeWorld(copy)).toBe(serializeWorld(world));
 advance(world,()=>world.piles.some(p=>p.item===item&&p.owner.type==='ground'),2600);
 expect(world.piles.some(p=>p.id===piece.id)).toBe(false);
 expect(world.piles.filter(p=>p.item===item)).toHaveLength(1);
 expect(countedProducts(world,station.bills![0])).toBe(1);
 expect(quantity(world,'steel')).toBe(0);
 expect(validateWorld(world)).toEqual([]);
 const complete=serializeWorld(world);expect(serializeWorld(deserializeWorld(complete))).toBe(complete);
});

test('helmet recipes reject mixed stuffs, wrong fixed amounts and future material work without altering old values',()=>{
 const silver=[{item:'silver',quantity:400},{item:'component',quantity:2},{item:'plasteel',quantity:10}];
 expect(validFlakHelmetParts508(silver,schema)).toBe(true);
 for(const parts of [[...silver,{item:'gold',quantity:1}],silver.map(p=>p.item==='silver'?{...p,quantity:399}:p),silver.map(p=>p.item==='plasteel'?{...p,quantity:11}:p)])expect(validFlakHelmetParts508(parts,schema)).toBe(false);
 expect(validFlakHelmetParts508([{item:'steel',quantity:40},{item:'component',quantity:2},{item:'plasteel',quantity:10}],schema-1)).toBe(true);
});

test('a saved Core helmet bill keeps selectable stuff independent of the fixed component filter',()=>{
 const bill=newCookingBill(1,'make-flak-helmet');
 const changes=configureImportedBill(bill,parseXml('<li><ingredientFilter><allowedDefs><li>Silver</li></allowedDefs></ingredientFilter></li>'),'Make_Apparel_AdvancedHelmet',new Map());
 expect(changes).toEqual([]);
 expect(bill.filters).toEqual({steel:false,component:false,plasteel:false,silver:true,gold:false,uranium:false});
});
import {readFileSync} from 'node:fs';

test('a Core gold helmet workpiece retains its exact input stacks, paid work and creator',()=>{
 const source=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),map=source.maps[0]!;
 const author=map.things.find(thing=>thing.def==='Human')!;
 map.things.push(readThing(parseXml(`<thing Class="UnfinishedThing"><def>UnfinishedMetallicTechArmor</def><id>Helmet508</id><pos>(10,0,9)</pos><stuff>Gold</stuff><creator>Thing_${author.id}</creator><recipe>Make_Apparel_AdvancedHelmet</recipe><workLeft>4200</workLeft><ingredients><li><def>Gold</def><stackCount>400</stackCount></li><li><def>ComponentIndustrial</def><stackCount>2</stackCount></li><li><def>Plasteel</def><stackCount>10</stackCount></li></ingredients></thing>`)));
 const {world}=convertRwsSave(source,{planet:false}),piece=world.piles.find(p=>p.flakWork)!;
 expect(piece).toBeDefined();
 expect(piece.flakWork).toMatchObject({recipe:'make-flak-helmet',authorId:world.pawns[0]!.id,progress:3_000_000,parts:[{item:'gold',quantity:400},{item:'component',quantity:2},{item:'plasteel',quantity:10}]});
 expect(validateWorld(world)).toEqual([]);
 const encoded=serializeWorld(world);expect(serializeWorld(deserializeWorld(encoded))).toBe(encoded);
 expect(()=>deserializeWorld(asOldSchema(encoded,schema-1))).toThrow(/Invalid.*save/);
});
