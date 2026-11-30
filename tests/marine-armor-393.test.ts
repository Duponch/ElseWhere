import {expect,test} from 'vitest';
import {prepareAdvancedIndustryDemo} from '../scripts/generate-advanced-industry-demo-v139.ts';
import {APPAREL_MAP} from '../src/import/rimworld/map-items.ts';
import {lookup} from '../src/import/rimworld/mapping.ts';
import {apparelAppearance} from '../src/render/character-apparel.ts';
import {itemCargoKind} from '../src/render/item-presentation.ts';
import {APPAREL,apparelMoveFactor,apparelInsulation} from '../src/sim/apparel-rules.ts';
import {applyCommand,deserializeWorld,serializeWorld,stepWorld,validateWorld} from '../src/sim/index.ts';
import {addGroundMaterial} from '../src/sim/materials.ts';
import {productionWorkerQualified} from '../src/sim/machining.ts';
import {PRODUCTION_RECIPES,productionWorkTotal} from '../src/sim/production-recipes.ts';
import {CLOTHING_RESEARCH_COST,researchCost,selectResearch} from '../src/sim/research.ts';
import {tradeCatalogueEntry} from '../src/sim/trade-catalogue.ts';
import type {World} from '../src/sim/types.ts';

function advance(w:World,done:()=>boolean,limit:number):void {
  for(let i=0;i<limit&&!done();i++){
    for(const pawn of w.pawns){pawn.hunger=100;pawn.rest=100;pawn.recreation.level=100;}
    stepWorld(w);
  }
  expect(done()).toBe(true);
}

test('validates 392 before the number-only migration',()=>{
  const w=prepareAdvancedIndustryDemo();
  const old={...w,schemaVersion:392};
  expect(serializeWorld(deserializeWorld(JSON.stringify(old)))).toBe(serializeWorld(w));
  expect(()=>deserializeWorld(JSON.stringify({...old,research:{...old.research,project:'marine-armor'}}))).toThrow(/historical save|version392/);
  expect(()=>deserializeWorld(JSON.stringify({...old,piles:[...old.piles,{item:'marine-helmet'}]}))).toThrow(/historical save|version392/);
});

test('makes both Core items at the fabrication bench and wears the results',()=>{
  const w=prepareAdvancedIndustryDemo(),bench=w.structures.find(s=>s.kind==='fabrication-bench')!,pawn=w.pawns[0]!;
  bench.bills=[];
  w.research!.points=CLOTHING_RESEARCH_COST;
  w.research!.completedAt=w.tick;
  expect(selectResearch(w,'marine-armor').ok).toBe(false);
  w.research!.reconArmor={points:researchCost('recon-armor'),completedAt:w.tick};
  expect(selectResearch(w,'marine-armor').ok).toBe(true);
  expect(applyCommand(w,{type:'bill-add',structureId:bench.id,recipe:'make-marine-armor'}).ok).toBe(false);
  w.research!.marineArmor={points:researchCost('marine-armor'),completedAt:w.tick};
  w.research!.project=null;
  expect(researchCost('marine-armor')).toBe(6_000_000_000);
  pawn.skills.crafting!.level=6;
  expect(productionWorkerQualified(pawn,'make-marine-helmet')).toBe(false);
  pawn.skills.crafting!.level=16;
  pawn.schedule.fill('work');
  addGroundMaterial(w,'plasteel',75,{x:10,z:11},'plasteel');
  addGroundMaterial(w,'plasteel',65,{x:10,z:12},'plasteel');
  addGroundMaterial(w,'advanced-component',5,{x:9,z:11},'advanced-component');
  addGroundMaterial(w,'uranium',20,{x:9,z:12},'uranium');
  const defs=[
    {item:'marine-armor',recipe:'make-marine-armor',work:60_000_000,cost:{plasteel:100,'advanced-component':4,uranium:20}},
    {item:'marine-helmet',recipe:'make-marine-helmet',work:21_000_000,cost:{plasteel:40,'advanced-component':1}},
  ] as const;
  for(const {item,recipe,work,cost} of defs){
    expect(PRODUCTION_RECIPES[recipe].station).toBe('fabrication-bench');
    expect(productionWorkTotal(recipe)).toBe(work);
    expect(applyCommand(w,{type:'bill-add',structureId:bench.id,recipe}).ok).toBe(true);
    const bill=bench.bills!.find(b=>b.recipe===recipe)!;
    bill.mode='times';bill.target=1;
    const piece=()=>w.piles.find(p=>p.flakWork?.recipe===recipe);
    advance(w,()=>!!piece()?.flakWork?.progress,4000);
    for(const [material,quantity] of Object.entries(cost))
      expect(piece()!.flakWork!.parts.filter(p=>p.item===material).reduce((sum,p)=>sum+p.quantity,0)).toBe(quantity);
    expect(deserializeWorld(serializeWorld(w))).toEqual(w);
    advance(w,()=>w.piles.some(p=>p.item===item&&p.owner.type==='ground'),12000);
    const result=w.piles.find(p=>p.item===item)!;
    expect(result.apparel?.activeColor383).toBeDefined();
    expect(applyCommand(w,{type:'order-equipment',pawnId:pawn.id,itemId:result.id,action:'wear',queue:false})).toMatchObject({ok:true});
    advance(w,()=>result.owner.type==='apparel',700);
  }
  const worn=w.piles.filter(p=>p.owner.type==='apparel'&&p.owner.pawnId===pawn.id);
  expect(worn.map(p=>p.item)).toEqual(['marine-armor','marine-helmet']);
  expect(apparelAppearance(worn)).toMatchObject({silhouette:5,reconHelmet:true});
  expect(apparelMoveFactor(w,pawn)).toBe((4.6-.25)/4.6);
  expect(validateWorld(w)).toEqual([]);
});

test('keeps real catalogue identities and reuses the resident cargo meshes',()=>{
  expect(lookup(APPAREL_MAP,'Apparel_PowerArmor')).toMatchObject({to:{item:'marine-armor'}});
  expect(lookup(APPAREL_MAP,'Apparel_PowerArmorHelmet')).toMatchObject({to:{item:'marine-helmet'}});
  expect(APPAREL['marine-armor']).toMatchObject({hitPoints:340,equipTicks:84,moveOffset:-.25,ratings:{sharp:1.06,blunt:.45,heat:.54}});
  expect(APPAREL['marine-helmet']).toMatchObject({hitPoints:150,equipTicks:24,moveOffset:0,ratings:{sharp:1.06,blunt:.45,heat:.54}});
  expect(apparelInsulation({item:'marine-armor'} as never)).toEqual({cold:68,heat:10});
  expect(apparelInsulation({item:'marine-helmet'} as never)).toEqual({cold:4,heat:2});
  expect(tradeCatalogueEntry('marine-armor')?.baseMarketValue).toBe(2036);
  expect(tradeCatalogueEntry('marine-helmet')?.baseMarketValue).toBe(635.6);
  expect(itemCargoKind('marine-armor')).toBe(itemCargoKind('recon-armor'));
  expect(itemCargoKind('marine-helmet')).toBe(itemCargoKind('recon-helmet'));
});
