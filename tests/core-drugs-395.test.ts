import {expect,test} from 'vitest';
import {applyCommand,deserializeWorld,serializeWorld,stepWorld,validateWorld} from '../src/sim/index';
import {addGroundMaterial} from '../src/sim/materials';
import {createMedicalRecord,reconcileMedicalDeath} from '../src/sim/injury-state';
import {pawnBody} from '../src/sim/health-rules';
import {advanceCoreDrugs395,coreDrugModifiers395,ingestCoreDrug395} from '../src/sim/drug-clinical-395';
import {CORE_DRUGS_395,validDrugIngredients395} from '../src/sim/core-drugs-395';
import {commercialItemMassGrams} from '../src/sim/commercial-mass';
import {TRADE_CATALOGUE} from '../src/sim/trade-catalogue';
import {DRUG_PRODUCTION_RESEARCH_COST,RESEARCH_SCALE} from '../src/sim/research';
import type {Structure,World} from '../src/sim/types';
import {deconstructionCamp} from './scenarios/deconstruction';
import {asOldSchema,numberOnlyWorld} from './scenarios/old-schema';

function until(w:World,predicate:()=>boolean,limit=1800):void {
  for(let i=0;i<limit&&!predicate();i++)stepWorld(w);
  expect(predicate(),String(w.tick)).toBe(true);
}

test('clinical doses share psychite tolerance, retain separate highs and apply lethal overdose',()=>{
  const record=createMedicalRecord(0);
  const draws=[0,.5,.5,.5,.9,.9,.5];
  ingestCoreDrug395(record,'yayo',0,1,()=>draws.shift()??.5);
  expect(record.drugs395?.highs).toEqual({yayo:.75});
  expect(record.drugs395?.addictions?.psychite).toEqual({severity:.5,need:1});
  expect(record.drugs395?.tolerance?.psychite).toBeCloseTo(.04);
  ingestCoreDrug395(record,'flake',1,1,()=>.9);
  expect(record.drugs395?.highs?.flake).toBeCloseTo(.7275);
  expect(record.drugs395?.addictions?.psychite?.severity).toBeCloseTo(.8);
  expect(record.drugs395?.overdose).toBeGreaterThan(.5);
  expect(coreDrugModifiers395(record.drugs395).consciousnessMax).toBe(.5);
  record.tick=20;
  advanceCoreDrugs395(record,0,200,1,false);
  expect(record.drugs395?.highs?.yayo).toBeLessThan(.75);
  expect(record.drugs395?.addictions?.psychite?.need).toBeLessThan(1);
  record.drugs395!.addictions!.psychite!.need=0;
  expect(coreDrugModifiers395(record.drugs395).manipulation).toBe(-.2);
  ingestCoreDrug395(record,'go-juice',200,1,()=>.99);
  ingestCoreDrug395(record,'go-juice',200,1,()=>.99);
  reconcileMedicalDeath(record);
  expect(record.death?.cause).toBe('drug-overdose');
  expect(record.drugs395?.tolerance?.['go-juice']).toBeUndefined();
});

test('native bills make yayo and then go-juice from the exact ingredients, and a colonist can take it',()=>{
  const w=deconstructionCamp(),pawn=w.pawns[0]!;
  const bench:Structure={id:w.nextId++,kind:'drug-lab',x:10,z:10,orientation:0,footprint:'standard',material:'steel',bills:[]};
  w.structures.push(bench);pawn.priorities.craft=1;pawn.schedule.fill('work');
  const bill=(recipe:'make-go-juice'|'make-yayo-bulk')=>applyCommand(w,{type:'bill-add',structureId:bench.id,recipe});
  expect(bill('make-yayo-bulk').ok).toBe(false);
  w.research={project:null,points:0,drugProduction:{points:DRUG_PRODUCTION_RESEARCH_COST,completedAt:0},
    psychiteRefining:{points:400*RESEARCH_SCALE,completedAt:0},goJuiceProduction:{points:1000*RESEARCH_SCALE,completedAt:0}};
  addGroundMaterial(w,'food',32,{x:10,z:13},'psychoid-leaves');
  addGroundMaterial(w,'neutroamine',2,{x:12,z:13},'neutroamine');
  expect(bill('make-yayo-bulk').ok).toBe(true);
  expect(bill('make-go-juice').ok).toBe(true);
  for(const b of bench.bills!){b.mode='times';b.target=1;}
  expect(validDrugIngredients395('make-go-juice',[{item:'yayo',quantity:2},{item:'neutroamine',quantity:1}])).toBe(false);
  until(w,()=>w.piles.some(p=>p.item==='go-juice'&&p.owner.type==='ground'));
  expect(w.piles.filter(p=>p.item==='yayo').reduce((count,p)=>count+p.quantity,0)).toBe(3);
  expect(w.piles.some(p=>p.item==='psychoid-leaves'||p.item==='neutroamine')).toBe(false);
  const drug=w.piles.find(p=>p.item==='go-juice')!;
  expect(applyCommand(w,{type:'order-consume',pawnId:pawn.id,pileId:drug.id,queue:false}).ok).toBe(true);
  expect(validateWorld(w)).toEqual([]);
  expect(serializeWorld(deserializeWorld(serializeWorld(w)))).toEqual(serializeWorld(w));
  until(w,()=>!!pawn.health?.drugs395?.highs?.['go-juice']);
  expect(w.piles.some(p=>p.id===drug.id)).toBe(false);
  expect(coreDrugModifiers395(pawn.health?.drugs395)).toMatchObject({pain:.1,moving:.5,sight:.35});
  expect(pawnBody(pawn).capacities).toMatchObject({consciousness:1.2,moving:1.5,sight:1.35});
  expect(validateWorld(w)).toEqual([]);
  expect(()=>deserializeWorld(asOldSchema(serializeWorld(w),394))).toThrow(/(Invalid version394|Invalid historical)/);
});

test('a scheduled actual pocket dose is allowed by the shared policy registry',()=>{
  const w=deconstructionCamp(),pawn=w.pawns[0]!;
  const policy=w.drugPolicies![0]!;
  const settings={allowedForAddiction:true,allowedForJoy:false,allowScheduled:true,daysFrequency:1,onlyIfMoodBelow:1,onlyIfJoyBelow:1,takeToInventory:0};
  expect(applyCommand(w,{type:'drug-policy-update',policyId:policy.id,coreDrugs395:{yayo:settings}}).ok).toBe(true);
  const pile={id:w.nextId++,item:'yayo' as const,kind:'drug' as const,quantity:2,owner:{type:'inventory' as const,pawnId:pawn.id}};
  w.piles.push(pile);
  until(w,()=>pawn.need?.kind==='eat'&&pawn.need.coreDrug395?.reason==='scheduled');
  expect(validateWorld(w)).toEqual([]);
  until(w,()=>!!pawn.health?.drugs395?.highs?.yayo);
  expect(pile.quantity).toBe(1);
  expect(pawn.health?.drugs395?.taken?.yayo?.timesTaken).toBe(1);
});

test('catalogue and a sterile 394 migration',()=>{
  for(const [item,def] of Object.entries(CORE_DRUGS_395)){
    const id=item as keyof typeof CORE_DRUGS_395;
    expect(TRADE_CATALOGUE[id]?.baseMarketValue).toBe(def.market);
    expect(commercialItemMassGrams(id)).toBe(def.grams);
  }
  const old=JSON.parse(asOldSchema(serializeWorld(deconstructionCamp()),394));
  expect(serializeWorld(deserializeWorld(JSON.stringify(old)))).toBe(serializeWorld(numberOnlyWorld(old)));
});
